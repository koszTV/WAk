package com.wak.app

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Why the page did not get the microphone or the camera, for "Kopiuj raport z całego WAka".
 * Kept on the phone. A line has only a time, the device, who refused, a code and how long WAk
 * has been open; never an address, a name or a number.
 */
internal class CaptureLog(
    private val load: () -> String,
    private val save: (String) -> Unit,
    private val clock: () -> Long = System::currentTimeMillis,
    private val uptime: () -> Long
) {
    enum class Who(val label: String) { ANDROID("Android"), WAK("WAk"), PAGE("strona") }

    private var shownAt = -1L
    private var pageAt = -1L

    fun appShown() { shownAt = uptime() }
    fun pageLoaded() { pageAt = uptime() }

    /** [code] is one of our own words; anything else is cut down to letters, digits and dashes. */
    @Synchronized fun refused(audio: Boolean, video: Boolean, who: Who, code: String) {
        val what = when { audio && video -> "mikrofon i kamera"; audio -> "mikrofon"; video -> "kamera"; else -> "inne" }
        val line = listOf(
            SimpleDateFormat("dd.MM HH:mm:ss", Locale.ROOT).format(Date(clock())),
            what,
            "odmówił: " + who.label,
            code.replace(Regex("[^A-Za-z0-9-]"), "").take(40).ifEmpty { "brak-kodu" },
            "WAk otwarty od " + since(shownAt) + ", strona od " + since(pageAt)
        ).joinToString(" · ")
        save((lines() + line).takeLast(LIMIT).joinToString("\n"))
    }

    fun lines(): List<String> = load().lines().filter { it.isNotBlank() }

    private fun since(at: Long) = if (at < 0L) "?" else String.format(Locale.ROOT, "%.1f s", (uptime() - at).coerceAtLeast(0L) / 1000.0)

    companion object { const val LIMIT = 12 }
}
