package com.wak.app

import android.app.ActivityManager
import android.content.Context
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit

/**
 * Turns a voice message into text on the phone. The samples and the text stay in memory,
 * nothing is written to storage or sent anywhere.
 */
internal class SpeechToText(context: Context, private val model: () -> SpeechModel?, private val tell: (Event) -> Unit) {
    data class Event(val id: String, val type: String, val percent: Int = 0, val text: String = "")

    private val app = context.applicationContext
    private val worker = Executors.newSingleThreadScheduledExecutor { Thread(it, "wak-speech") }
    private var handle = 0L // worker only
    private var loaded = "" // which file it is
    private var release: ScheduledFuture<*>? = null
    private var incoming: Pair<String, ByteArrayOutputStream>? = null
    @Volatile private var wanted = ""

    /** 16 kHz mono 16-bit samples in parts; recognition starts after the last one. */
    @Synchronized fun add(id: String, part: ByteArray, last: Boolean, language: String, hint: String = "") {
        if (incoming?.first != id) { incoming = id to ByteArrayOutputStream(); wanted = id; if (SpeechNative.available) SpeechNative.stop() }
        val buffer = incoming!!.second
        if (buffer.size() + part.size > MAX_BYTES) { incoming = null; tell(Event(id, "error", text = "long")); return }
        buffer.write(part)
        if (!last) return
        incoming = null
        val pcm = buffer.toByteArray()
        runCatching { worker.execute { recognise(id, pcm, language, hint) } } // refused only after closing
    }

    @Synchronized fun stop() { wanted = ""; incoming = null; if (SpeechNative.available) SpeechNative.stop() }

    fun shutdown() {
        stop()
        runCatching { worker.execute { free() } }
        worker.shutdown()
    }

    private fun recognise(id: String, pcm: ByteArray, language: String, hint: String) {
        if (wanted != id) return
        release?.cancel(false)
        val result = runCatching {
            if (!hasSound(pcm)) return@runCatching Event(id, "done", 100, "")
            val chosen = model() ?: return@runCatching Event(id, "error", text = "open")
            if (loaded != chosen.file.path) free()
            if (handle == 0L) {
                if (!roomInMemory(chosen)) return@runCatching Event(id, "error", text = "memory")
                tell(Event(id, "progress"))
                handle = SpeechNative.open(chosen.file.path, app.applicationInfo.nativeLibraryDir)
                if (handle == 0L) return@runCatching Event(id, "error", text = "open")
                loaded = chosen.file.path
            }
            if (!start(id)) return@runCatching null
            val heard = SpeechNative.run(handle, pcm, language, hint, threads(), object : SpeechNative.Listener {
                override fun onSpeech(percent: Int, text: ByteArray) { if (wanted == id) tell(Event(id, "progress", percent, tidy(text))) }
            })
            when {
                wanted != id -> null
                heard == null -> Event(id, "error", text = "engine")
                else -> Event(id, "done", 100, tidy(heard))
            }
        }.getOrElse { Event(id, "error", text = it.javaClass.simpleName) }
        if (result != null && wanted == id) tell(result)
        // Kept for the next message for a while, then the memory goes back to the phone.
        if (!worker.isShutdown) release = runCatching { worker.schedule({ free() }, 60, TimeUnit.SECONDS) }.getOrNull()
    }

    /** Together with add/stop, so that a stop in this very moment is not lost. */
    @Synchronized private fun start(id: String): Boolean = (wanted == id).also { if (it) SpeechNative.arm() }

    private fun free() { if (handle != 0L) SpeechNative.close(handle); handle = 0L; loaded = "" }

    private fun roomInMemory(model: SpeechModel): Boolean = memory(app).let { !it.lowMemory && it.availMem > needed(model.bytes) }

    companion object {
        const val RATE = 16_000

        private fun memory(context: Context) = ActivityManager.MemoryInfo().also {
            (context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(it)
        }
        /** Free memory before a model is opened. With less, Android starts closing things, the WhatsApp page among them (seen on a 4 GB emulator). */
        fun needed(bytes: Long) = bytes * 2 + 500_000_000L
        /** The big model only for phones sold as 6 GB or more. */
        fun bigEnough(total: Long) = total > 5_200_000_000L
        fun bigEnough(context: Context) = bigEnough(memory(context).totalMem)
        const val MAX_SECONDS = 15 * 60
        private const val MAX_BYTES = MAX_SECONDS * RATE * 2

        /** The model invents sentences when nobody speaks. */
        fun hasSound(pcm: ByteArray): Boolean {
            val step = RATE / 50 * 2 // 20 ms
            var loud = 0
            for (start in 0..pcm.size - step step step) {
                var sum = 0L
                for (i in start until start + step step 2) { val v = (pcm[i].toInt() and 255) or (pcm[i + 1].toInt() shl 8); sum += v.toLong() * v }
                if (sum / (step / 2) > 60L * 60L && ++loud >= 5) return true
            }
            return false
        }

        private val INVENTED = Regex("""\s*(Napisy (stworzone|wykonane) przez społeczność Amara\.org|Napisy:? .*Amara\.org|www\.\S+\.(pl|com))\.?""", RegexOption.IGNORE_CASE)

        fun tidy(bytes: ByteArray): String = String(bytes, Charsets.UTF_8).trimEnd('\uFFFD')
            .replace(INVENTED, "").replace(Regex("\\s+"), " ").trim()

        /**
         * Threads wait for each other after every small step, so one too many costs far more than one too few
         * (measured: 4 threads on 2 cores took three times as long as 2). Slow cores hold back the others.
         */
        fun threads(root: File = File("/sys/devices/system/cpu"), cores: Int = Runtime.getRuntime().availableProcessors()): Int {
            val speeds = (0 until cores).mapNotNull {
                runCatching { File(root, "cpu$it/cpufreq/cpuinfo_max_freq").readText().trim().toLong() }.getOrNull()
            }
            val best = speeds.maxOrNull() ?: 0L
            val good = if (speeds.size == cores) speeds.count { it * 10 >= best * 7 } else cores
            return good.coerceIn(minOf(2, cores), 4)
        }
    }
}
