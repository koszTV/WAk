# WAk — WhatsApp Web Wrapper for Android with Script Manager
WAk is a lightweight Android wrapper for WhatsApp Web built with Kotlin and WebView. It includes a native WAk Hub and Script Manager that lets you run your own JavaScript/CSS snippets, toggle built-in plugins, and share entire script packs with other users via JSON.


**Disclaimer**

*WAk is an unofficial project and is not affiliated with WhatsApp or Meta.
Using custom scripts or modified clients may violate WhatsApp’s Terms of Service. Use at your own risk.*

# Features

- Desktop Chrome user-agent – loads web.whatsapp.com as a desktop browser so you can pair your account with a QR code or an 8-digit code.

- WA Mobile View – a built-in script that adapts WhatsApp Web to a portrait phone screen, including back-gesture support.

- Floating penguin button – a draggable, position-saving FAB opening WAk Hub. Optional floating shortcuts can remain visible or be hidden.

- Script Manager – create, edit, enable/disable, and delete your own JS/CSS scripts.

- Import / Export script packs – export all scripts as JSON and share them; others can import the whole pack with one tap.

- File & media support – pick files from the phone (wallpapers, .mp3, images) and use the microphone for voice notes.

- Download support – download images, videos, and PDFs through WhatsApp Web.

- Share intent support – receive shared text or files from other apps.

- Biometric lock – optional fingerprint, face, or PIN lock with a re-lock timeout.

- Keep-alive foreground service – helps maintain the connection for notifications.

- Plugin system – loads one local pack in List.json order, works offline and can restore the APK-bundled pack.

- JavaScript bridge – exposes window.WAk for scripts to interact with the native app.

## Stable Android APK signing (one-time setup)

Legacy GitHub debug builds may have different ephemeral signatures. Android cannot install a differently signed APK over an existing app. An existing APK contains the public certificate, not the private signing key. If the original private key cannot be recovered, the first consistently signed build requires a one-time migration: back up user scripts and other settings where possible, then uninstall the old APK only after the new signed artifact is ready. This will normally require pairing WhatsApp again.

On Linux, with Java `keytool` and Python 3 available, run the reviewed script locally:

```bash
bash scripts/setup-signing.sh
```

This creates (or reuses) a PKCS#12 key and its private bundle under `${XDG_DATA_HOME:-$HOME/.local/share}/wak-signing`. Keep a secure offline backup of the entire directory; the private bundle contains the password and key. Never send or commit it. The script refuses incomplete existing copies.

If GitHub CLI is installed and authenticated as the repository owner, run:

```bash
bash scripts/setup-signing.sh --upload
```

The script pins the public certificate fingerprint in repository Actions variable `WAK_SIGNING_CERT_SHA256`, uploads the private JSON as encrypted Actions secret `WAK_SIGNING_BUNDLE`, and dispatches the build on `feature/wak-hub-v1.1`. It never overwrites an existing secret or conflicting fingerprint. If using the GitHub UI instead, add the public value from `certificate.sha256` under Settings → Secrets and variables → Actions → Variables, and copy the complete contents of `bundle.json` into a new repository secret named `WAK_SIGNING_BUNDLE`. Then run the "Build WAk APK" workflow on the feature branch from Actions. Do not copy secret values into issues, chats, logs or Git commits.

Pull requests build and test without signing credentials or installable artifacts. Only explicit trusted branch builds and pushes on main/master sign using the private bundle, and the delivery script verifies the finished APK's certificate against the pinned fingerprint. If credentials are missing or the certificate is inconsistent, delivery fails instead of producing an incompatible APK. Future APKs must keep the same applicationId and signing certificate and use a non-decreasing versionCode; increment it for each new release.

## WAk 1.1.5 — experimental call compatibility

1.1.5 adds an opt-in, origin-scoped, memory-only microphone state observer to experimental mode. It records only allowlisted permission states, audio-capture success/error classes, and local audio-track enabled/muted/ended flags. No device identifiers, names, chat contents, audio samples, recordings, network requests or automatic unmuting. After reproducing the issue, open Call Diagnostics and copy the report. The displayed APK version now comes from Android package metadata.

1.1.4 fixes a false failure during allowlist verification: Chromium canonicalizes the trusted HTTPS origin to include port 443. Only the exact origin with its implicit or explicit default port is accepted; unexpected or broader rules still trigger rollback.

Uses stable AndroidX WebKit 1.18.0. In **WAk Call Diagnostics**, **Włącz tryb zgodności połączeń** is available only when the installed Android WebView supports the official cross-origin isolation allowlist and profile APIs. It requires separate, informed opt-in: the API relaxes renderer process isolation for the exact trusted origin `https://web.whatsapp.com`. It cannot enable the shared-memory APIs unless the website itself sends the required Document-Isolation-Policy response header; it does not rewrite HTTP headers, fake browser APIs, or force disabled call controls.

The test recreates the Activity (same WebView data/profile and WhatsApp pairing). In the temporary experimental session, all bundled and custom plugin scripts are skipped, the native JavaScript bridge is absent, external navigation and mixed content are blocked, and file/content access is disabled. User settings are not edited. Exit with **Wyłącz tryb zgodności połączeń** or restart WAk; the allowlist is cleared and normal mode restored, with fail-closed handling if a supported provider cannot clear it. No change to Android package ID or signing key. The diagnostic report additionally checks actual shared memory allocation/atomic operations and shared WebAssembly memory, without exposing media or chat data.

Test on a real phone: open a one-to-one chat, opt in via the diagnostics screen, open the same chat after reload, and check the call controls. If they remain disabled, the experimental mode is not a proven fix; turn it off and report the new diagnostics. Do not leave the reduced-isolation mode enabled unnecessarily.

## WAk 1.1.2 — Call Diagnostics

Open a one-to-one chat, then tap the penguin → **WAk Call Diagnostics**. The report checks actual WebView provider/version, advertised Chrome identity, WebRTC (local offer only; no ICE or network call), codecs and recognized native call controls. **Test mikrofonu** and **Test kamery** require explicit confirmation; they stop the returned tracks immediately and make no recording. The report uses fixed fields and statuses, not chat text, device IDs, labels, raw exceptions, SDP or contact details. It stays local until you copy it.

To compare, copy the normal report, choose **Porównaj bez skryptów**, then open the same chat and repeat. This reload temporarily skips the entire plugin pack and user scripts, retaining the native shell, login, browser identity and settings. The desktop layout is expected. Choose **Przywróć zwykły tryb** to reload with your previous settings (also resets when the activity is recreated). This is a diagnostic comparison, not a call fix. A local offer does not prove that WhatsApp calling works.

## WAk 1.1.1 — mobile UI fixes

- Selection mode reserves a left gutter for native message checkboxes, without changing ordinary chats or poll options.
- Bottom navigation reflects explicit native tab selection when available and uses the requested tab when WhatsApp exposes no selection state.
- Dialog content scrolls separately from the native action buttons. The two essential actions remain in the dialog footer.
- Call transport, camera, microphone and desktop browser identity are unchanged by this UI update.

## Plugin updates and recovery (WAk 1.1)

1. Tap the penguin → **Sprawdź aktualizację**.
2. WAk downloads the entire candidate from one Git commit and verifies every file against that commit's Git blob hashes.
3. Review the changes, tap **Zainstaluj**, and the pack is saved atomically before WAk reloads. A failed download does not replace the active pack.
4. **Przywróć wersję z APK** returns to the packaged scripts without deleting chats or custom scripts. **Tryb awaryjny** temporarily skips optional plugins and custom scripts.

Editing JavaScript in the repository still doesn't require an APK rebuild once WAk 1.1 is installed; check for an update in Hub. A native-code change still requires an APK rebuild. CI validates every listed script, the Anti-Clutter fixture and the mobile UI layout fixture in headless Chromium before building.

The updater checks file consistency and the cached SHA-256 fingerprint, not independent publisher signatures: anyone who controls the repository can publish a candidate. Only approve trusted changes. Protect the GitHub account and review updates.

# How to install

- Signed installable builds are available under Actions → successful trusted build → Artifacts → WAk-apk. Pull-request runs are validation only.
- Stable builds are avaliable in Releases tab


## WAk 1.1.6 — native notifications

Notification delivery uses a bundled document-start bridge scoped to the exact WhatsApp Web origin (main frame only), a listener for incoming message-store events, a browser notification fallback, and a multi-row unread observer. The legacy remote Notify Bridge is skipped when the native bridge is available, even with an older downloaded plugin pack. Notifications use Android MessagingStyle, a small locally decoded avatar when available (initials otherwise), grouping per verified chat ID, and private lock-screen visibility. No new backend, cloud relay, or external access to message content.

Direct reply is offered only for verified conversation IDs with an available send function, requires Android device authentication when locked, and uses an explicit non-exported receiver with one-use session tokens. The live page verifies the exact chat again before handing a user-entered reply to WhatsApp. It never uses a name to send, automatically retries, marks messages read, or claims server delivery. If the page reloads, the action expires; reopen WAk to reply. Tapping the notification opens WAk and attempts exact-ID navigation only when the matching row is present.

The Hub now includes **Powiadomienia**, with a local five-second lock-screen test and links to Android notification/battery settings. A local test checks the Android notification channel independently of WhatsApp connectivity. Actual background delivery depends on the still-running WebView and network access. The existing keep-alive service cannot guarantee delivery during Doze, process termination or force-stop; no extra wakelocks or battery exemption are requested. Experimental call compatibility and clean comparison modes do not run the rich notification script. APK version and signing identity remain compatible with existing installs.

## WAk 1.1.7 — microphone and notification delivery

Experimental call mode now includes a narrowly scoped microphone status adapter: only on the exact WhatsApp Web main-frame origin, only after the user enables the experiment and Android RECORD_AUDIO is already granted. A real, successful audio capture is required before WebView's otherwise nonpersistent `prompt` status can be presented as the effective site grant. Evidence is valid while a real unmuted track is live, or briefly (15 seconds) after a successful probe; errors, a hidden page and denied states invalidate it. Other permissions, actual permission requests, capture constraints and mute controls remain unchanged. No recording or automatic capture. This is a compatibility experiment, not a confirmed end-to-end voice fix.

The normal-mode notification listener now also resolves individually exported WhatsApp message/chat collections, reconciles changed unread counters with exact incoming message keys even without DOM, and recovers after a missed document-start initialization. The page-side browser notification API is a fallback. Background scans run immediately on stop and every 10 seconds while Android permits the live WebView to execute. The notification panel shows listener status and detected-event count. Real avatar/direct reply still depend on verified chat metadata; no name-based sends. Samsung battery settings may need unrestricted operation; the app must remain in recents. This is not a push backend and cannot receive after force-stop or process termination. The experimental call and clean comparison modes still disable the notification bridge and optional scripts. Same package and signing key, increased versionCode.

## WAk 1.1.8 — closed-window notifications and system microphone experiment

In Hub → Powiadomienia → **Włącz pracę po zamknięciu WAk**, opt in to keeping the linked messaging session available after removing WAk from recent apps. The foreground remote-messaging service (data-sync type on pre-Android 14) displays a persistent stop action. The service owns a separate, disposable WebView only when the Activity has released its WebView. A new Activity shuts the background page down before creating its own; both use the same local browser identity/profile. The background page requires the normal isolation allowlist, has no legacy JS interface, user plugins, microphone, camera, file access or external main-frame navigation, and uses the existing exact-origin/message notification bridge. A short handoff window can recover recent unread metadata. No extra backend, external relay, boot receiver, wakelock, or battery exemption. Battery optimization may still stop the service; Android force-stop, no connection or process termination without restart cannot be overcome. This headless WebView handoff is an experimental device-dependent delivery mechanism, not guaranteed push.

Experimental call compatibility defaults to a system microphone variant: remove desktop device/group constraints, request echo cancellation, and let Android route the default system input. A scoped Android communication-mode lease can be acquired on actual audio permission requests when the system is in normal mode. Release it when capture stops, the page becomes hidden, or the Activity is destroyed. Never force speakerphone, Bluetooth, unmute, or OS grants. Switch back to WhatsApp's device selection using the call diagnostics panel. **Sprawdź sygnał w trakcie rozmowy** measures the level of an already-existing enabled audio track for about three seconds; no recording, second microphone, playback or transfer, only a signal/silence status. Not proof of remote playback. Actual closed-window delivery and two-way calls require device testing. Same package and signing key, increased versionCode.

## WAk 1.1.9 — script update branch and outbound call diagnostics

**Script updates** up to 1.1.22 came straight from this branch. Since 1.2.0 see "Store of add-ons" below.

**Sprawdź sygnał w trakcie rozmowy** (experimental call mode only) additionally reports where captured audio goes: whether the page reads the microphone through a running audio context, whether an audio sender carries sound, and the RTP/data-channel byte rates over the measurement. It observes objects created by the page and returns fixed codes and numbers only; no addresses, SDP, recordings or extra connections. This is a diagnostic, not a microphone fix, and sent bytes do not prove that the other person hears you. No change to capture, routing, package ID or signing key.

## View-once shortcut (plugin update, no new APK)

WhatsApp does not let linked devices such as WAk open view-once messages. The optional **Jednorazowe: otwórz w WhatsApp** plugin adds a button to a received view-once bubble that opens the same one-to-one chat in the official app through `https://wa.me/<number>`; for groups it only opens the app. It checks the message type marker, never reads, downloads or stores the content, and does not work around the view-once restriction. The official app must be installed on the same phone. WAk 1.1.9 or newer can get it from Hub → **Sprawdź aktualizację skryptów**.

## WAk 1.1.10 — layout fixes and overlapping icons

**Plugin update:** stops a refresh loop that rewrote the call button about 12 times a second even when idle (it also exhausted the profile panel's update limit); hides the "Download WhatsApp for Windows" column before it is painted when leaving a chat; gives the contact name the space left by loose header icons; consistent message-menu icons; full-width settings lists, aligned edit icons and one background in the About window. Floating shortcuts fade out under menus, windows and settings subpages and return to the same saved position.

**APK:** the penguin also yields to menus and windows. The page must keep repeating the signal; otherwise the button returns after three seconds, so WAk Hub and safe mode always stay reachable. WAk panels share one rounded button style. Same package, signing key, pairing and settings.

## WAk 1.1.11 — Theme Studio, stage 1

**Theme Studio** (plugin) edits the accent, app, bar, panel, conversation and icon colours, both message bubbles, bubble corners, font and message text size, with presets (including true-black AMOLED), a live view on the real screen, up to 12 named themes and a one-tap reset. It uses CSS and variables only: page colour variables are recognised by value at runtime, bubbles are marked with an attribute, and an unset option leaves WhatsApp's own look alone. With the default theme nothing is injected. Data is validated, stored in local storage and never sent. Backgrounds that would make WhatsApp's light text unreadable are darkened; bubble text switches to dark on light bubbles.

**Plugin fixes:** the browser keeps the previous screen while WhatsApp has neither settings nor the chat list on screen (at most 350 ms), instead of showing an empty one; floating icons and the penguin also yield to the open mini console.

**APK:** a plugin can declare `"tool": "Button label"` in `List.json` and register `window.__wakHubTools["file.js"]`; WAk Hub then shows a button opening its panel. On older APKs Theme Studio adds a draggable icon instead.

## WAk 1.1.12 — Theme Studio fixes from a phone recording

**Plugin:** WhatsApp Web returns to its message box after every tap, so Android kept opening the keyboard over the editor. Page text fields are now `inert` while the editor is open and for 0.7 s after it closes. Bubbles are found by the layer that really paints them (any CSS colour format, gradient, pseudo-element, separate layer) or, failing that, by their box, with or without the message classes; 1.1.11 changed neither colour nor corners on a real chat. **Kopiuj raport techniczny** copies the bubble structure (tags, sizes, colours; never text, names or numbers) if a future WhatsApp version changes it again.

**APK:** a script update downloads only files whose Git blob hash is not already on the phone, four at a time. Every file is still verified against the commit tree and the pack is still saved atomically.

## Theme Studio — sample chat preview (plugin update, no new APK)

The editor opens over its own sample conversation and chat list instead of the user's messages. The part being changed is outlined and named, the right screen is shown automatically, tapping a part opens its setting, and **Mój ekran** switches to the real page. The sample is local markup in the editor's shadow root and sends nothing. Unset bubble colours use the ones seen in the user's own chat (two colour values stored locally).

Also fixed from a recording of 1.1.12: the bar colour now reaches a nested chat header, icon colour covers icons that set their own colour, and switching the wallpaper pattern off handles patterns drawn as a mask, pseudo-element, image or an element beside the conversation.

## Theme Studio — WhatsApp theme lock, own wallpaper and icons (plugin update, no new APK)

- **Blokuj motyw WhatsAppa** (on by default): WhatsApp has its own chat themes that recolour bubbles and the wallpaper, also per chat. While a WAk theme is active, those parts always come from WAk. With no WAk theme (**Jak w WhatsAppie**) nothing is injected.
- **Tapeta:** a photo from the gallery with adjustable dimming. It is reduced, re-encoded without metadata and kept in a separate local IndexedDB (`wak_theme_images`); photos no saved theme uses are deleted.
- **Ikony:** an emoji or an image for the chat header, message bar, new chat button and bottom tabs. Buttons are recognised by their names, not position.
- The hue slider now works on black, vivid bubbles get light text, and a chat that was hidden when the theme loaded is themed as soon as it appears.

## Theme Studio — look backup and per-chat look (plugin update, no new APK)

- **What survives:** script updates and installing a newer APK over the old one keep every setting. Uninstalling removes all app data, including the WhatsApp pairing.
- **Motywy → Kopia wyglądu:** saves the theme, own themes, wallpapers, icons, per-chat looks and floating icon positions as one JSON file in `Pobrane/WAk`; **Wczytaj kopię** restores it after a confirmation. Imported files are treated as untrusted: only known fields and PNG/WebP/JPEG images pass. Add-on switches from the Hub, custom scripts, messages and the WhatsApp session are not included.
- Settings are also mirrored in the local `wak_theme_images` database and restored if `localStorage` gets cleared.
- **Wszystkie rozmowy / Tylko: …** (editor opened from inside a chat): own wallpaper, background and bubbles for that chat. Only differences are stored, under a short digest instead of the number or name.

## WAk 1.1.13 — clearer call mode

- Tapping the grey call button in the normal mode explains why WhatsApp disables it and offers the call mode with the same informed consent. Nothing is enabled, pressed or dialled automatically.
- In call mode WAk watches Android's recording configurations. When Android feeds one of the recordings with silence, for example because a screen recorder with sound took the microphone, WAk shows a warning and notes it in the report. Only counts and source types are read; Android does not reveal the other app.
- The local signal and outbound check now runs by itself up to three times per call and is kept after hanging up. The report starts with a plain conclusion. It still does not prove that the other person hears you, and it is not a confirmed microphone fix.
- Same package ID and signing key; install over the existing app.

## WAk 1.1.14 — microphone without processing in call mode

A phone recording of 1.1.13 showed a connected call in which the other person heard nothing, without a screen recorder capturing sound. Chromium documents that on Android 14+ a page can receive all-zero microphone samples while echo cancellation, noise suppression or gain control is enabled (issue 502356103). WAk 1.1.8–1.1.13 forced echo cancellation in call mode.

- Call mode now defaults to **Bez obróbki**: all three are switched off for the page's capture and stay off if the page re-applies constraints. The previous variant and WhatsApp's own choice remain in **Zmień obsługę mikrofonu**. Without processing the other person may hear an echo; headphones help.
- **Porównaj mikrofony** needs no call: it opens the microphone twice for three seconds, with and without processing, and reports only whether sound arrives and the share of exactly empty samples.
- During a call a bar shows whether the microphone delivers sound and how much data leaves the phone. "Same zera" (exact zeros) is distinguished from a quiet room.
- The keep-alive service uses the microphone type only during a call, so Android does not mute WAk after switching to another app. A live microphone keeps its verified status on a hidden page.
- This addresses a documented cause that matches the symptoms. It is not confirmed on the phone yet.

## Theme Studio — separate button colours (plugin update, no new APK)

**Kolory** now has **Wyślij i mikrofon**, **Nowy czat na dole** and **Nowy czat u góry**. Left empty, each follows the main colour. The drawing on a button gets a readable colour automatically. WhatsApp's own top button is recognised by its shape and place, not by name. Empty margins of own icons are cropped when shown, including icons added earlier; the stored image is unchanged.

## WAk 1.1.15 — microphone chosen by real sound

The comparison test on the owner's phone (WebView 159, API 37) gave 100% zero samples without processing and real sound with it, the opposite of the 1.1.14 assumption. The 1.1.14 default therefore could not work on that phone.

- New default **Automatyczny**: call mode opens the microphone, waits up to a second for a sample that is not exactly zero and hands WhatsApp the first setting that works (processed, WhatsApp's own, unprocessed). One microphone is open at a time, a refusal is final, and the page cannot switch the running call to another processing. Video calls take the processed variant without retries.
- The call bar also shows whether WhatsApp reads the microphone (running, suspended, not seen) and the share of empty samples.
- Working capture in this test does not yet prove that the other person hears the user; earlier versions already used processing. The bar is meant to show where the sound stops.

## WAk 1.1.16 — calls in the normal WAk

The first call in which the other person heard the owner was made with 1.1.15: after answering, the bar showed microphone sound and WhatsApp reading it.

- **Połączenia** (Hub, or a tap on the grey call button) enables calls in the normal WAk once; add-ons, theme, notifications and the bridge stay. It is off by default and asks first. The consent says what is relaxed: the cross-origin isolation allowlist for exactly `https://web.whatsapp.com` is then active all the time, which weakens the separation of the page process. Main-frame navigation is limited to that origin (other links open outside WAk) and mixed content is blocked. Turning it off clears the allowlist and reloads.
- The previous mode without add-ons remains in Call Diagnostics as a trial for finding errors.
- WhatsApp's call window is kept on screen, above the message bar or the bottom tabs, and floating icons yield to it. Nothing is answered, dialled or ended by WAk.
- Voice notes are recognised by the touch in the message bar and keep WhatsApp's own recording.
- In everyday use the bar appears only when the microphone gives nothing. It waits while the other phone rings.
- Add-ons together with calls are tested on a mock page only.

### Hanging up is always reachable (scripts only)

A recording of 1.1.16 showed a running call with no way to end it: the mobile layout hid the part of the page that holds WhatsApp's call window.

- The part of the page holding the call window is no longer hidden during a call, and the window is moved above the message bar or the bottom tabs when it would be covered or off screen.
- If the window still cannot be shown or touched, WAk shows its own bar with **Rozłącz**. It presses WhatsApp's own end button; when there is none, or the call is still running after 4 seconds, it reloads the page, which ends the call. This happens only after the user taps the bar.
- `scripts/test-call-window.mjs` covers six places where the window may be mounted. It is a mock page; the real place in WhatsApp is not confirmed.

## WAk 1.1.17 — notifications that do not depend on an open window

Reported by the owner: notifications arrive only while WAk is open. Cause: WebView treats a page as hidden once its window leaves the screen and freezes it after a few minutes. The foreground service kept the process alive, not the page.

- **Minimised:** `WakWebView` keeps the page running off screen. `wak-page-visibility.js` tells the page at the same time that it is hidden and unfocused, so WhatsApp should not show the user as active or mark an open chat as read. Without that script the page is not kept awake.
- **Niezawodne powiadomienia** (one question after the update, later in Hub → Powiadomienia): listening after the window is closed, a partial wake lock while no window is visible, restart after a phone restart, an app update or a stopped service (checked about every 15 minutes), and Android's own question about battery optimisation. Off by default; it uses more battery and says so. If Android refuses a restart, WAk shows a notification instead of staying silent.
- A background page that dies or does not answer for 4 minutes is replaced after 15 s, 1, 5 and then every 15 minutes. A lost page process no longer closes the whole app.
- **Texts:** media labels instead of thumbnail data, the sender in groups, no service entries, no empty text for a message that is still being decrypted, no duplicates from the browser and list fallbacks, and muted chats stay quiet there too.
- **Dziennik nasłuchu** in the same panel lists pauses and restarts (times only, no names or texts).
- `phone-test` (manual run of the workflow with the option enabled) checks this on Android emulators with the WhatsApp Web login page. An ordinary WebView stopped after 5 minutes, the WAk page kept running for the whole 7 minutes. No account is used, so delivery of real messages is not covered. Force stop in Android settings still turns everything off until WAk is opened.

## WAk 1.1.18 — the top buttons and floating icons can be changed

- WhatsApp now draws the menu and new-chat buttons above the chat list without a green circle, so the colour "Nowy czat u góry" found nothing to paint and the three dots were not on the list at all. They are recognised by name, by drawing and finally by place. Colours: **Ikony** and **Nowy czat u góry**; own pictures in the **Ikony** tab. Only the light part of a drawing is painted, so the plus stays visible.
- Own pictures for the ghost, the bin and the console (scripts only) and for the penguin (needs this APK: `WAk.setHubIcon` accepts one small PNG, kept in the app's private folder). Moving the icons, the green dot and the counter are unchanged. With Theme Studio off the penguin returns.
- Hub → Powiadomienia has a separate **Dziennik nasłuchu** button with a copy option.
- Checked on a mock page only; the real place of the top buttons is confirmed by the technical report if they do not change.

## WAk 1.1.19 — typing without interruptions, working "Nowy czat"

From a phone recording of 1.1.18:

- **Keyboard closed after every message.** Tapping Send moved the cursor to the button and Android hid the keyboard. The cursor now stays in the box; an underlined word of the phone keyboard is confirmed first. Only the real Send button is affected and only while the box is in use (scripts only).
- **The bottom "Nowy czat" did nothing.** It presses WhatsApp's own button, which was not recognised. It is now found by name, drawing or place, followed by a full tap and WhatsApp's own shortcut; if nothing opens, WAk says so (scripts only).
- **Penguin over the send button.** With the keyboard open it stays above the message bar; its saved place does not change (needs this APK).
- Theme Studio: an own icon for the clock next to the message box, and a penguin drawing for the penguin.
- `scripts/test-typing.mjs` covers the page part; `phone-test` types on Android's own keyboard in a mock chat.

### New chat screen in Theme Studio (scripts only)

The back arrow, the number pad and the circles **Nowa grupa / Nowy kontakt / Nowa społeczność** were missing from the editor. They now have own icons; the arrow follows "Wyjście z czatu" until it gets its own picture. Colours: **Ikony** for the arrow and number pad, **Kółka w nowym czacie** for the circles (contacts keep theirs). The clock next to the message box is also found when WhatsApp draws it without a button role. The technical report lists these screens (names of drawings only, no texts).

## WAk 1.2.0 — store of add-ons, notes, quicker text

**Store of add-ons.** The Hub is one screen with "Dodatki" (Wszystkie, Zainstalowane, Nowe) and "Ustawienia WAka". Each add-on shows its version, what is new and what it touches, and can be installed, opened, updated and removed on its own; the basic scripts are updated together. "Usuń" stops an add-on and keeps its data. Changes wait for one reload. New versions are looked up when the Hub is opened, never installed by themselves.

- `scripts/sign-pack.sh` lists the scripts of one commit with SHA-256 sums and signs the list with the key of the APK. The delivery job writes it to the branch `wak-packs` only after all tests, when started with `publish_pack`. The app checks the signature against its own certificate, refuses older packs and packs that need a newer APK, then fetches the files from that commit and compares the sums.
- The signature stops changed files and anyone who can only write to the repository. It does not stop someone who takes over the whole GitHub account, because the key is kept there as a secret. Use two-step login.
- "Z czego korzysta" is information, not a lock: every add-on runs in the page and could read it. The store carries only add-ons of this repository.
- `List.json` has new optional fields: `icon`, `version`, `changes`, `uses`. Raise `version` and write `changes` whenever an add-on changes.

**Notes** (`chat-notes.js`). A private note for each chat, opened with the sheet of paper in the header, and a list with search, copy out and copy in. Notes are tied to the identifier of the chat (number and @lid), never to the name. They are kept by the app (`PluginStorage`, `WAk.storeGet/storeSet`), so logging out of WhatsApp does not remove them; they are left out of system backups.

**Small call entries** (`compact-calls.js`). Voice and video call entries in a chat are as small as in the phone WhatsApp: icon, title, and under it the length with the time on one line. The script measures the result; when something would be cut or overlap it puts the original back and writes the bare structure of the entry (tags and sizes, no text) to the console once.

**Camera in a call** (`call-camera.js`). Android WebView always answers `prompt` about the camera, even after consent, and names the cameras only after the first real capture, so WhatsApp's camera button did nothing. After a real, successful capture the page is told `granted`; a refusal stays a refusal and Android still asks for the permission. When the user touches the camera button in a call and the page does not ask for the camera, WAk opens it once, closes it and presses the button again. The microphone path is not touched. When it fails, the console gets one line with codes only.

**WAk instead of WhatsApp** (`wak-brand.js`). On the loading screen the penguin (the Hub icon from Theme Studio) glows in place of the logo and the name reads "WAk"; so does the name above the chat list. Styles only: texts and elements of the page stay, so chats, contacts and other add-ons are not affected. Scripts start when the page has loaded, so the original logo can be seen for a moment first.

**Penguin above the list** (`hub-button.js`). The Hub opens with an ordinary button beside the three dots; the floating penguin is hidden by the same repeated signal as for open windows, so it returns by itself when the add-on is off or finds no place for the button. The other floating icons stay movable.

**Replying** (`msg-actions.js`). WAk waits up to 0.9 s for the quote before it tries the menu, and gives the cursor back when the page takes it away in the first 1.4 s, so the keyboard opens once.

**Smooth screens** (`smooth.js`). Opening a chat slides it in from the right and leaving slides it out, drawn by the View Transitions API from pictures of the screen, so a busy page does not stutter it. `mobile-view` decides when the screen changes and asks `window.__wakSmooth.run`; when that is missing or refuses, the screen changes at once as before. A `wak-screen` event lets add-ons finish the new screen before it is seen.

**Work at rest.** The layout, media, video and rail scripts search the page at the first change and then at most every 120-150 ms (every frame only while an editor or the emoji panel is open), and rest when nothing changes. New scripts should do the same: no full search per mutation.

**Quicker text.** The published speech files have no quick instructions on ARM. After the download the phone rewrites them once (`convert.h`, q5_0 to q4_0, q5_1 to q8_0) and deletes the original; files already on the phone are rewritten at the next use, without a new download. If that fails, the original is used. Measured on an ARM server with `scripts/speech-speed.py`, a 9 s message: "Dokładny" 25.9 s before, 7.9 s after, wrong words 8.3 % and 9.5 %; "Szybki" 6.4 s and 2.7 s, 19.3 % and 18.5 %. The first try rounded ties always the same way and produced nonsense; the emulator test compares the text with what was said, so it would catch that again.

## WAk 1.3.6 — answering from the notification, loudspeaker

- An incoming call gets a notification with "Odbierz" and "Odrzuć" while WAk is not on the screen. `wak-notifications-v3.js` reports the ringing call by its identifier, and `call` presses WhatsApp's own button only in that very call. "Odbierz" needs a single-use secret known to the notification alone, because other apps may open `MainActivity`; with the lock of WAk on, it waits for unlocking.
- `CallSpeaker` switches the loudspeaker through Android (`setCommunicationDevice`, before Android 12 `isSpeakerphoneOn`) only during a call and gives the sound back afterwards. The button above the call window is in `call-buttons.js`, so its place can change without a new APK.
- Hub: "Zastosuj zmiany" stays until the page really loads again (`RunningPage`). Refusals of the microphone and camera are noted with a time and a reason, without names (`CaptureLog`), for the report.

## WAk 1.3.5 — the panel of stickers and the plain card

- `media-emoji-fix.js`, section 5: the panel is laid out as in the ordinary WhatsApp. A handle, search, Emoji / GIF / Stickers and delete at the top, categories at the bottom, five stickers in a row, recently sent emoji. Parts are recognised by the layout (a row of 2–4 icons, a row of 5 or more, the scrolling grid), not by labels. When they are not found, the panel stays as it was and its structure without content goes to the report of Theme Studio.
- Five in a row: WhatsApp divides the width by a fixed size, so the grid gets CSS `zoom` and the page itself lays out five. A page that measures otherwise keeps its own size.
- From Android 13 the card in recent apps is plain, in the navy of the lock screen `#090D1A` (WAk covers itself with that colour before the system takes its picture; without the cover the picture is forbidden with `setRecentsScreenshotEnabled(false)`). Screenshots and recordings of the open app still work, unlike with `FLAG_SECURE`.

## WAk 1.3.2 — the dot does not wait for the Hub

- The app asks for the signed list of versions 1.5 s after it comes to the screen and then every five minutes while it stays there (before: 15 s after, and at most once in three hours). GitHub keeps the list for five minutes itself. Without internet it asks again after a minute. In the background it does not ask.
- The Hub no longer shows a remembered answer when the app already knows about a newer list.

## WAk 1.3.1 — a dot when an update waits

- `WAk.packNews()` tells the page how many updates wait in the Hub; `hub-button.js` then draws a blue dot on the penguin. The app reads only the signed list of versions, at most once in three hours (since 1.3.2 every five minutes) and only while it is on the screen. No script is downloaded or changed until the user accepts it in the Hub. It is native because the page of WhatsApp allows no connection to GitHub.
- Theme Studio 2.8 (script): frames around messages, also different for each person. The choice is stored under a digest of the chat, without names.

## WAk 1.3.0 — wallpapers that follow the phone

- The only native change since 1.2.1 is `TiltSensor`: `WAk.tilt()` answers with the tilt from the gravity sensor, because the real WhatsApp page did not receive `deviceorientation` on a phone. No permission is needed, nothing is stored or sent, and the sensor runs only while a wallpaper is drawn.

## WAk 1.2.1 — notifications like in WhatsApp

- Profile picture of the person or group, and in groups also who wrote. The page fetches it the way WhatsApp Web does; when it is refused, the app downloads the same address, only from `*.whatsapp.net`. Kept on the phone under digests (`AvatarStore`).
- Buttons: "Odpowiedz", "Przeczytane", "Wycisz" (8 hours, a week, always, with "Cofnij" for a minute). They act on the exact identifier, checked again in the page (`act` in `plugins/wak-notifications-v3.js`), and the result is read back instead of assumed. Muting is a setting of the WhatsApp account, so it also applies on the other phone.
- With Ghost mode holding back receipts, "Przeczytane" sends no blue ticks. In the background, where add-ons do not run, it then only removes the notification and says so.
- A notification disappears when the chat is read elsewhere. Each chat has one notification, also after WAk moves to the background.
- The script of the notifications is now part of the signed pack, so it can be corrected without a new APK.
- Add-ons without a panel ("Czysty WhatsApp", "Jednorazowe") have a plain switch in the store.

## Voice+ (scripts only)

New optional add-on `voice-plus.js`, on by default; settings in WAk Hub under "Ustawienia głosówek".

- A bar appears while a voice message plays: ±5 and ±10 seconds, pause, position, speed 0.5–3× with the pitch kept. The chosen speed stays for the next messages; WhatsApp's own speed button still works.
- Resuming: a message of at least 10 seconds continues one second before the place where it was left, with "Od początku" next to it. Up to 300 places are kept on the phone as digests of message ids with a second and a date.
- It controls the player the page already uses. Recordings are not saved, changed or sent. View-once voice messages, notification sounds and call audio are left alone.
- `scripts/test-voice-plus.mjs` plays real audio in a mock chat. Confirmed working on the owner's phone.

### Speech to text (needs APK 1.1.20)

- "Tekst" on the Voice+ bar turns the message being played into text. The page decodes the recording to 16 kHz samples and hands them to the app; whisper.cpp (MIT, pinned commit, `app/src/main/cpp`) recognises them on the phone. Nothing is uploaded; samples and texts stay in memory and are gone when WAk closes.
- The model is fetched once, only after a native question that names the size and warns about mobile data. Fixed revision, SHA-256 checked, broken downloads continue, kept out of backups, removable.
- Two models, measured on 40 public Polish recordings (FLEURS) squeezed to 16 kbit/s Opus: "Szybki" (190 MB) 20 % wrong words, "Dokładny" (574 MB) 8 % and about four times slower.
- The accurate model is offered only on phones with 6 GB of memory or more, and is not opened when little memory is free: on a 4 GB emulator it starved the WhatsApp page. The first limit (1.65 GB free) also refused on the owner's phone, where the model works. Since 1.1.22 it follows the measured peak (0.83 GB), counts on Android closing sleeping apps on phones with 8 GB or more, shows the numbers and always offers "Spróbuj mimo to".
- Swear words (1.1.21): on its own Whisper writes a similar polite word ("górna" for "gówno"), most often when it is said without a sentence around it. Voice+ gives the engine a short introduction with such words and corrects a few non-words ("główno", "kuj z tym"). Measured in `scripts/speech-swear.py`: nothing invented in ordinary sentences, but a single "górna" may become "gówno". Extra weight for a list of words was tried and dropped: it turned "krowa" and "kurtka" into swear words.
- With the bar at the bottom the message list gets free space under it, so that the bar does not cover the last messages.
- WhatsApp plays a short sound after a voice message. It is no longer taken for the next message, and the text stays on the bar when the next message starts by itself.
- Options: text straight away for every voice message; other languages; swear words (on by default). Limit 15 minutes. View-once messages are never read; nothing runs during a call.
- Release APKs contain arm64 only. x86_64 is built for the emulator tests, `SpeechRecognitionTest` goes the whole way from an Ogg/Opus recording in the page to the text.
- Speed on the owner's phone is not measured yet; the bar shows how long each message took.

### Messages of companies and one-time codes

- WhatsApp shows one-time codes of companies (authentication templates) only on the main phone; a linked device such as WAk gets a message without content. WAk cannot and does not try to read it. The notification now says so and names the company instead of „Nowa wiadomość lub załącznik”.
- Names: an official company by its name, any other self-chosen name together with the number. Text of buttons, lists and interactive messages is shown.
- Hub → Powiadomienia shows for the last message without text its type, whether the chat belongs to a company and whether WhatsApp puts that chat on the list. No content, name or number.
- Changing the bottom tab never waits for the screen animation longer than 0.2 s.

### Codes, templates and calling a message back (scripts only)

- `view-once-open.js` 1.1: the newest hidden one-time code of a company gets "Pokaż kod w WhatsApp", which opens the same chat in the ordinary app. The code itself is never read.
- `templates.js`: own texts (up to 60, kept in a file of the app) behind a button beside the microphone, visible only while the message box is empty. A tap types the text; the user sends it. It refuses when another chat was opened in the meantime.
- `undo-send.js`: after "Send" the text stays in the box for 3, 5 or 10 seconds, then the ordinary button is pressed once. A small arrow beside "Send" (over the clock of WhatsApp, with a ring that runs out) or a change of the text stops it, a second tap sends at once, leaving the chat or the app sends it first. Only the same chat with the same text; text messages only.

### Icons at once after a change of the screen (Theme Studio 1.9)

- For 1.5 s after a tap or a change of the tab every new part of the page gets its icons before the frame is painted; otherwise the search stays rare. A disappearing screen keeps its icons.
- WhatsApp makes a new screen inert for about 0.3 s while it moves in, so hit testing finds the screen below. Theme Studio 2.0 tells the screens apart by the structure of the page and handles two of them at once.
- Going back from Połączenia shows the list that lies below at once and keeps it in full colour until WhatsApp has built the new one. `scripts/test-icon-speed.mjs` checks every frame.

### Calls and the order of chats

- A tap on a call under "Ostatnie" opens WhatsApp's own menu (message, video, voice, delete); before, only the small arrow did. It never calls by itself (`calls-tab-fix.js`).
- `chat-order.js` (base): WhatsApp leaves a company chat at its old place when a hidden one-time code arrives. Its time is set to that of its last incoming message, once per message, in this page only.

### Live wallpapers (scripts only)

- `live-wallpaper.js` draws rain, snow, stars or an aurora behind the messages; Theme Studio 2.1 holds the choice (tab Tapeta), also for one chat only. Nothing moves unless the user picks it. „Ruchome zdjęcie” makes the wallpaper photo move gently by itself (slider „Siła ruchu”, 0–100 %); from the next APK it also follows the tilt of the phone (`WAk.tilt()`, sensor on only while the page draws). The editor preview needs no open chat. „Film z galerii” keeps the chosen file in the same local store with one frame as an ordinary photo; the film is always muted, plays only in a visible chat, never during a call, and leaves the photo when it cannot play. A backup holds only the photo.
- At most 30 frames a second, only while the chat is on the screen; fewer points when the phone cannot keep up; hidden below 20 % battery (can be turned off); a still picture when Android is set to remove animations.
- It follows a playing voice message by the graph that WhatsApp keeps with it (Voice+ 1.6 tells the position). The sound itself is not touched. Optional depth by the orientation sensor.
- The canvas lives in a shadow root: some add-ons recognise the photo editor by a canvas in the page.

### Stickers at hand, chat gallery, tucked icons, battery saver (scripts only)

- `sticker-bar.js`: a button beside the message box opens a row with the favourite stickers of WhatsApp itself. One tap sends one sticker, only into the chat the row was opened in. Holding a sticker in a chat offers adding it to the favourites. Pictures are read only for the part of the row on the screen.
- `chat-gallery.js`: pictures, videos, voice messages, links and files of one chat by month, from the ⋮ menu of the chat. It reads what the phone already has, sends and stores nothing, and never shows view-once messages. "Pokaż w czacie" leads back to the message.
- `tidy-icons.js`: floating icons slide half behind the nearer edge after 4 s. Only the picture moves, the remembered place stays; the first tap already works.
- `battery-saver.js`: always, never, or below 30 % battery: the live wallpaper gives way to its still picture and animations end at once (they still report their end, because WhatsApp waits for it).
- Hub: add-ons lie in folders (Wygląd, Wiadomości, Prywatność, Narzędzia). Needs the next APK.
