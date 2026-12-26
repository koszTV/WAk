package com.wak.app

import android.util.AtomicFile
import java.io.File

/**
 * Small private files for add-ons, for example notes. Unlike the storage of the page they survive
 * logging out of WhatsApp. Left out of system backups; the user makes a copy himself.
 */
internal class PluginStorage(private val folder: File) {
    @Synchronized fun get(name: String): String {
        if (!NAME.matches(name)) return ""
        val file = AtomicFile(File(folder, "$name.json"))
        // An empty answer means "nothing yet". A file that cannot be read must not look like that.
        if (!file.baseFile.exists() && !File(file.baseFile.path + ".bak").exists()) return ""
        return runCatching { file.readFully().toString(Charsets.UTF_8) }.getOrDefault("unreadable")
    }

    @Synchronized fun set(name: String, value: String): Boolean {
        if (!NAME.matches(name) || value.length > MAX_CHARS) return false
        return runCatching {
            folder.mkdirs()
            val target = File(folder, "$name.json")
            if (!target.exists() && (folder.listFiles()?.size ?: 0) >= MAX_FILES) return false
            val file = AtomicFile(target)
            val out = file.startWrite()
            try { out.write(value.toByteArray(Charsets.UTF_8)); file.finishWrite(out) } catch (e: Exception) { file.failWrite(out); throw e }
        }.isSuccess
    }

    companion object {
        private val NAME = Regex("[a-z][a-z0-9-]{0,39}")
        private const val MAX_CHARS = 45_000_000
        private const val MAX_FILES = 40
    }
}
