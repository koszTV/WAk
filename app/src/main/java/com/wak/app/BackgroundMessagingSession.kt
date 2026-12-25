package com.wak.app

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.View
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.util.UUID

/**
 * Service-owned, disposable WebView, created only after the visible WebView is
 * destroyed. Same local profile/login; no UI bridge, plugins, media or file APIs.
 */
internal class BackgroundMessagingSession(
    private val context: Context,
    private val handoffAt: Long,
    private val state: (String) -> Unit,
    private val healthy: () -> Unit,
    private val rendererGone: () -> Unit
) {
    private val handler = Handler(Looper.getMainLooper())
    private val secret = UUID.randomUUID().toString()
    private var view: WebView? = null
    private var listener: WakNotifications? = null
    private var script: ScriptHandler? = null
    private var ready = false
    private var lastStatus = ""
    private val gaps = GapTracker()
    private var answeredAt = 0L
    var lastBeat = 0L
        private set
    private val tick = object : Runnable {
        override fun run() {
            val wv = view ?: return
            // A page that has not answered for minutes (no network at start, hung process) is replaced.
            if (SystemClock.elapsedRealtime() - answeredAt > SILENT_MS) {
                report("Strona w tle nie odpowiada")
                close()
                handler.post { rendererGone() }
                return
            }
            if (isOrigin(wv.url)) {
                runCatching {
                    wv.evaluateJavascript("(()=>{ const w=window.__wakNotificationsV3; w?.scan?.(); return w?.status?.() || null; })()") { result ->
                        if (view !== wv) return@evaluateJavascript
                        val status = runCatching { JSONObject(result) }.getOrNull()
                        val beat = status?.optLong("beat") ?: 0L
                        if (beat > lastBeat) {
                            lastBeat = beat
                            answeredAt = SystemClock.elapsedRealtime()
                            gaps.beat(beat)?.let { BackgroundJournal.gap(context, it, "WAk zamknięty") }
                        }
                        val connected = status?.optBoolean("chat") == true || status?.optBoolean("msg") == true
                        if (connected) healthy()
                        report(if (connected) "Nasłuch strony uruchomiony" else "Łączenie — otwórz WAk, jeśli wymaga logowania")
                    }
                }
            }
            handler.postDelayed(this, 10000L)
        }
    }

    private fun report(value: String) {
        if (value != lastStatus) { lastStatus = value; state(value) }
    }

    @SuppressLint("SetJavaScriptEnabled")
    fun start(): Boolean {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) ||
            !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return false
        return runCatching {
            val wv = WebView(context.applicationContext)
            view = wv
            answeredAt = SystemClock.elapsedRealtime()
            // A prior call-mode crash could have left the shared profile's
            // relaxed isolation allowlist set. Never load a background page
            // unless we can restore the normal isolation setting.
            if (WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE) &&
                WebViewFeature.isFeatureSupported(WebViewFeature.CROSS_ORIGIN_ISOLATED_ALLOWLIST)) {
                val profile = WebViewCompat.getProfile(wv)
                profile.setCrossOriginIsolatedAllowlist(emptySet())
                check(profile.getCrossOriginIsolatedAllowlist().isEmpty())
            }
            val major = WakBrowserIdentity.detectChromeMajorVersion(context)
            wv.settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = false
                allowContentAccess = false
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                setSupportMultipleWindows(false)
                mediaPlaybackRequiresUserGesture = true
                userAgentString = WakBrowserIdentity.buildDesktopUa(major)
                useWideViewPort = true
            }
            WakBrowserIdentity.applyDesktopBrowserIdentity(wv, major)
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(wv, true)
            wv.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
            // Give the non-displayed page a reasonable viewport; no overlay,
            // virtual display, accessibility permission or UI on top of apps.
            wv.measure(View.MeasureSpec.makeMeasureSpec(1280, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(720, View.MeasureSpec.EXACTLY))
            wv.layout(0, 0, 1280, 720)
            listener = WakNotifications(context, wv,
                canReceive = { view === wv && isOrigin(wv.url) },
                canReply = { view === wv && ready && isOrigin(wv.url) },
                secret = secret)
            WebViewCompat.addWebMessageListener(wv, "WakNativeNotifications", setOf(ORIGIN_RULE)) { source, message, origin, mainFrame, _ ->
                if (view === wv && source === wv && mainFrame && isOrigin(origin.toString()) && isOrigin(wv.url))
                    message.data?.let { listener?.receive(it) }
            }
            val start = handoffAt.takeIf { it > 0L && System.currentTimeMillis() - it in 0..120000L } ?: System.currentTimeMillis()
            val js = context.assets.open("wak-notifications-v3.js").bufferedReader(Charsets.UTF_8).use { it.readText() }
                .replace("\"__WAk_NOTIFICATION_SECRET__\"", JSONObject.quote(secret))
                .replace("const handoffStart = 0;", "const handoffStart = $start;")
            script = WebViewCompat.addDocumentStartJavaScript(wv, js, setOf(ORIGIN_RULE))
            // Nobody sees this page, so WhatsApp must not show the user as active.
            val away = context.assets.open("wak-page-visibility.js").bufferedReader(Charsets.UTF_8).use { it.readText() }
                .replace("const startAway = false;", "const startAway = true;")
            WebViewCompat.addDocumentStartJavaScript(wv, away, setOf(ORIGIN_RULE))
            wv.webChromeClient = object : WebChromeClient() {
                override fun onPermissionRequest(request: PermissionRequest?) { request?.deny() }
            }
            wv.webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView?, request: WebResourceRequest?): Boolean =
                    request?.isForMainFrame == true && !isOrigin(request.url.toString())
                override fun onPageStarted(v: WebView?, url: String?, favicon: Bitmap?) {
                    ready = false
                    listener?.resetPage()
                    if (!isOrigin(url)) v?.stopLoading()
                }
                override fun onPageFinished(v: WebView?, url: String?) {
                    if (view !== wv || !isOrigin(url) || !isOrigin(wv.url)) return
                    ready = true
                    wv.evaluateJavascript(js, null)
                    handler.removeCallbacks(tick)
                    handler.post(tick)
                }
                override fun onRenderProcessGone(v: WebView?, detail: RenderProcessGoneDetail?): Boolean {
                    if (view === wv) {
                        report("Proces strony zakończony")
                        close()
                        handler.post { rendererGone() }
                    }
                    return true
                }
            }
            wv.loadUrl("https://web.whatsapp.com")
            handler.postDelayed(tick, 10000L)
            true
        }.getOrDefault(false)
    }

    fun close() {
        val wv = view
        view = null
        ready = false
        handler.removeCallbacksAndMessages(null)
        runCatching { listener?.dispose() }
        listener = null
        runCatching { script?.remove() }
        script = null
        if (wv != null) {
            runCatching { wv.stopLoading() }
            runCatching { wv.destroy() }
        }
    }

    private fun isOrigin(url: String?): Boolean {
        if (url == null) return false
        val uri = Uri.parse(url)
        return uri.scheme == "https" && uri.host.equals("web.whatsapp.com", ignoreCase = true) &&
            (uri.port == -1 || uri.port == 443)
    }

    companion object {
        private const val SILENT_MS = 4 * 60_000L
        private const val ORIGIN_RULE = "https://web.whatsapp.com:443"
    }
}
