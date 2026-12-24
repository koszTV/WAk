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

- Latest build are avaliable under Actions tab, just click the newest commit and .apk file is avaliable under Artifacts section
- Stable builds are avaliable in Releases tab
