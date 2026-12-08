/* Notatnik – notatki głosowe, skaner, PDF i protokoły. Wszystko zapisane lokalnie (IndexedDB). */
{
const VERSION = '1.3.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, '0');
const fmtDur = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + pad(s % 60); };
const fmtDate = (t, withTime = true) => {
  const d = new Date(t), now = new Date();
  const same = d.toDateString() === now.toDateString();
  const yest = new Date(now - 864e5).toDateString() === d.toDateString();
  const hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
  if (same) return 'Dziś ' + hm;
  if (yest) return 'Wczoraj ' + hm;
  const ds = pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear();
  return withTime ? ds + ' ' + hm : ds;
};
const fmtAbs = t => { const d = new Date(t); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const localISODate = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const plDate = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; };
const safeName = s => (s || 'dokument').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'dokument';

/* ---------- Ikony ---------- */
const ICONS = {
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  rec: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  speak: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  pdf: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  text: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',
  note: '<path d="M5 4h10l4 4v12H5z"/><path d="M8 12h8M8 16h5"/>',
  notes: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
  proto: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10l1.5 1.5L13 9M9 16h6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
$$('[data-i]').forEach(el => el.innerHTML = icon(el.dataset.i));

/* ---------- Baza danych ---------- */
const DB = (() => {
  let dbp;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('notatnik', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      for (const s of ['notes', 'scans', 'protocols', 'blobs']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const st = t.objectStore(store);
      let out;
      Promise.resolve(fn(st)).then(v => { out = v; });
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  };
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return {
    all: s => tx(s, 'readonly', st => req(st.getAll())),
    get: (s, id) => tx(s, 'readonly', st => req(st.get(id))),
    put: (s, v) => tx(s, 'readwrite', st => req(st.put(v))),
    del: (s, id) => tx(s, 'readwrite', st => req(st.delete(id))),
    async putBlob(blob) { const id = uid(); await this.put('blobs', { id, blob, type: blob.type }); return id; },
    async blob(id) { const r = id && await this.get('blobs', id); return r ? r.blob : null; },
    async delBlobs(ids) { for (const id of ids.filter(Boolean)) await this.del('blobs', id); }
  };
})();

const settings = Object.assign({ author: '', voice: '', rate: 1 }, JSON.parse(localStorage.getItem('notatnik-set') || '{}'));
const saveSettings = () => localStorage.setItem('notatnik-set', JSON.stringify(settings));

/* ---------- UI: toast, arkusze, zajętość ---------- */
let toastT;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms);
}
function busy(on, text = 'Proszę czekać…') { $('#busy').hidden = !on; $('#busy-text').textContent = text; }
let sheetResolve;
function sheet(html, onReady) {
  return new Promise(res => {
    sheetResolve = res;
    $('#sheet').innerHTML = html;
    $('#sheet-bg').hidden = false;
    onReady && onReady($('#sheet'));
  });
}
function closeSheet(v) { $('#sheet-bg').hidden = true; $('#sheet').innerHTML = ''; const r = sheetResolve; sheetResolve = null; r && r(v); }
$('#sheet-bg').addEventListener('click', e => { if (e.target.id === 'sheet-bg') closeSheet(null); });
$('#sheet').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) closeSheet(b.dataset.v); });
function actions(title, opts, msg = '') {
  return sheet(`${title ? `<h3>${esc(title)}</h3>` : ''}${msg ? `<p>${esc(msg)}</p>` : ''}
    ${opts.map(o => `<button class="opt ${o.danger ? 'danger' : ''}" data-v="${esc(o.v)}">${esc(o.label)}</button>`).join('')}
    <button class="cancel" data-v="">Anuluj</button>`);
}
const confirmDlg = (title, msg, yes = 'Usuń') => actions(title, [{ v: 'yes', label: yes, danger: true }], msg).then(v => v === 'yes');

/* ---------- Nawigacja ---------- */
const stack = [];
const TABS = ['v-notes', 'v-scans', 'v-protocols', 'v-settings'];
function show(id, push = true) {
  const cur = $$('.view').find(v => !v.hidden);
  if (cur && push && cur.id !== id) stack.push(cur.id);
  $$('.view').forEach(v => v.hidden = v.id !== id);
  $('#tabs').classList.toggle('hide', !TABS.includes(id));
  if (TABS.includes(id)) { stack.length = 0; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === id)); }
}
async function back() {
  const cur = $$('.view').find(v => !v.hidden)?.id;
  if (cur === 'v-note') await leaveNote();
  if (cur === 'v-scan') await leaveScan();
  if (cur === 'v-protocol') await saveProtocol();
  const prev = stack.pop() || 'v-notes';
  show(prev, false);
  refresh(prev);
}
$$('[data-back]').forEach(b => b.addEventListener('click', back));
$$('#tabs button').forEach(b => b.addEventListener('click', () => { show(b.dataset.tab); refresh(b.dataset.tab); }));
function refresh(id) {
  if (id === 'v-notes') renderNotes();
  if (id === 'v-scans') renderScans();
  if (id === 'v-protocols') renderProtocols();
  if (id === 'v-settings') renderSettings();
  if (id === 'v-scan') renderScanPages();
}

/* =========================================================
   NOTATKI
   ========================================================= */
let notes = [];
let selecting = false;
const selected = new Set();

async function renderNotes() {
  notes = (await DB.all('notes')).sort((a, b) => b.updated - a.updated);
  const q = $('#q').value.trim().toLowerCase();
  const list = q ? notes.filter(n => (n.title + ' ' + n.text).toLowerCase().includes(q)) : notes;
  $('#notes-empty').hidden = notes.length > 0;
  $('#note-list').classList.toggle('selecting', selecting);
  $('#note-list').innerHTML = list.map(n => `
    <li data-id="${esc(n.id)}" class="${selected.has(n.id) ? 'sel' : ''}">
      <span class="check"></span>
      <div class="grow">
        <div class="t">${esc(noteTitle(n))}</div>
        <div class="p">${esc(firstLines(n)) || '<i>Brak tekstu</i>'}</div>
        <div class="d">${esc(fmtDate(n.updated))}
          ${n.audio ? `<span class="badge r">● ${fmtDur(n.duration)}</span>` : ''}
          ${n.images?.length ? `<span class="badge">${n.images.length} zdj.</span>` : ''}</div>
      </div>
    </li>`).join('') || (notes.length ? '<p class="hint" style="padding:20px">Nic nie znaleziono.</p>' : '');
  updateSelbar();
}
const noteTitle = n => n.title?.trim() || shorten((n.text || '').trim().split('\n')[0].split(/(?<=[.!?])\s/)[0].replace(/[.]$/, '')) || (n.audio ? 'Notatka głosowa' : 'Nowa notatka');
const shorten = t => t.length > 60 ? t.slice(0, 57).replace(/\s+\S*$/, '') + '…' : t;
const firstLines = n => { const t = (n.text || '').trim(); if (n.title?.trim()) return t.slice(0, 160); const nt = noteTitle(n).replace(/…$/, ''); return t.startsWith(nt) ? t.slice(nt.length).replace(/^[.\s]+/, '').slice(0, 160) : t.slice(0, 160); };
function updateSelbar() {
  $('#selbar').hidden = !selecting;
  $('#fabs').hidden = selecting;
  $('#btn-select').textContent = selecting ? 'Anuluj' : 'Zaznacz';
  $('#sel-count').textContent = selected.size === 1 ? '1 zaznaczona' : `${selected.size} zaznaczonych`;
  $$('#selbar button').forEach(b => b.disabled = selected.size === 0);
}
$('#q').addEventListener('input', renderNotes);
$('#btn-select').addEventListener('click', () => { selecting = !selecting; selected.clear(); renderNotes(); });
$('#note-list').addEventListener('click', e => {
  const li = e.target.closest('li[data-id]'); if (!li) return;
  const id = li.dataset.id;
  if (selecting) { selected.has(id) ? selected.delete(id) : selected.add(id); li.classList.toggle('sel'); updateSelbar(); return; }
  openNote(notes.find(n => n.id === id));
});
$('#sel-del').addEventListener('click', async () => {
  if (!await confirmDlg('Usunąć zaznaczone notatki?', 'Tej operacji nie można cofnąć.')) return;
  for (const id of selected) { const n = notes.find(x => x.id === id); await DB.delBlobs([n.audio, ...(n.images || [])]); await DB.del('notes', id); }
  selected.clear(); selecting = false; renderNotes(); toast('Usunięto');
});
$('#sel-pdf').addEventListener('click', async () => {
  const chosen = notes.filter(n => selected.has(n.id)).sort((a, b) => a.created - b.created);
  await deliverPdf(await pdfNotes(chosen), chosen.length === 1 ? noteTitle(chosen[0]) : 'Notatki');
});
$('#sel-protocol').addEventListener('click', async () => {
  const chosen = notes.filter(n => selected.has(n.id)).sort((a, b) => a.created - b.created);
  selecting = false; selected.clear(); renderNotes();
  await quickProtocol(chosen);
});
$('#fab-new').addEventListener('click', () => { openNote(newNote()); setTimeout(() => $('#note-text').focus(), 60); });
$('#fab-rec').addEventListener('click', () => { openNote(newNote()); startRecording(); });

/* ---------- edytor notatki ---------- */
let cur = null, saveT = null, audioEl = null;
const newNote = () => ({ id: uid(), title: '', text: '', created: Date.now(), updated: Date.now(), audio: null, duration: 0, images: [], _new: true });

async function openNote(n) {
  cur = n;
  $('#note-title').value = n.title || '';
  $('#note-text').value = n.text || '';
  $('#note-meta').textContent = n._new ? 'Nowa notatka' : 'Utworzono ' + fmtDate(n.created) + (n.updated - n.created > 60000 ? ' · zmieniono ' + fmtDate(n.updated) : '');
  show('v-note');
  await loadAudio();
  await renderNoteImages();
}
function touchNote() {
  if (!cur) return;
  cur.title = $('#note-title').value; cur.text = $('#note-text').value; cur.updated = Date.now();
  clearTimeout(saveT); saveT = setTimeout(persistNote, 500);
}
async function persistNote() {
  clearTimeout(saveT);
  if (!cur) return;
  const empty = !cur.title.trim() && !cur.text.trim() && !cur.audio && !cur.images?.length;
  if (empty) return;
  const { _new, ...rec } = cur; cur._new = false;
  await DB.put('notes', rec);
}
async function leaveNote() {
  stopDictation(); stopSpeaking();
  if (rec.active) await stopRecording();
  if (audioEl) { audioEl.pause(); }
  cur.title = $('#note-title').value; cur.text = $('#note-text').value;
  await persistNote();
  cur = null;
}
$('#note-title').addEventListener('input', touchNote);
$('#note-text').addEventListener('input', touchNote);
$('#note-done').addEventListener('click', back);
$('#note-more').addEventListener('click', async () => {
  const v = await actions(noteTitle(cur), [
    { v: 'pdf', label: 'Eksportuj do PDF' },
    { v: 'proto', label: 'Utwórz protokół z tej notatki' },
    { v: 'copy', label: 'Kopiuj tekst' },
    ...(cur.audio ? [{ v: 'audio', label: 'Udostępnij nagranie' }, { v: 'delaudio', label: 'Usuń nagranie', danger: true }] : []),
    { v: 'del', label: 'Usuń notatkę', danger: true }
  ]);
  if (v === 'pdf') { touchNote(); await persistNote(); await deliverPdf(await pdfNotes([cur]), noteTitle(cur)); }
  if (v === 'proto') { touchNote(); await persistNote(); await quickProtocol([cur]); }
  if (v === 'copy') { try { await navigator.clipboard.writeText((cur.title ? cur.title + '\n\n' : '') + $('#note-text').value); toast('Skopiowano'); } catch { toast('Nie udało się skopiować'); } }
  if (v === 'audio') { const b = await DB.blob(cur.audio); deliverFile(b, safeName(noteTitle(cur)) + (b.type.includes('mp4') ? '.m4a' : '.webm')); }
  if (v === 'delaudio' && await confirmDlg('Usunąć nagranie?', 'Tekst notatki zostanie.')) { await DB.delBlobs([cur.audio]); cur.audio = null; cur.duration = 0; await persistNote(); loadAudio(); }
  if (v === 'del' && await confirmDlg('Usunąć notatkę?', 'Tej operacji nie można cofnąć.')) {
    await DB.delBlobs([cur.audio, ...(cur.images || [])]); await DB.del('notes', cur.id); cur = null;
    stopDictation(); stopSpeaking(); audioEl?.pause();
    show(stack.pop() || 'v-notes', false); renderNotes(); toast('Usunięto notatkę');
  }
});
async function renderNoteImages() {
  const box = $('#note-images'); box.innerHTML = '';
  for (const id of cur?.images || []) {
    const b = await DB.blob(id); if (!b) continue;
    const img = new Image(); img.src = URL.createObjectURL(b); img.alt = 'Załącznik'; img.dataset.id = id;
    box.appendChild(img);
  }
}
$('#note-images').addEventListener('click', async e => {
  const img = e.target.closest('img'); if (!img) return;
  const v = await actions('Zdjęcie', [{ v: 'share', label: 'Udostępnij / zapisz' }, { v: 'del', label: 'Usuń z notatki', danger: true }]);
  if (v === 'share') deliverFile(await DB.blob(img.dataset.id), 'zdjecie.jpg');
  if (v === 'del') { cur.images = cur.images.filter(i => i !== img.dataset.id); await DB.delBlobs([img.dataset.id]); await persistNote(); renderNoteImages(); }
});

/* ---------- odtwarzanie nagrania ---------- */
async function loadAudio() {
  if (audioEl) { audioEl.pause(); URL.revokeObjectURL(audioEl.src); audioEl = null; }
  const box = $('#note-audio');
  const b = cur?.audio && await DB.blob(cur.audio);
  box.hidden = !b;
  if (!b) return;
  audioEl = new Audio(URL.createObjectURL(b));
  audioEl.preload = 'metadata';
  audioEl.playbackRate = 1;
  $('#audio-speed').textContent = '1×';
  const upd = () => {
    const d = isFinite(audioEl.duration) ? audioEl.duration : cur.duration;
    $('#audio-seek').value = d ? audioEl.currentTime / d * 1000 : 0;
    $('#audio-time').textContent = fmtDur(audioEl.currentTime) + ' / ' + fmtDur(d);
  };
  audioEl.ontimeupdate = upd; audioEl.onloadedmetadata = upd;
  audioEl.onplay = () => $('#audio-play').textContent = '❚❚';
  audioEl.onpause = audioEl.onended = () => $('#audio-play').textContent = '▶';
  upd();
}
$('#audio-play').addEventListener('click', () => { if (!audioEl) return; audioEl.paused ? audioEl.play().catch(() => toast('Nie można odtworzyć nagrania')) : audioEl.pause(); });
$('#audio-seek').addEventListener('input', e => { if (!audioEl) return; const d = isFinite(audioEl.duration) ? audioEl.duration : cur.duration; audioEl.currentTime = e.target.value / 1000 * d; });
$('#audio-speed').addEventListener('click', () => {
  if (!audioEl) return; const sp = [1, 1.25, 1.5, 2, 0.75]; const i = (sp.indexOf(audioEl.playbackRate) + 1) % sp.length;
  audioEl.playbackRate = sp[i]; $('#audio-speed').textContent = sp[i].toString().replace('.', ',') + '×';
});

/* ---------- dyktowanie (rozpoznawanie mowy) ---------- */
const CAP = window.Capacitor;
const NATIVE = !!CAP?.isNativePlatform?.();
const NSR = NATIVE ? CAP.Plugins?.SpeechRecognition : null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (NATIVE) { document.documentElement.classList.add('native'); const rt = document.querySelector('#rec-transcribe'); if (rt) rt.checked = false; }

/* Natywne rozpoznawanie mowy iOS (plugin Capacitor) – działa w pętli do zatrzymania */
const nat = { on: false, last: '', subs: [] };
async function startNativeDictation(fromRec) {
  try {
    const perm = await NSR.requestPermissions();
    if (perm.speechRecognition !== 'granted') { if (!fromRec) dictationHelp(); return false; }
    nat.on = true; dictating = true; setDictUI();
    nat.subs.push(await NSR.addListener('partialResults', d => { nat.last = d.matches?.[0] || ''; $('#live').textContent = nat.last; if (!fromRec) toast(nat.last || 'Słucham…', 1500); }));
    nat.subs.push(await NSR.addListener('listeningState', d => {
      if (d.status !== 'stopped') return;
      if (nat.last) { insertText(nat.last); nat.last = ''; $('#live').textContent = ''; }
      if (nat.on) setTimeout(() => nat.on && NSR.start({ language: 'pl-PL', partialResults: true, popup: false }).catch(() => {}), 250);
    }));
    await NSR.start({ language: 'pl-PL', partialResults: true, popup: false });
    if (!fromRec) toast('Mów teraz… dotknij Dyktuj, by zakończyć', 2200);
    return true;
  } catch (e) { nat.on = false; dictating = false; setDictUI(); toast('Rozpoznawanie mowy niedostępne'); return false; }
}
async function stopNativeDictation() {
  nat.on = false;
  try { await NSR.stop(); } catch {}
  if (nat.last) { insertText(nat.last); nat.last = ''; }
  for (const h of nat.subs.splice(0)) try { await h.remove(); } catch {}
}
let recog = null, dictating = false, dictTarget = 'text';
function insertText(t) {
  const ta = $('#note-text');
  if (!t) return;
  const v = ta.value;
  let s = t.trim();
  if (!s) return;
  const needsCap = !v.trim() || /[.!?\n]\s*$/.test(v);
  if (needsCap) s = s[0].toUpperCase() + s.slice(1);
  const sep = !v || /\s$/.test(v) ? '' : ' ';
  ta.value = v + sep + s;
  if (!/[.!?]$/.test(s)) ta.value += '.';
  ta.value += ' ';
  touchNote();
  ta.scrollTop = ta.scrollHeight;
}
function startDictation(fromRec = false) {
  if (NSR) { startNativeDictation(fromRec); return true; }
  if (!SR) { if (!fromRec) dictationHelp(); return false; }
  try {
    recog = new SR();
    recog.lang = 'pl-PL'; recog.continuous = true; recog.interimResults = true;
    recog.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) insertText(r[0].transcript); else interim += r[0].transcript;
      }
      $('#live').textContent = interim;
      if (!fromRec) toast(interim || 'Słucham…', 1500);
    };
    recog.onerror = e => {
      if (['not-allowed', 'service-not-allowed'].includes(e.error)) { dictating = false; setDictUI(); if (!fromRec) dictationHelp(); }
      else if (e.error === 'no-speech') { /* dalej słuchamy */ }
      else if (e.error !== 'aborted') toast('Rozpoznawanie mowy: ' + e.error);
    };
    recog.onend = () => { if (dictating) { try { recog.start(); } catch { dictating = false; setDictUI(); } } else setDictUI(); };
    recog.start();
    dictating = true; setDictUI();
    if (!fromRec) toast('Mów teraz… dotknij Dyktuj, by zakończyć', 2200);
    return true;
  } catch (err) {
    dictating = false; setDictUI(); if (!fromRec) dictationHelp(); return false;
  }
}
function stopDictation() { if (NSR && nat.on) stopNativeDictation(); dictating = false; try { recog?.stop(); } catch {} recog = null; setDictUI(); $('#live').textContent = ''; }
function setDictUI() { $('#t-dict').classList.toggle('on', dictating && !rec.active); }
function dictationHelp() {
  sheet(`<h3>Dyktowanie klawiaturą</h3>
    <p>Na tym urządzeniu wbudowane dyktowanie jest niedostępne. Dotknij pola tekstu, a potem ikony mikrofonu na klawiaturze iPhone'a (obok spacji lub w prawym dolnym rogu). Tekst wpisze się sam.</p>
    <p>Jeśli mikrofonu nie ma: Ustawienia → Ogólne → Klawiatura → Włącz dyktowanie.</p>
    <button class="cancel" data-v="">Rozumiem</button>`).then(() => $('#note-text').focus());
}
$('#t-dict').addEventListener('click', () => {
  if (rec.active) return toast('Trwa nagrywanie – tekst zapisuje się automatycznie');
  dictating ? stopDictation() : startDictation();
});

/* ---------- nagrywanie dźwięku ---------- */
const rec = { active: false, mr: null, chunks: [], stream: null, start: 0, timer: null, ctx: null, raf: 0, wake: null };
const NREC = NATIVE && CAP.getPlatform?.() === 'ios' ? (CAP.Plugins?.NativeRecorder || CAP.registerPlugin?.('NativeRecorder')) : null;
function recUI(on) {
  $('#recpanel').hidden = !on; $('#t-rec').classList.toggle('on', on);
  $('#t-rec .ico').innerHTML = icon(on ? 'stop' : 'rec'); $('#t-rec span:last-child').textContent = on ? 'Stop' : 'Nagraj';
  $('#rec-transcribe').closest('label').hidden = !!NREC;
}
async function startNativeRecording() {
  rec.subs = [];
  try {
    rec.subs.push(await NREC.addListener('partial', d => { $('#live').textContent = d.text || ''; const l = $('#live'); l.scrollTop = l.scrollHeight; }));
    rec.subs.push(await NREC.addListener('level', d => { rec.level = d.value || 0; }));
    const r = await NREC.start({ language: 'pl-PL' });
    if (r && r.speech === false) toast('Zamiana mowy na tekst jest wyłączona – nagrywam sam dźwięk. Włącz ją: Ustawienia → Notatnik → Rozpoznawanie mowy.', 4500);
  } catch (e) {
    for (const h of rec.subs.splice(0)) try { await h.remove(); } catch {}
    return sheet(`<h3>Brak dostępu do mikrofonu</h3><p>Zezwól na mikrofon i rozpoznawanie mowy: Ustawienia iPhone'a → Notatnik. Potem spróbuj ponownie.</p><button class="cancel" data-v="">OK</button>`);
  }
  rec.active = true; rec.native = true; rec.start = Date.now(); rec.level = 0;
  recUI(true); $('#live').textContent = 'Mów – tekst pojawi się tutaj…';
  rec.timer = setInterval(() => $('#rec-time').textContent = fmtDur((Date.now() - rec.start) / 1000), 250);
  $('#rec-time').textContent = '0:00';
  drawLevels();
}
function drawLevels() {
  const cv = $('#wave'), g = cv.getContext('2d'), hist = [];
  const loop = () => {
    const W = cv.width = cv.clientWidth * devicePixelRatio, H = cv.height = cv.clientHeight * devicePixelRatio;
    hist.push(Math.min(1, (rec.level || 0) * 6)); while (hist.length > 90) hist.shift();
    g.clearRect(0, 0, W, H); g.fillStyle = '#e5484d'; const bw = W / 90;
    hist.forEach((v, i) => { const h = Math.max(2 * devicePixelRatio, v * H); g.fillRect(i * bw + bw * .2, (H - h) / 2, bw * .6, h); });
    rec.raf = requestAnimationFrame(loop);
  };
  loop();
}
async function stopNativeRecording() {
  rec.active = false; rec.native = false;
  clearInterval(rec.timer); cancelAnimationFrame(rec.raf);
  busy(true, 'Kończę nagranie i zapisuję tekst…');
  let r = null, blob = null;
  try {
    r = await NREC.stop();
    blob = await (await fetch(CAP.convertFileSrc(r.uri))).blob();
    blob = new Blob([blob], { type: 'audio/mp4' });
  } catch (e) { console.error(e); }
  for (const h of (rec.subs || []).splice(0)) try { await h.remove(); } catch {}
  busy(false); recUI(false); $('#live').textContent = '';
  return { blob, text: (r?.text || '').trim(), duration: r?.duration || (Date.now() - rec.start) / 1000 };
}
async function startRecording() {
  if (cur.audio && !await confirmDlg('Zastąpić nagranie?', 'Ta notatka ma już nagranie. Nowe nagranie je zastąpi.', 'Nagraj od nowa')) return;
  if (NREC) { stopSpeaking(); audioEl?.pause(); return startNativeRecording(); }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Ta przeglądarka nie obsługuje nagrywania. Otwórz aplikację w Safari.');
  stopSpeaking(); audioEl?.pause();
  try {
    rec.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    return sheet(`<h3>Brak dostępu do mikrofonu</h3><p>Zezwól na mikrofon: Ustawienia iPhone'a → Safari → Mikrofon → Pytaj lub Zezwalaj. Potem spróbuj ponownie.</p><button class="cancel" data-v="">OK</button>`);
  }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/aac'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
  rec.mr = new MediaRecorder(rec.stream, type ? { mimeType: type } : undefined);
  rec.chunks = [];
  rec.mr.ondataavailable = e => e.data.size && rec.chunks.push(e.data);
  rec.mr.start(1000);
  rec.active = true; rec.start = Date.now();
  $('#recpanel').hidden = false; $('#t-rec').classList.add('on');
  $('#t-rec .ico').innerHTML = icon('stop'); $('#t-rec span:last-child').textContent = 'Stop';
  rec.timer = setInterval(() => $('#rec-time').textContent = fmtDur((Date.now() - rec.start) / 1000), 250);
  $('#rec-time').textContent = '0:00';
  try { rec.wake = await navigator.wakeLock?.request('screen'); } catch {}
  drawWave();
  if ($('#rec-transcribe').checked && (SR || NSR)) startDictation(true);
}
async function stopRecording() {
  if (!rec.active) return;
  if (rec.native) {
    const r = await stopNativeRecording();
    if (r.text) { const ta = $('#note-text'); ta.value = ta.value.trim() ? ta.value.trimEnd() + '\n\n' + r.text : r.text; }
    return saveRecording(r.blob, r.duration, !!r.text);
  }
  rec.active = false;
  stopDictation();
  clearInterval(rec.timer); cancelAnimationFrame(rec.raf);
  try { rec.ctx?.close(); } catch {} rec.ctx = null;
  try { rec.wake?.release(); } catch {} rec.wake = null;
  const done = new Promise(r => rec.mr.onstop = r);
  rec.mr.stop(); await done;
  rec.stream.getTracks().forEach(t => t.stop());
  const blob = new Blob(rec.chunks, { type: rec.mr.mimeType || 'audio/mp4' });
  recUI(false);
  return saveRecording(blob, (Date.now() - rec.start) / 1000, !!$('#note-text').value.trim());
}
async function saveRecording(blob, duration, hasText) {
  if (!blob?.size) { touchNote(); await persistNote(); return toast('Nagranie jest puste'); }
  if (cur.audio) await DB.delBlobs([cur.audio]);
  cur.audio = await DB.putBlob(blob);
  cur.duration = duration;
  if (!cur.title.trim() && !$('#note-title').value.trim()) { $('#note-title').value = 'Notatka głosowa ' + fmtDate(cur.created); }
  touchNote(); await persistNote();
  await loadAudio();
  if (hasText) await quickProtocol([cur], true);
  else toast('Nagranie zapisane (' + fmtDur(cur.duration) + ')');
}
function drawWave() {
  const cv = $('#wave'), g = cv.getContext('2d');
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    rec.ctx = new AC();
    const src = rec.ctx.createMediaStreamSource(rec.stream);
    const an = rec.ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
    const data = new Uint8Array(an.fftSize);
    const hist = [];
    const loop = () => {
      const W = cv.width = cv.clientWidth * devicePixelRatio, H = cv.height = cv.clientHeight * devicePixelRatio;
      an.getByteTimeDomainData(data);
      let m = 0; for (const v of data) m = Math.max(m, Math.abs(v - 128));
      hist.push(m / 128); while (hist.length > 90) hist.shift();
      g.clearRect(0, 0, W, H); g.fillStyle = '#e5484d';
      const bw = W / 90;
      hist.forEach((v, i) => { const h = Math.max(2 * devicePixelRatio, v * H * 1.6); g.fillRect(i * bw + bw * .2, (H - h) / 2, bw * .6, Math.min(H, h)); });
      rec.raf = requestAnimationFrame(loop);
    };
    loop();
  } catch {}
}
$('#t-rec').addEventListener('click', () => rec.active ? stopRecording() : startRecording());
$('#rec-stop').addEventListener('click', stopRecording);
$('#rec-transcribe').addEventListener('change', e => { if (!rec.active) return; e.target.checked ? startDictation(true) : stopDictation(); });

/* ---------- czytanie na głos ---------- */
let speaking = false;
function voices() { return (speechSynthesis?.getVoices() || []).filter(v => /^pl/i.test(v.lang)); }
function speak(text) {
  if (!('speechSynthesis' in window)) return toast('Czytanie na głos jest niedostępne');
  speechSynthesis.cancel();
  const parts = text.match(/[^.!?\n]+[.!?]*|\n+/g)?.map(s => s.trim()).filter(Boolean) || [];
  if (!parts.length) return toast('Brak tekstu do przeczytania');
  speaking = true; $('#t-speak').classList.add('on'); $('#t-speak span:last-child').textContent = 'Stop';
  const vs = voices(); const v = vs.find(x => x.voiceURI === settings.voice) || vs[0];
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = 'pl-PL'; if (v) u.voice = v; u.rate = +settings.rate || 1;
    if (i === parts.length - 1) u.onend = () => stopSpeaking();
    speechSynthesis.speak(u);
  });
}
function stopSpeaking() { speaking = false; try { speechSynthesis.cancel(); } catch {} $('#t-speak').classList.remove('on'); $('#t-speak span:last-child').textContent = 'Czytaj'; }
$('#t-speak').addEventListener('click', () => speaking ? stopSpeaking() : speak(($('#note-title').value ? $('#note-title').value + '. ' : '') + $('#note-text').value));
$('#t-proto').addEventListener('click', async () => { touchNote(); await persistNote(); await quickProtocol([cur]); });
$('#t-pdf').addEventListener('click', async () => { touchNote(); await persistNote(); await deliverPdf(await pdfNotes([cur]), noteTitle(cur)); });

/* =========================================================
   SKANER
   ========================================================= */
let scans = [], scan = null, pageIdx = -1, pendingTarget = null;

async function renderScans() {
  scans = (await DB.all('scans')).sort((a, b) => b.updated - a.updated);
  $('#scans-empty').hidden = scans.length > 0;
  const ul = $('#scan-list'); ul.innerHTML = '';
  for (const s of scans) {
    const li = document.createElement('li'); li.dataset.id = s.id;
    li.innerHTML = `<div class="th"></div><div class="t">${esc(s.title || 'Skan')}</div><div class="d">${esc(fmtDate(s.updated, false))} · ${s.pages.length} str.</div>`;
    ul.appendChild(li);
    const b = await DB.blob(s.pages[0]?.out);
    if (b) { const img = new Image(); img.src = URL.createObjectURL(b); img.alt = ''; li.querySelector('.th').appendChild(img); }
  }
}
$('#scan-list').addEventListener('click', e => { const li = e.target.closest('li[data-id]'); if (li) openScan(scans.find(s => s.id === li.dataset.id)); });
$('#scan-camera').addEventListener('click', () => { pendingTarget = 'new'; $('#file-camera').value = ''; $('#file-camera').click(); });
$('#scan-gallery').addEventListener('click', () => { pendingTarget = 'new'; $('#file-gallery').value = ''; $('#file-gallery').click(); });
$('#s-add').addEventListener('click', async () => {
  const v = await actions('Dodaj stronę', [{ v: 'cam', label: 'Zrób zdjęcie' }, { v: 'gal', label: 'Wybierz z galerii' }]);
  pendingTarget = 'add';
  if (v === 'cam') { $('#file-camera').value = ''; $('#file-camera').click(); }
  if (v === 'gal') { $('#file-gallery').value = ''; $('#file-gallery').click(); }
});
for (const inp of ['#file-camera', '#file-gallery']) $(inp).addEventListener('change', async e => {
  const files = [...e.target.files]; if (!files.length) return;
  if (pendingTarget === 'new') {
    scan = { id: uid(), title: 'Skan ' + fmtDate(Date.now()), created: Date.now(), updated: Date.now(), pages: [], ocr: '' };
    show('v-scan'); $('#scan-title').value = scan.title;
  }
  busy(true, 'Wczytuję zdjęcia…');
  try {
    for (const f of files) {
      const bmp = await loadImageNormalized(f);
      const orig = await DB.putBlob(await canvasBlob(bmp, 0.9));
      const page = { orig, out: null, rot: 0, corners: autoCorners(bmp), f: 'doc', b: 0, c: 0 };
      page.out = await DB.putBlob(await renderPage(bmp, page));
      scan.pages.push(page);
    }
    scan.updated = Date.now();
    await DB.put('scans', scan);
  } catch (err) { console.error(err); toast('Nie udało się wczytać zdjęcia'); }
  busy(false);
  await renderScanPages();
  if (files.length === 1) editPage(scan.pages.length - 1);
});
async function openScan(s) { scan = s; $('#scan-title').value = s.title || ''; show('v-scan'); await renderScanPages(); }
async function renderScanPages() {
  const box = $('#scan-pages'); box.innerHTML = '';
  if (!scan) return;
  for (const [i, p] of scan.pages.entries()) {
    const d = document.createElement('div'); d.className = 'pg';
    d.innerHTML = `<img alt="Strona ${i + 1}"><span class="n">${i + 1}</span><div class="acts">
      <button data-a="edit" data-i="${i}">Edytuj</button>
      ${i > 0 ? `<button data-a="up" data-i="${i}">↑</button>` : ''}
      <button class="del" data-a="del" data-i="${i}">Usuń</button></div>`;
    box.appendChild(d);
    const b = await DB.blob(p.out); if (b) d.querySelector('img').src = URL.createObjectURL(b);
  }
  if (!scan.pages.length) box.innerHTML = '<p class="hint">Brak stron. Dotknij „Strona”, aby dodać zdjęcie.</p>';
}
$('#scan-pages').addEventListener('click', async e => {
  const b = e.target.closest('button[data-a]'); const img = e.target.closest('.pg img');
  if (img) return editPage([...$$('#scan-pages .pg img')].indexOf(img));
  if (!b) return;
  const i = +b.dataset.i;
  if (b.dataset.a === 'edit') editPage(i);
  if (b.dataset.a === 'up') { [scan.pages[i - 1], scan.pages[i]] = [scan.pages[i], scan.pages[i - 1]]; await saveScan(); renderScanPages(); }
  if (b.dataset.a === 'del' && await confirmDlg('Usunąć stronę ' + (i + 1) + '?', '')) {
    const [p] = scan.pages.splice(i, 1); await DB.delBlobs([p.orig, p.out]); await saveScan(); renderScanPages();
  }
});
async function saveScan() { if (!scan) return; scan.title = $('#scan-title').value.trim() || scan.title; scan.updated = Date.now(); await DB.put('scans', scan); }
async function leaveScan() { if (scan && scan.pages.length) await saveScan(); else if (scan) await DB.del('scans', scan.id); scan = null; }
$('#scan-title').addEventListener('change', saveScan);
$('#scan-done').addEventListener('click', back);
$('#scan-more').addEventListener('click', async () => {
  const v = await actions(scan.title, [{ v: 'imgs', label: 'Udostępnij strony jako zdjęcia' }, { v: 'del', label: 'Usuń cały skan', danger: true }]);
  if (v === 'imgs') {
    const files = []; for (const [i, p] of scan.pages.entries()) files.push(new File([await DB.blob(p.out)], `${safeName(scan.title)}-${i + 1}.jpg`, { type: 'image/jpeg' }));
    shareSheet(files, scan.title);
  }
  if (v === 'del' && await confirmDlg('Usunąć skan?', 'Wszystkie strony zostaną usunięte.')) {
    for (const p of scan.pages) await DB.delBlobs([p.orig, p.out]);
    await DB.del('scans', scan.id); scan = null; show(stack.pop() || 'v-scans', false); renderScans();
  }
});
$('#s-pdf').addEventListener('click', async () => { if (!scan.pages.length) return toast('Brak stron'); await saveScan(); await deliverPdf(await pdfScan(scan), scan.title); });
$('#s-ocr').addEventListener('click', async () => {
  if (!scan.pages.length) return toast('Brak stron');
  const text = await ocrScan(scan); if (text == null) return;
  scan.ocr = text; await saveScan();
  const v = await sheet(`<h3>Rozpoznany tekst</h3><p>Możesz go poprawić przed zapisaniem.</p><textarea id="ocr-t"></textarea>
    <button class="opt" data-v="note" style="margin-top:10px;border-radius:12px 12px 0 0">Utwórz notatkę z tekstu</button>
    <button class="opt" data-v="copy">Kopiuj</button><button class="cancel" data-v="">Zamknij</button>`, s => s.querySelector('#ocr-t').value = text);
  if (v === 'copy') { try { await navigator.clipboard.writeText(scan.ocr); toast('Skopiowano'); } catch {} }
  if (v === 'note') await noteFromScan(true);
});
// Wartość textarea w arkuszu przed zamknięciem
$('#sheet').addEventListener('input', e => { if (e.target.id === 'ocr-t' && scan) scan.ocr = e.target.value; });
$('#s-note').addEventListener('click', () => noteFromScan(false));
async function noteFromScan(withText) {
  if (!scan.pages.length) return toast('Brak stron');
  await saveScan();
  const n = newNote(); n.title = scan.title; n.text = withText || scan.ocr ? (scan.ocr || '') : '';
  for (const p of scan.pages) n.images.push(await DB.putBlob(await DB.blob(p.out)));
  n._new = false; await DB.put('notes', n);
  await leaveScan(); show('v-notes'); await renderNotes(); openNote(n);
  toast('Utworzono notatkę ze skanu');
}

/* ---------- obróbka obrazu ---------- */
const MAXDIM = 2400;
async function loadImageNormalized(blob) {
  const url = URL.createObjectURL(blob);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const s = Math.min(1, MAXDIM / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c;
}
const canvasBlob = (c, q = 0.88) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
function rotateCanvas(src, rot) {
  rot = ((rot % 360) + 360) % 360; if (!rot) return src;
  const c = document.createElement('canvas'), sw = rot % 180 !== 0;
  c.width = sw ? src.height : src.width; c.height = sw ? src.width : src.height;
  const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(rot * Math.PI / 180); g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}
// Wykrywanie kartki: próg Otsu + największy jasny obszar
function autoCorners(src) {
  const S = 160, sc = S / Math.max(src.width, src.height);
  const w = Math.max(8, Math.round(src.width * sc)), h = Math.max(8, Math.round(src.height * sc));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, gray = new Uint8Array(w * h), hist = new Array(256).fill(0);
  for (let i = 0; i < w * h; i++) { const v = (d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114) | 0; gray[i] = v; hist[v]++; }
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sB = 0, wB = 0, best = 0, th = 128;
  for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF; const v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; th = t; } }
  const lab = new Int32Array(w * h).fill(-1); let bestLab = -1, bestSize = 0, L = 0; const stackA = [];
  for (let i = 0; i < w * h; i++) {
    if (lab[i] !== -1 || gray[i] <= th) continue;
    let size = 0; stackA.push(i); lab[i] = L;
    while (stackA.length) { const p = stackA.pop(); size++; const x = p % w, y = (p / w) | 0;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) if (q >= 0 && lab[q] === -1 && gray[q] > th) { lab[q] = L; stackA.push(q); } }
    if (size > bestSize) { bestSize = size; bestLab = L; } L++;
  }
  const def = [[.04, .04], [.96, .04], [.96, .96], [.04, .96]];
  if (bestSize < w * h * 0.15 || bestSize > w * h * 0.97) return def;
  let tl = [0, 0, 1e9], tr = [0, 0, -1e9], br = [0, 0, -1e9], bl = [0, 0, 1e9];
  for (let i = 0; i < w * h; i++) if (lab[i] === bestLab) { const x = i % w, y = (i / w) | 0;
    if (x + y < tl[2]) tl = [x, y, x + y]; if (x + y > br[2]) br = [x, y, x + y]; if (x - y > tr[2]) tr = [x, y, x - y]; if (x - y < bl[2]) bl = [x, y, x - y]; }
  return [tl, tr, br, bl].map(([x, y]) => [x / (w - 1), y / (h - 1)]);
}
// Homografia: prostokąt wyjściowy -> czworokąt źródłowy
function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let i = 0; i < 8; i++) {
    let m = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let r = 0; r < 8; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < 8; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
  }
  return b.map((v, i) => v / A[i][i]).concat(1);
}
function warp(src, cornersN, maxOut) {
  const W = src.width, H = src.height;
  const q = cornersN.map(([x, y]) => [x * W, y * H]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let ow = Math.max(dist(q[0], q[1]), dist(q[3], q[2])), oh = Math.max(dist(q[0], q[3]), dist(q[1], q[2]));
  const s = Math.min(1, maxOut / Math.max(ow, oh)); ow = Math.max(1, Math.round(ow * s)); oh = Math.max(1, Math.round(oh * s));
  const out = document.createElement('canvas'); out.width = ow; out.height = oh;
  const isRect = Math.abs(q[0][1] - q[1][1]) < 1 && Math.abs(q[3][1] - q[2][1]) < 1 && Math.abs(q[0][0] - q[3][0]) < 1 && Math.abs(q[1][0] - q[2][0]) < 1;
  if (isRect) { out.getContext('2d').drawImage(src, q[0][0], q[0][1], q[1][0] - q[0][0], q[3][1] - q[0][1], 0, 0, ow, oh); return out; }
  const h = homography([[0, 0], [ow - 1, 0], [ow - 1, oh - 1], [0, oh - 1]], q);
  const sd = src.getContext('2d').getImageData(0, 0, W, H).data;
  const od = out.getContext('2d').createImageData(ow, oh), o = od.data;
  for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
    const z = h[6] * x + h[7] * y + 1, sx = (h[0] * x + h[1] * y + h[2]) / z, sy = (h[3] * x + h[4] * y + h[5]) / z;
    const x0 = Math.min(W - 2, Math.max(0, sx | 0)), y0 = Math.min(H - 2, Math.max(0, sy | 0)), fx = Math.min(1, Math.max(0, sx - x0)), fy = Math.min(1, Math.max(0, sy - y0));
    const i00 = (y0 * W + x0) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4, oi = (y * ow + x) * 4;
    for (let k = 0; k < 3; k++) o[oi + k] = (sd[i00 + k] * (1 - fx) + sd[i10 + k] * fx) * (1 - fy) + (sd[i01 + k] * (1 - fx) + sd[i11 + k] * fx) * fy;
    o[oi + 3] = 255;
  }
  out.getContext('2d').putImageData(od, 0, 0);
  return out;
}
function applyFilter(c, f, bright, contrast) {
  const g = c.getContext('2d'), W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data, n = W * H;
  const k = 1 + contrast / 100;
  const adj = v => { v = (v - 128) * k + 128 + bright; return v < 0 ? 0 : v > 255 ? 255 : v; };
  if (f === 'orig') { if (bright || contrast) for (let i = 0; i < d.length; i += 4) { d[i] = adj(d[i]); d[i + 1] = adj(d[i + 1]); d[i + 2] = adj(d[i + 2]); } }
  else if (f === 'gray' || f === 'doc') {
    const hist = new Uint32Array(256), lum = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const v = (d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114) | 0; lum[i] = v; hist[v]++; }
    let lo = 0, hi = 255, acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * .02) { lo = v; break; } }
    acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * (f === 'doc' ? .25 : .01)) { hi = v; break; } }
    if (hi - lo < 30) { lo = 0; hi = 255; }
    const sc = 255 / (hi - lo);
    for (let i = 0; i < n; i++) {
      if (f === 'gray') { const v = adj((lum[i] - lo) * sc); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; }
      else for (let ch = 0; ch < 3; ch++) d[i * 4 + ch] = adj((d[i * 4 + ch] - lo) * sc);
    }
  } else if (f === 'bw') {
    const lum = new Float64Array(n), ii = new Float64Array((W + 1) * (H + 1));
    for (let i = 0; i < n; i++) lum[i] = adj(d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114);
    for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += lum[y * W + x]; ii[(y + 1) * (W + 1) + x + 1] = ii[y * (W + 1) + x + 1] + row; } }
    const r = Math.max(8, Math.round(Math.max(W, H) / 32)), t = 0.12;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const x1 = Math.max(0, x - r), x2 = Math.min(W - 1, x + r), y1 = Math.max(0, y - r), y2 = Math.min(H - 1, y + r);
      const cnt = (x2 - x1 + 1) * (y2 - y1 + 1);
      const s = ii[(y2 + 1) * (W + 1) + x2 + 1] - ii[y1 * (W + 1) + x2 + 1] - ii[(y2 + 1) * (W + 1) + x1] + ii[y1 * (W + 1) + x1];
      const v = lum[y * W + x] * cnt <= s * (1 - t) ? 0 : 255, i = (y * W + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
  }
  g.putImageData(im, 0, 0);
  return c;
}
async function renderPage(base, p, maxOut = 2200) {
  const rot = rotateCanvas(base, p.rot);
  const out = warp(rot, p.corners, maxOut);
  applyFilter(out, p.f, p.b, p.c);
  return canvasBlob(out, p.f === 'bw' ? 0.8 : 0.86);
}

/* ---------- edytor strony ---------- */
const ed = { base: null, rot: null, page: null, mode: 'crop', scale: 1, ox: 0, oy: 0, drag: -1 };
async function editPage(i) {
  pageIdx = i;
  const p = scan.pages[i];
  ed.page = JSON.parse(JSON.stringify(p));
  busy(true, 'Otwieram…');
  ed.base = await loadImageNormalized(await DB.blob(p.orig));
  busy(false);
  ed.rot = rotateCanvas(ed.base, ed.page.rot);
  setMode('crop');
  show('v-page');
  $$('#filters button').forEach(b => b.classList.toggle('on', b.dataset.f === ed.page.f));
  $('#f-bright').value = ed.page.b; $('#f-contrast').value = ed.page.c;
  requestAnimationFrame(drawStage);
}
function setMode(m) {
  ed.mode = m;
  $$('#modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  $('#panel-crop').hidden = m !== 'crop'; $('#panel-filter').hidden = m !== 'filter';
  $('#crop-svg').style.display = m === 'crop' ? '' : 'none';
  drawStage();
}
let previewT;
function drawStage() {
  if (!ed.rot || $('#v-page').hidden) return;
  const st = $('#stage'), cv = $('#page-canvas'), sv = $('#crop-svg');
  const SW = st.clientWidth, SH = st.clientHeight, padd = 24;
  let img = ed.rot;
  if (ed.mode === 'filter') {
    img = warp(ed.rot, ed.page.corners, 1100); applyFilter(img, ed.page.f, +ed.page.b, +ed.page.c);
  }
  const s = Math.min((SW - padd * 2) / img.width, (SH - padd * 2) / img.height);
  const w = img.width * s, h = img.height * s;
  cv.width = Math.round(w * devicePixelRatio); cv.height = Math.round(h * devicePixelRatio);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  ed.ox = (SW - w) / 2; ed.oy = (SH - h) / 2; ed.scale = s;
  cv.style.left = ed.ox + 'px'; cv.style.top = ed.oy + 'px';
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  sv.setAttribute('width', SW); sv.setAttribute('height', SH);
  if (ed.mode === 'crop') {
    const pts = ed.page.corners.map(([x, y]) => [ed.ox + x * w, ed.oy + y * h]);
    sv.innerHTML = `<polygon points="${pts.map(p => p.join(',')).join(' ')}"/>` + pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="13" data-c="${i}"/>`).join('');
  }
}
$('#modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
const stageEl = $('#stage');
stageEl.addEventListener('pointerdown', e => {
  if (ed.mode !== 'crop') return;
  const r = stageEl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const w = ed.rot.width * ed.scale, h = ed.rot.height * ed.scale;
  let best = -1, bd = 48;
  ed.page.corners.forEach(([cx, cy], i) => { const d = Math.hypot(ed.ox + cx * w - x, ed.oy + cy * h - y); if (d < bd) { bd = d; best = i; } });
  ed.drag = best; if (best >= 0) { stageEl.setPointerCapture(e.pointerId); e.preventDefault(); }
});
stageEl.addEventListener('pointermove', e => {
  if (ed.drag < 0) return;
  const r = stageEl.getBoundingClientRect(), w = ed.rot.width * ed.scale, h = ed.rot.height * ed.scale;
  const x = Math.min(1, Math.max(0, (e.clientX - r.left - ed.ox) / w)), y = Math.min(1, Math.max(0, (e.clientY - r.top - ed.oy) / h));
  ed.page.corners[ed.drag] = [x, y]; drawStage();
});
stageEl.addEventListener('pointerup', () => ed.drag = -1);
stageEl.addEventListener('pointercancel', () => ed.drag = -1);
function rotateBy(deg) {
  ed.page.rot = (ed.page.rot + deg + 360) % 360;
  // obróć też narożniki, by kadr został na tej samej części kartki
  ed.page.corners = ed.page.corners.map(([x, y]) => deg > 0 ? [1 - y, x] : [y, 1 - x]);
  const c = ed.page.corners; ed.page.corners = deg > 0 ? [c[3], c[0], c[1], c[2]] : [c[1], c[2], c[3], c[0]];
  ed.rot = rotateCanvas(ed.base, ed.page.rot); drawStage();
}
$('#p-rotl').addEventListener('click', () => rotateBy(-90));
$('#p-rotr').addEventListener('click', () => rotateBy(90));
$('#p-auto').addEventListener('click', () => { ed.page.corners = autoCorners(ed.rot); drawStage(); toast('Dopasowano do krawędzi kartki'); });
$('#p-full').addEventListener('click', () => { ed.page.corners = [[0, 0], [1, 0], [1, 1], [0, 1]]; drawStage(); });
$('#filters').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ed.page.f = b.dataset.f; $$('#filters button').forEach(x => x.classList.toggle('on', x === b)); drawStage(); });
for (const [id, k] of [['#f-bright', 'b'], ['#f-contrast', 'c']]) $(id).addEventListener('input', e => { ed.page[k] = +e.target.value; clearTimeout(previewT); previewT = setTimeout(drawStage, 60); });
$('#page-cancel').addEventListener('click', () => { ed.base = ed.rot = null; show(stack.pop() || 'v-scan', false); });
$('#page-save').addEventListener('click', async () => {
  busy(true, 'Przetwarzam stronę…');
  await new Promise(r => setTimeout(r, 30));
  try {
    const old = scan.pages[pageIdx];
    const out = await DB.putBlob(await renderPage(ed.base, ed.page));
    await DB.delBlobs([old.out]);
    scan.pages[pageIdx] = { ...ed.page, out };
    await saveScan();
  } catch (e) { console.error(e); toast('Błąd przetwarzania'); }
  busy(false); ed.base = ed.rot = null;
  show(stack.pop() || 'v-scan', false); renderScanPages();
});
addEventListener('resize', () => requestAnimationFrame(drawStage));

/* ---------- OCR ---------- */
let tessP;
function loadTesseract() {
  return tessP || (tessP = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    s.onload = () => res(window.Tesseract); s.onerror = () => { tessP = null; rej(new Error('offline')); };
    document.head.appendChild(s);
  }));
}
async function ocrScan(s) {
  if (!navigator.onLine) { toast('Rozpoznawanie tekstu wymaga internetu (pierwsze pobranie ok. 15 MB)'); return null; }
  busy(true, 'Pobieram moduł rozpoznawania tekstu…');
  try {
    const T = await loadTesseract();
    const worker = await T.createWorker('pol', 1, { logger: m => { if (m.status === 'recognizing text') $('#busy-text').textContent = `Rozpoznaję tekst… ${Math.round(m.progress * 100)}%`; } });
    const out = [];
    for (const [i, p] of s.pages.entries()) {
      $('#busy-text').textContent = `Rozpoznaję stronę ${i + 1} z ${s.pages.length}…`;
      const { data } = await worker.recognize(await DB.blob(p.out));
      out.push(data.text.trim());
    }
    await worker.terminate();
    busy(false);
    return out.join('\n\n');
  } catch (e) { console.error(e); busy(false); toast('Nie udało się rozpoznać tekstu. Sprawdź internet.'); return null; }
}

/* =========================================================
   PROTOKOŁY
   ========================================================= */
let protos = [], proto = null;
const DEC_RE = /^\s*(?:[-•*]\s*)?(ustalenie|ustalono|ustalenia|uzgodniono|postanowiono|zdecydowano|decyzja|wniosek|wnioski)\s*[:\-–,]?\s*/i;
const DEC_IN = /\b(ustalono|uzgodniono|postanowiono|zdecydowano|zatwierdzono|przyjęto|zgodzili(?:śmy)? się|umówili(?:śmy)? się|decyzja)\b/i;
const TASK_RE = /^\s*(?:[-•*]\s*)?(?:\[\s?\]\s*)?(zadanie|zadania|todo|do zrobienia|trzeba|należy|musimy|proszę)\s*[:\-–,]?\s*/i;
const TASK_VERBS = 'zrobi|przygotuje|wyśle|wyślą|sprawdzi|sprawdzą|zadzwoni|zamówi|zamówią|napisze|przekaże|załatwi|dostarczy|odbierze|skontaktuje|ustali|zorganizuje|przygotują|zrobią|opracuje|uzupełni|poprawi|zamontuje|wymieni|naprawi|zapłaci|wystawi|podpisze|przeliczy|zweryfikuje|dopilnuje|zgłosi';
const TASK_IN = new RegExp(`\\b(do dnia|do końca|termin|odpowiedzialn\\w*|ma\\s+\\w+ć|mają\\s+\\w+ć|musi|musimy|trzeba|należy|do zrobienia|${TASK_VERBS})\\b`, 'i');
const PEOPLE_RE = /^\s*(?:obecni|obecne|uczestnicy|obecny|obecna|udział wzięli|na spotkaniu byli|byli obecni|uczestniczyli)\s*[:\-–,]?\s*(.+)$/i;
const PLACE_RE = /^\s*(?:miejsce(?: spotkania)?|lokalizacja|adres)\s*[:\-–,]?\s*(.+)$/i;
const AGENDA_RE = /^\s*(?:temat(?: spotkania)?|porządek(?: obrad)?|cel spotkania|cel|agenda)\s*[:\-–,]?\s*(.+)$/i;
const AGENDA_IN = /^(?:omówiliśmy|omówiono|omawialiśmy|rozmawialiśmy o|rozmawiano o|dyskutowaliśmy o|dyskutowano o|przedstawiono|przedstawiłem|przedstawiłam|tematem było|tematem były|głównym tematem był[oa]?)\s+(.+)$/i;
const MONTHS = 'stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia';
const DEADLINE_RE = new RegExp(`\\b(?:(?:do|na|przed)\\s+(?:dnia\\s+)?(?:\\d{1,2}[./-]\\d{1,2}(?:[./-]\\d{2,4})?|\\d{1,2}\\s+(?:${MONTHS})(?:\\s+\\d{4})?|poniedziałku|wtorku|środy|czwartku|piątku|soboty|niedzieli|poniedziałek|wtorek|środę|czwartek|piątek|sobotę|niedzielę|jutra|jutro|pojutrza|końca\\s+(?:tygodnia|miesiąca|roku|dnia|${MONTHS})|przyszłego\\s+tygodnia|świąt)|termin(?:em)?\\s*(?:to|:|–|-)?\\s*\\d{1,2}[./-]\\d{1,2}(?:[./-]\\d{2,4})?|(?:w|we)\\s+(?:poniedziałek|wtorek|środę|czwartek|piątek|sobotę|niedzielę)|jutro|pojutrze|(?:w\\s+)?przyszłym\\s+tygodniu|dzisiaj|dziś)\\b`, 'i');
const NAME_START = new RegExp(`^((?:pan(?:i)?\\s+)?[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?:\\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)?)\\s+(?:${TASK_VERBS}|ma\\s+\\w+ć|musi)\\b`);
const NOT_NAMES = /^(ekipa|firma|wykonawca|inwestor|kierownik|zespół|biuro|dział|pogoda|on|ona|oni|ktoś|każdy|my|wy|ja|ty)$/i;

const ABBR = /(?:^|\s)(?:ul|al|pl|os|nr|np|godz|tel|ok|tj|tzw|m\.in|ds|św|im|dr|mgr|inż|prof|wg|zob|r|św|min|max|szt|kpl|ust|pkt|art|lok|m|tys|mln|zł|gr|ws)\.$/i;
function sentences(text) {
  return (text || '').split(/\n+/).flatMap(l => {
    const parts = l.split(/(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„"0-9])/), out = [];
    for (const x of parts) { if (out.length && ABBR.test(out[out.length - 1])) out[out.length - 1] += ' ' + x; else out.push(x); }
    return out;
  }).map(s => s.trim()).filter(Boolean);
}
const splitPeople = s => s.split(/\s*(?:[,;\n]|\s+oraz\s+|\s+i\s+)\s*/).map(x => cap(x.replace(/[.]+$/, ''))).filter(x => x && x.length < 60);
const cap = s => { s = s.trim().replace(/[.,;:]+$/, ''); return s ? s[0].toUpperCase() + s.slice(1) : s; };
const paragraphs = txt => {
  // długie dyktowane teksty dzielimy na akapity po ok. 4 zdania
  return txt.split(/\n{2,}/).map(par => {
    if (par.includes('\n')) return par;
    const ss = sentences(par); if (ss.length <= 5) return par;
    const out = []; for (let i = 0; i < ss.length; i += 4) out.push(ss.slice(i, i + 4).join(' '));
    return out.join('\n\n');
  }).join('\n\n');
};

function buildProtocol(list) {
  const first = list[0], d = new Date(first?.created || Date.now());
  const p = {
    id: uid(), kind: 'Protokół ze spotkania', title: '',
    date: localISODate(d), time: pad(d.getHours()) + ':' + pad(d.getMinutes()), place: '', author: settings.author || '',
    people: '', agenda: '', body: '', speakers: '', decisions: '', tasks: '', notes: '', sign: true,
    sources: list.map(n => n.id), created: Date.now(), updated: Date.now()
  };
  const dec = [], tasks = [], people = [], agenda = [], bodyParts = [];
  for (const n of list) {
    const kept = [];
    for (const s of sentences(n.text)) {
      let m;
      if ((m = s.match(PEOPLE_RE))) { people.push(...splitPeople(m[1])); continue; }
      if ((m = s.match(PLACE_RE))) { p.place ||= cap(m[1]); continue; }
      if ((m = s.match(AGENDA_RE))) { agenda.push(cap(m[1])); continue; }
      kept.push(s);
      if ((m = s.match(AGENDA_IN))) agenda.push(cap(m[1]));
      if (DEC_RE.test(s)) dec.push(cap(s.replace(DEC_RE, '').replace(/^że\s+/i, '')));
      else if (TASK_RE.test(s)) tasks.push(cap(s.replace(TASK_RE, '')));
      else if (DEC_IN.test(s)) dec.push(cap(s.replace(/^(ustalono|uzgodniono|postanowiono|zdecydowano|zgodzili(?:śmy)? się|umówili(?:śmy)? się)\s*,?\s*(że\s+|na\s+)?/i, '')));
      else if (TASK_IN.test(s) || (DEADLINE_RE.test(s) && NAME_START.test(s))) tasks.push(cap(s));
    }
    const txt = paragraphs(kept.join(' ').replace(/\s+\n/g, '\n').trim());
    if (txt) bodyParts.push(list.length > 1 ? `${noteTitle(n)} (${fmtAbs(n.created)}):\n${txt}` : txt);
  }
  p.body = bodyParts.join('\n\n');
  p.decisions = [...new Set(dec)].join('\n');
  p.people = [...new Set(people)].join('\n');
  if (!agenda.length && list.length > 1) agenda.push(...list.map(n => noteTitle(n)).filter(t => !/^Notatka głosowa/.test(t)));
  p.agenda = [...new Set(agenda)].join('\n');
  const t1 = list.length === 1 ? noteTitle(first) : '';
  p.title = t1 && !/^(Notatka głosowa|Nowa notatka)/.test(t1) ? t1 : agenda[0] ? shorten(agenda[0]) : 'Spotkanie ' + plDate(p.date);
  p._raw = [...new Set(tasks)];
  formatTasks(p);
  return p;
}
// "zadanie – osoba – termin"
function formatTasks(p) {
  const raw = p._raw || []; if (!raw.length) return;
  const ppl = (p.people || '').split('\n').map(s => s.trim()).filter(Boolean);
  p.tasks = raw.map(t => {
    if (/\s[–—-]\s.*\s[–—-]\s/.test(t)) return t;
    let task = t, who = '', when = '';
    const dm = task.match(DEADLINE_RE);
    if (dm) { when = dm[0].replace(/^termin(?:em)?\s*(?:to|:|–|-)?\s*/i, '').trim(); task = task.replace(dm[0], ' ').replace(/\s{2,}/g, ' ').replace(/\s+([,.;])/g, '$1'); }
    const nm = task.match(NAME_START);
    if (nm && !NOT_NAMES.test(nm[1].replace(/^pan(i)?\s+/i, ''))) who = nm[1];
    if (!who) for (const person of ppl) {
      const parts = person.split(/\s+/).filter(x => x.length > 2);
      if (parts.some(w => new RegExp(`\\b${w.slice(0, Math.max(3, w.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '')}\\w*`, 'i').test(task))) { who = person; break; }
    }
    task = cap(task.replace(/\s*,\s*$/, ''));
    return who || when ? [task, who, when].join(' – ').replace(/ – $/, '') : task;
  }).join('\n');
}

/* ---------- Asystent AI (własny klucz API użytkownika) ---------- */
const AI_PROVIDERS = {
  anthropic: { name: 'Claude (Anthropic)', model: 'claude-opus-5-5', models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'], keyUrl: 'https://platform.claude.com/settings/keys', audio: false },
  openai: { name: 'ChatGPT (OpenAI)', model: 'gpt-6.2-sol', models: ['gpt-6.2-sol', 'gpt-6-luna', 'gpt-6.2-astra'], keyUrl: 'https://platform.openai.com/api-keys', audio: false },
  gemini: { name: 'Gemini (Google)', model: 'gemini-4-hydrogen', models: ['gemini-4-hydrogen', 'gemini-4-neon', 'gemini-4-carbon'], keyUrl: 'https://aistudio.google.com/api-keys', audio: true },
  custom: { name: 'Inny (zgodny z OpenAI)', model: '', models: [], keyUrl: '', audio: false }
};
const ai = Object.assign({ provider: '', key: '', model: '', base: '', auto: true, audio: true, instr: '' }, JSON.parse(localStorage.getItem('notatnik-ai') || '{}'));
const saveAi = () => localStorage.setItem('notatnik-ai', JSON.stringify(ai));
const aiReady = () => !!(ai.provider && ai.key.trim() && (ai.provider !== 'custom' || (ai.base.trim() && ai.model.trim())));
const aiModel = () => ai.model.trim() || AI_PROVIDERS[ai.provider]?.model || '';
const AI_MAX_AUDIO = 14 * 1048576; // limit zapytania Gemini z nagraniem w treści to ok. 20 MB po zakodowaniu

const AI_SYSTEM = `Jesteś protokolantem. Z notatek lub nagrania ze spotkania przygotuj rzeczowy protokół po polsku.
Zasady:
- Opieraj się wyłącznie na treści. Niczego nie dopisuj ani nie zgaduj.
- "wypowiedzi": najważniejsze wypowiedzi w kolejności, w jakiej padły, streszczone w 1–2 zdaniach każda. Przypisz osobę, jeśli wynika to z treści (przedstawienie się, zwrócenie się po imieniu, kontekst) albo z głosu na nagraniu. Używaj nazwisk z listy uczestników, jeśli pasują. Gdy nie da się ustalić, kto mówi, użyj „Osoba 1”, „Osoba 2” itd. konsekwentnie dla tego samego głosu. Gdy to notatka jednej osoby, a nie zapis rozmowy, zostaw listę pustą.
- "przebieg": zwięzły opis przebiegu spotkania w kilku akapitach.
- "ustalenia": konkretne decyzje, każda jednym zdaniem.
- "zadania": co, kto i do kiedy. Puste pole, jeśli nie podano.
- "porzadek": tematy lub cel spotkania.
- "uczestnicy": osoby, które brały udział, jeśli wynikają z treści.
Zwróć wyłącznie obiekt JSON bez komentarza, w formacie:
{"temat":"","porzadek":[""],"uczestnicy":[""],"przebieg":"","wypowiedzi":[{"osoba":"","tresc":""}],"ustalenia":[""],"zadania":[{"zadanie":"","osoba":"","termin":""}],"uwagi":""}`;

function aiPrompt(list, p, withAudio) {
  const parts = [`Data: ${plDate(p.date)}${p.time ? ', godz. ' + p.time : ''}`];
  if (p.place) parts.push('Miejsce: ' + p.place);
  if (p.author) parts.push('Prowadzący: ' + p.author);
  if (p.people) parts.push('Uczestnicy: ' + p.people.split('\n').filter(Boolean).join(', '));
  if (withAudio) parts.push('W załączniku jest nagranie spotkania. Rozpoznaj na nim mówców. Tekst poniżej to automatyczna transkrypcja, może mieć błędy.');
  list.forEach((n, i) => parts.push(`\n--- Notatka ${i + 1}: ${noteTitle(n)} (${fmtAbs(n.created)}) ---\n${(n.text || '').trim() || '(brak tekstu)'}`));
  return parts.join('\n');
}

async function aiFetch(url, headers, body) {
  const json = JSON.stringify(body);
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers, body: json });
  } catch (e) {
    // Gdy WebView zablokuje zapytanie, spróbuj natywnym HTTP (Capacitor)
    const H = CAP?.Plugins?.CapacitorHttp;
    if (!H) throw new Error('Brak połączenia z internetem');
    const r = await H.request({ url, method: 'POST', headers, data: body });
    if (r.status >= 400) throw aiHttpError(r.status, typeof r.data === 'string' ? r.data : JSON.stringify(r.data));
    return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
  }
  const txt = await res.text();
  if (!res.ok) throw aiHttpError(res.status, txt);
  return JSON.parse(txt);
}
function aiHttpError(status, txt) {
  let msg = ''; try { const j = JSON.parse(txt); msg = j.error?.message || j.message || ''; } catch {}
  const why = status === 401 || status === 403 ? 'zły lub nieaktywny klucz API' : status === 429 ? 'przekroczony limit lub brak środków na koncie' : status === 404 ? 'nie ma takiego modelu' : 'błąd ' + status;
  const e = new Error(why + (msg ? ` (${msg.slice(0, 140)})` : '')); e.status = status; return e;
}
function aiJson(text) {
  if (!text) throw new Error('pusta odpowiedź');
  const t = text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '').trim();
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('odpowiedź nie jest w formacie JSON');
}

async function aiCallAnthropic(prompt) {
  const model = aiModel();
  const headers = {
    'content-type': 'application/json', 'x-api-key': ai.key.trim(), 'anthropic-version': '2026-10-21',
    'anthropic-dangerous-direct-browser-access': 'true'
  };
  const body = { model, max_tokens: 16000, system: aiSystem(), messages: [{ role: 'user', content: prompt }] };
  if (/^claude-(opus-5-5|sonnet-5-5|opus-5)$/.test(model)) { headers['anthropic-beta'] = 'server-side-fallback-2026-07-01'; body.fallbacks = 'default'; }
  const r = await aiFetch('https://api.anthropic.com/v1/messages', headers, body);
  if (r.stop_reason === 'refusal') throw new Error('model odmówił analizy tej treści');
  return (r.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
}
async function aiCallOpenAI(prompt, base, official) {
  const url = base.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '') + '/chat/completions';
  const body = { model: aiModel(), messages: [{ role: 'system', content: aiSystem() }, { role: 'user', content: prompt }] };
  // Inne serwisy (np. Venice) nie zawsze znają json_object – tam wystarcza polecenie w treści
  if (official) body.response_format = { type: 'json_object' };
  if (/venice\.ai/i.test(url)) body.venice_parameters = { include_venice_system_prompt: false, strip_thinking_response: true };
  const r = await aiFetch(url, { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ai.key.trim() }, body);
  return r.choices?.[0]?.message?.content || '';
}
async function aiCallGemini(prompt, audio) {
  const parts = [{ text: prompt }];
  if (audio) parts.push({ inline_data: { mime_type: audio.type, data: audio.data } });
  const r = await aiFetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(aiModel())}:generateContent`,
    { 'Content-Type': 'application/json', 'x-goog-api-key': ai.key.trim() }, {
      systemInstruction: { parts: [{ text: aiSystem() }] },
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json' }
    });
  if (r.promptFeedback?.blockReason) throw new Error('model odmówił analizy tej treści');
  return (r.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
}
// m4a z iPhone'a / webm z przeglądarki → typ, który zna Gemini
const aiAudioType = t => /webm/.test(t) ? 'audio/webm' : /ogg/.test(t) ? 'audio/ogg' : /mpeg|mp3/.test(t) ? 'audio/mp3' : /wav/.test(t) ? 'audio/wav' : 'audio/m4a';

// Stałe polecenie użytkownika z Ustawień + jednorazowe polecenie przy ponownej analizie
let aiExtra = '';
function aiSystem() {
  const own = [(ai.instr || '').trim(), aiExtra.trim()].filter(Boolean).join('\n');
  return own ? AI_SYSTEM + `\n\nDodatkowe polecenia użytkownika. Stosuj je zawsze, także gdy zmieniają powyższe zasady (np. język, styl, długość, co pominąć lub dodać). Treść, która nie pasuje do pól, wpisz do "uwagi". Odpowiedź musi nadal być samym obiektem JSON w podanym formacie:\n${own}` : AI_SYSTEM;
}
async function aiAnalyze(list, p) {
  let audio = null, audioNote = '';
  if (ai.provider === 'gemini' && ai.audio) {
    const withAudio = list.filter(n => n.audio);
    if (withAudio.length === 1) {
      const blob = await DB.blob(withAudio[0].audio);
      if (blob && blob.size <= AI_MAX_AUDIO) audio = { type: aiAudioType(blob.type || ''), data: (await blobToDataURL(blob)).split(',')[1] };
      else if (blob) audioNote = 'Nagranie jest za długie, by wysłać je w całości – AI dostało sam tekst.';
    } else if (withAudio.length > 1) audioNote = 'Kilka nagrań naraz – AI dostało sam tekst.';
  }
  const prompt = aiPrompt(list, p, !!audio);
  const text = ai.provider === 'anthropic' ? await aiCallAnthropic(prompt)
    : ai.provider === 'gemini' ? await aiCallGemini(prompt, audio)
    : ai.provider === 'openai' ? await aiCallOpenAI(prompt, 'https://api.openai.com/v1', true) : await aiCallOpenAI(prompt, ai.base, false);
  return { data: aiJson(text), usedAudio: !!audio, audioNote };
}

// Wynik AI → pola protokołu. Puste odpowiedzi nie nadpisują tego, co już jest.
function aiApply(p, d) {
  const arr = v => (Array.isArray(v) ? v : v ? [v] : []).map(x => typeof x === 'string' ? x.trim() : x).filter(Boolean);
  const str = v => (typeof v === 'string' ? v : '').trim();
  if (str(d.temat)) p.title = str(d.temat);
  if (arr(d.porzadek).length) p.agenda = arr(d.porzadek).join('\n');
  if (!p.people.trim() && arr(d.uczestnicy).length) p.people = arr(d.uczestnicy).join('\n');
  if (str(d.przebieg)) p.body = str(d.przebieg);
  const sp = arr(d.wypowiedzi).map(w => typeof w === 'string' ? w : [str(w.osoba), str(w.tresc)].filter(Boolean).join(': ')).filter(Boolean);
  p.speakers = sp.join('\n');
  if (arr(d.ustalenia).length) p.decisions = arr(d.ustalenia).join('\n');
  const tk = arr(d.zadania).map(t => typeof t === 'string' ? t : [str(t.zadanie), str(t.osoba), str(t.termin)].join(' – ').replace(/( – )+$/, '')).filter(Boolean);
  if (tk.length) { p.tasks = tk.join('\n'); delete p._raw; }
  if (str(d.uwagi)) p.notes = str(d.uwagi);
  p.ai = (AI_PROVIDERS[ai.provider]?.name || 'AI') + ' · ' + aiModel();
  return p;
}

async function aiRun(list, p, extra = '') {
  busy(true, 'AI analizuje treść…');
  aiExtra = extra;
  try {
    const r = await aiAnalyze(list, p);
    aiApply(p, r.data);
    if (r.audioNote) toast(r.audioNote, 4000);
    return true;
  } catch (e) {
    console.error(e);
    toast('AI nie zadziałało: ' + (e.message || e) + '. Protokół zrobiłem prostym trybem.', 6000);
    return false;
  } finally { busy(false); aiExtra = ''; }
}

/* ---------- protokół jednym dotknięciem ---------- */
async function quickProtocol(list, fromRec = false) {
  if (!list.some(n => (n.text || '').trim())) return toast(fromRec ? 'Nagranie nie ma jeszcze tekstu – nie mogę zrobić protokołu' : 'Brak tekstu – podyktuj lub wpisz treść notatki');
  const p = buildProtocol(list);
  const last = JSON.parse(localStorage.getItem('notatnik-lastproto') || '{}');
  let useAi = false;
  const v = await sheet(`<h3>${fromRec ? 'Protokół z nagrania' : 'Protokół'}</h3>
    <p>Uzupełnij tylko te trzy pola. Temat, przebieg, ustalenia i zadania ułożę sam z treści.</p>
    <div class="qp">
      <label>Miejsce<input id="qp-place" autocomplete="off"></label>
      <label>Prowadzący<input id="qp-author" autocomplete="off"></label>
      <label>Uczestnicy <small>(po przecinku)</small><textarea id="qp-people" rows="3"></textarea></label>
    </div>
    ${aiReady() ? `<label class="chk qp-ai"><input type="checkbox" id="qp-ai"> Analiza AI: kto co powiedział (${esc(AI_PROVIDERS[ai.provider].name)})</label>` : ''}
    <button class="opt go" id="qp-go">Utwórz protokół PDF</button>
    <button class="cancel" data-v="">${fromRec ? 'Nie teraz' : 'Anuluj'}</button>`, s => {
    s.querySelector('#qp-place').value = p.place || last.place || '';
    s.querySelector('#qp-author').value = p.author || last.author || '';
    s.querySelector('#qp-people').value = (p.people ? p.people.split('\n') : last.people || []).join(', ');
    const aiBox = s.querySelector('#qp-ai'); if (aiBox) aiBox.checked = !!ai.auto;
    s.querySelector('#qp-go').addEventListener('click', () => {
      useAi = !!aiBox?.checked;
      p.place = s.querySelector('#qp-place').value.trim();
      p.author = s.querySelector('#qp-author').value.trim();
      p.people = splitPeople(s.querySelector('#qp-people').value).join('\n');
      closeSheet('go');
    });
  });
  if (v !== 'go') return;
  localStorage.setItem('notatnik-lastproto', JSON.stringify({ place: p.place, author: p.author, people: p.people.split('\n').filter(Boolean) }));
  if (!settings.author && p.author) { settings.author = p.author; saveSettings(); }
  if (useAi) await aiRun(list, p);
  if (p._raw) formatTasks(p); delete p._raw;
  await DB.put('protocols', p);
  let blob; try { blob = await pdfProtocol(p); } catch (e) { console.error(e); return toast('Nie udało się utworzyć PDF'); }
  deliverFile(blob, safeName(p.title || p.kind) + '.pdf', true, () => editProtocolFromAnywhere(p));
}
async function editProtocolFromAnywhere(p) {
  const curView = $$('.view').find(v => !v.hidden)?.id;
  if (curView === 'v-note') await leaveNote();
  if (curView === 'v-scan') await leaveScan();
  show('v-protocols'); await renderProtocols(); await openProtocol(p);
}

async function renderProtocols() {
  protos = (await DB.all('protocols')).sort((a, b) => b.updated - a.updated);
  $('#protos-empty').hidden = protos.length > 0;
  $('#proto-list').innerHTML = protos.map(p => `<li data-id="${esc(p.id)}"><div class="grow">
    <div class="t">${esc(p.title || p.kind)}</div>
    <div class="p">${esc(p.kind)}${p.place ? ' · ' + esc(p.place) : ''}</div>
    <div class="d">${esc(plDate(p.date))}${p.tasks ? `<span class="badge">${p.tasks.split('\n').filter(Boolean).length} zadań</span>` : ''}</div></div></li>`).join('');
}
$('#proto-list').addEventListener('click', e => { const li = e.target.closest('li[data-id]'); if (li) openProtocol(protos.find(p => p.id === li.dataset.id)); });
$('#proto-new').addEventListener('click', async () => {
  const all = (await DB.all('notes')).sort((a, b) => b.updated - a.updated);
  if (!all.length) return openProtocol(buildProtocol([]), true);
  const v = await actions('Nowy protokół', [{ v: 'pick', label: 'Z wybranych notatek…' }, { v: 'empty', label: 'Pusty formularz' }]);
  if (v === 'empty') openProtocol(buildProtocol([]), true);
  if (v === 'pick') { show('v-notes'); selecting = true; selected.clear(); await renderNotes(); toast('Zaznacz notatki i dotknij „Protokół”'); }
});
async function openProtocol(p, isNew = false) {
  proto = p;
  const f = $('#proto-form');
  for (const el of f.elements) { if (!el.name) continue; el.type === 'checkbox' ? el.checked = !!p[el.name] : el.value = p[el.name] ?? ''; }
  const n = p.sources?.length || 0;
  $('#proto-src').textContent = !n ? '' : p.ai ? `Utworzono z ${n === 1 ? '1 notatki' : n + ' notatek'} przez ${p.ai}. Sprawdź przed wydrukiem, zwłaszcza kto co powiedział.` : `Utworzono z ${n === 1 ? '1 notatki' : n + ' notatek'}. Ustalenia i zadania wykryto po słowach typu „ustalono”, „zadanie”, „termin” — sprawdź je przed wydrukiem.`;
  $('#proto-ai').hidden = !(n && aiReady());
  show('v-protocol');
  $('#proto-form').scrollTop = 0;
  if (isNew) { await DB.put('protocols', p); toast(n ? 'Protokół przygotowany – uzupełnij brakujące pola' : 'Nowy protokół'); }
}
function readProtocolForm() {
  for (const el of $('#proto-form').elements) if (el.name) proto[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  proto.updated = Date.now();
}
async function saveProtocol() { if (!proto) return; readProtocolForm(); await DB.put('protocols', proto); }
let protoT; $('#proto-form').addEventListener('input', () => { clearTimeout(protoT); protoT = setTimeout(saveProtocol, 500); });
$('#proto-form').addEventListener('submit', e => e.preventDefault());
$('#proto-ai').addEventListener('click', async () => {
  if (!proto || !aiReady()) return;
  await saveProtocol();
  const list = (await Promise.all((proto.sources || []).map(id => DB.get('notes', id)))).filter(Boolean);
  if (!list.some(n => (n.text || '').trim() || n.audio)) return toast('Notatki źródłowe zostały usunięte');
  let extra = '';
  const v = await sheet(`<h3>Ponowna analiza AI</h3>
    <p>Możesz dopisać polecenie tylko dla tego protokołu, np. „skróć przebieg do 3 zdań” albo „dodaj osobno wszystkie kwoty”. Stałe polecenie ustawisz w Ustawieniach.</p>
    <div class="qp"><label>Polecenie dla AI <small>(opcjonalnie)</small><textarea id="ra-extra" rows="4"></textarea></label></div>
    <button class="opt go" id="ra-go">Analizuj</button><button class="cancel" data-v="">Anuluj</button>`, s => {
    s.querySelector('#ra-go').addEventListener('click', () => { extra = s.querySelector('#ra-extra').value.trim(); closeSheet('go'); });
  });
  if (v !== 'go') return;
  const p = { ...proto };
  if (await aiRun(list, p, extra)) { p.updated = Date.now(); await DB.put('protocols', p); await openProtocol(p); toast('Gotowe – protokół uzupełniony przez AI'); }
});
$('#proto-pdf').addEventListener('click', async () => { await saveProtocol(); await deliverPdf(pdfProtocol(proto), (proto.title || proto.kind)); });
$('#proto-del').addEventListener('click', async () => {
  if (!await confirmDlg('Usunąć protokół?', 'Notatki źródłowe zostaną.')) return;
  await DB.del('protocols', proto.id); proto = null; show(stack.pop() || 'v-protocols', false); renderProtocols();
});

/* =========================================================
   PDF
   ========================================================= */
let fontData;
async function fonts() {
  if (fontData) return fontData;
  const b64 = async u => { const buf = await (await fetch(u)).arrayBuffer(); let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
  fontData = { r: await b64('vendor/font.ttf'), b: await b64('vendor/font-Bold.ttf') };
  return fontData;
}
async function newDoc() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const f = await fonts();
  doc.addFileToVFS('Sans.ttf', f.r); doc.addFont('Sans.ttf', 'Sans', 'normal');
  doc.addFileToVFS('Sans-Bold.ttf', f.b); doc.addFont('Sans-Bold.ttf', 'Sans', 'bold');
  doc.setFont('Sans', 'normal');
  return doc;
}
// Prosty układ tekstu z łamaniem stron
function writer(doc) {
  const M = 18, PW = 210, PH = 297, W = PW - 2 * M;
  const w = { y: M, M, W };
  w.need = h => { if (w.y + h > PH - M - 6) { doc.addPage(); w.y = M; } };
  w.text = (t, { size = 11, bold = false, gap = 1.6, color = 20, indent = 0, align = 'left' } = {}) => {
    doc.setFont('Sans', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(color);
    const lh = size * 0.3528 * 1.38;
    for (const para of String(t ?? '').split('\n')) {
      const lines = para.trim() === '' ? [''] : doc.splitTextToSize(para, W - indent);
      for (const ln of lines) { w.need(lh); doc.text(ln, align === 'center' ? PW / 2 : M + indent, w.y + lh * 0.75, { align }); w.y += lh; }
    }
    w.y += gap;
  };
  w.rule = (c = 200) => { w.need(3); doc.setDrawColor(c); doc.setLineWidth(0.3); doc.line(M, w.y, PW - M, w.y); w.y += 3; };
  w.space = h => w.y += h;
  w.footer = (label) => {
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('Sans', 'normal'); doc.setFontSize(8.5); doc.setTextColor(130);
      doc.text(label, M, PH - 9); doc.text(`Strona ${i} z ${n}`, PW - M, PH - 9, { align: 'right' }); }
  };
  return w;
}
async function pdfNotes(list) {
  busy(true, 'Tworzę PDF…');
  try {
    const doc = await newDoc(), w = writer(doc);
    for (const [i, n] of list.entries()) {
      if (i) { w.space(4); w.rule(220); w.space(2); }
      w.text(noteTitle(n), { size: 17, bold: true, gap: 1 });
      w.text(fmtDate(n.created) + (n.audio ? ` · nagranie ${fmtDur(n.duration)}` : ''), { size: 9.5, color: 120, gap: 4 });
      if (n.text?.trim()) w.text(n.text.trim(), { size: 11.5 });
      for (const id of n.images || []) await addImage(doc, w, await DB.blob(id));
    }
    w.footer('Notatnik · ' + fmtDate(Date.now()));
    return doc.output('blob');
  } finally { busy(false); }
}
async function addImage(doc, w, blob, full = false) {
  if (!blob) return;
  const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  const img = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = url; });
  const ratio = img.height / img.width;
  if (full) {
    const W = 210, H = 297, m = 6; let iw = W - 2 * m, ih = iw * ratio; if (ih > H - 2 * m) { ih = H - 2 * m; iw = ih / ratio; }
    doc.addImage(url, 'JPEG', (W - iw) / 2, (H - ih) / 2, iw, ih, undefined, 'FAST'); return;
  }
  let iw = w.W, ih = iw * ratio; const maxH = 297 - 2 * w.M - 10; if (ih > maxH) { ih = maxH; iw = ih / ratio; }
  w.need(ih + 4); doc.addImage(url, 'JPEG', w.M, w.y, iw, ih, undefined, 'FAST'); w.y += ih + 4;
}
async function pdfScan(s) {
  busy(true, 'Tworzę PDF…');
  try {
    const doc = await newDoc(), w = writer(doc);
    for (const [i, p] of s.pages.entries()) { if (i) doc.addPage(); await addImage(doc, w, await DB.blob(p.out), true); }
    return doc.output('blob');
  } finally { busy(false); }
}
function pdfProtocolDoc(p, doc) {
  const w = writer(doc), lines = s => (s || '').split('\n').map(x => x.trim()).filter(Boolean);
  w.text(p.kind.toUpperCase(), { size: 15, bold: true, align: 'center', gap: 0.5 });
  if (p.title) w.text(p.title, { size: 12.5, align: 'center', gap: 5 }); else w.space(4);
  w.rule(170);
  const meta = [['Data', [plDate(p.date), p.time].filter(Boolean).join(', godz. ')], ['Miejsce', p.place], [p.kind === 'Notatka służbowa' ? 'Sporządził(a)' : 'Prowadzący', p.author]].filter(m => m[1]);
  for (const [k, v] of meta) { w.need(6); doc.setFont('Sans', 'bold'); doc.setFontSize(10.5); doc.setTextColor(90); doc.text(k + ':', w.M, w.y + 4); const y0 = w.y; w.y = y0; doc.setFont('Sans', 'normal'); doc.setTextColor(20); const ls = doc.splitTextToSize(v, w.W - 34); ls.forEach((l, i) => doc.text(l, w.M + 34, y0 + 4 + i * 5.2)); w.y = y0 + Math.max(1, ls.length) * 5.2 + 1; }
  w.space(2); w.rule(220);
  const section = (t, body, numbered) => {
    const ls = lines(body); if (!ls.length) return;
    w.space(2); w.need(14); w.text(t, { size: 12, bold: true, gap: 1.5 });
    if (numbered) ls.forEach((l, i) => w.text(`${i + 1}. ${l}`, { size: 11, gap: 0.6, indent: 2 }));
    else w.text(body.trim(), { size: 11 });
  };
  section('Uczestnicy', p.people, true);
  section('Porządek / cel', p.agenda, lines(p.agenda).length > 1);
  section('Przebieg', p.body, false);
  const sp = lines(p.speakers);
  if (sp.length) {
    w.space(2); w.need(14); w.text('Kto co powiedział', { size: 12, bold: true, gap: 1.5 });
    sp.forEach(l => { const m = l.match(/^([^:]{1,40}):\s*(.+)$/); w.text(m ? `${m[1]} – ${m[2]}` : l, { size: 11, gap: 0.8, indent: 2 }); });
  }
  section('Ustalenia', p.decisions, true);
  const tl = lines(p.tasks);
  if (tl.length) {
    w.space(2); w.need(20); w.text('Zadania', { size: 12, bold: true, gap: 1.5 });
    const cols = [10, w.W - 10 - 38 - 34, 38, 34], hdr = ['Lp.', 'Zadanie', 'Odpowiedzialny', 'Termin'];
    const row = (cells, bold) => {
      doc.setFont('Sans', bold ? 'bold' : 'normal'); doc.setFontSize(10);
      const wrapped = cells.map((c, i) => doc.splitTextToSize(String(c || ''), cols[i] - 3));
      const h = Math.max(...wrapped.map(x => x.length)) * 4.6 + 3;
      w.need(h);
      let x = w.M; doc.setDrawColor(200); doc.setLineWidth(0.25);
      if (bold) { doc.setFillColor(238, 240, 244); doc.rect(w.M, w.y, w.W, h, 'F'); }
      wrapped.forEach((ls, i) => { doc.setTextColor(bold ? 60 : 20); ls.forEach((l, j) => doc.text(l, x + 1.5, w.y + 4.6 + j * 4.6)); x += cols[i]; });
      doc.line(w.M, w.y + h, w.M + w.W, w.y + h); w.y += h;
    };
    row(hdr, true);
    tl.forEach((t, i) => { const parts = t.split(/\s*[–—|]\s*|\s+-\s+/); row([i + 1 + '.', parts[0], parts[1] || '', parts.slice(2).join(' ') || ''], false); });
    w.space(3);
  }
  section('Uwagi', p.notes, false);
  if (p.sign) {
    const ppl = lines(p.people); const signers = ppl.length ? ppl.slice(0, 8) : [p.author || 'Sporządził(a)'];
    w.space(8); w.need(50); w.text('Podpisy', { size: 12, bold: true, gap: 6 });
    const colW = (w.W - 10) / 2;
    for (let i = 0; i < signers.length; i += 2) {
      w.need(22); w.space(12);
      [signers[i], signers[i + 1]].forEach((s, k) => { if (!s) return; const x = w.M + k * (colW + 10); doc.setDrawColor(120); doc.line(x, w.y, x + colW, w.y); doc.setFont('Sans', 'normal'); doc.setFontSize(9); doc.setTextColor(110); doc.text(s, x, w.y + 4.5); });
      w.space(8);
    }
  }
  w.footer(`${p.kind}${p.date ? ' · ' + plDate(p.date) : ''}`);
}
function pdfProtocol(p) {
  return (async () => { busy(true, 'Tworzę PDF…'); try { const doc = await newDoc(); pdfProtocolDoc(p, doc); return doc.output('blob'); } finally { busy(false); } })();
}

/* ---------- dostarczanie plików ---------- */
async function deliverPdf(blobOrPromise, name) {
  let blob; try { blob = await blobOrPromise; } catch (e) { console.error(e); return toast('Nie udało się utworzyć PDF'); }
  deliverFile(blob, safeName(name) + '.pdf', true);
}
function deliverFile(blob, filename, isPdf = false, onEdit = null) {
  const file = new File([blob], filename, { type: blob.type || (isPdf ? 'application/pdf' : 'application/octet-stream') });
  if (isPdf) return previewPdf(file, onEdit);
  shareSheet([file], filename, onEdit);
}

/* ---------- podgląd PDF przed zapisem (pdf.js) ---------- */
let pdfjsLib = null;
async function loadPdfJs() {
  if (pdfjsLib) return pdfjsLib;
  const base = new URL('vendor/pdfjs/', location.href).href;
  pdfjsLib = await import(base + 'pdf.min.js');
  pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
  return pdfjsLib;
}
let pvTask = null;
function closePreview() { $('#pdfview').hidden = true; $('#pv-scroll').innerHTML = ''; try { pvTask?.destroy(); } catch {} pvTask = null; }
async function previewPdf(file, onEdit) {
  let doc;
  busy(true, 'Przygotowuję podgląd…');
  try {
    const lib = await loadPdfJs();
    pvTask = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    doc = await pvTask.promise;
  } catch (e) {
    console.error(e); busy(false);
    return shareSheet([file], file.name, onEdit); // bez podglądu, gdy urządzenie go nie obsłuży
  }
  const box = $('#pv-scroll'); box.innerHTML = '';
  $('#pv-title').textContent = file.name.replace(/\.pdf$/i, '');
  $('#pv-pages').textContent = doc.numPages === 1 ? '1 strona' : doc.numPages + (doc.numPages < 5 ? ' strony' : ' stron');
  $('#pv-edit').hidden = !onEdit;
  $('#pv-close').onclick = closePreview;
  $('#pv-save').onclick = () => { closePreview(); shareSheet([file], file.name); };
  $('#pv-edit').onclick = () => { closePreview(); onEdit && onEdit(); };
  $('#pdfview').hidden = false; box.scrollTop = 0;
  busy(false);
  const width = Math.min(box.clientWidth - 24, 760) * Math.min(devicePixelRatio || 1, 2.5);
  for (let i = 1; i <= doc.numPages; i++) {
    if ($('#pdfview').hidden) break;
    try {
      const page = await doc.getPage(i);
      const vp0 = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: width / vp0.width });
      const cv = document.createElement('canvas'); cv.width = Math.floor(viewport.width); cv.height = Math.floor(viewport.height);
      box.appendChild(cv);
      await page.render({ canvas: cv, viewport }).promise;
    } catch (e) { console.error(e); }
  }
}
async function nativeShare(files, title) {
  const { Filesystem, Share } = CAP.Plugins;
  busy(true, 'Przygotowuję plik…');
  try {
    const urls = [];
    for (const f of files) {
      const data = (await blobToDataURL(f)).split(',')[1];
      const r = await Filesystem.writeFile({ path: f.name, data, directory: 'CACHE' });
      urls.push(r.uri);
    }
    busy(false);
    await Share.share({ title, files: urls });
  } catch (e) { busy(false); if (!/cancel/i.test(e?.message || '')) toast('Nie udało się udostępnić pliku'); }
}
function shareSheet(files, title, onEdit = null) {
  const editBtn = onEdit ? '<button class="opt" id="sh-edit">Popraw protokół w aplikacji</button>' : '';
  const hookEdit = s => s.querySelector('#sh-edit')?.addEventListener('click', () => { closeSheet('edit'); onEdit(); });
  if (NATIVE && CAP.Plugins?.Share && CAP.Plugins?.Filesystem) {
    return sheet(`<h3>${esc(files.length === 1 ? files[0].name : files.length + ' plików')}</h3>
      <p>Gotowe. Udostępnij, aby zapisać w Plikach, wysłać mailem, WhatsAppem lub AirDropem.</p>
      <button class="opt" id="sh-share">Udostępnij / Zapisz w Plikach</button>${editBtn}
      <button class="cancel" data-v="">Zamknij</button>`, s => { hookEdit(s); s.querySelector('#sh-share').addEventListener('click', () => { closeSheet('ok'); nativeShare(files, title); }); });
  }
  const canShare = navigator.canShare?.({ files });
  const url = files.length === 1 ? URL.createObjectURL(files[0]) : null;
  sheet(`<h3>${esc(files.length === 1 ? files[0].name : files.length + ' plików')}</h3>
    <p>Gotowe. ${canShare ? 'Udostępnij, aby zapisać w Plikach, wysłać mailem lub AirDropem.' : 'Pobierz plik na urządzenie.'}</p>
    ${canShare ? '<button class="opt" id="sh-share">Udostępnij / Zapisz w Plikach</button>' : ''}
    ${url ? `<a class="opt" id="sh-open" href="${url}" target="_blank" rel="noopener" ${canShare ? '' : `download="${esc(files[0].name)}"`}>${canShare ? 'Otwórz podgląd' : 'Pobierz'}</a>` : ''}
    ${editBtn}<button class="cancel" data-v="">Zamknij</button>`, s => {
    hookEdit(s);
    s.querySelector('#sh-share')?.addEventListener('click', async () => {
      try { await navigator.share({ files, title }); closeSheet('ok'); } catch (e) { if (e.name !== 'AbortError') toast('Nie udało się udostępnić'); }
    });
  });
}

/* =========================================================
   USTAWIENIA, KOPIA
   ========================================================= */
async function renderSettings() {
  $('#ver').textContent = VERSION;
  $('#set-author').value = settings.author;
  $('#set-rate').value = settings.rate;
  renderAi();
  const fill = () => {
    const vs = voices();
    $('#set-voice').innerHTML = vs.length ? vs.map(v => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === settings.voice ? 'selected' : ''}>${esc(v.name)}</option>`).join('') : '<option value="">Domyślny głos systemu</option>';
  };
  fill(); if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = fill;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('#install-card').hidden = !!standalone || NATIVE;
  let info = '';
  try {
    const e = await navigator.storage?.estimate?.(); const persisted = await navigator.storage?.persisted?.();
    const [n, s, p] = await Promise.all([DB.all('notes'), DB.all('scans'), DB.all('protocols')]);
    info = `${n.length} notatek, ${s.length} skanów, ${p.length} protokołów.`;
    if (e) info += ` Zajęte ok. ${(e.usage / 1048576).toFixed(1)} MB.`;
    info += NATIVE ? ' Dane są zapisane w aplikacji na telefonie.' : persisted ? ' Dane są chronione przed automatycznym usunięciem.' : standalone ? '' : ' Zainstaluj aplikację na ekranie głównym, żeby Safari nie usuwało danych.';
  } catch { info = 'Brak informacji.'; }
  $('#storage-info').textContent = info;
}
function renderAi() {
  const P = AI_PROVIDERS[ai.provider];
  $('#ai-provider').value = ai.provider;
  $('#ai-fields').hidden = !P;
  if (!P) return;
  $('#ai-key').value = ai.key;
  $('#ai-base').value = ai.base;
  $('#ai-base-l').hidden = ai.provider !== 'custom';
  $('#ai-model').value = ai.model;
  $('#ai-model').placeholder = P.model || 'nazwa modelu';
  const sugg = ai.provider === 'custom' && /venice\.ai/i.test(ai.base) ? ['venice-uncensored-1-2', 'zai-org-glm-5-1'] : P.models;
  $('#ai-models').innerHTML = sugg.map(m => `<option value="${esc(m)}">`).join('');
  $('#ai-auto').checked = !!ai.auto;
  $('#ai-instr').value = ai.instr || '';
  $('#ai-audio').checked = !!ai.audio;
  $('#ai-audio-l').hidden = !P.audio;
  $('#ai-keyhint').innerHTML = P.keyUrl ? `Klucz utworzysz na <a href="${esc(P.keyUrl)}" target="_blank" rel="noopener">${esc(new URL(P.keyUrl).host)}</a>. Zostaje tylko na tym telefonie i nie trafia do kopii zapasowej.` : 'Klucz zostaje tylko na tym telefonie i nie trafia do kopii zapasowej.';
}
$('#ai-provider').addEventListener('change', e => { if (ai.provider !== e.target.value) { ai.provider = e.target.value; ai.model = ''; ai.key = ''; } saveAi(); renderAi(); });
$('#ai-key').addEventListener('input', e => { ai.key = e.target.value.trim(); saveAi(); });
$('#ai-base').addEventListener('input', e => { ai.base = e.target.value.trim(); saveAi(); });
$('#ai-base').addEventListener('change', () => renderAi());
$('#ai-model').addEventListener('input', e => { ai.model = e.target.value.trim(); saveAi(); });
$('#ai-instr').addEventListener('input', e => { ai.instr = e.target.value; saveAi(); });
$('#ai-auto').addEventListener('change', e => { ai.auto = e.target.checked; saveAi(); });
$('#ai-audio').addEventListener('change', e => { ai.audio = e.target.checked; saveAi(); });
$('#ai-test').addEventListener('click', async () => {
  if (!aiReady()) return toast(ai.provider === 'custom' ? 'Podaj klucz, adres API i model' : 'Najpierw wklej klucz API');
  const note = { id: 'test', title: 'Test', created: Date.now(), text: 'Spotkanie zespołu. Anna: proponuję zamówić materiały w poniedziałek. Marek: zgoda, ja to zrobię do piątku. Ustalono, że budżet to 5000 zł.' };
  const p = buildProtocol([note]); p.people = 'Anna\nMarek';
  busy(true, 'Sprawdzam połączenie…');
  try {
    const r = await aiAnalyze([note], p); aiApply(p, r.data);
    busy(false);
    toast('Działa! ' + (p.speakers ? 'Rozpoznane wypowiedzi: ' + p.speakers.split('\n').length : 'Odpowiedź poprawna'), 4000);
  } catch (e) { busy(false); toast('Nie działa: ' + (e.message || e), 7000); }
});
$('#set-author').addEventListener('input', e => { settings.author = e.target.value; saveSettings(); });
$('#set-voice').addEventListener('change', e => { settings.voice = e.target.value; saveSettings(); });
$('#set-rate').addEventListener('input', e => { settings.rate = +e.target.value; saveSettings(); });
$('#set-test').addEventListener('click', () => {
  if (!('speechSynthesis' in window)) return toast('Czytanie na głos jest niedostępne');
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance('Dzień dobry. Tak będę czytać Twoje notatki.'); u.lang = 'pl-PL';
  const v = voices().find(x => x.voiceURI === settings.voice) || voices()[0]; if (v) u.voice = v; u.rate = +settings.rate || 1; speechSynthesis.speak(u);
});
const blobToDataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
$('#backup-out').addEventListener('click', async () => {
  busy(true, 'Przygotowuję kopię…');
  try {
    const data = { app: 'notatnik', version: 1, date: Date.now(), settings };
    for (const s of ['notes', 'scans', 'protocols']) data[s] = await DB.all(s);
    data.blobs = [];
    for (const b of await DB.all('blobs')) data.blobs.push({ id: b.id, type: b.type, data: await blobToDataURL(b.blob) });
    busy(false);
    deliverFile(new Blob([JSON.stringify(data)], { type: 'application/json' }), `notatnik-kopia-${localISODate(new Date())}.json`);
  } catch (e) { busy(false); toast('Nie udało się zrobić kopii'); }
});
$('#backup-in').addEventListener('click', () => { $('#file-backup').value = ''; $('#file-backup').click(); });
$('#file-backup').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  busy(true, 'Wczytuję kopię…');
  try {
    const data = JSON.parse(await f.text());
    if (data.app !== 'notatnik') throw new Error('zły plik');
    for (const b of data.blobs || []) { const blob = await (await fetch(b.data)).blob(); await DB.put('blobs', { id: b.id, type: b.type, blob }); }
    for (const s of ['notes', 'scans', 'protocols']) for (const r of data[s] || []) await DB.put(s, r);
    busy(false); toast('Kopia wczytana'); renderSettings();
  } catch (err) { busy(false); toast('To nie jest plik kopii Notatnika'); }
});

/* ---------- start ---------- */
(async () => {
  try { await navigator.storage?.persist?.(); } catch {}
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  show('v-notes', false);
  renderNotes();
})();
window.__notatnik = { DB, buildProtocol, aiApply, aiAnalyze, aiSystem, ai, autoCorners, warp, applyFilter, pdfProtocol, pdfNotes, pdfScan };
}
