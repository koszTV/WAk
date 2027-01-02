package com.wak.app

import android.content.Intent
import android.os.SystemClock
import android.util.Base64
import android.util.Log
import android.webkit.WebView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** The whole way on a real Android: the page plays an Ogg/Opus recording, Voice+ asks for text, the phone recognises it. Public recordings, no account. */
@RunWith(AndroidJUnit4::class)
class SpeechRecognitionTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val app = instrumentation.targetContext

    private fun log(text: String) { Log.i("WAkTest", text) }

    private fun js(view: WebView, code: String): String? {
        val latch = CountDownLatch(1)
        var value: String? = null
        instrumentation.runOnMainSync { view.evaluateJavascript(code) { value = it; latch.countDown() } }
        return if (latch.await(20, TimeUnit.SECONDS)) value else null
    }
    private fun text(raw: String?): String = if (raw == null || raw == "null") "" else JSONArray("[$raw]").optString(0)
    private fun until(seconds: Int, what: () -> String, ok: () -> Boolean) {
        val end = SystemClock.elapsedRealtime() + seconds * 1000L
        while (SystemClock.elapsedRealtime() < end) { if (ok()) return; SystemClock.sleep(300L) }
        fail("Timed out: ${what()}")
    }
    private fun words(text: String) = text.lowercase().replace(Regex("[^\\p{L}\\p{N}\\s]"), " ").trim().split(Regex("\\s+"))
    private fun distance(a: List<String>, b: List<String>): Int {
        var row = IntArray(b.size + 1) { it }
        for (i in 1..a.size) {
            val next = IntArray(b.size + 1); next[0] = i
            for (j in 1..b.size) next[j] = minOf(row[j] + 1, next[j - 1] + 1, row[j - 1] + if (a[i - 1] == b[j - 1]) 0 else 1)
            row = next
        }
        return row[b.size]
    }

    @Test fun speechBecomesText() { SpeechModel.exact(app).remove(); wholeWay(SpeechModel.fast(app), 3) }

    @Test fun exactSpeechBecomesText() { wholeWay(SpeechModel.exact(app), 1) }

    private fun wholeWay(model: SpeechModel, samples: Int) {
        instrumentation.uiAutomation.grantRuntimePermission(app.packageName, "android.permission.POST_NOTIFICATIONS")
        app.getSharedPreferences("wak_background_delivery", 0).edit().putBoolean("offered", true).commit()
        val began = SystemClock.elapsedRealtime()
        model.download { if (it % 25 == 0) log("model $it%") }
        assertTrue(model.ready)
        log("model ${model.megabytes} MB in ${(SystemClock.elapsedRealtime() - began) / 1000}s, checksum right; libraries: " + java.io.File(app.applicationInfo.nativeLibraryDir).list()?.joinToString())

        val rewriting = SystemClock.elapsedRealtime()
        val quick = model.prepare { from, to -> SpeechToText.rewrite(from, to) {} }
        assertTrue("rewritten on the phone: ${quick.name} ${quick.length()}", quick.name.endsWith("-quick.bin") && !model.file.exists() && model.ready)
        log("rewritten in ${(SystemClock.elapsedRealtime() - rewriting) / 1000}s: ${quick.length()} bytes")

        val activity = instrumentation.startActivitySync(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        val page = MainActivity::class.java.getDeclaredField("webView").apply { isAccessible = true }.get(activity) as WebView
        try {
            until(90, { "Voice+ in the page" }) { js(page, "document.readyState === 'complete' && !!window.__wakVoicePlusV1 && !!window.__wakSpeech") == "true" }
            log("bridge: " + text(js(page, "WAk.speechState()")))
            var wrong = 0; var count = 0
            for (i in 0 until samples) {
                val assets = instrumentation.context.assets
                val ogg = Base64.encodeToString(assets.open("voice$i.ogg").readBytes(), Base64.NO_WRAP)
                val said = assets.open("voice$i.txt").bufferedReader().readText()
                val started = SystemClock.elapsedRealtime()
                js(page, """(() => { document.getElementById('main')?.remove();
                    const make = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...kids); return e; };
                    const button = make('button', {}, make('span', { 'data-icon': 'audio-play' }));
                    document.body.append(make('div', { id: 'main' }, make('div', { role: 'row' }, make('div', { 'data-id': 'false_test$i' }, button))));
                    const player = new Audio(URL.createObjectURL(new Blob([Uint8Array.from(atob('$ogg'), c => c.charCodeAt(0))], { type: 'audio/ogg; codecs=opus' })));
                    button.onclick = () => { player.play().catch(() => {}); }; button.click(); })()""")
                until(10, { "bar" }) { js(page, "!!document.getElementById('wak-voice-plus')?.shadowRoot.querySelector('[data-act=text]')") == "true" }
                SystemClock.sleep(500L)
                js(page, "document.getElementById('wak-voice-plus').shadowRoot.querySelector('[data-act=text]').click()")
                var state = ""
                var told = SystemClock.elapsedRealtime()
                until(1100, { "text of voice$i, on the bar: $state" }) {
                    state = text(js(page, "(() => { const r = document.getElementById('wak-voice-plus')?.shadowRoot; return r ? r.querySelector('[data-act=copy]').hidden + '|' + r.querySelector('.read').textContent : 'no bar'; })()"))
                    if (SystemClock.elapsedRealtime() - told > 60_000L) { told = SystemClock.elapsedRealtime(); log("on the bar: " + state.takeLast(80)) }
                    state.startsWith("false|") || state.contains("Nie ") || state.contains("RAM")
                }
                assertTrue(state, state.startsWith("false|"))
                val heard = text(js(page, "document.getElementById('wak-voice-plus').shadowRoot.querySelector('.read p').textContent"))
                log("said : $said"); log("heard: $heard  (${(SystemClock.elapsedRealtime() - started) / 1000}s on the emulator)")
                wrong += distance(words(said), words(heard)); count += words(said).size
            }
            log("memory of the app: " + java.io.File("/proc/self/status").readLines().filter { it.startsWith("VmHWM") || it.startsWith("VmRSS") }.joinToString().replace(Regex("\\s+"), " "))
            log("RESULT speech: ${100 * wrong / count}% of words differ")
            assertTrue("too many wrong words: $wrong of $count", wrong * 100 < count * 40)
            assertEquals("text must not be stored", "false", js(page, "JSON.stringify(localStorage).includes('false_test')"))
        } finally {
            instrumentation.runOnMainSync { activity.finish() }
            SystemClock.sleep(3000L)
        }
    }
}
