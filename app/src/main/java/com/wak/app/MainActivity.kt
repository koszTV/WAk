package com.wak.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Bitmap
import android.content.pm.ApplicationInfo
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.ViewConfiguration
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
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
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import kotlin.math.abs
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private val uiSession = java.util.UUID.randomUUID().toString()
    private lateinit var scriptStore: ScriptStore
    private lateinit var packRepository: PluginPackRepository
    private lateinit var activePack: PluginPack
    /** Set only when the scripts go into a page; a refused reload leaves it as it was. */
    private var runningPage: RunningPage? = null
    private var hub: WakHubDialog? = null
    private var pageGeneration = 0L
    private var injectedGeneration = -1L
    private var callDiagnostics: CallDiagnosticsDialog? = null
    private lateinit var callIsolation: CallIsolationExperiment
    private var callMic = CallMic.AUTO
    private var callBanner: CallLiveBanner? = null
    private var callAudioRoute: CallAudioRouteSession? = null
    private var callMicMonitor: CallMicMonitor? = null
    private val callSpeaker by lazy { CallSpeaker(this) { callBanner?.isInCall == true } }
    private var callModeOffered = false
    private var callTrial = false
    // Calls work; add-ons, bridge and notifications stay unless this is the trial.
    private val callsActive get() = callIsolation.status == CallIsolationStatus.ACTIVE
    private val callCompatibilityActive get() = callsActive && callTrial
    private val callCompatibilityBlocked get() = callIsolation.status == CallIsolationStatus.BLOCKED
    private val callCompatibilityRestricted get() = callCompatibilityActive || callCompatibilityBlocked
    // Session-local comparison switch. Never edits plugin preferences or the saved pack.
    private var comparisonCleanRequested = false
    private var comparisonCleanActive = false
    private var documentSafeMode = false
    private var documentPluginCount = 0
    private var documentCustomCount = 0
    private var documentPackFingerprint = ""
    private lateinit var wakFeatures: WakFeatures
    private lateinit var speech: SpeechFeature
    private val tilt by lazy { TiltSensor(this) }
    private val pluginStorage by lazy { PluginStorage(java.io.File(noBackupFilesDir, "plugin-data")) }
    private var desktopChromeMajor: Int = DEFAULT_CHROME_MAJOR
    private var desktopUa: String = WakBrowserIdentity.buildDesktopUa(DEFAULT_CHROME_MAJOR)

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private val captureLog by lazy {
        val prefs = getSharedPreferences("wak_capture_log", MODE_PRIVATE)
        CaptureLog({ prefs.getString("lines", "").orEmpty() }, { prefs.edit().putString("lines", it).apply() },
            uptime = android.os.SystemClock::elapsedRealtime)
    }
    private fun noteRefusal(req: PermissionRequest, who: CaptureLog.Who, code: String) = captureLog.refused(
        req.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE),
        req.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE), who, code)
    private var lastBackPressTime = 0L
    private var notifCounter = 100
    private var nativeNotifications: WakNotifications? = null
    private var notificationScript: ScriptHandler? = null
    private var notificationSource: String? = null
    private val bridgeKey = java.util.UUID.randomUUID().toString()
    private val bridgeScript by lazy { PageBridge.script(bridgeKey, PageBridge.methods(WakBridge::class.java)) }
    private val notificationSecret = java.util.UUID.randomUUID().toString()
    private var notificationBridgeReady = false
    private var pendingNotificationChat: String? = null
    private var pendingAnswer: Pair<String, Long>? = null

    private var hubButton: ImageButton? = null
    private val restoreHubButton = Runnable { setHubButtonCovered(false) }
    private val bgHandler = Handler(Looper.getMainLooper())
    private var isAppInBackground = false
    private var pageGone = false
    private val gaps = GapTracker()
    private val bgHeartbeatRunnable = object : Runnable {
        override fun run() {
            if (!isAppInBackground || isFinishing || isDestroyed) return
            try {
                if (notificationsReady()) webView.evaluateJavascript("(()=>{ const w=window.__wakNotificationsV3; w?.scan?.(); return w?.status?.().beat || 0; })()") {
                    noteBeat(it)
                }
            } catch (_: Exception) {
            }
            bgHandler.postDelayed(this, BG_HEARTBEAT_MS)
        }
    }

    /** The page's own clock; a pause means that no message could have arrived. */
    private fun noteBeat(raw: String?) {
        val beat = raw?.toDoubleOrNull()?.toLong() ?: return
        gaps.beat(beat)?.let { BackgroundJournal.gap(applicationContext, it, "WAk zwinięty") }
    }

    private fun setPageHidden(hidden: Boolean) {
        if (!(webView as WakWebView).awake || pageGone) return
        webView.evaluateJavascript("window.__wakPageHidden?.($hidden)", null)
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

    private val mediaPermissionLauncher: androidx.activity.result.ActivityResultLauncher<Array<String>> = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { grants -> captureQueue.answered(grants) }

    private val captureQueue: CaptureQueue<PermissionRequest> = CaptureQueue(
        missing = { req ->
            buildSet {
                if (req.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) add(Manifest.permission.RECORD_AUDIO)
                if (req.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) add(Manifest.permission.CAMERA)
            }.filterTo(linkedSetOf()) { ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED }
        },
        ask = { needed ->
            wakFeatures.suppressLockOnce()
            mediaPermissionLauncher.launch(needed.toTypedArray())
        },
        grant = { req, asked ->
            try {
                if (asked && !(isWhatsAppOrigin(req.origin.toString()) && isWhatsAppOrigin(webView.url))) {
                    noteRefusal(req, CaptureLog.Who.WAK, "inna-strona-po-pytaniu")
                    req.deny()
                } else {
                    req.grant(req.resources)
                    if (req.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) callAudioRoute?.prepare()
                }
            } catch (e: Exception) {
                noteRefusal(req, CaptureLog.Who.WAK, "blad-" + e.javaClass.simpleName)
            }
        },
        refuse = { req, why, answers ->
            noteRefusal(req, CaptureLog.Who.ANDROID, when {
                why == CaptureQueue.Why.INTERRUPTED -> "pytanie-przerwane"
                // Android refuses without a question when the user has blocked it before.
                answers.any { !it.value && !shouldShowRequestPermissionRationale(it.key) } -> "brak-zgody-bez-pytania"
                else -> "brak-zgody"
            })
            runCatching { req.deny() }
            Toast.makeText(this, "Brak uprawnień mikrofonu/kamery", Toast.LENGTH_SHORT).show()
        },
        later = { askAgainSoon() }
    )

    /** After an interrupted question: again when WAk is on the screen and nothing else is asked over it. */
    private fun askAgainSoon() {
        bgHandler.postDelayed({
            if (!isFinishing && !isDestroyed && lifecycle.currentState.isAtLeast(androidx.lifecycle.Lifecycle.State.RESUMED)) captureQueue.resume()
        }, 400L)
    }

    private val notifPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ -> }

    /**
     * In the list of recent apps WAk is a plain card in the colour of its lock screen. The system may take the picture of the app only while WAk
     * is covered with that colour; a Samsung ignores the colour of an app that forbids the picture and paints its own grey. When there was no time
     * to cover, the picture stays forbidden, so the chat is never seen there. Screenshots and recordings of the open app still work.
     */
    private fun hideInRecents() {
        if (Build.VERSION.SDK_INT < 33) return
        setRecentsScreenshotEnabled(false)
        setTaskDescription(android.app.ActivityManager.TaskDescription.Builder().setBackgroundColor(RECENTS_COLOR).build())
        androidx.core.content.ContextCompat.registerReceiver(this, leaving, android.content.IntentFilter(@Suppress("DEPRECATION") Intent.ACTION_CLOSE_SYSTEM_DIALOGS),
            androidx.core.content.ContextCompat.RECEIVER_NOT_EXPORTED)
    }

    private var recentsCover: View? = null
    private var coverForList = false
    private val leaving = object : android.content.BroadcastReceiver() {
        override fun onReceive(context: android.content.Context, intent: Intent) {
            if (isAppInBackground) return // somebody uses another app
            when (intent.getStringExtra("reason")) {
                "recentapps", "gestureNav" -> cover(true)
                "homekey" -> cover(false)
            }
        }
    }

    /** [list]: recent apps are opening; the app may then stay visible, without focus, for as long as the list is open. */
    private fun cover(list: Boolean) {
        if (Build.VERSION.SDK_INT < 33 || isFinishing) return
        coverForList = coverForList || list
        val decor = window.decorView as ViewGroup
        if (recentsCover == null) {
            val view = View(this).apply { setBackgroundColor(RECENTS_COLOR) }
            recentsCover = view
            // Only when the covered frame is really on the screen. A frame that was merely sent there came too late, and the card showed the chat.
            val shown = android.view.SurfaceControl.Transaction()
            shown.addTransactionCommittedListener(mainExecutor) { if (recentsCover === view) setRecentsScreenshotEnabled(true) }
            decor.addView(view, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
            window.rootSurfaceControl?.applyTransactionOnDraw(shown)
        }
        // WAk did not leave after all, for example only a question about a permission appeared over it.
        decor.postDelayed({ if (!isAppInBackground && (hasWindowFocus() || !coverForList)) uncover() }, 1500L)
    }
    private fun uncover() {
        val view = recentsCover ?: return
        setRecentsScreenshotEnabled(false)
        (window.decorView as ViewGroup).removeView(view)
        recentsCover = null
        coverForList = false
    }

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        cover(false)
    }

    @SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        KeepAliveService.attachUi(uiSession)

        desktopChromeMajor = WakBrowserIdentity.detectChromeMajorVersion(this)
        desktopUa = WakBrowserIdentity.buildDesktopUa(desktopChromeMajor)

        scriptStore = ScriptStore(this)
        packRepository = PluginPackRepository(this)
        activePack = packRepository.loadActive()
        createNotificationChannel()
        hideInRecents()

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#090D1A"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        webView = WakWebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#090D1A"))
        }

        // The opt-in is consumed once, in memory, by the newly created Activity.
        // No change to pairing, WebView profile, persisted plugin settings or cookies.
        val requestedMode = pendingCallCompatibility.also { pendingCallCompatibility = null }
        callMic = pendingCallMic
        val supportsIsolationApi = WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE) &&
            WebViewFeature.isFeatureSupported(WebViewFeature.CROSS_ORIGIN_ISOLATED_ALLOWLIST)
        callIsolation = CallIsolationExperiment(if (supportsIsolationApi) object : CallIsolationProfile {
            override fun read(): Set<String> = WebViewCompat.getProfile(webView).getCrossOriginIsolatedAllowlist()
            override fun write(origins: Set<String>) {
                WebViewCompat.getProfile(webView).setCrossOriginIsolatedAllowlist(origins)
            }
        } else null)
        callTrial = requestedMode == true
        callIsolation.configure(callTrial || scriptStore.callsEnabled())
        if (callsActive && callMic == CallMic.SYSTEM) callAudioRoute = CallAudioRouteSession(this, webView) {
            callsActive && !isAppInBackground && !isFinishing && !isDestroyed &&
                isWhatsAppOrigin(webView.url) && ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        }
        if (callsActive) callMicMonitor = CallMicMonitor(this) {
            if (callBanner?.isInCall == true) Toast.makeText(this, "Android wyciszył jedno z nagrań. Jeśli nagrywasz ekran, wyłącz to, bo rozmówca może Cię nie słyszeć.", Toast.LENGTH_LONG).show()
        }.also { it.start() }
        configureWebView(webView)
        root.addView(webView)

        val wakFab = createFloatingButton()
        root.addView(wakFab)
        hubButton = wakFab
        showHubIcon()
        root.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
            scriptStore.hubPosition()?.let { (x, y) ->
                wakFab.x = x.coerceIn(0f, (root.width - wakFab.width).coerceAtLeast(0).toFloat())
                // Above the message bar while typing, so it never covers the send button.
                val typing = androidx.core.view.ViewCompat.getRootWindowInsets(root)
                    ?.isVisible(androidx.core.view.WindowInsetsCompat.Type.ime()) == true
                val free = root.height - wakFab.height - (if (typing) dp(68) else 0)
                wakFab.y = y.coerceIn(0f, free.coerceAtLeast(0).toFloat())
            }
        }

        if (callsActive) callBanner = CallLiveBanner(this, root, webView, !callTrial, { callMicMonitor?.use }, { active ->
            KeepAliveService.setCall(this, active)
            if (!active) callSpeaker.release()
        }) { openCallDiagnostics() }.also { it.start() }

        setContentView(root)

        wakFeatures = WakFeatures(this, root, webView, desktopUa) { openPendingNotificationChat() }
        speech = SpeechFeature(this, webView) { !pageGone && isWhatsAppOrigin(webView.url) }
        wakFeatures.setupAll(intent)
        captureNotificationChat(intent)

        requestNotificationPermissionIfNeeded()
        setupBackNavigation()
        startKeepAliveService()

        if (callCompatibilityBlocked) {
            Toast.makeText(this, "Nie udało się przywrócić zabezpieczenia WebView. Uruchom WAk ponownie.", Toast.LENGTH_LONG).show()
            finish()
        } else {
            // Starting the experiment or restoring normal mode always creates a fresh
            // document before any site scripts run; never enable on an existing page.
            if (savedInstanceState != null && !savedInstanceState.getBoolean("wak.page.gone") && requestedMode == null && !callsActive && !savedInstanceState.getBoolean("wak.call.compatibility")) {
                webView.restoreState(savedInstanceState)
            } else {
                webView.loadUrl(WA_URL)
            }
            if (requestedMode == true) {
                Toast.makeText(this, if (callsActive)
                    "Próba bez dodatków włączona. Otwórz czat i dotknij słuchawki."
                    else "Nie włączono próby: ${callIsolation.status.label}", Toast.LENGTH_LONG).show()
            } else if (requestedMode == false) {
                Toast.makeText(this, when {
                    callsActive -> "Połączenia są włączone. Otwórz czat i dotknij słuchawki."
                    scriptStore.callsEnabled() -> "Nie udało się włączyć połączeń: ${callIsolation.status.label}"
                    else -> "Przywrócono zwykły tryb WAk."
                }, Toast.LENGTH_LONG).show()
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView(wv: WebView) {
        WebView.setWebContentsDebuggingEnabled((applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0)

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
            allowFileAccess = !callCompatibilityRestricted
            allowContentAccess = !callCompatibilityRestricted
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = if (callsActive || callCompatibilityRestricted) WebSettings.MIXED_CONTENT_NEVER_ALLOW
                else WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            useWideViewPort = true
            loadWithOverviewMode = false
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            userAgentString = desktopUa
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        WakBrowserIdentity.applyDesktopBrowserIdentity(wv, desktopChromeMajor)

        // Explicit experimental opt-in; verified microphone status adapter.
        // The script does not request capture, force unmute or use a native bridge.
        if (callsActive && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            runCatching {
                val canAdaptAudio = ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) ==
                    PackageManager.PERMISSION_GRANTED
                val trace = assets.open("wak-call-audio-trace.js").bufferedReader(Charsets.UTF_8).use { it.readText() }
                    .let { if (canAdaptAudio) it.replace("const adaptPermission = false;", "const adaptPermission = true;") else it }
                    .let { callMic.configure(it) }
                    .replace("const autoCheck = false;", "const autoCheck = true;")
                WebViewCompat.addDocumentStartJavaScript(wv, trace, setOf("https://web.whatsapp.com:443"))
            }
        }
        // The trial has no native JS bridge. Everyday calls keep it: the user accepted that
        // separately, and only the exact WhatsApp Web page may load in this WebView.
        if (!callCompatibilityRestricted) {
            wv.addJavascriptInterface(WakBridge(), PageBridge.RAW)
            // Before any other script: they expect window.WAk. An old WebView gets it in injectPlugins.
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) runCatching {
                WebViewCompat.addDocumentStartJavaScript(wv, bridgeScript, setOf(PageBridge.ORIGIN))
            }
            setupNativeNotifications(wv)
            // Keep the page running off screen only when it can be told that nobody is looking.
            if (notificationBridgeReady) (wv as? WakWebView)?.awake = runCatching {
                val source = assets.open("wak-page-visibility.js").bufferedReader(Charsets.UTF_8).use { it.readText() }
                WebViewCompat.addDocumentStartJavaScript(wv, source, setOf("https://web.whatsapp.com:443"))
            }.isSuccess
        }

        wv.webViewClient = object : WebViewClient() {
            // Without this Android closes the whole app together with the page process.
            override fun onRenderProcessGone(view: WebView?, detail: RenderProcessGoneDetail?): Boolean {
                if (view !== webView || pageGone) return true
                pageGone = true
                val now = android.os.SystemClock.elapsedRealtime()
                val again = lastPageGone > 0L && now - lastPageGone < 60_000L
                lastPageGone = now
                BackgroundJournal.add(applicationContext, "strona padła" + (if (isAppInBackground) ", WAk zwinięty" else ""))
                bgHandler.removeCallbacks(bgHeartbeatRunnable)
                bgHandler.post {
                    if (isFinishing || isDestroyed) return@post
                    // In the background the service takes over; never restart in a tight loop.
                    if (again || (isAppInBackground && KeepAliveService.backgroundEnabled(this@MainActivity))) {
                        if (!isAppInBackground) Toast.makeText(this@MainActivity, "Strona WhatsApp zatrzymała się. Otwórz WAk ponownie.", Toast.LENGTH_LONG).show()
                        finish()
                    } else recreate()
                }
                return true
            }

            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val uri = request?.url ?: return false
                if (callCompatibilityBlocked) return true
                // The experimental renderer may only navigate its main frame to the
                // exact trusted site. Do not keep other sites in the same context.
                if (callCompatibilityActive && !isWhatsAppOrigin(uri.toString())) return true
                if (callsActive && request?.isForMainFrame == true && !isWhatsAppOrigin(uri.toString())) {
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                    return true
                }
                val host = uri.host.orEmpty().lowercase()
                if (uri.scheme == "https" && (host == "whatsapp.com" || host.endsWith(".whatsapp.com") ||
                        host == "whatsapp.net" || host.endsWith(".whatsapp.net"))) {
                    return false
                }
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    true
                } catch (_: Exception) {
                    false
                }
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                if (callCompatibilityRestricted && !isWhatsAppOrigin(url)) {
                    view?.stopLoading()
                    return
                }
                nativeNotifications?.resetPage()
                pageGeneration++
                documentPluginCount = 0
                documentCustomCount = 0
                comparisonCleanActive = false
                documentSafeMode = false
                documentPackFingerprint = ""
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (isWhatsAppOrigin(url) && isWhatsAppOrigin(wv.url) && injectedGeneration != pageGeneration) {
                    injectedGeneration = pageGeneration
                    captureLog.pageLoaded()
                    comparisonCleanActive = comparisonCleanRequested || callCompatibilityActive
                    documentSafeMode = !comparisonCleanActive && scriptStore.isSafeMode()
                    documentPackFingerprint = activePack.fingerprint.take(12)
                    if (!comparisonCleanActive) {
                        // Idempotent recovery if restored state or an early page
                        // initialization prevented document-start installation.
                        notificationSource?.takeIf { notificationsReady() }?.let {
                            wv.evaluateJavascript(it, null)
                        }
                        injectPlugins()
                    }
                    if (isAppInBackground) setPageHidden(true)
                    if (!callCompatibilityActive) wakFeatures.onPageFinished()
                    openPendingNotificationChat()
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
                // Pictures and films come from the gallery of Android; the file window stays for the rest and for phones without a gallery.
                val gallery = MediaPick.kind(params?.acceptTypes)?.takeIf { scriptStore.galleryPicker() }
                    ?.let { MediaPick.intent(this@MainActivity, it, params?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) }
                val files = Intent.createChooser(intent, "Wybierz plik")
                return try {
                    wakFeatures.suppressLockOnce()
                    try {
                        fileChooserLauncher.launch(gallery ?: files)
                    } catch (_: ActivityNotFoundException) {
                        fileChooserLauncher.launch(files)
                    }
                    true
                } catch (_: Exception) {
                    filePathCallback = null
                    false
                }
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                val req = request ?: return
                runOnUiThread {
                    if (!isWhatsAppOrigin(req.origin.toString()) ||
                        (callCompatibilityRestricted && (!callCompatibilityActive || !isWhatsAppOrigin(wv.url) ||
                            req.resources.isEmpty() || req.resources.any {
                                it != PermissionRequest.RESOURCE_AUDIO_CAPTURE && it != PermissionRequest.RESOURCE_VIDEO_CAPTURE
                            }))) {
                        android.util.Log.w("WAk", "Odmowa mikrofonu lub kamery: ${req.origin}, tryb zgodności $callCompatibilityActive/$callCompatibilityBlocked")
                        noteRefusal(req, CaptureLog.Who.WAK, if (isWhatsAppOrigin(req.origin.toString())) "tryb-polaczen" else "inna-strona")
                        req.deny()
                        return@runOnUiThread
                    }
                    captureQueue.add(req)
                }
            }

            override fun onPermissionRequestCanceled(request: PermissionRequest?) {
                if (request != null && captureQueue.cancel(request)) noteRefusal(request, CaptureLog.Who.PAGE, "wycofana-prosba")
            }
        }
    }

    private fun isWhatsAppOrigin(url: String?): Boolean {
        if (url == null) return false
        val uri = Uri.parse(url)
        return uri.scheme == "https" && uri.host.equals("web.whatsapp.com", ignoreCase = true) &&
            (uri.port == -1 || uri.port == 443)
    }

    private fun injectPlugins() {
        val safe = scriptStore.isSafeMode()
        runningPage = RunningPage.of(activePack, scriptStore)
        val entries = activePack.entries.filter { entry ->
            if (entry.optional) !safe && scriptStore.isRemotePluginEnabled(entry.asRemotePlugin()) else entry.enabled
        }
        val custom = if (safe) emptyList() else scriptStore.loadAll().filter { it.enabled && it.code.isNotBlank() }
        documentPluginCount = entries.count { it.file != "notify-bridge.js" || notificationScript == null }
        documentCustomCount = custom.size
        if (!callCompatibilityRestricted) webView.evaluateJavascript(bridgeScript, null) // does nothing when the page already has it
        // Each navigation gets a token. Queued JavaScript from an old document cannot run in a new one.
        val token = JSONObject.quote(java.util.UUID.randomUUID().toString())
        val css = if (scriptStore.hideShortcutIcons()) "[data-wak-hub-shortcut='1']{display:none!important;}" else ""
        val acCss = if (entries.any { it.file == "anti-clutter.js" }) {
            "#wak-bottom-nav>.wbn-tab[data-tab='status'],#wak-bottom-nav>.wbn-tab[data-tab='channels']," +
                "#wak-bottom-nav>.wbn-tab[data-tab='communities'],#wak-meta-fab{display:none!important;}"
        } else ""
        val quotedCss = JSONObject.quote(css)
        val quotedAcCss = JSONObject.quote(acCss)
        webView.evaluateJavascript("""
            (() => {
                if (location.origin !== "https://web.whatsapp.com") return;
                if (window.__wakBootToken) return;
                window.__wakBootToken = $token;
                const style = document.createElement("style");
                style.id = "wak-boot-ui";
                style.textContent = $quotedCss;
                (document.head || document.documentElement).appendChild(style);
                const preflight = document.createElement("style");
                preflight.id = "wak-ac-preflight";
                preflight.textContent = $quotedAcCss;
                (document.head || document.documentElement).appendChild(preflight);
            })();
        """.trimIndent(), null)

        // The richer notification bridge is bundled and origin-scoped; never let a
        // remote/older plugin overwrite its document-start Notification handler.
        for (entry in entries) {
            if (entry.file == "notify-bridge.js" && notificationScript != null) continue
            evalSafe(entry.name, entry.code, token)
        }
        for (s in custom) evalSafe(s.name, s.code, token)
    }

    private fun evalSafe(name: String, rawJs: String, token: String) {
        val label = JSONObject.quote("[WAk Error in $name]")
        val wrapped = """
            if (location.origin === "https://web.whatsapp.com" && window.__wakBootToken === $token) {
                try {
                    $rawJs
                } catch (e) { console.error($label, e); }
            }
        """.trimIndent()
        webView.evaluateJavascript(wrapped, null)
    }

    private fun hubIconFile() = java.io.File(filesDir, "hub-icon.png")

    private fun isSmallPicture(bytes: ByteArray): Boolean {
        val size = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
        android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size, size)
        return size.outWidth in 1..512 && size.outHeight in 1..512
    }

    /** The picture belongs to the look editor; with the editor off the penguin comes back. */
    private fun showHubIcon() {
        val button = hubButton ?: return
        val editor = scriptStore.loadRemotePluginsCatalog().firstOrNull { it.file == "theme-studio.js" }
        val allowed = !callCompatibilityRestricted && !scriptStore.isSafeMode() && (editor == null || scriptStore.isRemotePluginEnabled(editor))
        val bytes = if (allowed) runCatching { hubIconFile().takeIf { it.length() in 1..300_000L }?.readBytes() }.getOrNull() else null
        val picture = bytes?.takeIf { isSmallPicture(it) }?.let { android.graphics.BitmapFactory.decodeByteArray(it, 0, it.size) }
        if (picture != null) button.setImageBitmap(picture) else button.setImageResource(R.drawable.ic_wak_fab)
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
            contentDescription = "Otwórz WAk Hub"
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

        btn.setOnClickListener { openScriptsManager() }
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
                        val nextX = (event.rawX + dX).coerceIn(0f, (parent.width - v.width).coerceAtLeast(0).toFloat())
                        val nextY = (event.rawY + dY).coerceIn(0f, (parent.height - v.height).coerceAtLeast(0).toFloat())
                        v.x = nextX
                        v.y = nextY
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) {
                        v.performClick()
                    } else {
                        scriptStore.saveHubPosition(v.x, v.y)
                    }
                    true
                }
                MotionEvent.ACTION_CANCEL -> true
                else -> false
            }
        }

        return btn
    }

    /**
     * The page reports an open menu or window so the penguin does not cover it.
     * The Hub is the way to safe mode, so it can never stay hidden: the page must
     * repeat the signal, otherwise the button returns by itself.
     */
    private fun setHubButtonCovered(covered: Boolean) {
        val button = hubButton ?: return
        button.removeCallbacks(restoreHubButton)
        val hide = covered && !isFinishing && !isDestroyed && isWhatsAppOrigin(webView.url)
        button.visibility = if (hide) View.INVISIBLE else View.VISIBLE
        if (hide) button.postDelayed(restoreHubButton, 3000L)
    }

    private fun openScriptsManager() {
        if (hub?.isShowing == true) return
        if (hub?.isBusy == true) {
            Toast.makeText(this, "Trwa sprawdzanie paczki. Spróbuj za chwilę.", Toast.LENGTH_SHORT).show()
            return
        }
        hub = WakHubDialog(
            activity = this,
            store = scriptStore,
            repository = packRepository,
            pack = activePack,
            running = runningPage ?: RunningPage.of(activePack, scriptStore),
            onPackChanged = { activePack = it },
            onApply = { renewNotificationScript(); webView.reload() },
            onOpenScripts = {
                ScriptsManagerDialog(this, scriptStore) { webView.reload() }.show()
            },
            onOpenTool = { openHubTool(it) },
            callStatus = callIsolation.status,
            onCalls = { enable -> switchCalls(enable) }
        ).also { it.show() }
    }

    private fun openHubTool(tool: String) {
        if (tool == "notification-settings") {
            openNotificationSettings()
            return
        }
        if (tool == "call-diagnostics") {
            openCallDiagnostics()
            return
        }
        // An add-on registers its own panel as window.__wakHubTools[file].
        val target = if (tool.startsWith("plugin:")) {
            "window.__wakHubTools?.[${JSONObject.quote(tool.removePrefix("plugin:"))}]"
        } else {
            val callback = when (tool) {
                "ghost" -> "__wakHubOpenGhost"
                "archive" -> "__wakHubOpenArchive"
                "console" -> "__wakHubOpenConsole"
                else -> return
            }
            "window[${JSONObject.quote(callback)}]"
        }
        if (!isWhatsAppOrigin(webView.url)) return
        webView.evaluateJavascript("""
            (() => {
                if (location.origin !== "https://web.whatsapp.com") return false;
                const open = $target;
                return typeof open === "function" && open() === true;
            })();
        """.trimIndent()) { result ->
            if (result != "true") {
                Toast.makeText(this, "Panel nie jest jeszcze gotowy. Włącz dodatek i przeładuj WAk.", Toast.LENGTH_LONG).show()
            }
        }
    }

    /** WhatsApp disables calls in the normal mode; explain it and ask before switching. */
    private fun offerCallMode() {
        if (isFinishing || isDestroyed || callModeOffered) return
        if (callsActive) {
            Toast.makeText(this, "WhatsApp nie pozwala teraz zadzwonić w tym czacie. Połączenia w WAku są włączone.", Toast.LENGTH_LONG).show()
            return
        }
        if (callIsolation.status != CallIsolationStatus.OFF && callIsolation.status != CallIsolationStatus.FAILED) {
            Toast.makeText(this, "Połączenia niedostępne: ${callIsolation.status.label}", Toast.LENGTH_LONG).show()
            return
        }
        callModeOffered = true
        bgHandler.postDelayed({ callModeOffered = false }, 1500L)
        CallDiagnosticsDialog.confirmCalls(this, { switchCalls(true) })
    }

    private fun switchCalls(enable: Boolean) {
        scriptStore.setCallsEnabled(enable)
        pendingCallCompatibility = false
        recreate()
    }

    private fun openCallDiagnostics() {
        if (callDiagnostics?.isShowing == true) return
        callDiagnostics = CallDiagnosticsDialog(
            activity = this,
            webView = webView,
            page = {
                CallDiagnosticsPage(
                    generation = pageGeneration,
                    ready = injectedGeneration == pageGeneration && isWhatsAppOrigin(webView.url),
                    clean = comparisonCleanActive,
                    cleanRequested = comparisonCleanRequested,
                    safe = documentSafeMode,
                    compatibility = callIsolation.status,
                    trial = callCompatibilityActive,
                    mic = callMic,
                    pluginCount = documentPluginCount,
                    customCount = documentCustomCount,
                    packFingerprint = documentPackFingerprint.ifBlank { activePack.fingerprint.take(12) },
                    micUse = callMicMonitor?.use
                )
            },
            switchCompatibility = { enable ->
                // Recreate rather than changing isolation on a live document containing scripts.
                pendingCallCompatibility = enable
                recreate()
            },
            switchMic = { mic ->
                pendingCallCompatibility = callTrial
                pendingCallMic = mic
                recreate()
            },
            switchClean = { enable ->
                comparisonCleanRequested = enable
                if (enable) {
                    notificationScript?.remove()
                    notificationScript = null
                    notificationSource = null
                } else installNotificationScript(webView)
                injectedGeneration = -1L
                webView.reload()
                Toast.makeText(this, if (enable)
                    "Tryb porównawczy. Otwórz ten sam czat i ponownie uruchom diagnostykę."
                else "Przywracam zwykły tryb WAk.", Toast.LENGTH_LONG).show()
            }
        ).also { it.show() }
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

    private fun captureNotificationChat(intent: Intent?) {
        val chat = intent?.getStringExtra(WakNotifications.EXTRA_CHAT)
        intent?.removeExtra(WakNotifications.EXTRA_CHAT)
        if (chat != null && WakNotifications.validChat(chat)) pendingNotificationChat = chat
        val token = intent?.getStringExtra(WakNotifications.EXTRA_ANSWER) ?: return
        intent.removeExtra(WakNotifications.EXTRA_ANSWER)
        WakNotifications.takeAnswer(token)?.let { pendingAnswer = it to android.os.SystemClock.elapsedRealtime() }
    }

    /** "Odbierz" from the notification. With the lock of WAk on, only after unlocking. */
    private fun answerPendingCall() {
        val (call, since) = pendingAnswer ?: return
        if (android.os.SystemClock.elapsedRealtime() - since > 60_000L) { pendingAnswer = null; return }
        if (!::wakFeatures.isInitialized || wakFeatures.isUiLocked() || !notificationsReady() || injectedGeneration != pageGeneration) return
        val notifications = nativeNotifications ?: return
        pendingAnswer = null
        notifications.callAct(call, "accept") {}
    }

    private fun openPendingNotificationChat() {
        answerPendingCall()
        val chat = pendingNotificationChat ?: return
        if (!::wakFeatures.isInitialized || wakFeatures.isUiLocked() || !notificationsReady() ||
            injectedGeneration != pageGeneration) return
        pendingNotificationChat = null
        webView.postDelayed({
            if (!notificationsReady() || wakFeatures.isUiLocked()) return@postDelayed
            val args = listOf(notificationSecret, chat).joinToString(",") { JSONObject.quote(it) }
            webView.evaluateJavascript("window.__wakNotificationsV3?.open($args) === true", null)
        }, 500L)
    }

    private fun notificationsReady() = notificationBridgeReady && notificationScript != null &&
        !callCompatibilityRestricted && !comparisonCleanRequested &&
        isWhatsAppOrigin(webView.url) && !isDestroyed && !isFinishing

    private fun setupNativeNotifications(wv: WebView) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) ||
            !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return
        runCatching {
            nativeNotifications = WakNotifications(
                this, wv,
                canReceive = { notificationsReady() &&
                    (isAppInBackground || !hasWindowFocus() || (::wakFeatures.isInitialized && wakFeatures.isUiLocked()) ||
                        (getSystemService(android.os.PowerManager::class.java)?.isInteractive == false)) },
                canReply = { notificationsReady() && injectedGeneration == pageGeneration },
                secret = notificationSecret
            )
            WebViewCompat.addWebMessageListener(wv, "WakNativeNotifications", setOf("https://web.whatsapp.com:443")) { view, message, origin, mainFrame, _ ->
                if (view === webView && mainFrame && isWhatsAppOrigin(origin.toString()) &&
                    isWhatsAppOrigin(wv.url) && notificationsReady()) {
                    message.data?.let { nativeNotifications?.receive(it) }
                }
            }
            notificationBridgeReady = true
            installNotificationScript(wv)
        }
    }

    private fun installNotificationScript(wv: WebView) {
        if (!notificationBridgeReady || callCompatibilityRestricted || comparisonCleanRequested || notificationScript != null) return
        runCatching {
            val source = WakNotifications.script(this)
                .replace("\"__WAk_NOTIFICATION_SECRET__\"", JSONObject.quote(notificationSecret))
            notificationScript = WebViewCompat.addDocumentStartJavaScript(wv, source, setOf("https://web.whatsapp.com:443"))
            notificationSource = source
        }
    }

    /** A new pack may carry a new script of notifications; without this it came only after WAk was started again. */
    private fun renewNotificationScript() {
        val old = notificationScript ?: return
        val source = notificationSource
        notificationScript = null
        installNotificationScript(webView)
        if (notificationScript == null) { notificationScript = old; notificationSource = source } else old.remove()
    }

    private fun openNotificationSettings() {
        val enabled = androidx.core.app.NotificationManagerCompat.from(this).areNotificationsEnabled()
        val channel = getSystemService(NotificationManager::class.java)?.getNotificationChannel(NOTIF_CHANNEL_ID)
        val power = getSystemService(android.os.PowerManager::class.java)
        val unrestricted = power?.isIgnoringBatteryOptimizations(packageName) == true
        val content = android.widget.LinearLayout(this).apply {
            orientation = android.widget.LinearLayout.VERTICAL
            setPadding(dp(18), dp(12), dp(18), dp(8))
        }
        val summary = android.widget.TextView(this).apply {
            text = "Powiadomienia Androida: " + (if (enabled && channel?.importance != NotificationManager.IMPORTANCE_NONE) "włączone" else "wyłączone") +
                "\nOptymalizacja baterii: " + (if (unrestricted) "bez ograniczeń Doze" else "aktywna") +
                "\nNasłuch wiadomości: " + (if (notificationsReady()) "włączony" else "wyłączony (tryb testowy lub strona niegotowa)") +
                "\nRozmowa na cały ekran: " + (if (!scriptStore.callScreen()) "wyłączona w Hubie" else if (WakNotifications.mayFillScreen(this@MainActivity)) "włączona" else "Android nie pozwala") +
                "\nPraca w tle i po zamknięciu: " + (if (KeepAliveService.backgroundEnabled(this@MainActivity)) "włączona" else "wyłączona") +
                "\nUsługa: " + KeepAliveService.describeState() +
                "\n\nWAk nie ma własnego serwera: wiadomości przychodzą tylko wtedy, gdy WAk działa i telefon ma internet. Wymuszone zatrzymanie w ustawieniach Androida wyłącza powiadomienia do następnego otwarcia."
            textSize = 14f
        }
        content.addView(summary)
        if (notificationsReady()) {
            webView.evaluateJavascript("window.__wakNotificationsV3?.status?.() || null") { raw ->
                val data = runCatching { JSONObject(raw) }.getOrNull()
                summary.append(if (data == null) "\n\nNasłuch strony jeszcze się nie uruchomił."
                    else "\n\nNasłuch: wiadomości " + (if (data.optBoolean("msg")) "OK" else "oczekuje") +
                        ", czaty " + (if (data.optBoolean("chat")) "OK" else "oczekuje") +
                        (data.optString("socket").takeIf { it.isNotEmpty() }?.let { "\nPołączenie WhatsApp: $it" } ?: "") +
                        "\nWykryte zdarzenia: " + data.optInt("candidates").coerceAtLeast(0))
            }
        }
        val dialog = com.google.android.material.dialog.MaterialAlertDialogBuilder(this)
            .setTitle("Powiadomienia")
            .setView(DialogContentScroll(this).apply { addView(content) })
            .setNegativeButton("Zamknij", null)
            .create()
        fun action(title: String, run: () -> Unit) {
            content.addView(android.widget.Button(this).apply {
                text = title; styleAsWakButton()
                setOnClickListener { dialog.dismiss(); run() }
            })
        }
        action("Dziennik nasłuchu") { showBackgroundJournal() }
        if (KeepAliveService.backgroundEnabled(this)) {
            if (!unrestricted) action("Zezwól na pracę bez oszczędzania baterii") { askBatteryExemption() }
            action("Wyłącz pracę w tle") {
                KeepAliveService.setBackgroundEnabled(this, false)
                startKeepAliveService()
                Toast.makeText(this, "Praca w tle wyłączona", Toast.LENGTH_SHORT).show()
            }
        } else action("Włącz niezawodne powiadomienia") { confirmReliableNotifications() }
        action("Powiadomienie próbne za 5 sekund") {
            val app = applicationContext
            Toast.makeText(this, "Zablokuj ekran — test za 5 sekund", Toast.LENGTH_SHORT).show()
            Handler(Looper.getMainLooper()).postDelayed({
                val person = androidx.core.app.Person.Builder().setName("Test WAk").build()
                val style = NotificationCompat.MessagingStyle(androidx.core.app.Person.Builder().setName("Ty").build())
                    .addMessage("To jest lokalny test powiadomień, nie prawdziwa wiadomość.", System.currentTimeMillis(), person)
                val n = NotificationCompat.Builder(app, NOTIF_CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_wak_fab).setContentTitle("Test WAk")
                    .setContentText("Lokalny test powiadomień").setStyle(style)
                    .setCategory(NotificationCompat.CATEGORY_MESSAGE).setAutoCancel(true)
                    .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                    .build()
                runCatching { androidx.core.app.NotificationManagerCompat.from(app).notify(1002, n) }
            }, 5000L)
        }
        if (!WakNotifications.mayFillScreen(this)) action("Zezwól na rozmowę na cały ekran") {
            if (android.os.Build.VERSION.SDK_INT >= 34) runCatching { startActivity(Intent(android.provider.Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$packageName"))) }
        }
        action("Ustawienia powiadomień Androida") {
            startActivity(Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, packageName))
        }
        action("Ustawienia baterii WAk") {
            startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
        }
        dialog.show()
    }

    private fun showBackgroundJournal() {
        val lines = BackgroundJournal.read(this).reversed()
        val text = if (lines.isEmpty()) "Brak przerw i restartów. Tak ma być." else lines.joinToString("\n")
        com.google.android.material.dialog.MaterialAlertDialogBuilder(this)
            .setTitle("Dziennik nasłuchu")
            .setMessage(text + "\n\n„Przerwa” znaczy, że telefon uśpił WAka na ten czas. „Wznawiam nasłuch” to zwykły start po aktualizacji albo restarcie.")
            .setNegativeButton("Zamknij", null)
            .setPositiveButton("Kopiuj") { _, _ ->
                (getSystemService(CLIPBOARD_SERVICE) as? android.content.ClipboardManager)
                    ?.setPrimaryClip(android.content.ClipData.newPlainText("Dziennik nasłuchu", text))
                Toast.makeText(this, "Skopiowano", Toast.LENGTH_SHORT).show()
            }.show()
    }

    /** One question, once; later only from the Hub. */
    private fun offerReliableNotifications() {
        val prefs = getSharedPreferences("wak_background_delivery", MODE_PRIVATE)
        if (isAppInBackground || isFinishing || isDestroyed || !hasWindowFocus() || !notificationsReady() || uiLocked() ||
            callBanner?.isInCall == true || KeepAliveService.backgroundEnabled(this) || prefs.getBoolean("offered", false)) return
        prefs.edit().putBoolean("offered", true).apply()
        confirmReliableNotifications()
    }

    private fun uiLocked() = !::wakFeatures.isInitialized || wakFeatures.isUiLocked()

    private fun confirmReliableNotifications() {
        com.google.android.material.dialog.MaterialAlertDialogBuilder(this)
            .setTitle("Niezawodne powiadomienia")
            .setMessage("WAk będzie odbierać wiadomości także przy zgaszonym ekranie, po zamknięciu okna i po ponownym uruchomieniu telefonu.\n\nKoszt: telefon nie zasypia całkiem, więc bateria będzie schodzić szybciej. W pasku zostanie stałe, ciche powiadomienie WAk.\n\nPo włączeniu Android zapyta o pracę bez oszczędzania baterii. Wybierz „Zezwól”. Wyłączysz to w Hub → Powiadomienia.")
            .setNegativeButton("Nie teraz", null)
            .setPositiveButton("Włącz") { _, _ ->
                KeepAliveService.setBackgroundEnabled(this, true)
                startKeepAliveService()
                askBatteryExemption()
            }.show()
    }

    /** Shows Android's own question; the user decides there. */
    @SuppressLint("BatteryLife")
    private fun askBatteryExemption() {
        if (getSystemService(android.os.PowerManager::class.java)?.isIgnoringBatteryOptimizations(packageName) == true) {
            Toast.makeText(this, "Niezawodne powiadomienia włączone", Toast.LENGTH_SHORT).show()
            return
        }
        wakFeatures.suppressLockOnce()
        val uri = Uri.parse("package:$packageName")
        runCatching { startActivity(Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, uri)) }
            .onFailure { runCatching { startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, uri)) } }
    }

    private fun createNotificationChannel() {
        val channel = NotificationChannel(
            NOTIF_CHANNEL_ID,
            "Wiadomości WAk",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Wiadomości, awatary i szybkie odpowiedzi"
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
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()

        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(reqCode, notif)
    }

    /** Every method takes the key first, see [PageBridge]; the page calls `WAk.toast("x")`, without it. */
    inner class WakBridge {
        private fun known(key: String?) = key == bridgeKey

        @JavascriptInterface
        fun openManager(key: String?) {
            if (!known(key)) return
            runOnUiThread { openScriptsManager() }
        }

        @JavascriptInterface
        fun reload(key: String?) {
            if (!known(key)) return
            runOnUiThread { webView.reload() }
        }

        /** Add-ons with a panel skip their floating icon when the Hub can open it. */
        @JavascriptInterface
        fun hubTools(key: String?): Boolean = if (!known(key)) false else true

        /** Updates that wait in the Hub; the penguin above the chats shows a dot. */
        @JavascriptInterface
        fun packNews(key: String?): Int = if (!known(key)) 0 else packRepository.waiting(activePack)

        /** Why the microphone or the camera was refused lately; for the report. No names or addresses. */
        @JavascriptInterface
        fun captureNotes(key: String?): String = if (!known(key)) "" else JSONArray(captureLog.lines()).toString()

        /** Loudspeaker of a call: "on", "off", or empty when there is nothing to switch. */
        @JavascriptInterface
        fun callSpeaker(key: String?): String = if (!known(key)) "" else this@MainActivity.callSpeaker.state()

        @JavascriptInterface
        fun setCallSpeaker(key: String?, on: Boolean): Boolean = if (!known(key)) false else this@MainActivity.callSpeaker.set(on)

        /** Only shows a question; the user decides. */
        @JavascriptInterface
        fun offerCalls(key: String?) {
            if (!known(key)) return
            runOnUiThread { offerCallMode() }
        }

        /** Theme Studio: own picture on the floating button, or an empty text for the penguin. */
        @JavascriptInterface
        fun setHubIcon(key: String?, dataUrl: String?) {
            if (!known(key)) return
            val data = dataUrl.orEmpty()
            val prefix = "data:image/png;base64,"
            if (data.length > 400_000 || (data.isNotEmpty() && !data.startsWith(prefix))) return
            val bytes = if (data.isEmpty()) null
                else runCatching { android.util.Base64.decode(data.removePrefix(prefix), android.util.Base64.DEFAULT) }.getOrNull() ?: return
            if (bytes != null && !isSmallPicture(bytes)) return
            runOnUiThread {
                runCatching { if (bytes == null) hubIconFile().delete() else hubIconFile().writeBytes(bytes) }
                showHubIcon()
            }
        }

        @JavascriptInterface
        fun setOverlayOpen(key: String?, open: Boolean) {
            if (!known(key)) return
            runOnUiThread { setHubButtonCovered(open) }
        }

        @JavascriptInterface
        fun toast(key: String?, message: String) {
            if (!known(key)) return
            runOnUiThread {
                Toast.makeText(this@MainActivity, message, Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun notify(key: String?, title: String, body: String) {
            if (!known(key)) return
            runOnUiThread {
                if (notificationScript == null && !callCompatibilityRestricted && !comparisonCleanRequested &&
                    isWhatsAppOrigin(webView.url)) showNativeNotification(title.take(120), body.take(2000))
            }
        }

        @JavascriptInterface
        fun saveBase64File(key: String?, dataUrl: String, fileName: String, mimeType: String) {
            if (!known(key)) return
            wakFeatures.saveBase64File(dataUrl, fileName, mimeType)
        }

        /** Private files of add-ons, see [PluginStorage]. */
        @JavascriptInterface
        fun storeGet(key: String?, name: String): String = if (!known(key)) "" else pluginStorage.get(name)

        @JavascriptInterface
        fun storeSet(key: String?, name: String, value: String): Boolean = if (!known(key)) false else pluginStorage.set(name, value)

        /** Moving wallpapers ask for it only while they draw, see [TiltSensor]. */
        @JavascriptInterface
        fun tilt(key: String?): String = if (!known(key)) "" else this@MainActivity.tilt.read()

        @JavascriptInterface
        fun speechState(key: String?): String = if (!known(key)) "" else speech.state()

        /** Samples of the message that is being played, as the page decoded them. They stay in memory. */
        @JavascriptInterface
        fun speechAudio(key: String?, id: String, base64: String, last: Boolean, language: String) { if (known(key)) speech.audio(id, base64, last, language, "") }

        /** [hint]: a few words that may be said. It comes with the add-on, so it can be improved without a new APK. */
        @JavascriptInterface
        fun speechAudioHint(key: String?, id: String, base64: String, last: Boolean, language: String, hint: String) { if (known(key)) speech.audio(id, base64, last, language, hint) }

        @JavascriptInterface
        fun speechForce(key: String?) { if (known(key)) speech.force() }

        @JavascriptInterface
        fun speechStop(key: String?) { if (known(key)) speech.stop() }

        @JavascriptInterface
        fun speechSetup(key: String?) { if (known(key)) runOnUiThread { speech.offer() } }

        @JavascriptInterface
        fun speechManage(key: String?) { if (known(key)) runOnUiThread { speech.manage() } }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        captureNotificationChat(intent)
        wakFeatures.handleIntent(intent)
        openPendingNotificationChat()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean("wak.call.compatibility", callsActive)
        outState.putBoolean("wak.page.gone", pageGone)
        if (!pageGone) webView.saveState(outState)
    }

    override fun onStart() {
        super.onStart()
        captureLog.appShown()
        KeepAliveService.setUiVisible(true)
        tilt.visible(true)
        setPageHidden(false)
        if (isAppInBackground && notificationsReady()) webView.evaluateJavascript("Date.now()") { noteBeat(it); gaps.reset() }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) uncover()
    }

    override fun onResume() {
        super.onResume()
        uncover()
        isAppInBackground = false
        bgHandler.postDelayed({ offerReliableNotifications() }, 6000L)
        bgHandler.removeCallbacks(bgHeartbeatRunnable)
        startKeepAliveService()
        wakFeatures.onActivityResume()
        askAgainSoon()
        openPendingNotificationChat()
        if (notificationsReady()) webView.evaluateJavascript("window.__wakNotificationsV3?.scan?.()", null)
        bgHandler.removeCallbacks(newsCheck)
        bgHandler.postDelayed(newsCheck, 1500L)
    }

    /** Asks right after the app comes to the screen and then every few minutes, only while it stays there. The dot must not wait for the Hub. */
    @Volatile private var newsAt = 0L
    private val newsCheck = object : Runnable {
        override fun run() {
            if (isAppInBackground) return
            val now = android.os.SystemClock.elapsedRealtime()
            val wait = PluginPackRepository.newsWait(now, newsAt)
            if (wait == 0L) {
                newsAt = now
                Thread {
                    runCatching { packRepository.askForNews() }
                        .onFailure { newsAt = now - PluginPackRepository.NEWS_EVERY + 60_000L; android.util.Log.w("WAk", "Nie udało się sprawdzić nowości", it) } // no internet: again in a minute
                }.start()
            }
            bgHandler.removeCallbacks(this)
            bgHandler.postDelayed(this, if (wait == 0L) 60_000L else wait.coerceIn(1000L, 60_000L))
        }
    }

    override fun onStop() {
        super.onStop()
        isAppInBackground = true
        gaps.reset()
        setPageHidden(true)
        tilt.visible(false)
        if (!isChangingConfigurations) KeepAliveService.setUiVisible(false)
        callAudioRoute?.release()
        bgHandler.removeCallbacks(newsCheck)
        bgHandler.removeCallbacks(bgHeartbeatRunnable)
        bgHandler.post(bgHeartbeatRunnable)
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
        runCatching { unregisterReceiver(leaving) } // registered only from Android 13
        bgHandler.removeCallbacks(bgHeartbeatRunnable)
        callAudioRoute?.release()
        callBanner?.stop()
        callSpeaker.release()
        callMicMonitor?.stop()
        callDiagnostics?.dispose()
        if (::speech.isInitialized) speech.close()
        nativeNotifications?.dispose()
        notificationScript?.remove()
        // The new Activity also clears the allowlist before navigation.
        if (::callIsolation.isInitialized && (callsActive || callCompatibilityBlocked)) callIsolation.close()
        webView.destroy()
        KeepAliveService.detachUi(uiSession, isFinishing)
        super.onDestroy()
    }

    private fun dp(value: Int): Int {
        return (value * resources.displayMetrics.density).toInt()
    }

    companion object {
        private var lastPageGone = 0L
        // Not persisted: crashes, process restarts and ordinary recreations default to OFF.
        private var pendingCallCompatibility: Boolean? = null
        private var pendingCallMic: CallMic = CallMic.AUTO
        internal const val RECENTS_COLOR = 0xFF090D1A.toInt() // the same navy as the lock screen
        private const val WA_URL = "https://web.whatsapp.com"
        private const val NOTIF_CHANNEL_ID = "wak_messages"
        private const val BG_HEARTBEAT_MS = 10_000L
        private const val DEFAULT_CHROME_MAJOR = 145

    }
}
