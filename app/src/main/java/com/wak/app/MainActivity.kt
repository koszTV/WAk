package com.wak.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.webkit.UserAgentMetadata
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import kotlin.math.abs
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : AppCompatActivity() {

    private data class RemotePluginEntry(
        val file: String,
        val name: String,
        val description: String,
        val enabled: Boolean,
        val optional: Boolean
    )

    private lateinit var webView: WebView
    private lateinit var scriptStore: ScriptStore
    private lateinit var wakFeatures: WakFeatures
    private var desktopChromeMajor: Int = DEFAULT_CHROME_MAJOR
    private var desktopUa: String = buildDesktopUa(DEFAULT_CHROME_MAJOR)

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingWebPermissionRequest: PermissionRequest? = null
    private var lastBackPressTime = 0L
    private var notifCounter = 100

    private val bgHandler = Handler(Looper.getMainLooper())
    private var isAppInBackground = false
    private val bgHeartbeatRunnable = object : Runnable {
        override fun run() {
            if (!isAppInBackground || isFinishing || isDestroyed) return
            try {
                webView.evaluateJavascript("void 0", null)
            } catch (_: Exception) {
            }
            bgHandler.postDelayed(this, BG_HEARTBEAT_MS)
        }
    }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        filePathCallback = null

        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            callback.onReceiveValue(null)
            return@registerForActivityResult
        }

        val data = result.data
        val uris = mutableListOf<Uri>()
        val clip = data?.clipData
        if (clip != null) {
            for (i in 0 until clip.itemCount) {
                clip.getItemAt(i).uri?.let { uris.add(it) }
            }
        } else {
            data?.data?.let { uris.add(it) }
        }
        callback.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
    }

    private val mediaPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val req = pendingWebPermissionRequest ?: return@registerForActivityResult
        pendingWebPermissionRequest = null

        val allGranted = grants.values.all { it }
        try {
            if (allGranted) {
                req.grant(req.resources)
            } else {
                req.deny()
                Toast.makeText(this, "Brak uprawnień mikrofonu/kamery", Toast.LENGTH_SHORT).show()
            }
        } catch (_: Exception) {
        }
    }

    private val notifPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ -> }

    @SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        desktopChromeMajor = detectChromeMajorVersion()
        desktopUa = buildDesktopUa(desktopChromeMajor)

        scriptStore = ScriptStore(this)
        createNotificationChannel()

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#090D1A"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#090D1A"))
        }

        configureWebView(webView)
        root.addView(webView)

        val wakFab = createFloatingButton()
        root.addView(wakFab)

        setContentView(root)

        wakFeatures = WakFeatures(this, root, webView, desktopUa)
        wakFeatures.setupAll(intent)

        requestNotificationPermissionIfNeeded()
        setupBackNavigation()
        startKeepAliveService()

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(WA_URL)
        }
    }

    private fun detectChromeMajorVersion(): Int {
        return try {
            val defaultUa = WebSettings.getDefaultUserAgent(this)
            val match = Regex("Chrome/(\\d+)").find(defaultUa)
            val parsed = match?.groupValues?.getOrNull(1)?.toIntOrNull()
            if (parsed != null && parsed >= DEFAULT_CHROME_MAJOR) parsed else DEFAULT_CHROME_MAJOR
        } catch (_: Exception) {
            DEFAULT_CHROME_MAJOR
        }
    }

    private fun applyDesktopBrowserIdentity(wv: WebView) {
        val majorStr = desktopChromeMajor.toString()
        val fullVer = "$majorStr.0.0.0"

        try {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.USER_AGENT_METADATA)) {
                val brands = listOf(
                    UserAgentMetadata.BrandVersion.Builder()
                        .setBrand("Not(A:Brand")
                        .setMajorVersion("99")
                        .setFullVersion("99.0.0.0")
                        .build(),
                    UserAgentMetadata.BrandVersion.Builder()
                        .setBrand("Google Chrome")
                        .setMajorVersion(majorStr)
                        .setFullVersion(fullVer)
                        .build(),
                    UserAgentMetadata.BrandVersion.Builder()
                        .setBrand("Chromium")
                        .setMajorVersion(majorStr)
                        .setFullVersion(fullVer)
                        .build()
                )
                val metadata = UserAgentMetadata.Builder()
                    .setBrandVersionList(brands)
                    .setFullVersion(fullVer)
                    .setPlatform("Windows")
                    .setPlatformVersion("10.0.0")
                    .setArchitecture("x86")
                    .setModel("")
                    .setMobile(false)
                    .setBitness(64)
                    .setWow64(false)
                    .build()
                WebSettingsCompat.setUserAgentMetadata(wv.settings, metadata)
            }
        } catch (_: Exception) {
        }

        try {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                val spoofJs = """
                    (() => {
                      try {
                        Object.defineProperty(navigator, 'platform', {
                          get: () => 'Win32',
                          configurable: true
                        });
                      } catch (_) {}
                      try {
                        const brands = [
                          { brand: 'Not(A:Brand', version: '99' },
                          { brand: 'Google Chrome', version: '$majorStr' },
                          { brand: 'Chromium', version: '$majorStr' }
                        ];
                        const fullVersionList = [
                          { brand: 'Not(A:Brand', version: '99.0.0.0' },
                          { brand: 'Google Chrome', version: '$fullVer' },
                          { brand: 'Chromium', version: '$fullVer' }
                        ];
                        const fakeUaData = {
                          brands,
                          mobile: false,
                          platform: 'Windows',
                          getHighEntropyValues: async (hints) => {
                            const out = { brands, mobile: false, platform: 'Windows' };
                            const all = {
                              architecture: 'x86',
                              bitness: '64',
                              fullVersionList,
                              model: '',
                              platformVersion: '10.0.0',
                              uaFullVersion: '$fullVer',
                              wow64: false,
                              formFactors: ['Desktop']
                            };
                            if (Array.isArray(hints)) {
                              for (const h of hints) {
                                if (h in all) out[h] = all[h];
                              }
                            }
                            return out;
                          },
                          toJSON: () => ({ brands, mobile: false, platform: 'Windows' })
                        };
                        Object.defineProperty(navigator, 'userAgentData', {
                          get: () => fakeUaData,
                          configurable: true
                        });
                      } catch (_) {}
                      try {
                        if (typeof window.chrome === 'undefined') {
                          window.chrome = {};
                        }
                      } catch (_) {}
                    })();
                """.trimIndent()
                WebViewCompat.addDocumentStartJavaScript(wv, spoofJs, setOf("https://web.whatsapp.com"))
            }
        } catch (_: Exception) {
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView(wv: WebView) {
        WebView.setWebContentsDebuggingEnabled(true)

        // Nie pozwalaj Androidowi zamrażać procesu renderera WebView po zminimalizowaniu apki
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            wv.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        }

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(wv, true)

        wv.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            useWideViewPort = true
            loadWithOverviewMode = false
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            userAgentString = desktopUa
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        applyDesktopBrowserIdentity(wv)

        wv.addJavascriptInterface(WakBridge(), "WAk")

        wv.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val uri = request?.url ?: return false
                val host = uri.host.orEmpty().lowercase()
                if (host.endsWith("whatsapp.com") || host.endsWith("whatsapp.net")) {
                    return false
                }
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    true
                } catch (_: Exception) {
                    false
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (url != null && url.contains("web.whatsapp.com")) {
                    injectAllScripts()
                    injectGithubPlugins()
                    wakFeatures.onPageFinished()
                }
            }
        }

        wv.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback

                val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                    val accept = params?.acceptTypes?.filter { it.isNotBlank() }
                    if (!accept.isNullOrEmpty() && accept.size == 1 && accept[0].contains("/")) {
                        type = accept[0]
                    }
                    if (params?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                }
                return try {
                    wakFeatures.suppressLockOnce()
                    fileChooserLauncher.launch(Intent.createChooser(intent, "Wybierz plik"))
                    true
                } catch (_: Exception) {
                    filePathCallback = null
                    false
                }
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                val req = request ?: return
                runOnUiThread {
                    val needed = mutableListOf<String>()
                    if (req.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) {
                        if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                            needed.add(Manifest.permission.RECORD_AUDIO)
                        }
                    }
                    if (req.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
                        if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                            needed.add(Manifest.permission.CAMERA)
                        }
                    }

                    if (needed.isEmpty()) {
                        try {
                            req.grant(req.resources)
                        } catch (_: Exception) {
                        }
                    } else {
                        pendingWebPermissionRequest = req
                        wakFeatures.suppressLockOnce()
                        mediaPermissionLauncher.launch(needed.toTypedArray())
                    }
                }
            }

            override fun onPermissionRequestCanceled(request: PermissionRequest?) {
                if (pendingWebPermissionRequest === request) {
                    pendingWebPermissionRequest = null
                }
            }
        }
    }

    private fun injectAllScripts() {
        if (scriptStore.isMobileViewEnabled()) {
            val mobileJs = scriptStore.readAssetScript("wa_mobile_view.js")
            if (mobileJs.isNotBlank()) {
                evalSafe("WA Mobile View", mobileJs)
            }
        }

        val scripts = scriptStore.loadAll()
        for (s in scripts) {
            if (s.enabled && s.code.isNotBlank()) {
                evalSafe(s.name, s.code)
            }
        }
    }

    private fun evalSafe(name: String, rawJs: String) {
        val escapedName = name.replace("\\", "\\\\").replace("'", "\\'")
        val wrapped = "try {\n$rawJs\n} catch (e) { console.error('[WAk Error in $escapedName]', e); }"
        webView.evaluateJavascript(wrapped, null)
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun createFloatingButton(): ImageButton {
        val sizePx = dp(44)
        val marginPx = dp(12)
        val slop = ViewConfiguration.get(this).scaledTouchSlop

        val btn = ImageButton(this).apply {
            setImageResource(R.drawable.ic_wak_fab)
            setBackgroundResource(R.drawable.bg_wak_fab)
            scaleType = ImageView.ScaleType.CENTER_INSIDE
            setPadding(dp(8), dp(8), dp(8), dp(8))
            contentDescription = "WAk Menedżer skryptów"
            elevation = dp(10).toFloat()
            alpha = 0.88f
            layoutParams = FrameLayout.LayoutParams(sizePx, sizePx).apply {
                gravity = Gravity.END or Gravity.BOTTOM
                rightMargin = marginPx
                bottomMargin = dp(82)
            }
        }

        var dX = 0f
        var dY = 0f
        var startRawX = 0f
        var startRawY = 0f
        var moved = false

        btn.setOnTouchListener { v, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    dX = v.x - event.rawX
                    dY = v.y - event.rawY
                    startRawX = event.rawX
                    startRawY = event.rawY
                    moved = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    if (abs(event.rawX - startRawX) > slop || abs(event.rawY - startRawY) > slop) {
                        moved = true
                    }
                    if (moved) {
                        val parent = v.parent as ViewGroup
                        val nextX = (event.rawX + dX).coerceIn(0f, (parent.width - v.width).toFloat())
                        val nextY = (event.rawY + dY).coerceIn(0f, (parent.height - v.height).toFloat())
                        v.x = nextX
                        v.y = nextY
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) {
                        openScriptsManager()
                    }
                    true
                }
                else -> false
            }
        }

        return btn
    }

    private fun openScriptsManager() {
        ScriptsManagerDialog(
            context = this,
            store = scriptStore,
            onReloadRequested = { webView.reload() },
            onSyncRemotePlugins = { done -> syncRemotePluginsCatalog(done) }
        ).show()
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript("(function(){ return window.__wakHandleBack ? window.__wakHandleBack() : false; })()") { res ->
                    if (res == "true") return@evaluateJavascript
                    val now = System.currentTimeMillis()
                    if (now - lastBackPressTime < 2000L) {
                        finish()
                    } else {
                        lastBackPressTime = now
                        Toast.makeText(this@MainActivity, "Naciśnij Wstecz ponownie, aby wyjść", Toast.LENGTH_SHORT).show()
                    }
                }
            }
        })
    }

    private fun createNotificationChannel() {
        val channel = NotificationChannel(
            NOTIF_CHANNEL_ID,
            "Wiadomości WAk",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Powiadomienia ze skryptów WAk"
        }
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(channel)
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                wakFeatures.suppressLockOnce()
                notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun showNativeNotification(title: String, body: String) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        val reqCode = notifCounter++
        val launchIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(WakFeatures.EXTRA_CHAT_NAME, title)
        }
        val pi = PendingIntent.getActivity(
            this,
            reqCode,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notif = NotificationCompat.Builder(this, NOTIF_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_wak_fab)
            .setContentTitle(title.ifBlank { "WAk" })
            .setContentText(body)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()

        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(reqCode, notif)
    }

    inner class WakBridge {
        @JavascriptInterface
        fun openManager() {
            runOnUiThread { openScriptsManager() }
        }

        @JavascriptInterface
        fun reload() {
            runOnUiThread { webView.reload() }
        }

        @JavascriptInterface
        fun toast(message: String) {
            runOnUiThread {
                Toast.makeText(this@MainActivity, message, Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun notify(title: String, body: String) {
            runOnUiThread { showNativeNotification(title, body) }
        }

        @JavascriptInterface
        fun saveBase64File(dataUrl: String, fileName: String, mimeType: String) {
            wakFeatures.saveBase64File(dataUrl, fileName, mimeType)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        wakFeatures.handleIntent(intent)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onResume() {
        super.onResume()
        isAppInBackground = false
        bgHandler.removeCallbacks(bgHeartbeatRunnable)
        startKeepAliveService()
        wakFeatures.onActivityResume()
    }

    override fun onStop() {
        super.onStop()
        isAppInBackground = true
        bgHandler.removeCallbacks(bgHeartbeatRunnable)
        bgHandler.postDelayed(bgHeartbeatRunnable, BG_HEARTBEAT_MS)
        wakFeatures.onActivityStop()
    }

    private fun startKeepAliveService() {
        try {
            ContextCompat.startForegroundService(this, Intent(this, KeepAliveService::class.java))
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    override fun onDestroy() {
        isAppInBackground = false
        bgHandler.removeCallbacks(bgHeartbeatRunnable)
        if (isFinishing) {
            stopService(Intent(this, KeepAliveService::class.java))
        }
        webView.destroy()
        super.onDestroy()
    }

    private fun dp(value: Int): Int {
        return (value * resources.displayMetrics.density).toInt()
    }

    private fun fetchRemotePluginEntries(): List<RemotePluginEntry> {
        val bust = "?t=${System.currentTimeMillis()}"
        val listText = fetchText(GITHUB_PLUGINS_BASE + "List.json" + bust)
        val list = JSONArray(listText)
        val entries = mutableListOf<RemotePluginEntry>()
        val optionalCatalog = mutableListOf<RemotePlugin>()

        for (i in 0 until list.length()) {
            val item = list.optJSONObject(i) ?: continue
            val file = item.optString("file", "").trim()
            if (file.isEmpty()) continue
            val name = item.optString("name", file).trim().ifBlank { file }
            val desc = item.optString("description", "").trim()
            val enabled = item.optBoolean("enabled", false)
            val optional = item.optBoolean("optional", false)

            entries.add(RemotePluginEntry(file, name, desc, enabled, optional))
            if (optional) {
                optionalCatalog.add(
                    RemotePlugin(
                        file = file,
                        name = name,
                        description = desc,
                        defaultEnabled = enabled
                    )
                )
            }
        }

        scriptStore.saveRemotePluginsCatalog(optionalCatalog)
        return entries
    }

    private fun syncRemotePluginsCatalog(onDone: (Boolean) -> Unit) {
        Thread {
            val ok = try {
                fetchRemotePluginEntries()
                true
            } catch (e: Exception) {
                e.printStackTrace()
                false
            }
            runOnUiThread { onDone(ok) }
        }.start()
    }

    private fun injectGithubPlugins() {
        Thread {
            try {
                val entries = fetchRemotePluginEntries()
                val bust = "?t=${System.currentTimeMillis()}"

                for (entry in entries) {
                    val shouldLoad = if (entry.optional) {
                        scriptStore.isRemotePluginEnabled(
                            RemotePlugin(
                                file = entry.file,
                                name = entry.name,
                                description = entry.description,
                                defaultEnabled = entry.enabled
                            )
                        )
                    } else {
                        entry.enabled
                    }

                    if (!shouldLoad) continue

                    try {
                        val code = fetchText(GITHUB_PLUGINS_BASE + entry.file + bust)
                        webView.post {
                            evalSafe(entry.name, code)
                        }
                    } catch (e: Exception) {
                        e.printStackTrace()
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }.start()
    }

    private fun fetchText(urlStr: String): String {
        val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
            connectTimeout = 10000
            readTimeout = 10000
            useCaches = false
            setRequestProperty("Cache-Control", "no-cache")
        }
        return try {
            if (conn.responseCode !in 200..299) error("HTTP ${conn.responseCode}")
            conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
        } finally {
            conn.disconnect()
        }
    }

    companion object {
        private const val WA_URL = "https://web.whatsapp.com"
        private const val NOTIF_CHANNEL_ID = "wak_messages"
        private const val GITHUB_PLUGINS_BASE = "https://raw.githubusercontent.com/koszTV/WAk/main/plugins/"
        private const val BG_HEARTBEAT_MS = 45_000L
        private const val DEFAULT_CHROME_MAJOR = 145

        private fun buildDesktopUa(major: Int): String =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/$major.0.0.0 Safari/537.36"
    }
}
