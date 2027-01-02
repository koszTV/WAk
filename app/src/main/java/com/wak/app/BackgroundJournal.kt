package com.wak.app

import android.content.Context
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Finds pauses in the page's own clock: a frozen page or a sleeping phone leaves a gap. */
internal class GapTracker(private val limit: Long = 60_000L) {
    private var last = 0L

    fun reset() { last = 0L }

    /** Feed the latest beat seen; returns the pause that has just ended, if any. */
    fun beat(at: Long): Pair<Long, Long>? {
        if (at <= last) return null
        val from = last
        last = at
        return if (from > 0L && at - from >= limit) from to at else null
    }
}

/** Growing, bounded pauses between restarts of the background page. Never gives up, never spins. */
internal class RetryPlan(private val steps: LongArray = longArrayOf(15_000L, 60_000L, 300_000L, 900_000L)) {
    private var used = 0
    fun next(): Long = steps[used.coerceAtMost(steps.lastIndex)].also { used++ }
    fun reset() { used = 0 }
}

/** Last events of background listening, kept on the phone only. No names or message texts. */
internal object BackgroundJournal {
    private const val PREFS = "wak_background_journal"
    private const val KEY = "lines"
    private const val LIMIT = 14

    fun add(context: Context, text: String, at: Long = System.currentTimeMillis()) {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val line = SimpleDateFormat("dd.MM HH:mm", Locale.ROOT).format(Date(at)) + "  " + text
        val lines = prefs.getString(KEY, "").orEmpty().lines().filter { it.isNotBlank() } + line
        prefs.edit().putString(KEY, lines.takeLast(LIMIT).joinToString("\n")).apply()
    }

    fun gap(context: Context, pause: Pair<Long, Long>, where: String) {
        val time = SimpleDateFormat("HH:mm", Locale.ROOT)
        val minutes = ((pause.second - pause.first) / 60_000L).coerceAtLeast(1L)
        add(context, "przerwa $minutes min (od ${time.format(Date(pause.first))}), $where", pause.second)
    }

    fun read(context: Context): List<String> = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .getString(KEY, "").orEmpty().lines().filter { it.isNotBlank() }
}
