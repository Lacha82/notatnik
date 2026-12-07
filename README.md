# Notatnik

Notatnik na iPhone'a: notatki pisane, dyktowane i nagrywane, odtwarzanie i czytanie na głos, skaner dokumentów z prostowaniem i filtrami, eksport do PDF oraz protokoły tworzone z wybranych notatek. Wszystkie dane zostają na telefonie.

## Skąd wziąć plik IPA

Każda zmiana na gałęzi `main` uruchamia budowanie na GitHub Actions (macOS). Gotowy plik **Notatnik.ipa** jest w zakładce **Releases** tego repozytorium. Plik nie jest podpisany, podpisuje go Sideloadly.

## Instalacja na iPhonie przez Sideloadly (Windows)

1. Zainstaluj **iTunes** i **iCloud** w wersji ze strony Apple (nie z Microsoft Store), potem **Sideloadly** ze strony sideloadly.io.
2. Podłącz iPhone'a kablem i na telefonie dotknij **Ufaj temu komputerowi**.
3. Na iPhonie włącz **Tryb dewelopera**: Ustawienia → Prywatność i ochrona → Tryb dewelopera → włącz i uruchom ponownie telefon.
4. W Sideloadly przeciągnij plik `Notatnik.ipa`, wpisz swoje **Apple ID** i kliknij **Start**. Przy pierwszym razie Apple może poprosić o kod weryfikacyjny.
5. Na iPhonie: Ustawienia → Ogólne → VPN i zarządzanie urządzeniem → wybierz swoje Apple ID → **Ufaj**.
6. Otwórz Notatnik i zezwól na mikrofon, rozpoznawanie mowy i aparat.

Przy darmowym Apple ID podpis wygasa po **7 dniach**. Wtedy aplikacja przestaje się otwierać, ale dane zostają. Wystarczy ponownie zainstalować ją Sideloadly (w ustawieniach Sideloadly można włączyć automatyczne odświeżanie przez Wi-Fi, gdy komputer jest włączony).

## Kopia zapasowa

Ustawienia → Kopia zapasowa → **Zrób kopię** zapisuje wszystko do jednego pliku (np. w iCloud Drive). Zrób kopię przed usunięciem aplikacji.

## Budowa projektu

- `www/` – aplikacja (HTML, CSS, JS, jsPDF, czcionka z polskimi znakami)
- `ios/` – natywny projekt Capacitor 8 (Swift Package Manager)
- wtyczki: rozpoznawanie mowy iOS, udostępnianie plików, system plików
