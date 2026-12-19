# WAk (baza v1.0)

Lekkie okno **WhatsApp Web** na Androida (Kotlin + WebView) z wbudowanym **Menedżerem skryptów** do odpalania własnych skryptów JS/CSS oraz udostępniania całych paczek skryptów innym osobom.

## Co ma baza v1.0
- Udaje desktopowego Chrome'a (`web.whatsapp.com`), każdy użytkownik paruje własne konto (8-znakowym kodem lub QR).
- Wbudowany `WA Mobile View` (`app/src/main/assets/wa_mobile_view.js`) przerabiający układ na pionowy ekran telefonu + obsługa gestu/przycisku Wstecz.
- Pływający przycisk pingwina (można go przesuwać palcem) otwierający natywny **Menedżer skryptów**.
- **Kopiuj / Importuj paczkę (JSON):** jednym kliknięciem kopiujesz wszystkie swoje skrypty i wysyłasz znajomym, a oni wgrywają cały zestaw jednym tapnięciem.
- Obsługa wybierania plików z telefonu (tapety, audio `.mp3`, wysyłanie zdjęć) oraz mikrofonu do głosówek.
- Mostek `window.WAk` (`openManager()`, `reload()`, `toast(msg)`, `notify(title, body)`).

## Budowanie APK na GitHubie
1. Wrzuć zawartość tego folderu do repozytorium na GitHubie (pamiętaj o ukrytym folderze `.github/workflows/build.yml`).
2. Wejdź w zakładkę **Actions → Build WAk APK → Run workflow**.
3. Po ~2 minutach wejdź w zakończony build i pobierz paczkę **WAk-apk** (w środku jest `WAk-v1.0.apk`).
