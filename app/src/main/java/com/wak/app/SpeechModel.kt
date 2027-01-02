package com.wak.app

import android.content.Context
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** A file for speech recognition. Fetched once, only after the user agrees, and never backed up. */
internal class SpeechModel(private val folder: File, val name: String, private val url: String, private val sha256: String, val bytes: Long,
                           /** Size of the same model after [prepare]; 0 when there is nothing to gain. */ val quickBytes: Long = 0) {

    val file get() = File(folder, "model-${sha256.take(12)}.bin")
    private val part get() = File(folder, file.name + ".part")

    /** The checksum is verified before the file gets its final name. */
    val ready get() = hasQuick || file.length() == bytes

    /** The same weights rewritten on this phone so that its processor gets through them several times faster. */
    private val quick get() = File(folder, "model-${sha256.take(12)}-quick.bin")
    private val hasQuick get() = quickBytes > 0 && quick.length() == quickBytes
    val needsWork get() = quickBytes > 0 && !hasQuick && !gaveUp
    private var gaveUp = false

    /** The file to use. Rewrites the downloaded one first; when that fails, the downloaded one does the job, only slower. */
    @Synchronized fun prepare(rewrite: (File, File) -> Boolean): File {
        if (hasQuick) { file.delete(); return quick }
        if (!needsWork) return file
        val fresh = File(folder, quick.name + ".part")
        val done = runCatching {
            folder.usableSpace > quickBytes + 100_000_000L && rewrite(file, fresh) && fresh.length() == quickBytes &&
                java.io.FileOutputStream(fresh, true).use { it.fd.sync(); true } && fresh.renameTo(quick)
        }.getOrDefault(false)
        if (done) { file.delete(); return quick }
        fresh.delete()
        gaveUp = true // until WAk starts again
        return file
    }
    val megabytes get() = (bytes / 1_000_000).toInt()

    @Volatile private var cancelled = false
    @Volatile var percent = -1; private set
    val downloading get() = percent >= 0

    fun cancel() { cancelled = true }
    fun remove() { cancel(); file.delete(); part.delete(); quick.delete(); File(folder, quick.name + ".part").delete() }
    fun roomFor(): Boolean { folder.mkdirs(); return folder.usableSpace > bytes - part.length() + 100_000_000L }

    /** Blocking. Continues a broken download; a file with a wrong checksum is thrown away. */
    fun download(open: (String, Long) -> Pair<InputStream, Boolean> = ::connect, progress: (Int) -> Unit) {
        if (ready) return
        cancelled = false
        percent = 0
        try {
            folder.mkdirs()
            if (part.length() >= bytes) part.delete()
            var have = part.length()
            val (input, continued) = open(url, have)
            input.use {
                if (!continued) have = 0
                java.io.FileOutputStream(part, continued).use { out ->
                    val buffer = ByteArray(1 shl 16)
                    while (true) {
                        if (cancelled) throw Cancelled()
                        val n = it.read(buffer)
                        if (n < 0) break
                        have += n
                        if (have > bytes) throw Broken()
                        out.write(buffer, 0, n)
                        val now = (have * 100 / bytes).toInt()
                        if (now != percent) { percent = now; progress(now) }
                    }
                    out.fd.sync()
                }
            }
            if (have < bytes) throw IOException("connection ended early")
            if (hash(part) != sha256) throw Broken()
            if (cancelled) throw Cancelled()
            if (!part.renameTo(file)) throw IOException("rename")
        } catch (e: Broken) {
            part.delete()
            throw e
        } finally {
            percent = -1
        }
    }

    class Cancelled : IOException("cancelled")
    class Broken : IOException("wrong checksum")

    companion object {
        private const val FROM = "https://huggingface.co/ggerganov/whisper.cpp/resolve/"

        /**
         * Whisper, MIT, compressed to 5 bits. Wrong words in 40 public Polish recordings at voice-message quality:
         * small 20 %, large-v3-turbo 8 % and about four times slower (scripts/speech-bench.py).
         */
        fun fast(context: Context) = SpeechModel(folder(context), "Szybki", FROM + "f281eb45af861ab5e5297d23694b7d46e090c02c/ggml-small-q5_1.bin",
            "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb", 190_085_487L, 264_464_607L)
        fun exact(context: Context) = SpeechModel(folder(context), "Dokładny", FROM + "98aa99a0a9db05ae2342309f5096248665f7cba3/ggml-large-v3-turbo-q5_0.bin",
            "394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2", 574_041_195L, 473_992_235L)
        private fun folder(context: Context) = File(context.noBackupFilesDir, "speech")

        fun hash(file: File): String {
            val digest = MessageDigest.getInstance("SHA-256")
            file.inputStream().use { input ->
                val buffer = ByteArray(1 shl 16)
                while (true) { val n = input.read(buffer); if (n < 0) break; digest.update(buffer, 0, n) }
            }
            return digest.digest().joinToString("") { "%02x".format(it) }
        }

        private fun connect(url: String, from: Long): Pair<InputStream, Boolean> {
            var address = URL(url)
            repeat(6) {
                if (address.protocol != "https") throw IOException("not https")
                val c = address.openConnection() as HttpURLConnection
                c.connectTimeout = 20_000
                c.readTimeout = 30_000
                c.instanceFollowRedirects = false
                c.setRequestProperty("Accept-Encoding", "identity")
                if (from > 0) c.setRequestProperty("Range", "bytes=$from-")
                when (val code = c.responseCode) {
                    200, 206 -> return c.inputStream to (code == 206 && from > 0)
                    301, 302, 303, 307, 308 -> { address = URL(address, c.getHeaderField("Location") ?: throw IOException("redirect")); c.disconnect() }
                    else -> { c.disconnect(); throw IOException("server answered $code") }
                }
            }
            throw IOException("too many redirects")
        }
    }
}
