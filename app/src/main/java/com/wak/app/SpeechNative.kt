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
    /** See convert.h; the listener only gets percents. Returning after [stopConvert] leaves an unfinished file. */
    external fun convert(from: String, to: String, listener: Listener): Boolean
    external fun stopConvert()
    external fun run(handle: Long, pcm: ByteArray, language: String, hint: String, threads: Int, listener: Listener): ByteArray?
}
