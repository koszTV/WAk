package com.wak.app

/**
 * Requests of the page for the microphone and the camera, answered one by one.
 *
 * Android asks only one question at a time. A second question started meanwhile, or one that was interrupted, comes back with an
 * empty answer: that is neither a yes nor a no. Whether the page gets the device is therefore read from the permissions themselves.
 * All calls on the main thread.
 */
internal class CaptureQueue<R : Any>(
    private val missing: (R) -> Set<String>,
    private val ask: (Set<String>) -> Unit,
    private val grant: (request: R, asked: Boolean) -> Unit,
    private val refuse: (request: R, why: Why, refused: Map<String, Boolean>) -> Unit,
    /** Call [resume] when the screen belongs to WAk again. */
    private val later: () -> Unit
) {
    enum class Why { REFUSED, INTERRUPTED }

    private val waiting = ArrayDeque<R>()
    private var current: R? = null
    private var asking = false
    private var interrupted = 0
    private var paused = false

    fun add(request: R) {
        if (missing(request).isEmpty()) { grant(request, false); return }
        waiting.addLast(request)
        next()
    }

    /** The page no longer wants it. The question of Android may still be on the screen, so its answer is awaited. */
    fun cancel(request: R): Boolean {
        if (current === request) { current = null; paused = false; if (!asking) next(); return true }
        val at = waiting.indexOfFirst { it === request }
        if (at >= 0) waiting.removeAt(at)
        return at >= 0
    }

    /** [answers] as Android gave them; empty when the question was interrupted. */
    fun answered(answers: Map<String, Boolean>) {
        asking = false
        val request = current
        if (request != null) {
            val left = missing(request)
            when {
                left.isEmpty() -> { current = null; grant(request, true) }
                answers.isEmpty() && interrupted < RETRIES -> { interrupted++; paused = true; later(); return }
                else -> {
                    current = null
                    refuse(request, if (answers.isEmpty()) Why.INTERRUPTED else Why.REFUSED, answers)
                }
            }
        }
        // The others that wait for what was refused a moment ago get the same answer, without the same question again.
        val no = answers.filterValues { !it }.keys
        for (other in waiting.toList()) {
            val left = missing(other)
            if (left.any { it in no } && waiting.remove(other)) refuse(other, Why.REFUSED, answers)
        }
        next()
    }

    fun resume() {
        val request = current
        if (!paused || asking || request == null) return
        paused = false
        start(request)
    }

    private fun next() {
        while (!asking && current == null) {
            val request = waiting.removeFirstOrNull() ?: return
            current = request
            interrupted = 0
            start(request)
        }
    }

    private fun start(request: R) {
        val left = missing(request)
        if (left.isEmpty()) { current = null; grant(request, true); next(); return }
        asking = true
        ask(left)
    }

    private companion object { const val RETRIES = 2 }
}
