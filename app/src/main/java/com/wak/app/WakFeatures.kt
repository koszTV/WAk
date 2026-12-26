package com.wak.app

import android.app.DownloadManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.util.Base64
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.MimeTypeMap
import android.webkit.URLUtil
import android.webkit.WebView
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

class WakFeatures(
    private val activity: AppCompatActivity,
    private val root: FrameLayout,
    private val webView: WebView,
    private val userAgent: String,
    private val onUnlocked: () -> Unit = {}
) {

    data class SharedFile(val file: File, val name: String, val mime: String)

    private var lockOverlay: View? = null
    private var isUnlocked = false
    private var isPromptVisible = false
    private var lastBackgroundTime = 0L
    private var suppressNextLock = false

    private var pendingChatName: String? = null
    private var isPageLoaded = false

    private var shareBanner: LinearLayout? = null
    private var shareBannerText: TextView? = null
    private var pendingShareText: String? = null
    private val pendingShareFiles = mutableListOf<SharedFile>()

    fun setupAll(initialIntent: Intent?) {
        setupDownloader()
        setupShareBanner()
        setupBiometricLock()
        handleIntent(initialIntent)
    }

    internal fun isUiLocked(): Boolean = !isUnlocked

    fun suppressLockOnce() {
        suppressNextLock = true
    }

    // ==================== 1. BIOMETRIA (ODCISK PALCA / TWARZ / PIN) ====================

    private fun canUseAuth(): Boolean {
        val bm = BiometricManager.from(activity)
        val res = bm.canAuthenticate(AUTH_TYPES)
        return res == BiometricManager.BIOMETRIC_SUCCESS
    }

    private fun setupBiometricLock() {
        if (!canUseAuth()) {
            isUnlocked = true
            return
        }

        val overlay = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#090D1A"))
            isClickable = true
            isFocusable = true
            elevation = dp(30).toFloat()
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setPadding(dp(32), dp(32), dp(32), dp(32))
        }

        val title = TextView(activity).apply {
            text = "WAk zablokowany"
            setTextColor(Color.WHITE)
            textSize = 22f
            gravity = Gravity.CENTER
        }

        val subtitle = TextView(activity).apply {
            text = "Potwierdź tożsamość odciskiem palca, twarzą lub PIN-em"
            setTextColor(Color.parseColor("#9AA4B2"))
            textSize = 14f
            gravity = Gravity.CENTER
            setPadding(0, dp(10), 0, dp(28))
        }

        val unlockBtn = Button(activity).apply {
            text = "Odblokuj WAk"
            setTextColor(Color.WHITE)
            isAllCaps = false
            textSize = 16f
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#25D366"))
                cornerRadius = dp(12).toFloat()
            }
            setPadding(dp(28), dp(12), dp(28), dp(12))
            setOnClickListener { showBiometricPrompt() }
        }

        overlay.addView(title)
        overlay.addView(subtitle)
        overlay.addView(unlockBtn)

        lockOverlay = overlay
        root.addView(overlay)
        isUnlocked = false
    }

    fun onActivityResume() {
        if (!canUseAuth()) {
            unlockUi()
            return
        }

        if (suppressNextLock) {
            suppressNextLock = false
            lastBackgroundTime = 0L
        } else if (isUnlocked && lastBackgroundTime > 0L) {
            val awayMs = System.currentTimeMillis() - lastBackgroundTime
            if (awayMs >= RELOCK_TIMEOUT_MS) {
                isUnlocked = false
            }
            lastBackgroundTime = 0L
        }

        if (!isUnlocked) {
            lockOverlay?.visibility = View.VISIBLE
            if (!isPromptVisible) {
                showBiometricPrompt()
            }
        }
    }

    fun onActivityStop() {
        if (isUnlocked && !suppressNextLock) {
            lastBackgroundTime = System.currentTimeMillis()
        }
    }

    private fun showBiometricPrompt() {
        if (isPromptVisible || !canUseAuth()) return
        isPromptVisible = true

        val executor = ContextCompat.getMainExecutor(activity)
        val prompt = BiometricPrompt(
            activity,
            executor,
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    isPromptVisible = false
                    unlockUi()
                }

                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    isPromptVisible = false
                    if (errorCode == BiometricPrompt.ERROR_NO_BIOMETRICS ||
                        errorCode == BiometricPrompt.ERROR_HW_NOT_PRESENT ||
                        errorCode == BiometricPrompt.ERROR_NO_DEVICE_CREDENTIAL
                    ) {
                        unlockUi()
                    }
                }

                override fun onAuthenticationFailed() {
                    // System pozwala spróbować ponownie
                }
            }
        )

        val promptInfo = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Odblokuj WAk")
            .setSubtitle("Użyj odcisku palca, twarzy lub blokady ekranu")
            .setAllowedAuthenticators(AUTH_TYPES)
            .build()

        try {
            prompt.authenticate(promptInfo)
        } catch (_: Exception) {
            isPromptVisible = false
            unlockUi()
        }
    }

    private fun unlockUi() {
        isUnlocked = true
        lockOverlay?.visibility = View.GONE
        onUnlocked()
    }

    // ==================== 2. POBIERANIE ZDJĘĆ, FILMÓW I PDF-ÓW ====================

    private fun setupDownloader() {
        webView.setDownloadListener { url, _, contentDisposition, mimetype, _ ->
            if (url.isNullOrBlank()) return@setDownloadListener
            val guessedName = URLUtil.guessFileName(url, contentDisposition, mimetype)

            if (url.startsWith("blob:", ignoreCase = true)) {
                val jsUrl = JSONObject.quote(url)
                val jsName = JSONObject.quote(guessedName)
                val jsMime = JSONObject.quote(mimetype ?: "application/octet-stream")
                val js = """
                    (function() {
                        const dlUrl = $jsUrl;
                        const fallbackName = $jsName;
                        const fallbackMime = $jsMime;
                        const preferredName = (window.__wakLastDlName && window.__wakLastDlName.trim()) ? window.__wakLastDlName.trim() : fallbackName;
                        window.__wakLastDlName = "";
                        fetch(dlUrl)
                            .then(r => r.blob())
                            .then(blob => {
                                const reader = new FileReader();
                                reader.onloadend = function() {
                                    if (typeof reader.result === 'string' && window.WAk && window.WAk.saveBase64File) {
                                        window.WAk.saveBase64File(reader.result, preferredName, blob.type || fallbackMime);
                                    }
                                };
                                reader.readAsDataURL(blob);
                            })
                            .catch(err => {
                                if (window.WAk && window.WAk.toast) {
                                    window.WAk.toast("Błąd pobierania pliku");
                                }
                                console.error("[WAk Download]", err);
                            });
                    })();
                """.trimIndent()
                webView.evaluateJavascript(js, null)
            } else if (url.startsWith("http://", ignoreCase = true) || url.startsWith("https://", ignoreCase = true)) {
                try {
                    val req = DownloadManager.Request(Uri.parse(url)).apply {
                        setMimeType(mimetype)
                        val cookies = CookieManager.getInstance().getCookie(url)
                        if (!cookies.isNullOrBlank()) addRequestHeader("Cookie", cookies)
                        addRequestHeader("User-Agent", userAgent)
                        setTitle(guessedName)
                        setDescription("Pobieranie z WAk")
                        setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                        setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "WAk/$guessedName")
                    }
                    val dm = activity.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                    dm.enqueue(req)
                    Toast.makeText(activity, "Pobieranie: $guessedName", Toast.LENGTH_SHORT).show()
                } catch (e: Exception) {
                    Toast.makeText(activity, "Nie udało się pobrać pliku", Toast.LENGTH_SHORT).show()
                    e.printStackTrace()
                }
            }
        }
    }

    fun saveBase64File(dataUrl: String, rawFileName: String, rawMime: String) {
        Thread {
            try {
                val commaIdx = dataUrl.indexOf(',')
                if (commaIdx <= 0) throw IllegalArgumentException("Nieprawidłowy plik")

                val header = dataUrl.substring(0, commaIdx)
                val base64Data = dataUrl.substring(commaIdx + 1)

                val detectedMime = Regex("data:([^;]+);base64").find(header)?.groupValues?.get(1)
                val mime = (detectedMime ?: rawMime).ifBlank { "application/octet-stream" }
                val bytes = Base64.decode(base64Data, Base64.DEFAULT)

                val finalName = buildSafeFileName(rawFileName, mime)

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, finalName)
                        put(MediaStore.Downloads.MIME_TYPE, mime)
                        put(MediaStore.Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/WAk")
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val resolver = activity.contentResolver
                    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                        ?: throw IllegalStateException("Brak dostępu do folderu Pobrane")

                    resolver.openOutputStream(uri)?.use { it.write(bytes) }
                    values.clear()
                    values.put(MediaStore.Downloads.IS_PENDING, 0)
                    resolver.update(uri, values, null, null)
                } else {
                    @Suppress("DEPRECATION")
                    val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "WAk")
                    if (!dir.exists()) dir.mkdirs()
                    FileOutputStream(File(dir, finalName)).use { it.write(bytes) }
                }

                activity.runOnUiThread {
                    Toast.makeText(activity, "Zapisano w Pobrane/WAk: $finalName", Toast.LENGTH_LONG).show()
                }
            } catch (e: Exception) {
                e.printStackTrace()
                activity.runOnUiThread {
                    Toast.makeText(activity, "Błąd zapisu pliku: ${e.message}", Toast.LENGTH_SHORT).show()
                }
            }
        }.start()
    }

    private fun buildSafeFileName(rawName: String, mime: String): String {
        var clean = rawName.replace(Regex("[^a-zA-Z0-9._\\- ]"), "_").trim()
        if (clean.isBlank() || (clean.startsWith("download", ignoreCase = true) && !clean.contains('.'))) {
            clean = "WAk_${System.currentTimeMillis()}"
        }
        val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime)
        if (!ext.isNullOrBlank()) {
            if (clean.endsWith(".bin", ignoreCase = true)) {
                clean = clean.removeSuffix(".bin") + ".$ext"
            } else if (!clean.contains('.')) {
                clean = "$clean.$ext"
            }
        }
        return clean
    }

    // ==================== 3. OTWIERANIE CZATU Z POWIADOMIENIA + HOOK POBIERANIA ====================

    fun onPageFinished() {
        isPageLoaded = true
        injectDownloadNameHook()

        val chat = pendingChatName
        if (!chat.isNullOrBlank()) {
            pendingChatName = null
            webView.postDelayed({ openChatInWebView(chat) }, 700L)
        }
    }

    private fun injectDownloadNameHook() {
        val js = """
            (function() {
                if (window.__wakDlNameHook) return;
                window.__wakDlNameHook = true;
                document.addEventListener('click', function(e) {
                    try {
                        const a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
                        if (a && a.getAttribute('download')) {
                            window.__wakLastDlName = a.getAttribute('download');
                        }
                    } catch (_) {}
                }, true);
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    fun handleIntent(intent: Intent?) {
        if (intent == null) return

        // Kliknięcie w powiadomienie -> otwórz konkretny czat
        val chatName = intent.getStringExtra(EXTRA_CHAT_NAME)
        if (!chatName.isNullOrBlank()) {
            intent.removeExtra(EXTRA_CHAT_NAME)
            if (isPageLoaded) {
                openChatInWebView(chatName)
            } else {
                pendingChatName = chatName
            }
        }

        // Systemowe menu "Udostępnij" (Share Sheet)
        when (intent.action) {
            Intent.ACTION_SEND -> handleSingleShare(intent)
            Intent.ACTION_SEND_MULTIPLE -> handleMultiShare(intent)
        }
    }

    private fun openChatInWebView(chatName: String) {
        val quoted = JSONObject.quote(chatName.trim())
        val js = """
            (function() {
                const target = $quoted;
                if (!target) return;
                const targetLower = target.toLowerCase();
                let attempts = 0;

                function tryClickChat() {
                    attempts++;
                    const pane = document.getElementById('pane-side');
                    if (pane) {
                        const spans = Array.from(pane.querySelectorAll('span[title]'));
                        let match = spans.find(s => (s.getAttribute('title') || '').trim() === target);
                        if (!match) {
                            match = spans.find(s => (s.getAttribute('title') || '').trim().toLowerCase() === targetLower);
                        }
                        if (!match) {
                            match = spans.find(s => (s.getAttribute('title') || '').trim().toLowerCase().includes(targetLower));
                        }
                        if (match) {
                            const row = match.closest('[role="listitem"], [role="row"]') || match;
                            ['mousedown', 'mouseup', 'click'].forEach(ev => {
                                row.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window }));
                            });
                            return;
                        }
                    }
                    if (attempts < 16) {
                        setTimeout(tryClickChat, 500);
                    }
                }
                tryClickChat();
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    // ==================== 4. MENU "UDOSTĘPNIJ" (SHARE SHEET) ====================

    private fun setupShareBanner() {
        val banner = LinearLayout(activity).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            visibility = View.GONE
            elevation = dp(18).toFloat()
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#162133"))
                setStroke(dp(1), Color.parseColor("#25D366"))
                cornerRadius = dp(14).toFloat()
            }
            setPadding(dp(12), dp(10), dp(10), dp(10))
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply {
                gravity = Gravity.TOP
                leftMargin = dp(10)
                rightMargin = dp(10)
                topMargin = dp(10)
            }
        }

        val infoText = TextView(activity).apply {
            setTextColor(Color.WHITE)
            textSize = 13f
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                rightMargin = dp(8)
            }
        }

        val sendBtn = Button(activity).apply {
            text = "Wstaw"
            isAllCaps = false
            setTextColor(Color.WHITE)
            textSize = 13f
            minWidth = 0
            minimumWidth = 0
            minHeight = 0
            minimumHeight = 0
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#25D366"))
                cornerRadius = dp(8).toFloat()
            }
            setPadding(dp(14), dp(8), dp(14), dp(8))
            setOnClickListener { applyPendingShareToActiveChat() }
        }

        val closeBtn = Button(activity).apply {
            text = "✕"
            setTextColor(Color.parseColor("#B0BAC9"))
            textSize = 14f
            minWidth = 0
            minimumWidth = 0
            minHeight = 0
            minimumHeight = 0
            background = null
            setPadding(dp(10), dp(6), dp(6), dp(6))
            setOnClickListener { clearPendingShare() }
        }

        banner.addView(infoText)
        banner.addView(sendBtn)
        banner.addView(closeBtn)

        shareBanner = banner
        shareBannerText = infoText
        root.addView(banner)
    }

    private fun handleSingleShare(intent: Intent) {
        clearPendingShare()
        val streamUri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java)
        val text = intent.getStringExtra(Intent.EXTRA_TEXT)

        if (streamUri != null) {
            copyUriToShareCache(streamUri, intent.type)?.let { pendingShareFiles.add(it) }
        }
        if (!text.isNullOrBlank()) {
            pendingShareText = text
        }
        updateShareBanner()
    }

    private fun handleMultiShare(intent: Intent) {
        clearPendingShare()
        val uris = IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri::class.java)
        uris?.forEach { uri ->
            copyUriToShareCache(uri, intent.type)?.let { pendingShareFiles.add(it) }
        }
        val text = intent.getStringExtra(Intent.EXTRA_TEXT)
        if (!text.isNullOrBlank()) {
            pendingShareText = text
        }
        updateShareBanner()
    }

    private fun copyUriToShareCache(uri: Uri, fallbackMime: String?): SharedFile? {
        return try {
            val resolver = activity.contentResolver
            val mime = resolver.getType(uri) ?: fallbackMime ?: "application/octet-stream"
            var displayName = "plik_${System.currentTimeMillis()}"

            resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    val idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) {
                        val n = c.getString(idx)
                        if (!n.isNullOrBlank()) displayName = n
                    }
                }
            }
            displayName = buildSafeFileName(displayName, mime)

            val cacheFolder = File(activity.cacheDir, "wak_share")
            if (!cacheFolder.exists()) cacheFolder.mkdirs()
            val outFile = File(cacheFolder, "${System.currentTimeMillis()}_$displayName")

            resolver.openInputStream(uri)?.use { input ->
                FileOutputStream(outFile).use { output ->
                    input.copyTo(output)
                }
            } ?: return null

            SharedFile(outFile, displayName, mime)
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    private fun updateShareBanner() {
        val count = pendingShareFiles.size
        val hasText = !pendingShareText.isNullOrBlank()
        if (count == 0 && !hasText) {
            shareBanner?.visibility = View.GONE
            return
        }

        val label = when {
            count == 1 -> "Plik gotowy: ${pendingShareFiles[0].name}\nOtwórz czat i kliknij Wstaw"
            count > 1 -> "Pliki gotowe ($count szt.)\nOtwórz czat i kliknij Wstaw"
            else -> "Tekst/link gotowy\nOtwórz czat i kliknij Wstaw"
        }
        shareBannerText?.text = label
        shareBanner?.visibility = View.VISIBLE
    }

    private fun clearPendingShare() {
        pendingShareFiles.forEach { runCatching { it.file.delete() } }
        pendingShareFiles.clear()
        pendingShareText = null
        shareBanner?.visibility = View.GONE
    }

    private fun applyPendingShareToActiveChat() {
        val filesCopy = pendingShareFiles.toList()
        val textCopy = pendingShareText

        if (filesCopy.isNotEmpty()) {
            val totalBytes = filesCopy.sumOf { it.file.length() }
            if (totalBytes > MAX_SHARE_BYTES) {
                Toast.makeText(activity, "Plik jest za duży (>18 MB) — użyj spinacza w czacie", Toast.LENGTH_LONG).show()
                return
            }

            Toast.makeText(activity, "Wstawiam do czatu...", Toast.LENGTH_SHORT).show()
            Thread {
                try {
                    val arr = JSONArray()
                    for (sf in filesCopy) {
                        val b64 = Base64.encodeToString(sf.file.readBytes(), Base64.NO_WRAP)
                        arr.put(JSONObject().apply {
                            put("name", sf.name)
                            put("mime", sf.mime)
                            put("b64", b64)
                        })
                    }
                    val payload = arr.toString()
                    val js = """
                        (function() {
                            const main = document.getElementById('main');
                            const box = document.querySelector('#main footer div[contenteditable="true"]') || document.querySelector('footer div[contenteditable="true"]');
                            if (!main && !box) return "NO_CHAT";

                            const items = $payload;
                            const dt = new DataTransfer();
                            for (const it of items) {
                                const bin = atob(it.b64);
                                const len = bin.length;
                                const u8 = new Uint8Array(len);
                                for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
                                dt.items.add(new File([u8], it.name, { type: it.mime }));
                            }

                            if (box) {
                                box.focus();
                                try {
                                    const pasteEv = new ClipboardEvent('paste', {
                                        clipboardData: dt,
                                        bubbles: true,
                                        cancelable: true
                                    });
                                    box.dispatchEvent(pasteEv);
                                    return "OK";
                                } catch (_) {}
                            }

                            const dropTarget = main || box;
                            ['dragenter', 'dragover', 'drop'].forEach(type => {
                                const ev = new DragEvent(type, {
                                    dataTransfer: dt,
                                    bubbles: true,
                                    cancelable: true
                                });
                                dropTarget.dispatchEvent(ev);
                            });
                            return "OK";
                        })();
                    """.trimIndent()

                    activity.runOnUiThread {
                        webView.evaluateJavascript(js) { res ->
                            if (res != null && res.contains("NO_CHAT")) {
                                Toast.makeText(activity, "Najpierw kliknij wybrany czat!", Toast.LENGTH_SHORT).show()
                            } else {
                                clearPendingShare()
                            }
                        }
                    }
                } catch (e: Exception) {
                    e.printStackTrace()
                    activity.runOnUiThread {
                        Toast.makeText(activity, "Błąd wstawiania pliku", Toast.LENGTH_SHORT).show()
                    }
                }
            }.start()
        } else if (!textCopy.isNullOrBlank()) {
            val quoted = JSONObject.quote(textCopy)
            val js = """
                (function() {
                    const box = document.querySelector('#main footer div[contenteditable="true"]') || document.querySelector('footer div[contenteditable="true"]');
                    if (!box) return "NO_CHAT";
                    box.focus();
                    document.execCommand('insertText', false, $quoted);
                    return "OK";
                })();
            """.trimIndent()
            webView.evaluateJavascript(js) { res ->
                if (res != null && res.contains("NO_CHAT")) {
                    Toast.makeText(activity, "Najpierw kliknij wybrany czat!", Toast.LENGTH_SHORT).show()
                } else {
                    clearPendingShare()
                }
            }
        }
    }

    private fun dp(value: Int): Int = (value * activity.resources.displayMetrics.density).toInt()

    companion object {
        const val EXTRA_CHAT_NAME = "wak_extra_chat_name"
        private const val RELOCK_TIMEOUT_MS = 60_000L
        private const val MAX_SHARE_BYTES = 18L * 1024L * 1024L
        private const val AUTH_TYPES =
            BiometricManager.Authenticators.BIOMETRIC_WEAK or BiometricManager.Authenticators.DEVICE_CREDENTIAL
    }
}
