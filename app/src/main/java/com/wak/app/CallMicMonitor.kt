package com.wak.app

import android.content.Context
import android.media.AudioManager
import android.media.AudioRecordingConfiguration
import android.media.MediaRecorder
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock

/** Counts only. Android does not say which other app records, and WAk does not guess. */
internal data class MicUse(val now: Int = 0, val most: Int = 0, val silenced: Boolean = false, val sources: List<String> = emptyList()) {
    /** Android fed one of the recordings with silence. Two audible ones are not a problem. */
    val conflict: Boolean get() = silenced

    fun after(active: Int, silencedNow: Boolean, sourcesNow: List<String>) =
        MicUse(active, maxOf(most, active), silenced || silencedNow, if (active > 0) sourcesNow.distinct().take(4) else sources)
}

/**
 * Call mode only. When another app (for example a screen recorder with sound) takes the
 * microphone, Android lets this one run but gives it silence. Nothing is recorded here.
 */
internal class CallMicMonitor(context: Context, private val onConflict: () -> Unit) {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val handler = Handler(Looper.getMainLooper())
    private var warnedAt = 0L
    var use = MicUse()
        private set

    private val callback = object : AudioManager.AudioRecordingCallback() {
        override fun onRecordingConfigChanged(configs: MutableList<AudioRecordingConfiguration>?) = update(configs.orEmpty())
    }

    fun start() {
        runCatching {
            audio?.registerAudioRecordingCallback(callback, handler)
            audio?.activeRecordingConfigurations?.let { update(it) }
        }
    }

    fun stop() {
        runCatching { audio?.unregisterAudioRecordingCallback(callback) }
        handler.removeCallbacksAndMessages(null)
    }

    private fun update(configs: List<AudioRecordingConfiguration>) {
        // Before Android 10 a second recorder simply took the microphone.
        val silenced = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) configs.any { it.isClientSilenced } else configs.size >= 2
        use = use.after(configs.size, silenced, configs.map { sourceName(it.clientAudioSource) })
        if (silenced && (warnedAt == 0L || SystemClock.elapsedRealtime() - warnedAt > 30_000L)) {
            warnedAt = SystemClock.elapsedRealtime()
            onConflict()
        }
    }

    private fun sourceName(source: Int) = when (source) {
        MediaRecorder.AudioSource.VOICE_COMMUNICATION -> "rozmowa"
        MediaRecorder.AudioSource.MIC, MediaRecorder.AudioSource.DEFAULT -> "mikrofon"
        MediaRecorder.AudioSource.CAMCORDER -> "kamera"
        MediaRecorder.AudioSource.VOICE_RECOGNITION -> "rozpoznawanie mowy"
        else -> "inne"
    }
}
