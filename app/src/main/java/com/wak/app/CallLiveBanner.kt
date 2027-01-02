package com.wak.app

import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.TextView
import org.json.JSONObject
import org.json.JSONTokener

/** Shows the automatic measurement of a call. In everyday use ([quiet]) only a real problem. */
internal class CallLiveBanner(
    private val activity: MainActivity,
    root: FrameLayout,
    private val webView: WebView,
    private val quiet: Boolean,
    private val micUse: () -> MicUse?,
    private val onCall: (Boolean) -> Unit,
    onOpen: () -> Unit
) {
    private val handler = Handler(Looper.getMainLooper())
    @Volatile private var inCall = false
    private var hideAt = 0
    private var stopped = false
    private val view = TextView(activity).apply {
        val d = resources.displayMetrics.density
        textSize = 13.5f
        setTextColor(Color.WHITE)
        setPadding((14 * d).toInt(), (9 * d).toInt(), (14 * d).toInt(), (9 * d).toInt())
        background = GradientDrawable().apply { cornerRadius = 14 * d; setColor(Color.parseColor("#F0172033")); setStroke((1.5f * d).toInt(), Color.parseColor("#7DD3FC")) }
        elevation = 12 * d
        visibility = View.GONE
        layoutParams = FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.TOP).apply {
            setMargins((10 * d).toInt(), (58 * d).toInt(), (10 * d).toInt(), 0)
        }
        setOnClickListener { onOpen() }
    }
    private val poll = object : Runnable {
        override fun run() {
            if (stopped) return
            runCatching {
                webView.evaluateJavascript("(() => { const t = location.origin === 'https://web.whatsapp.com' && window.__wakCallAudioTraceV1?.(); " +
                    "return t ? JSON.stringify({ inCall: t.inCall, waiting: t.waiting, checked: t.checked, call: t.call }) : null })()") { value ->
                    if (!stopped) update(runCatching {
                        (JSONTokener(value.take(4000)).nextValue() as? String)?.let { JSONObject(it) }
                    }.getOrNull())
                }
            }
            handler.postDelayed(this, 2000L)
        }
    }

    val isInCall: Boolean get() = inCall

    init { root.addView(view) }

    fun start() { handler.postDelayed(poll, 2000L) }

    fun stop() {
        stopped = true
        handler.removeCallbacksAndMessages(null)
        if (inCall) { inCall = false; onCall(false) }
    }

    private fun update(state: JSONObject?) {
        val now = state?.optBoolean("inCall") == true
        val measured = state?.optBoolean("checked") == true
        if (now != inCall) {
            inCall = now
            hideAt = if (now) 0 else 15 // about 30 seconds after hanging up
            onCall(now)
        }
        val call = state?.optJSONObject("call")
        val text = when {
            quiet -> if (now && measured && CallDiagnosticsDialog.isProblem(micUse(), call)) CallDiagnosticsDialog.liveLine(micUse(), call) else ""
            now && state?.optBoolean("waiting") == true -> "📞 Czekam, aż rozmówca odbierze…"
            now && !measured -> "🎙️ Mów teraz. WAk mierzy, czy mikrofon działa…"
            now || hideAt > 0 -> CallDiagnosticsDialog.liveLine(micUse(), call)
            else -> ""
        }
        if (!now && hideAt > 0) hideAt--
        view.visibility = if (text.isEmpty()) View.GONE else View.VISIBLE
        if (view.text.toString() != text) view.text = text
    }
}
