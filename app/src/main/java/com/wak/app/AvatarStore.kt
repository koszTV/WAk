package com.wak.app

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Shader
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** Profile pictures for notifications. Kept only on this phone, under digests instead of numbers, and out of backups. */
internal class AvatarStore(private val folder: File) {
    private val memory = object : LinkedHashMap<String, Bitmap>(32, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, Bitmap>?) = size > 60
    }

    private fun file(id: String) = File(folder, MessageDigest.getInstance("SHA-256").digest(id.toByteArray())
        .take(16).joinToString("") { "%02x".format(it) } + ".jpg")

    @Synchronized fun get(id: String): Bitmap? {
        if (id.isEmpty()) return null
        memory[id]?.let { return it }
        val bytes = runCatching { file(id).takeIf { it.length() in 1..MAX_BYTES }?.readBytes() }.getOrNull() ?: return null
        return decode(bytes)?.also { memory[id] = it }
    }

    /** Returns true when the picture is readable and different from the one already kept. */
    @Synchronized fun put(id: String, bytes: ByteArray): Boolean {
        val picture = decode(bytes) ?: return false
        val target = file(id)
        val same = runCatching { target.readBytes().contentEquals(bytes) }.getOrDefault(false)
        memory[id] = picture
        if (same) { target.setLastModified(System.currentTimeMillis()); return false }
        runCatching {
            folder.mkdirs()
            val part = File(folder, target.name + ".part")
            part.writeBytes(bytes)
            part.renameTo(target)
            folder.listFiles()?.takeIf { it.size > MAX_FILES }?.sortedBy { it.lastModified() }?.take(50)?.forEach { it.delete() }
        }
        return true
    }

    companion object {
        private const val MAX_BYTES = 400_000L
        private const val MAX_FILES = 300
        private const val SIDE = 128

        /** Only servers of WhatsApp, only over https. */
        fun allowed(address: String): Boolean = runCatching {
            val url = URL(address)
            address.length < 2000 && url.protocol == "https" && url.port == -1 && url.userInfo == null &&
                Regex("([a-z0-9-]+\\.)+whatsapp\\.net").matches(url.host)
        }.getOrDefault(false)

        /** Blocking; never on the UI thread. No cookies and nothing about the user go with the request. */
        fun download(address: String): ByteArray? {
            if (!allowed(address)) return null
            val c = runCatching { URL(address).openConnection() as HttpURLConnection }.getOrNull() ?: return null
            return try {
                c.connectTimeout = 8000; c.readTimeout = 8000; c.instanceFollowRedirects = false; c.useCaches = false
                if (c.responseCode != 200) null else c.inputStream.use { PluginPackRepository.readBounded(it, MAX_BYTES.toInt()) }
            } catch (_: Exception) { null } finally { c.disconnect() }
        }

        /** A small round picture; anything that is not a sane image gives null. */
        fun decode(bytes: ByteArray): Bitmap? = runCatching {
            val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size, size)
            if (size.outWidth !in 1..2048 || size.outHeight !in 1..2048) return null
            val options = BitmapFactory.Options().apply { inSampleSize = (minOf(size.outWidth, size.outHeight) / SIDE).coerceAtLeast(1) }
            val raw = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options) ?: return null
            val out = Bitmap.createBitmap(SIDE, SIDE, Bitmap.Config.ARGB_8888)
            val scale = SIDE.toFloat() / minOf(raw.width, raw.height)
            val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
            paint.shader = BitmapShader(raw, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP).apply {
                setLocalMatrix(Matrix().apply { setScale(scale, scale); postTranslate((SIDE - raw.width * scale) / 2, (SIDE - raw.height * scale) / 2) })
            }
            Canvas(out).drawCircle(SIDE / 2f, SIDE / 2f, SIDE / 2f, paint)
            out
        }.getOrNull()
    }
}
