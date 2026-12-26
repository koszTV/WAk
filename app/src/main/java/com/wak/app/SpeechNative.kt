package com.wak.app

/** whisper.cpp, compiled into the APK. One call at a time, never on the UI thread. */
internal object SpeechNative {
    interface Listener {
        /** [text] is everything heard so far; a letter at the very end may still be cut in half. */
        fun onSpeech(percent: Int, text: ByteArray)
    }

    val available: Boolean by lazy { runCatching { System.loadLibrary("wakspeech") }.isSuccess }

    external fun open(model: String, libraries: String): Long
    external fun close(handle: Long)
    /** [arm] allows the next run; [stop] ends the current one. */
    external fun arm()
    external fun stop()
    external fun run(handle: Long, pcm: ByteArray, language: String, hint: String, threads: Int, listener: Listener): ByteArray?
}
