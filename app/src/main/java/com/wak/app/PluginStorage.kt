package com.wak.app

import android.util.AtomicFile
import java.io.File

/**
 * Small private files for add-ons, for example notes. Unlike the storage of the page they survive
 * logging out of WhatsApp. Left out of system backups; the user makes a copy himself.
 */
internal class PluginStorage(private val folder: File, private val total: Long = MAX_TOTAL) {
    @Synchronized fun get(name: String): String {
        if (!NAME.matches(name)) return ""
        val target = File(folder, "$name.json")
        // An empty answer means "nothing yet". A file that cannot be read must not look like that.
        if (!target.exists() && !File(target.path + ".bak").exists()) return ""
        return runCatching { AtomicFile(target).readFully().toString(Charsets.UTF_8) }.getOrDefault("unreadable")
    }

    @Synchronized fun set(name: String, value: String): Boolean {
        if (!NAME.matches(name) || value.length > MAX_CHARS) return false
        return runCatching {
            folder.mkdirs()
            val target = File(folder, "$name.json")
            if (!target.exists() && (folder.listFiles()?.size ?: 0) >= MAX_FILES) return false
            val bytes = value.toByteArray(Charsets.UTF_8)
            val sizes = folder.listFiles().orEmpty().associate { it.name to it.length() }
            if (!fits(sizes, target.name, bytes.size.toLong(), total)) return false
            val file = AtomicFile(target)
            val out = file.startWrite()
            try { out.write(bytes); file.finishWrite(out) } catch (e: Exception) { file.failWrite(out); throw e }
        }.isSuccess
    }

    companion object {
        private val NAME = Regex("[a-z][a-z0-9-]{0,39}")
        private const val MAX_CHARS = 45_000_000
        private const val MAX_FILES = 40
        /** All add-ons together: three times the largest single file, so what is stored today fits. */
        private const val MAX_TOTAL = 150_000_000L

        /** Is there room for [name] with [size] bytes? A file that gets smaller always may, so a full store can be tidied up. */
        internal fun fits(sizes: Map<String, Long>, name: String, size: Long, total: Long): Boolean {
            val others = sizes.filterKeys { it.removeSuffix(".bak").removeSuffix(".new") != name }.values.sum()
            return others + size <= total || size <= (sizes[name] ?: -1L)
        }
    }
}
