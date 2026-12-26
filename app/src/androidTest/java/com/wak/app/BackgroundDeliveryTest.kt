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
