# CLAUDE.md: kontekst pracy nad WAkiem

Stan na 2.01.2027, wersja skryptów z gałęzi `wak-packs`. Ten plik jest dla każdego, kto przejmuje pracę (Claude albo człowiek). Po większej zmianie popraw rozdziały 1, 7 i 8.

WAk to nieoficjalna aplikacja na Androida (Kotlin + WebView), która otwiera WhatsApp Web i dokłada do niego skrypty JS: układ na telefon, motywy, powiadomienia, głosówki, notatki. Szczegóły techniczne kolejnych wersji są w `README.md`.

**Repo jest publiczne.** Nie wpisuj tu ani do kodu, testów i opisów commitów: treści rozmów, nazw kontaktów, numerów, raportów z telefonu ani sekretów.

## 1. Gdzie jesteśmy

| Co | Stan |
|---|---|
| Gałąź robocza | `feature/wak-hub-v1.1` (PR #1 do `main`, otwarty) |
| `main` | `d99dfd1`, stary kod, nie ruszać |
| APK | 1.3.9, `versionCode` 36, `applicationId` `com.wak.app`, minSdk 26, w Releases |
| Paczka skryptów | rewizja: patrz `pack.json`, 38 plików, `minApk` 25, gałąź `wak-packs` |
| Theme Studio | 4.6 |
| Kotlin | 1.3.9: rozmowa na całym ekranie (7.18) i odświeżanie skryptu powiadomień (7.17). Następny APK wydajemy dopiero na znak właściciela |
| iPhone | wersja próbna `ios-v0.2.0` w Releases, sprawdzona tylko w symulatorze |

## 2. Zasady właściciela

Obowiązują zawsze:

- Nie usuwaj działających funkcji podczas naprawiania innych.
- Nie zmieniaj klucza podpisywania ani identyfikatora aplikacji i nie usuwaj danych WebView przy aktualizacji. Nie ujawniaj sekretów.
- Aktualizacje mają instalować się na istniejącej aplikacji, bez ponownego parowania z WhatsAppem.
- Ruchome ikonki są celowe. Nie usuwaj ich i nie blokuj przesuwania. Wyjątek: pingwin nad listą czatów jest zwykłym przyciskiem.
- Szybkie odpowiedzi idą wyłącznie do zweryfikowanego identyfikatora czatu, nigdy po nazwie.
- Nie przepisuj całego silnika bez wykazania, że to konieczne.
- Przed zmianą przeanalizuj istniejący kod i możliwe konflikty.
- Nie zgaduj, że coś działa. Oddzielaj testy kodu od testów na telefonie.
- Zachowuj możliwość aktualizowania samych skryptów bez nowego APK. Zmiany w Kotlinie zbieraj i wydawaj razem, rzadko.
- Pracuj na gałęzi roboczej. **Nie scalaj z `main` bez zgody właściciela** i nie buduj APK z `main`, bo powstanie starsza wersja.
- Nie nadpisuj oryginalnych nagrań. Niczego prywatnego nie wysyłaj na zewnątrz bez zgody.
- Dodatki mają być dyskretne i nie zasłaniać czatu.
- Tłumacz po polsku, konkretnie, krok po kroku, i pisz na bieżąco, co robisz. Zauważony po drodze błąd można naprawić bez pytania.

Czego w WAku nie robimy:

- obchodzenia wiadomości jednorazowych i ukrytych kodów (przycisk tylko otwiera zwykłego WhatsAppa),
- masowego ani automatycznego wysyłania,
- powiadomień na iPhone'a przez serwer zalogowany na czyjeś konto,
- obchodzenia zabezpieczeń strony (CSP).

## 3. Układ repozytorium

- `plugins/`: skrypty i ich spis `List.json`. Kolejność w spisie to kolejność wczytywania.
- `app/src/main/java/com/wak/app/`: aplikacja. Główne pliki: `MainActivity`, `WakHubDialog` (Hub), `PluginPack` (pobieranie i sprawdzanie paczki), `WakNotifications`, `KeepAliveService`, `BackgroundMessagingSession`, `Speech*` (mowa na tekst w telefonie).
- `scripts/`: testy `test-*.mjs`, `validate-plugins.mjs`, `phone-test.sh` (emulatory), podpisywanie.
- `docs/release-notes.md`: opis wydania APK. `docs/ios-notes.md`: opis wersji na iPhone'a.
- `ios/`: aplikacja na iPhone'a. `WebController.swift` (strona i skrypty), `Packs.swift` (podpisane aktualizacje), `js/shim.js` (most `window.WAk`), `js/hub.js` (Hub). `desktop/altus`: skrypt dla programu Altus na komputerze.

Najważniejsze skrypty:

| Plik | Za co odpowiada |
|---|---|
| `mobile-view-v68.js` | Układ na telefon, przełączanie lista/czat, klawiatura, czujnik zacięcia, bezpiecznik kursora, trzymanie końca rozmowy (`__wakStayAtEnd`) |
| `media-emoji-fix.js` | Panel emotek i naklejek, wybór plików |
| `enter-newline-fix.js` | Enter, kasowanie emotek, ochrona pola pisania |
| `video-send-fix.js` | Ekran wysyłania zdjęć i filmów |
| `msg-actions.js` | Przesunięcie, przytrzymanie, odpowiadanie z cytatem |
| `theme-studio.js` | Edytor wyglądu i „Kopiuj raport z całego WAka” |
| `wak-notifications-v3.js` | Powiadomienia. Uruchamia je aplikacja, nie spis dodatków |

## 4. Praca, testy i wydawanie

Testy (Node i Chromium, ewentualnie `CHROMIUM_BIN`; bez instalowania paczek npm). Brave bez okna się zawiesza. Helium (`/opt/helium/chrome`) działa, ale nie kończy `test-theme-studio.mjs`, który przechodzi na GitHubie:

```bash
ok=0; bad=0
for f in scripts/test-*.mjs scripts/validate-plugins.mjs; do
  if node "$f" >/tmp/o.txt 2>&1; then ok=$((ok+1)); else bad=$((bad+1)); echo "FAIL $f"; tail -15 /tmp/o.txt; fi
done; echo "ok=$ok bad=$bad"   # ostatnio ok=41 bad=0, bez test-theme-studio
```

- Nowy test dopisz też do `.github/workflows/build.yml`. Nową próbę na emulatorze dopisz do listy w `scripts/phone-test.sh`, inaczej się nie uruchomi.
- Test naprawy ma **oblać starą wersję** skryptu i przejść nową. Kilka testów przyjmuje starą wersję przez zmienną, np. `END_PLUGIN`, `PICKER_PLUGINS`.
- Przy zmianie dodatku opcjonalnego podnieś `version` i napisz `changes` w `List.json`. Skrypty podstawowe nie mają wersji i aktualizują się razem.
- Wersja Theme Studio jest w dwóch miejscach: `List.json` i napis „edytor X.Y” w `theme-studio.js`.

Wydanie samych skryptów (zwykła droga):

```bash
git push origin HEAD:feature/wak-hub-v1.1
gh workflow run build.yml -R koszTV/WAk --ref feature/wak-hub-v1.1 -f publish_pack=true
```

Po wydaniu sprawdź: w dzienniku jest „Script pack signed”, `pack.json` na gałęzi `wak-packs` wskazuje właściwą rewizję, sumy SHA-256 wszystkich plików się zgadzają, a `main` się nie zmienił. Zmiana samej dokumentacji nie wymaga wydania paczki.

Wydanie APK (tylko po zmianach w Kotlinie):

1. Podnieś `versionCode` i `versionName` w `app/build.gradle.kts` i popraw `docs/release-notes.md`.
2. Uruchom emulatory: `-f phone_test=true`, opcjonalnie `-f phone_only="nazwaTestu"`.
3. Uruchom wydanie: `-f publish_release=true`. Wydanej wersji nie podmieniamy.
4. Wydaj ponownie paczkę skryptów. Jeśli skrypty wymagają nowego APK, podnieś `minApk` w `scripts/sign-pack.sh`.

iPhone (`-f ios=true`, opcjonalnie `-f ios_try=login|update|why`): buduje na Macu, sprawdza w symulatorze i zostawia `WAk-iOS.ipa` w Artifacts. Wystawienie w Releases to osobno `-f ios_release=true`; przedtem podnieś `MARKETING_VERSION` w `ios/project.yml` i popraw `docs/ios-notes.md`.

- iPhone bierze te same podpisane paczki z `wak-packs` co Android, więc wydanie skryptów trafia na oba. Pomija pliki z `Packs.androidOnly`.
- `Packs.level` to wersja Androida, której mostowi odpowiada `shim.js`. Gdy podnosisz `minApk`, uzupełnij most i podnieś tę liczbę, inaczej iPhone odmówi paczki.
- Skrypty i dane dodatków są podawane stronie od nowa przed każdym jej wczytaniem (`renewScripts`). Bez tego strona po przeładowaniu dostaje notatki i przełączniki z chwili uruchomienia aplikacji.

## 5. Co wiemy o stronie na telefonie

Telefon testowy: Samsung, WebView Chrome/161, ekran 384×750 px CSS, klawiatura Samsunga.

- Wiersze wiadomości **nie mają** klas `message-in`/`message-out`, a `data-id` nie zaczyna się od `true_`/`false_`. Nie opieraj na tym rozpoznawania.
- Pole pisania to Lexical, a emotki w nim to obrazki. Klawiatura wysyła klawisz 229 albo prawdziwy Backspace. Kasowanie emotek działa sposobem „zaznaczenie”.
- WhatsApp sam oddaje kursor do pola pisania. **Żaden skrypt nie może z tym walczyć** przez `blur()`/`focus()`. Taka walka założyła 113 000 zegarów i zatrzymała całą stronę.
- Nie przeszukuj całej strony przy każdej zmianie. Najwyżej co 120–150 ms i tylko wtedy, gdy coś się zmieniło.
- W Chromium bez okna `requestAnimationFrame`, `ResizeObserver` i zdarzenie `scroll` bywają zawodne. Atrapy w testach wysyłają zdarzenia same.

## 6. Diagnozowanie

Właściciel przysyła film z ekranu i raport: Theme Studio → na dole każdej zakładki → „Kopiuj raport z całego WAka”. Raport ma części: TELEFON, DODATKI, PANEL EMOTEK I NAKLEJEK, POŁĄCZENIA, MIKROFON I KAMERA, ZACIĘCIA, PISANIE, BŁĘDY SKRYPTÓW, WYGLĄD. Zawiera budowę strony i liczby, bez treści wiadomości.

Najpierw znajdź przyczynę w filmie i raporcie, potem odtwórz ją w atrapie i dopiero wtedy poprawiaj. Zgadywanie kilka razy wydłużyło naprawy.

`scripts/phone-log.sh` pokazuje na żywo (przez `adb`) rodzaj i ważność powiadomień WAka, dzwonek, stan ekranu i błędy aplikacji, bez nazw i treści. Konsola strony nie trafia do logów Androida, widać ją tylko w małej konsoli.

Po wydaniu paczki telefon może jeszcze do 5 minut widzieć starą listę (pamięć podręczna GitHuba).

## 7. Aktualne błędy

### 7.1 Emotki po 12 w rzędzie i za małe (naprawione, potwierdzone na telefonie 29.12.2026)

Panel emotek dostaje w WhatsAppie stałą szerokość z komputera (`WAWebDropdown.react` → `EMOJI_PICKER_WIDTH`, 573 px), a `WAWebEmojiPanelGridMetrics.getNumColumns(573)` daje zawsze 12. Dlatego podawanie innej szerokości nic nie zmieniało.

- `xpFitColumns` w `media-emoji-fix.js` podmienia `getNumColumns`, żeby nie dała więcej kolumn, niż mieści ekran (8 przy 384 px). Moduł jest gotowy około 2 s po starcie strony.
- Gdy strona zmieni nazwę modułu, wraca stare obejście: zmniejszona siatka i `data-wak-xp-big`. W raporcie znika wtedy napis „kolumny z ekranu”.
- Test: `scripts/test-panel.mjs`, układ `metrics` (stara wersja przez `PANEL_PLUGINS`).

### 7.2 Rozmowa uciekała w górę (naprawione, potwierdzone na telefonie 29.12.2026)

Pomiar z telefonu: przy otwarciu do końca było 0 px, a 0,8 s później doszły starsze wiadomości i zrobiło się 2696 px. Stuknięcie w czat na liście liczyło się przez 1,2 s jako przewijanie rozmowy, więc `__wakStayAtEnd` odpuszczał koniec.

- Za ruch użytkownika liczą się tylko dotknięcia w `#main`, a nowa rozmowa zaczyna bez nich.
- Poprawiane są też odjazdy poniżej 60 px, ale nie miejsce, które użytkownik sam wybrał (`rest`).
- Nadal nie rusza widoku przy nieprzeczytanych i odpuszcza po 10 poprawkach w 4 s. Test: `scripts/test-chat-end.mjs`.

- Przejście do starszej wiadomości (galeria, wyszukiwarka) z końca czatu było cofane. `watchJumps` w `mobile-view-v68.js` opakowuje `WAWebCmd.Cmd.openChatAt` i odpuszcza koniec na 5 s (potwierdzone na telefonie 30.12.2026).

W razie problemów sprawdź też inne miejsca, które przewijają czat: `scrollChatIfNearBottom` (mobile-view) oraz `keepBottom` i `keepPlace` (theme-studio).

### 7.3 Czatu z naklejkami na końcu nie dało się przewinąć w górę (naprawione w edytorze 4.2, potwierdzone na telefonie 29.12.2026)

Naklejka nie ma dymka, więc zostaje w Theme Studio na liście `pending` i co klatkę przewijania rusza `catchUp` → `keepBottom`. Ten widział odstęp poniżej 40 px i cofał ruch palca, choć nic nie urosło. Błąd był od wersji 3.3.

- `keepBottom` wyrównuje teraz tylko o tyle, o ile rozmowa urosła. Test: `scripts/test-sticker-scroll.mjs` (stara wersja przez `THEME_PLUGIN`).
- Po każdej zmianie w trzymaniu końca sprawdź na telefonie także przewijanie w górę, i to w czacie z naklejkami.

### 7.4 Lupa zamykała panel emotek (naprawione, potwierdzone na telefonie 30.12.2026)

Klawiatura zmienia wysokość strony, a WhatsApp zamyka wtedy okienka z ustawieniem `dismissOnWindowResize` (`WAWebUim`) i oddaje kursor do pola pisania. Jego odbiorca `resize` zgłasza się przed skryptami WAka, więc `stopImmediatePropagation` go nie zatrzymuje.

- `keepPanelOnResize` w `media-emoji-fix.js` wyłącza to ustawienie tylko temu panelowi, a kursor idzie prosto do wyszukiwarki. Gdy strona zmieni budowę, wraca stara droga przez ukryte pole.
- Test: `scripts/test-panel.mjs`, układ `metrics`, część z `KEYBOARD`.

### 7.5 Odrzuć, Odbierz i Rozłącz nie działały (naprawione, potwierdzone na telefonie 30.12.2026)

Okno rozmowy WhatsAppa da się przeciągać. Po naciśnięciu przycisku palcem `mouseup` trafia w inny element (`div`), więc przeglądarka nie wysyła `click` do przycisku. Myszą na komputerze tego nie widać.

- `call-buttons.js`: gdy po prawdziwym dotknięciu przycisku w `[data-wak-call-root]` kliknięcie nie dojdzie w 160 ms, dodatek dosyła je raz. Sam z siebie niczego nie naciska. Test: `scripts/test-call-window.mjs` (stara wersja przez `CALL_PLUGIN`).
- Dźwięk rozmowy idzie głośniczkiem przy uchu. Przełącznik na głośnik jest od 1.3.6.

### 7.6 Wydane w APK 1.3.6 (odbieranie, odrzucanie, głośnik i kamera w rozmowie potwierdzone na telefonie 30.12.2026)

- Hub: `RunningPage` pamięta, z czym strona naprawdę ruszyła, więc „Zastosuj zmiany” zostaje po „Pozostań na tej stronie”. Próba na emulatorze: `storeOfAddons`.
- Odmowy mikrofonu i kamery zapisuje `CaptureLog` (część MIKROFON I KAMERA w raporcie). Odmowy widziane przez stronę zapisuje `call-camera.js` i działają już teraz, bez nowego APK.

- „Odbierz” i „Odrzuć” w powiadomieniu o rozmowie. `watchCalls` w `wak-notifications-v3.js` zgłasza dzwoniącą rozmowę po jej identyfikatorze, a `call` naciska przycisk WhatsAppa tylko w tej rozmowie. Aplikacja włącza to, zamieniając `const nativeCalls = false;` na `true`, więc starszy APK działa po staremu. „Odbierz” wymaga jednorazowego klucza (`offerAnswer`/`takeAnswer`), bo `MainActivity` mogą otworzyć inne aplikacje. Próba na emulatorze: `buttonsOfACall`.
- Przełącznik głośnika: `CallSpeaker` (Kotlin), przycisk `#wak-call-speaker` w `call-buttons.js`. Próba: `speakerInACall`, ale emulator ma tylko głośnik, bez słuchawki przy uchu.
- Niesprawdzone na telefonie: odbieranie przy zgaszonym ekranie, przy blokadzie WAka i po zamknięciu okna (strona ładuje się wtedy od nowa), oraz czy o jednej rozmowie nie ma dwóch powiadomień.

### 7.8 Spinacz nie otwierał menu przy otwartej klawiaturze (naprawione, potwierdzone na telefonie 30.12.2026)

Dwie przyczyny, obie zmierzone na telefonie. WhatsApp zamyka to menu, gdy zmienia się wysokość strony (jak w 7.4, ale w `WAWebUim` zgłasza je jako **pusty element**), oraz przy każdym przewinięciu poza nim, a schowana klawiatura przesuwa rozmowę.

- `keepAttachOnResize` w `mobile-view-v68.js` wyłącza `dismissOnWindowResize` w `queueMicrotask` po tym, jak menu dostaje kursor. Zegar (`setTimeout`) przegrywał z klawiaturą.
- Przewinięcie rozmowy do 600 ms po zmianie wysokości nie dociera do strony, gdy menu spinacza jest otwarte.
- To samo dotyczy menu ⋮ w nagłówku czatu (potwierdzone na telefonie 30.12.2026).
- Test: `scripts/test-attach-keyboard.mjs` (stara wersja przez `MOBILE_PLUGIN`).

### 7.9 Zgniecione kółka wyboru w oknach (naprawione, potwierdzone na telefonie 30.12.2026)

`min-width:0` dla wszystkich `div` w oknach robiło z kółek kreski 4×22 px. Działa reguła z `modal-fix.js` (ten dodatek usuwa style okien innych skryptów, więc poprawka w samym mobile-view nic nie dała). Wyjątek obejmuje też kropkę w środku kółka. Test: `scripts/test-dialog-choices.mjs` (stara wersja przez `MODAL_PLUGIN`).

### 7.10 Wstecz przy otwartym menu ⋮ zamykał też czat (naprawione, potwierdzone na telefonie 30.12.2026)

Escape wysłany na `document` zamyka w WhatsAppie i menu, i czat. Trzeba go wysłać w pozycję menu: `pressEscape` (`window.__wakEscape`) w `mobile-view-v68.js`. Sprawdzone na telefonie skryptem próbnym. Test: `scripts/test-attach-keyboard.mjs` (`MENU_PLUGIN`, `MOBILE_PLUGIN`).

### 7.11 Pierwsza opcja z menu wiadomości po starcie: „Nie udało się otworzyć opcji” (naprawione, potwierdzone na telefonie 30.12.2026)

Po starcie strony menu WhatsAppa jest już w kodzie strony, ale przez 300–400 ms ma rozmiar 0. WAk czekał 220 ms i otwierał je drugi raz, co zamykało pierwsze. `menuOnItsWay` w `msg-actions.js` każe poczekać (najwyżej 1,3 s). Test: `scripts/test-slow-menu.mjs` (stara wersja przez `MSG_PLUGIN`).

### 7.12 Zaznaczanie wiadomości (naprawione, potwierdzone na telefonie 30.12.2026)

- Kwadraciki były ucięte z lewej, bo `syncSelectionGutters` w `modal-fix.js` szukał klas `message-in`/`message-out`, których telefon nie ma. Teraz wystarcza `data-id`. Test: `scripts/test-mobile-ui.mjs`.
- Przy usuwaniu WhatsApp sam przesuwa wiersz o 40 px, więc wiersz dostaje `data-wak-mod-selrow="2"` i zwęża się z prawej (potwierdzone na telefonie 30.12.2026).
- Wstecz zamykał czat zamiast zaznaczania. Teraz naciska „Anuluj wybór”. Test: `scripts/test-dialog-choices.mjs`.

### 7.13 Zużycie baterii (poprawione, zmierzone na telefonie 30.12.2026)

Suma `top` dla aplikacji i strony, w procentach jednego rdzenia:

| Stan | Przed | Po |
|---|---|---|
| Otwarty czat z ruchomą tapetą, 30 s bez dotyku | 117 | 21 |
| Otwarty czat, tapeta się rusza | 117 | 125 (bez poprawy) |
| Strona uznana za niewidoczną | 23 | 7 |

- Prawie cały koszt czatu to rysowanie tapety. `live-wallpaper.js` zatrzymuje ją łagodnie po 30 s bez dotyku (`IDLE`), a dotknięcie, pisanie i głosówka ją wznawiają. Próba na emulatorze dłuższa niż 30 s musi sama wysyłać dotknięcia (`liveWallpaperMoves`).
- Zegary pilnujące wyglądu zaczynają się od sprawdzenia `document.hidden`. Nowy taki zegar też musi. Zegarów powiadomień, rozmów, Anti-Delete, cofania wysłania i czujnika zacięcia nie usypiaj.
- Tło mierzone było przez `__wakPageHidden(true)` przy włączonym ekranie. Przy zgaszonym ekranie przed zmianą było 31, po zmianie jeszcze niezmierzone.
- Testy: `scripts/test-hidden-timers.mjs` (`PLUGINS_DIR`), `scripts/test-live-wallpaper.mjs` (`LIVE_PLUGIN`). Kopia sprzed zmiany: znacznik `backup-2026-12-30` (tylko lokalnie).

### 7.14 Nowe dodatki z 30.12.2026

Naklejki, galeria, ikonki i oszczędzanie baterii są opcjonalne: na telefonie trzeba je zainstalować w Hubie. Test każdego to `scripts/test-<nazwa>.mjs`, wspólna strona testowa to `scripts/page-test.mjs`.

- `sticker-bar.js`: ulubione naklejki WhatsAppa (`WAWebFavoriteStickerCollection`), nie własny zapis. Pole pisania na telefonie ma 191 px, więc napis skraca się do „Wiadomość”. `downloadMedia()` naklejki kończy się przed odszyfrowaniem (`DECRYPTING`), więc trzeba czekać na `InMemoryMediaBlobCache.has(filehash)`. Niektóre odszyfrowują się bardzo długo: naklejka pojawia się dopiero z obrazkiem i zawsze na końcu rzędu, inaczej rząd przesuwa się pod palcem i wysyła się nie ta (zdarzyło się na telefonie; wersja 1.3 sprawdzona tam 30.12.2026).
- `chat-gallery.js`: galeria z menu ⋮ rozmowy. Głosówek WhatsApp nie zbiera osobno, dlatego przegląda je przez `msgFindByDirection`, bez dokładania do otwartej rozmowy.
- `tidy-icons.js`: przesuwa tylko obraz (`translate`), nie zapisane miejsce. Po dotknięciu ikonka wysuwa się spod palca, więc na chwilę dostaje większe pole dotyku.
- `battery-saver.js`: klasa `wak-saver` na `<html>` i zdarzenie `wak-saver`. Czytają je tapeta, płynne przejścia i Theme Studio. Pomiar w czacie z palcem na ekranie: 186 → 74.
- Pozycje w menu WhatsAppa mają w tekście ukryty podpis ikonki („ic-searchSzukaj”). Czytaj `aria-label`, a nie `textContent`.
- `data-id` wiadomości na telefonie to sam koniec klucza. `Msg.get(data-id)` nic nie zwraca; szukaj w `Chat.getActive().msgs` po `id.id`.
- Własną pozycję w menu po przytrzymaniu dodaje się przez `window.__wakMsgTools`.
- Kategorie w Hubie: `PackPlugin.category` (pole `category` w `List.json`, a dla starszych dodatków spis w `PluginPack.kt`, żeby samo dopisanie pola nie wyglądało jak aktualizacja). Próba: `storeOfAddons`. Potwierdzone na telefonie w 1.3.7 (30.12.2026).

### 7.15 Zdjęcia i filmy z galerii Androida (wydane w APK 1.3.8, wybór dwóch zdjęć potwierdzony na telefonie 30.12.2026)

- `MediaPick.kt`: gdy strona prosi tylko o zdjęcia lub filmy, otwiera się systemowa galeria (`PickVisualMedia`), bez uprawnień do pamięci. „Dokument” i reszta zostają przy oknie plików.
- Przełącznik „Zdjęcia z galerii” w Hubie (`ScriptStore.galleryPicker`) przywraca stare okno. Android nie cofa APK do starszej wersji bez utraty danych, dlatego większą zmianę w aplikacji dobrze jest dać z przełącznikiem.
- Próba: `galleryForPictures`. Kopia sprzed zmiany: znacznik `backup-1.3.7` (tylko lokalnie).

### 7.16 „Odrzuć” nie zamykało ekranu wysyłania zdjęć (naprawione 30.12.2026)

Nowe okienka WhatsAppa to `role="alertdialog"` w `[data-wds-dialog-overlay]`, a nie `role="dialog"`. `unblockHitTarget` w `video-send-fix.js` brał okienko za przeszkodę nad krzyżykiem i dawał mu `pointer-events:none`, więc dotyk trafiał w zdjęcie, a WhatsApp liczył to jak „Anuluj”. Szukając okienek w skryptach, uwzględniaj oba rodzaje. Test: `scripts/test-discard-media.mjs` (stara wersja przez `VIDEO_PLUGIN`, `MOBILE_PLUGIN`). „Odrzuć” potwierdzone na telefonie 30.12.2026.

Te okienka słuchają Escape tylko z `keyCode` 27. Escape bez kodu omija pytanie i zamyka czat, dlatego `pressEscape` w `mobile-view-v68.js` dodaje kod przy `alertdialog`, a Wstecz zamyka najpierw pytanie (potwierdzone na telefonie 30.12.2026).

### 7.17 Powiadomienia bez zdjęcia, powtórki i pasek „Nie otrzymujesz powiadomień?” (naprawione 2.01.2027; zniknięcie paska potwierdzone na telefonie, zdjęcia i powtórki jeszcze nie)

- „Zdjęcie” i „Film” bez emotki i bez przycisków pochodzą z odczytu listy czatów (`source: "dom"`), która zna tylko nazwę. `settledByStore` w `wak-notifications-v3.js` pyta najpierw dane WhatsAppa: znane, przeczytane, wyciszone i stare wiadomości milczą, a nieogłoszona dostaje powiadomienie ze swojej rozmowy. Nazwa nigdy nie staje się adresem odpowiedzi.
- Nieudane pobranie zdjęcia profilowego blokowało kolejne na 12 godzin. Teraz jest powtarzane po 20 s, 2 min i przy następnej wiadomości.
- Pasek WhatsAppa pojawia się po 7 dniach bez kliknięcia w jego powiadomienie. `putQuestionAside` odkłada go tak samo jak krzyżyk.
- Do 1.3.8 skrypt powiadomień wczytywał się tylko przy starcie aplikacji, więc po „Zastosuj zmiany” działał stary. Od 1.3.9 robi to `renewNotificationScript`.
- Test: `scripts/test-notifications.mjs` (stara wersja przez `NOTIFY_PLUGIN`).

### 7.18 Rozmowa na całym ekranie (APK 1.3.9, sprawdzona na emulatorach 14–16, prawdziwa rozmowa jeszcze nie)

- `IncomingCallActivity.kt`, otwierany przez `setFullScreenIntent` i `CallStyle`. Android otwiera go sam tylko przy zgaszonym lub zablokowanym ekranie; w użyciu pokazuje baner, a dotknięcie banera otwiera ekran. „Odbierz” nadal przechodzi przez blokadę WAka i jednorazowy klucz.
- Przełącznik „Rozmowa na cały ekran” (`ScriptStore.callScreen`) przywraca zwykłe powiadomienie. Próby: `callOnTheWholeScreen`, `buttonsOfACall` (stary wygląd). Kopia sprzed zmiany: znacznik `backup-1.3.8` (tylko lokalnie).
- Zwykły WhatsApp dzwoni równolegle i może zasłonić ekran WAka.

### 7.19 Strona `/login/` z zakazem mikrofonu i kamery (zmierzone 2.01.2027)

- WhatsApp odsyła część nowych gości z `/` na `/login/`, a ta odpowiedź ma `Permissions-Policy: camera=(), microphone=()`. Każda próba kończy się wtedy `NotAllowedError`, choć Android dał zgodę; w konsoli widać „Permissions policy violation”. Decyduje ciasteczko `wa_ul` (`httponly`, 3 miesiące), więc wynik się nie zmienia.
- To przyczyna odmów w próbie `cameraInACall`. Nie wiadomo, czy dotyczy zalogowanego telefonu.
- **Ponowne wczytywanie strony ze skryptu nie pomaga** i psuło inne próby na Androidzie 16 (wycofane). Próba na emulatorze zaczyna jako nowy gość. W aplikacji nie kasuj ciasteczek WhatsAppa bez sprawdzenia, co robią z logowaniem.

### 7.20 Wolne pierwsze wejście do czatu (częściowo poprawione, zmierzone na telefonie 2.01.2027)

- Pomiar z nagrania własnego czatu: pierwsze wejście ok. 0,9 s (kółko do 0,7 s, potem skok układu), następne ok. 0,45 s, z czego 0,3 s mija od dotknięcia do ruchu. Oszczędzanie energii w telefonie nie zmienia odczucia właściciela.
- WhatsApp wczytuje rozmowę z wyprzedzeniem po najechaniu myszką (`WAWebPreloadChatMessagesJob`), czego na telefonie nie ma. `chat-preload.js` robi to sam dla 14 najnowszych rozmów i widocznych wierszy. Nie otwiera czatów i nie oznacza ich jako przeczytane.
- Po zmianie (jeden pomiar): bez kółka, cała rozmowa na ekranie po ok. 0,6 s zamiast 0,85 s. Następne wejścia bez zmian, ok. 0,43 s.
- Rozkład czasu od dotknięcia (Long Animation Frames, własny skrypt na telefonie): WhatsApp buduje rozmowę 120–230 ms, przejście rusza po 160–330 ms, ekran gotowy po 280–440 ms. Z tego po stronie WAka usunięto dwa koszty: każda ramka wiadomości mierzyła się między malowaniami (18 × 2 ms, `drawAll` w `theme-studio.js`), a ekran był układany raz na próżno przed ruchem (`openTappedChat`). Test: `scripts/test-chat-open.mjs` (`THEME_PLUGIN`, `MOBILE_PLUGIN`). Po instalacji na telefonie (12 wejść z nagrania): ruch zwykle po 0,30–0,53 s, cała rozmowa po ok. 0,5 s, czyli **bez zauważalnej poprawy** względem wcześniejszych 0,28–0,43 s i 0,45–0,6 s. Zysk ginie w wahaniach pracy WhatsAppa.
- Przy pomiarze dopisuj najpierw kod, potem nazwę własnego skryptu, bo klawiatura przesuwa okno. Strona przeładowuje się dopiero po „Opuść tę stronę”.
- Zostało: praca samego WhatsAppa oraz skok wielkości zdjęć ok. 0,85–0,93 s przy pierwszym wejściu (przyczyna nieznana). Czatów innych osób nie mierzono.
- Test: `scripts/test-chat-preload.mjs`.

### 7.21 Poprawki po audycie 1.3.9 (2.01.2027)

- **Cytowanie** (skrypt): strona może odpowiedzieć na starszy wybór po nowszym. `keepLastQuote` w `msg-actions.js` prosi wtedy jeszcze raz o ostatni, a przy odpowiadaniu przez menu drugi wybór czeka zamiast przepaść. Test: `scripts/test-reply.mjs`, układy `race` (stara wersja przez `MSG_PLUGIN`, `ALL=1 ONLY=race`).
- **Mikrofon i kamera** (`CaptureQueue.kt`, w kodzie, czeka na następny APK): prośby strony idą po kolei i każda dostaje odpowiedź. Pusta odpowiedź Androida nie jest zgodą: liczy się stan uprawnień, a pytanie wraca najwyżej dwa razy. Test: `CaptureQueueTest`.
- **Most `window.WAk`** (`PageBridge.kt`, czeka na następny APK): `addJavascriptInterface` daje obiekt każdej ramce i każdej stronie. Prawdziwy obiekt (`WAkNative`) wymaga teraz klucza, który dostaje tylko główna ramka `https://web.whatsapp.com`. Nowa metoda mostu **musi** mieć `key` jako pierwszy parametr i sprawdzić `known(key)`. Skrypty wołają `WAk.toast("x")` jak dawniej. Próba: `bridgeOnlyForWhatsApp`.
- **Pamięć dodatków** (`PluginStorage`, czeka na następny APK): wspólny limit 150 MB. Plik, który maleje, da się zapisać zawsze.

### 7.22 Prawdziwa rozmowa na telefonie (sprawdzone 2.01.2027, APK 1.3.9)

- Odebranie w WAku, 6 przełączeń głośnika co ok. 4 s, 5 szybkich stuknięć i „Rozłącz” działają. Dźwięk zmieniał się za każdym razem, rozmowa się nie zerwała.
- Zwykły WhatsApp jest o ok. 0,9 s szybszy. Przy zgaszonym ekranie to on zajmuje cały ekran, a WAk pokazuje nad nim baner „Dzwoni” z przyciskami. Przy włączonym ekranie jego baner zasłania okno rozmowy WAka: trzeba go odsunąć w górę.
- O jednej rozmowie przychodziły dwa powiadomienia, bo WhatsApp pisze teraz „Przychodząca rozmowa głosowa”, a WAk znał tylko „połączenie”. Naprawione w `fallback` w `wak-notifications-v3.js`, na telefonie jeszcze niesprawdzone. Test: `scripts/test-notifications.mjs`.
- `uiautomator` nie odczytuje okna trwającej rozmowy (coś się w nim ciągle rusza). Używaj zrzutu ekranu.

### 7.7 Do obserwowania

- Czy głośnik nie zrywa rozmowy. Trzy razy strona zakończyła ją 1–2 s po włączeniu głośnika, bez „Rozłącz”; przyczyna nieudowodniona. Pomiar: `getCommunicationDevice` tuż po przełączeniu czeka na Androida i zatrzymywał stronę na 0,7–1,6 s. `call-buttons.js` nie pyta teraz przez 2,5 s po przełączeniu i łączy szybkie stuknięcia. Zostało ok. 0,65 s przy wyłączaniu, w `CallSpeaker.quiet()`. Poprawka jest w APK 1.3.7, ale niesprawdzona w prawdziwej rozmowie: `CallSpeaker` przełącza we własnym wątku, a stronie odpowiada od razu. Próba: `speakerInACall`.
- Przycisk głośnika stoi w rzędzie okna rozmowy, między mikrofonem a „Rozłącz”. Gdy się nie mieści, jest osobno, ale nigdy na innym przycisku. Test: `scripts/test-call-window.mjs`, układy `controls` i `crowded`.
- Przy połączonym zegarku WebView wybiera do rozmowy zegarek. Zapis dźwięku: `adb shell dumpsys audio`.
- Odmowa mikrofonu i kamery zdarzyła się raz także na emulatorze (Android 15, `cameraInACall`), a potem 60 na 60 prób przeszło. `phone-test.sh` wypisuje teraz przy takim błędzie dziennik systemu.

- Mikrofon albo kamera czasem odmawiają zaraz po ponownym otwarciu WAka. Przyczyna nieznana, czekamy na raport. Trop niesprawdzony: przerwane pytanie Androida wraca puste i `mediaPermissionLauncher` traktuje je jak zgodę (w zapisie „pytanie-przerwane”).
- Karta w ostatnich aplikacjach jest szara zamiast granatowej, gdy inna aplikacja otworzy się wprost nad WAkiem. To celowe: nie ma czasu zasłonić czatu, więc zdjęcie jest zabronione.

### Naprawione i potwierdzone na telefonie

- Pisanie i wysyłanie zaraz po wysłaniu filmu. Przyczyną był `onReturnFromFilePicker`.
- Zacięcie strony po „Wyślij”: na ostatnim filmie nie wróciło.
- Kasowanie emotek i naklejki po 5 w rzędzie.
- Odpowiadanie przesunięciem: klawiatura spokojna, nowy cytat zastępuje stary, ✕ zostawia klawiaturę.
- Koniec rozmowy po wysłaniu i przy otwartej klawiaturze, przewijanie w górę także z naklejkami.
- Karta w ostatnich aplikacjach nie pokazuje czatu.
- Dotknięcie nieodebranego połączenia otwiera tylko menu.

## 8. Zadania

**Teraz**

1. Wyjaśnić, czy głośnik zrywa rozmowę (7.7).

**Do sprawdzenia na telefonie**

- rozmowa na całym ekranie (7.18) i zdjęcia w powiadomieniach (7.17),
- powiadomienia od firm,
- wersja na prawdziwym iPhonie.

**Pomysły na następny APK (zaproponowane, niezatwierdzone)**

- „Przypomnij mi o tej wiadomości”,
- ukryte czaty,
- na iPhonie przełącznik powiadomień działających dzięki cichemu dźwiękowi w tle.

**Tylko za zgodą właściciela**

- scalenie PR #1 z `main`,
- usunięcie zbędnej gałęzi `tmp-csp-check`.
