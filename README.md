# WAk — WhatsApp Web Wrapper for Android with Script Manager
WAk is a lightweight Android wrapper for WhatsApp Web built with Kotlin and WebView. It includes a native Script Manager that lets you run your own JavaScript/CSS snippets, toggle built-in plugins, and share entire script packs with other users via JSON.


**Disclaimer**

*WAk is an unofficial project and is not affiliated with WhatsApp or Meta.
Using custom scripts or modified clients may violate WhatsApp’s Terms of Service. Use at your own risk.*

# Features

- Desktop Chrome user-agent – loads web.whatsapp.com as a desktop browser so you can pair your account with a QR code or an 8-digit code.

- WA Mobile View – a built-in script that adapts WhatsApp Web to a portrait phone screen, including back-gesture support.

- Floating penguin button – a draggable FAB that opens the native Script Manager.

- Script Manager – create, edit, enable/disable, and delete your own JS/CSS scripts.

- Import / Export script packs – export all scripts as JSON and share them; others can import the whole pack with one tap.

- File & media support – pick files from the phone (wallpapers, .mp3, images) and use the microphone for voice notes.

- Download support – download images, videos, and PDFs through WhatsApp Web.

- Share intent support – receive shared text or files from other apps.

- Biometric lock – optional fingerprint, face, or PIN lock with a re-lock timeout.

- Keep-alive foreground service – helps maintain the connection for notifications.

- Plugin system – auto-loads plugins listed in plugins/List.json.

- JavaScript bridge – exposes window.WAk for scripts to interact with the native app.

# How to install

- Latest build are avaliable under Actions tab, just click the newest commit and .apk file is avaliable under Artifacts section
- Stable builds are avaliable in Releases tab
