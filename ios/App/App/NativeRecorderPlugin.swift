import Foundation
import AVFoundation
import Speech
import Capacitor

/// Nagrywa dźwięk do pliku .m4a i jednocześnie zamienia mowę na tekst (pl-PL).
/// Rozpoznawanie jest restartowane co ok. 50 s, żeby obejść limit długości jednego zadania.
@objc(NativeRecorderPlugin)
public class NativeRecorderPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeRecorderPlugin"
    public let jsName = "NativeRecorder"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise)
    ]

    private let engine = AVAudioEngine()
    private var file: AVAudioFile?
    private var fileURL: URL?
    private var recognizer: SFSpeechRecognizer?
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var committed = ""
    private var current = ""
    private var speechOK = false
    private var startedAt = Date()
    private var segmentStart = Date()
    private var lastLevelSent = Date.distantPast
    private var running = false
    private let lock = NSLock()

    @objc func start(_ call: CAPPluginCall) {
        let lang = call.getString("language") ?? "pl-PL"
        AVAudioSession.sharedInstance().requestRecordPermission { granted in
            guard granted else { call.reject("mic_denied"); return }
            SFSpeechRecognizer.requestAuthorization { status in
                DispatchQueue.main.async {
                    self.speechOK = (status == .authorized)
                    do {
                        try self.begin(language: lang)
                        call.resolve(["speech": self.speechOK])
                    } catch {
                        self.cleanup()
                        call.reject("start_failed: \(error.localizedDescription)")
                    }
                }
            }
        }
    }

    private func begin(language: String) throws {
        if running { cleanup() }
        committed = ""; current = ""
        let session = AVAudioSession.sharedInstance()
        try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth])
        try session.setActive(true, options: .notifyOthersOnDeactivation)

        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        let dir = FileManager.default.temporaryDirectory
        let url = dir.appendingPathComponent("nagranie-\(Int(Date().timeIntervalSince1970)).m4a")
        let settings: [String: Any] = [
            AVFormatIDKey: kAudioFormatMPEG4AAC,
            AVSampleRateKey: format.sampleRate,
            AVNumberOfChannelsKey: format.channelCount,
            AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue
        ]
        file = try AVAudioFile(forWriting: url, settings: settings, commonFormat: format.commonFormat, interleaved: format.isInterleaved)
        fileURL = url

        if speechOK {
            recognizer = SFSpeechRecognizer(locale: Locale(identifier: language))
            startSegment()
        }

        input.removeTap(onBus: 0)
        input.installTap(onBus: 0, bufferSize: 4096, format: format) { [weak self] buffer, _ in
            guard let self = self else { return }
            try? self.file?.write(from: buffer)
            self.lock.lock()
            self.request?.append(buffer)
            self.lock.unlock()
            self.sendLevel(buffer)
            // bez rozpoznawania na urządzeniu Apple ogranicza zadanie do ok. 1 min
            if self.speechOK && !(self.recognizer?.supportsOnDeviceRecognition ?? false) && Date().timeIntervalSince(self.segmentStart) > 50 {
                DispatchQueue.main.async { self.rotateSegment() }
            }
        }
        engine.prepare()
        try engine.start()
        startedAt = Date()
        running = true
    }

    private func startSegment() {
        guard let recognizer = recognizer, recognizer.isAvailable else { return }
        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        if #available(iOS 16.0, *) { req.addsPunctuation = true }
        if recognizer.supportsOnDeviceRecognition { req.requiresOnDeviceRecognition = true }
        segmentStart = Date()
        lock.lock(); request = req; lock.unlock()
        task = recognizer.recognitionTask(with: req) { [weak self] result, error in
            guard let self = self else { return }
            if let result = result {
                self.current = result.bestTranscription.formattedString
                self.notifyListeners("partial", data: ["text": self.joined()])
                if result.isFinal { self.commitCurrent() }
            }
            if error != nil { self.commitCurrent() }
        }
    }

    private func rotateSegment() {
        guard running, speechOK, Date().timeIntervalSince(segmentStart) > 50 else { return }
        lock.lock(); let old = request; request = nil; lock.unlock()
        old?.endAudio()
        let oldTask = task
        // stare zadanie dokończy wynik w tle; od razu zaczynamy nowy odcinek
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { oldTask?.cancel() }
        commitCurrent()
        startSegment()
    }

    private func commitCurrent() {
        let c = current.trimmingCharacters(in: .whitespacesAndNewlines)
        if !c.isEmpty {
            committed += (committed.isEmpty ? "" : " ") + c
            current = ""
        }
    }

    private func joined() -> String {
        let c = current.trimmingCharacters(in: .whitespacesAndNewlines)
        return c.isEmpty ? committed : (committed.isEmpty ? c : committed + " " + c)
    }

    private func sendLevel(_ buffer: AVAudioPCMBuffer) {
        guard Date().timeIntervalSince(lastLevelSent) > 0.08, let ch = buffer.floatChannelData?[0] else { return }
        lastLevelSent = Date()
        let n = Int(buffer.frameLength)
        var sum: Float = 0
        for i in stride(from: 0, to: n, by: 4) { sum += ch[i] * ch[i] }
        let rms = sqrt(sum / Float(max(1, n / 4)))
        notifyListeners("level", data: ["value": rms])
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.running else { call.reject("not_recording"); return }
            self.engine.inputNode.removeTap(onBus: 0)
            self.engine.stop()
            self.running = false
            let duration = Date().timeIntervalSince(self.startedAt)
            self.lock.lock(); let req = self.request; self.lock.unlock()
            req?.endAudio()
            // chwila na ostatni wynik rozpoznawania
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                self.commitCurrent()
                let text = self.committed
                let url = self.fileURL
                self.file = nil
                self.cleanup()
                guard let u = url else { call.reject("no_file"); return }
                call.resolve(["uri": u.absoluteString, "path": u.path, "text": text, "duration": duration])
            }
        }
    }

    private func cleanup() {
        if engine.isRunning { engine.stop() }
        engine.inputNode.removeTap(onBus: 0)
        task?.cancel(); task = nil
        lock.lock(); request = nil; lock.unlock()
        running = false
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
}
