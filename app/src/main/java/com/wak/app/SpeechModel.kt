package com.wak.app

import android.content.Context
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** The one file speech recognition needs. Fetched once, only after the user agrees, and never backed up. */
internal class SpeechModel(private val folder: File, private val url: String = URL_TEXT, private val sha256: String = SHA256, val bytes: Long = BYTES) {
    constructor(context: Context) : this(File(context.noBackupFilesDir, "speech"))

    val file get() = File(folder, "model-${sha256.take(12)}.bin")
    private val part get() = File(folder, file.name + ".part")

    /** The checksum is verified before the file gets its final name. */
    val ready get() = file.length() == bytes
    val megabytes get() = (bytes / 1_000_000).toInt()

    @Volatile private var cancelled = false
    @Volatile var percent = -1; private set
    val downloading get() = percent >= 0

    fun cancel() { cancelled = true }
    fun remove() { cancel(); folder.listFiles()?.forEach { it.delete() } }
    fun roomFor(): Boolean { folder.mkdirs(); return folder.usableSpace > bytes - part.length() + 100_000_000L }

    /** Blocking. Continues a broken download; a file with a wrong checksum is thrown away. */
    fun download(open: (String, Long) -> Pair<InputStream, Boolean> = ::connect, progress: (Int) -> Unit) {
        if (ready) return
        cancelled = false
        percent = 0
        try {
            folder.mkdirs()
            folder.listFiles()?.filter { it != part }?.forEach { it.delete() } // a model of an older version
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
        // whisper small, 5-bit, MIT. The address is fixed to one revision and the content to one checksum.
        const val URL_TEXT = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin"
        const val SHA256 = "TODO"
        const val BYTES = 0L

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
