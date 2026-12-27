package com.wak.app

import android.accessibilityservice.AccessibilityService
import android.app.Activity
import android.content.Intent
import android.os.SystemClock
import android.util.Log
import android.view.ViewGroup
import android.webkit.WebView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Real Android, the real login page of WhatsApp Web, no account. Checks that the page keeps running, not delivery. */
@RunWith(AndroidJUnit4::class)
class BackgroundDeliveryTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val app = instrumentation.targetContext
    private lateinit var activity: MainActivity

    private fun log(text: String) { Log.i("WAkTest", text) }
    private fun main(block: () -> Unit) = instrumentation.runOnMainSync(block)

    private fun js(view: WebView, code: String): String? {
        val latch = CountDownLatch(1)
        var value: String? = null
        main { view.evaluateJavascript(code) { value = it; latch.countDown() } }
        return if (latch.await(10, TimeUnit.SECONDS)) value else null
    }

    private fun page(of: MainActivity): WebView = MainActivity::class.java.getDeclaredField("webView")
        .apply { isAccessible = true }.get(of) as WebView

    private fun until(seconds: Int, what: String, ok: () -> Boolean) {
        val end = SystemClock.elapsedRealtime() + seconds * 1000L
        while (SystemClock.elapsedRealtime() < end) { if (ok()) return; SystemClock.sleep(1000L) }
        fail("Timed out: $what")
    }

    private fun age(raw: String?): Long = raw?.toDoubleOrNull()?.takeIf { it > 0 }?.let { (System.currentTimeMillis() - it.toLong()) / 1000 } ?: -1L

    @Before fun open() {
        instrumentation.uiAutomation.grantRuntimePermission(app.packageName, "android.permission.POST_NOTIFICATIONS")
        app.getSharedPreferences("wak_background_delivery", 0).edit().clear().putBoolean("offered", true).commit()
        activity = instrumentation.startActivitySync(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        until(90, "page start") { age(js(page(activity), "window.__wakNotificationsV3?.status().beat || 0")) in 0..10 }
    }

    @After fun close() {
        main { KeepAliveService.setBackgroundEnabled(app, false); activity.finish() }
        SystemClock.sleep(3000L)
    }

    @Test fun minimisedPageKeepsRunning() {
        lateinit var plain: WebView
        main {
            plain = WebView(activity).apply { settings.javaScriptEnabled = true }
            (activity.findViewById<ViewGroup>(android.R.id.content)).addView(plain, ViewGroup.LayoutParams(50, 50))
            plain.loadData("<script>window.beat=Date.now();setInterval(()=>beat=Date.now(),4000)</script>", "text/html", "utf-8")
        }
        SystemClock.sleep(6000L)
        log("WebView " + WebView.getCurrentWebViewPackage()?.versionName + ", on screen: " + js(page(activity), "document.visibilityState"))
        assertEquals("\"visible\"", js(page(activity), "document.visibilityState"))
        assertTrue(instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME))
        SystemClock.sleep(5000L)
        var worst = 0L; var plainWorst = 0L
        repeat(14) { round ->
            SystemClock.sleep(30_000L)
            val mine = age(js(page(activity), "window.__wakNotificationsV3?.status().beat || 0"))
            val other = age(js(plain, "window.beat"))
            log("minimised ${(round + 1) * 30}s: WAk page last ran ${mine}s ago, ordinary WebView ${other}s ago (-1 = no answer)")
            assertTrue("WAk page stands still: $mine", mine in 0..15)
            worst = maxOf(worst, mine); plainWorst = maxOf(plainWorst, other)
            assertEquals("page must not think it is watched", "\"hidden\"", js(page(activity), "document.visibilityState"))
            assertEquals("false", js(page(activity), "document.hasFocus()"))
        }
        log("RESULT minimised 7 min: WAk page worst ${worst}s, ordinary WebView worst ${plainWorst}s")
        assertTrue(BackgroundJournal.read(app).none { it.contains("zwinięty") && it.contains("przerwa") })
    }

    /** Number of clearly different colours on screen; a blank or black window has very few. */
    private fun colours(): Int {
        val shot = instrumentation.uiAutomation.takeScreenshot() ?: return -1
        val seen = HashSet<Int>()
        val soft = shot.copy(android.graphics.Bitmap.Config.ARGB_8888, false)
        for (y in soft.height / 6 until soft.height * 5 / 6 step 3) for (x in 0 until soft.width step 3) seen.add(soft.getPixel(x, y) and 0xF0F0F0)
        return seen.size
    }

    @Test fun leavingAndReturningManyTimes() {
        SystemClock.sleep(8000L)
        val before = colours()
        var worst = Int.MAX_VALUE
        repeat(20) { round ->
            instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME)
            SystemClock.sleep(if (round % 5 == 4) 12_000L else 1500L)
            app.startActivity(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP))
            SystemClock.sleep(2500L)
            assertEquals("round $round", "\"visible\"", js(page(activity), "document.visibilityState"))
            val now = colours()
            worst = minOf(worst, now)
            if (round % 5 == 4) log("return ${round + 1}: colours $now, before $before")
        }
        log("RESULT 20 returns: colours before $before, worst after $worst")
        assertTrue("blank after returning: $worst of $before", worst * 2 >= before)
    }

    @Test fun closedWindowKeepsListening() {
        main { KeepAliveService.setBackgroundEnabled(app, true); activity.finish() }
        until(90, "service page") { System.currentTimeMillis() - KeepAliveService.workerBeat() < 15_000L }
        repeat(6) {
            SystemClock.sleep(30_000L)
            var state = ""; var beat = 0L
            main { state = KeepAliveService.describeState(); beat = KeepAliveService.workerBeat() }
            log("closed ${(it + 1) * 30}s: $state, last ran ${(System.currentTimeMillis() - beat) / 1000}s ago")
            assertEquals("strona w tle, telefon czuwa", state)
            assertTrue(System.currentTimeMillis() - beat < 20_000L)
        }
        // Opening the window again takes the page back from the service.
        activity = instrumentation.startActivitySync(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        until(20, "window owns the page") { var s = ""; main { s = KeepAliveService.describeState() }; s == "okno WAka" }
        log("RESULT closed 3 min: service kept listening and handed the page back")
    }

    private fun tap(x: Float, y: Float) {
        val at = SystemClock.uptimeMillis()
        for ((action, time) in listOf(android.view.MotionEvent.ACTION_DOWN to at, android.view.MotionEvent.ACTION_UP to at + 60)) {
            val event = android.view.MotionEvent.obtain(at, time, action, x, y, 0).apply { source = android.view.InputDevice.SOURCE_TOUCHSCREEN }
            instrumentation.uiAutomation.injectInputEvent(event, true)
            event.recycle()
            SystemClock.sleep(60L)
        }
    }

    private fun tapElement(selector: String) {
        val view = page(activity)
        val raw = js(view, "(()=>{const r=document.querySelector('$selector').getBoundingClientRect();return (r.left+r.width/2)+' '+(r.top+r.height/2)+' '+innerWidth})()")!!.trim('"').split(' ').map { it.toFloat() }
        val place = IntArray(2); var width = 0
        main { view.getLocationOnScreen(place); width = view.width }
        tap(place[0] + raw[0] * width / raw[2], place[1] + raw[1] * width / raw[2])
    }

    /** Height of the soft keyboard in pixels, 0 when hidden. */
    private fun keyboard(): Int { var h = 0; main {
        val insets = androidx.core.view.ViewCompat.getRootWindowInsets(activity.window.decorView)
        val ime = androidx.core.view.WindowInsetsCompat.Type.ime()
        h = if (insets?.isVisible(ime) == true) insets.getInsets(ime).bottom else 0 }
        return h
    }

    /** A mock chat inside the real app, with the real add-ons and Android's own keyboard. */
    @Test fun keyboardStaysAfterSending() {
        val mock = """<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>body{margin:0}#app>div,.ws{display:flex;height:100vh;flex:1}.rail{width:64px}.col{height:100%;flex:0 0 40%}.r{flex:1}footer button{width:52px;height:52px}</style></head><body><div id="app"><div>
            <header class="rail"><button aria-label="Czaty" aria-selected="true"><span data-icon="chats"></span></button><button aria-label="Połączenia"><span data-icon="calls"></span></button><button aria-label="Ustawienia"><span data-icon="settings"></span></button></header><div class="ws"><div class="col"><div id="side"><header>WhatsApp</header><div id="pane-side"><div role="listitem">Ola</div></div></div></div>
            <template><div class="col r"><div id="main" style="display:flex;flex-direction:column;height:100%"><header style="height:60px"><div role="button"><span title="Ola">Ola</span></div></header><div role="application" style="flex:1"><div role="row"><div data-id="false_1@c.us_A">Hej</div></div></div>
            <footer style="display:flex;height:62px"><button id="other" aria-label="Inny">i</button><div contenteditable="true" role="textbox" style="flex:1;min-height:44px"></div><button id="send" aria-label="Wyślij"><span data-icon="send">s</span></button></footer></div></div></template></div></div></div>
            <script>window.sent=[];document.querySelector('[role=listitem]').onclick=()=>{if(document.getElementById('main'))return;document.querySelector('.ws').append(document.querySelector('template').content.cloneNode(true));const box=document.querySelector('footer [contenteditable]');document.getElementById('send').onclick=()=>{sent.push(box.textContent);box.textContent='';box.focus()}}</script></body></html>"""
        main { page(activity).loadDataWithBaseURL("https://web.whatsapp.com/", mock, "text/html", "utf-8", "https://web.whatsapp.com/") }
        until(60, "mock list with add-ons") { js(page(activity), "document.documentElement.classList.contains('wak-mode-list')") == "true" }
        SystemClock.sleep(2000L)
        tapElement("#pane-side [role=listitem]")
        until(30, "mock chat") { js(page(activity), "document.documentElement.classList.contains('wak-mode-chat')&&!!document.querySelector('#send')") == "true" }
        SystemClock.sleep(4000L)
        tapElement("footer [contenteditable]")
        until(20, "keyboard opened") { keyboard() > 200 }
        SystemClock.sleep(2500L)
        val screen = android.graphics.Point().also { @Suppress("DEPRECATION") activity.windowManager.defaultDisplay.getRealSize(it) }
        fun letter() { tap(screen.x * 0.45f, screen.y - keyboard() * 0.62f); SystemClock.sleep(500L) }
        fun text() = js(page(activity), "document.querySelector('footer [contenteditable]').textContent")!!.trim('"')
        fun lowest(ms: Long): Int { var low = Int.MAX_VALUE; val end = SystemClock.elapsedRealtime() + ms
            while (SystemClock.elapsedRealtime() < end) { low = minOf(low, keyboard()); SystemClock.sleep(40L) }; return low }
        letter()
        if (text().isEmpty()) { log("keyboard has no letter there, typing with keys"); instrumentation.sendStringSync("a") }
        repeat(3) { round ->
            val typed = text()
            assertTrue("nothing typed", typed.isNotEmpty())
            fun out() = js(page(activity), "sent.length")!!.toInt()
            val before = out()
            tapElement("#send")
            // "Cofnij wysłanie": the message waits; the second one is called back first, the others leave after a second tap.
            val waiting = lowest(1200L)
            assertEquals("sent without waiting", before, out())
            assertEquals("text gone while waiting", typed, text())
            assertTrue("no bar to call it back", js(page(activity), "!!document.getElementById('wak-undo-send')") == "true")
            if (round == 1) {
                js(page(activity), "document.getElementById('wak-undo-send').shadowRoot.querySelector('[data-act=undo]').click()")
                SystemClock.sleep(6500L)
                assertEquals("sent after calling back", before, out())
                assertEquals("text lost after calling back", typed, text())
                tapElement("#send")
                until(12, "sent after the countdown") { out() == before + 1 }
            } else tapElement("#send")
            val low = minOf(waiting, lowest(1800L))
            assertEquals("sent once", before + 1, out())
            log("send ${round + 1}: '$typed', sent ${js(page(activity), "JSON.stringify(sent)")}, box now '${text()}', keyboard lowest $low")
            assertTrue("keyboard closed after sending", low > 200)
            assertEquals("left-over text", "", text())
            letter()
            if (text().isEmpty()) instrumentation.sendStringSync("b")
            assertTrue("a word came back: ${text()}", text().length <= 2)
        }
        val fab = MainActivity::class.java.getDeclaredField("hubButton").apply { isAccessible = true }.get(activity) as android.view.View
        val prefs = app.getSharedPreferences("wak_scripts_prefs", 0)
        prefs.edit().putFloat("hub_x", 9999f).putFloat("hub_y", 9999f).commit()
        fun gap(): Float { var g = 0f; main { g = ((fab.parent as android.view.View).height - fab.y - fab.height) / fab.resources.displayMetrics.density }; return g }
        tapElement("#other"); SystemClock.sleep(2500L)
        val closed = gap()
        tapElement("footer [contenteditable]")
        until(20, "keyboard opened again") { keyboard() > 200 }
        SystemClock.sleep(1500L)
        log("penguin above the bottom edge: $closed dp, while typing ${gap()} dp")
        assertTrue("penguin covers the message bar", gap() >= 62f)
        prefs.edit().remove("hub_x").remove("hub_y").commit()
        tapElement("#other")
        val other = lowest(1800L)
        log("RESULT keyboard stayed open after 3 messages; an ordinary button closes it: lowest $other")
    }

    @Test fun ownPictureOnTheHubButton() {
        val button = MainActivity::class.java.getDeclaredField("hubButton").apply { isAccessible = true }.get(activity) as android.widget.ImageButton
        fun own(): Boolean { var result = false; main { result = button.drawable is android.graphics.drawable.BitmapDrawable }; return result }
        assertFalse(own())
        js(page(activity), "WAk.setHubIcon('data:text/html;base64,PGI+');WAk.setHubIcon('data:image/png;base64,AAAA')")
        SystemClock.sleep(1500L)
        assertFalse("not a picture", own())
        js(page(activity), "(()=>{const c=document.createElement('canvas');c.width=c.height=144;c.getContext('2d').fillRect(9,9,99,99);WAk.setHubIcon(c.toDataURL('image/png'))})()")
        until(10, "own picture") { own() }
        js(page(activity), "WAk.setHubIcon('')")
        until(10, "penguin back") { !own() }
        log("RESULT hub button: own picture set and removed, other data refused")
    }

    @Test fun lostPageProcessDoesNotCloseTheApp() {
        val monitor = instrumentation.addMonitor(MainActivity::class.java.name, null, false)
        main { page(activity).loadUrl("chrome://crash") }
        val next: Activity? = instrumentation.waitForMonitorWithTimeout(monitor, 30_000L)
        instrumentation.removeMonitor(monitor)
        assertNotNull("window was not restored", next)
        activity = next as MainActivity
        until(90, "page after a crash") { age(js(page(activity), "window.__wakNotificationsV3?.status().beat || 0")) in 0..10 }
        log("RESULT page process lost: window restored by itself")
    }
}
