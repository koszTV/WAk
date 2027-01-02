package com.wak.app

import android.content.Context
import android.media.AudioManager
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.webkit.WebView

/** Explicit call-mode experiment, not a global speakerphone or mute override. */
internal class CallAudioRouteSession(context: Context, private val webView: WebView,
                                     private val allowed: () -> Boolean) {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val handler = Handler(Looper.getMainLooper())
    private var owned = false
    private var lastActive = 0L
    private var generation = 0
    private val poll = object : Runnable {
        override fun run() {
            if (!owned || !allowed()) { release(); return }
            if (SystemClock.elapsedRealtime() - lastActive > 7000L) { release(); return }
            val nonce = generation
            runCatching {
                webView.evaluateJavascript("location.origin === 'https://web.whatsapp.com' && (window.__wakCallAudioTraceV1?.().liveAudio || 0) > 0") { live ->
                    if (owned && nonce == generation && live == "true") lastActive = SystemClock.elapsedRealtime()
                }
            }
            handler.postDelayed(this, 2000L)
        }
    }

    /** Only after the origin-scoped Android media-permission request is granted. */
    fun prepare() {
        if (!allowed()) return
        val manager = audio ?: return
        if (!owned) {
            // Respect an existing phone call or another communication owner.
            if (manager.mode != AudioManager.MODE_NORMAL) return
            try {
                manager.mode = AudioManager.MODE_IN_COMMUNICATION
                owned = manager.mode == AudioManager.MODE_IN_COMMUNICATION
            } catch (_: Exception) { owned = false }
        }
        if (owned) {
            lastActive = SystemClock.elapsedRealtime()
            handler.removeCallbacks(poll)
            handler.post(poll)
        }
    }

    fun release() {
        generation++
        handler.removeCallbacksAndMessages(null)
        if (!owned) return
        owned = false
        // We never set speakerphone, select a Bluetooth device or change mute.
        runCatching { audio?.let { if (it.mode == AudioManager.MODE_IN_COMMUNICATION) it.mode = AudioManager.MODE_NORMAL } }
    }
}
