package com.wak.app

import android.content.Intent
import android.graphics.Bitmap
import android.os.SystemClock
import android.util.Base64
import android.util.Log
import android.webkit.WebView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.webkit.WebViewCompat
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.io.ByteArrayOutputStream
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** The loading screen as WhatsApp really builds it: the penguin replaces the logo and "WAk" the name. */
@RunWith(AndroidJUnit4::class)
class BrandTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val app = instrumentation.targetContext
    private lateinit var activity: MainActivity
    private val page get() = MainActivity::class.java.getDeclaredField("webView").apply { isAccessible = true }.get(activity) as WebView

    private fun log(text: String) { Log.i("WAkTest", text) }
    private fun js(code: String): String? {
        val latch = CountDownLatch(1); var value: String? = null
        instrumentation.runOnMainSync { page.evaluateJavascript(code) { value = it; latch.countDown() } }
        return if (latch.await(20, TimeUnit.SECONDS)) value else null
    }
    private fun until(seconds: Int, what: String, ok: () -> Boolean) {
        val end = SystemClock.elapsedRealtime() + seconds * 1000L
        while (SystemClock.elapsedRealtime() < end) { if (ok()) return; SystemClock.sleep(250L) }
        fail("Timed out: $what")
    }
    private fun chunks(kind: String, text: String) = text.chunked(3000).forEachIndexed { i, part -> log("$kind $i $part"); SystemClock.sleep(8L) }
    private fun picture(name: String) {
        val shot = instrumentation.uiAutomation.takeScreenshot()?.copy(Bitmap.Config.ARGB_8888, false) ?: return
        val small = Bitmap.createScaledBitmap(shot, 420, 420 * shot.height / shot.width, true)
        val bytes = ByteArrayOutputStream().also { small.compress(Bitmap.CompressFormat.JPEG, 70, it) }.toByteArray()
        chunks("PIC $name", Base64.encodeToString(bytes, Base64.NO_WRAP))
    }

    @Before fun open() {
        instrumentation.uiAutomation.grantRuntimePermission(app.packageName, "android.permission.POST_NOTIFICATIONS")
        app.getSharedPreferences("wak_background_delivery", 0).edit().putBoolean("offered", true).commit()
        activity = instrumentation.startActivitySync(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        until(90, "add-on in the page") { js("document.readyState === 'complete' && !!window.__wakBrandV1") == "true" }
    }
    @After fun close() { instrumentation.runOnMainSync { activity.finish() }; SystemClock.sleep(2000L) }

    @Test fun splashShowsWak() {
        instrumentation.runOnMainSync {
            WebViewCompat.addDocumentStartJavaScript(page, """(() => { const t = window.__splash = { html: '', at: 0, side: false };
                new MutationObserver(() => { const a = document.body; if (!a || t.html) return;
                    const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) if (n.data.trim() === 'WhatsApp' && !n.parentElement.closest('script,style')) break;
                    if (!n) return; let box = n.parentElement; while (box.parentElement && box.parentElement !== document.body) box = box.parentElement;
                    const copy = box.cloneNode(true); copy.querySelectorAll('script').forEach(s => s.remove()); t.html = copy.outerHTML; t.at = Math.round(performance.now()); }).observe(document, { childList: true, subtree: true }); })()""", setOf("https://web.whatsapp.com"))
            page.reload()
        }
        SystemClock.sleep(2000L)
        until(90, "page after reload") { js("document.readyState === 'complete' && !!window.__wakBrandV1 && !!window.__splash") == "true" }
        SystemClock.sleep(1500L)
        val html = js("window.__splash.html")!!
        log("splash at ${js("window.__splash.at")} length ${html.length} marks ${js("[...document.querySelectorAll('[data-wak-brand]')].map(e => e.tagName + ':' + e.dataset.wakBrand).join()")}")
        chunks("SPLASH", org.json.JSONTokener(html).nextValue().toString().take(24000))
        // How the page itself paints the place of the logo (a grey band 52 px high was left on a phone).
        log("CSS " + js("""(() => { const t = document.createElement('template'); t.innerHTML = window.__splash.html; const cls = new Set([...t.content.querySelectorAll('[class]')].flatMap(e => [...e.classList])); const out = [];
            const walk = (rules, at) => { for (const r of rules) { if (r.selectorText && [...cls].some(c => r.selectorText.includes('.' + c))) out.push(at + r.cssText); else if (r.cssRules && r.type !== 7) walk(r.cssRules, at + (r.conditionText || '') + ' '); else if (r.type === 7 && out.some(o => o.includes(r.name))) out.push(r.cssText); } };
            for (const s of document.styleSheets) try { walk(s.cssRules, ''); } catch (e) {} return out.join('\n').slice(0, 3500); })()"""))
        assertTrue("no loading screen seen", html.length > 100)
        // Freeze that very screen: the page may have moved on to the QR code.
        js("(() => { document.querySelectorAll('body > div').forEach(d => { if (!String(d.id).startsWith('wak')) d.remove(); }); const t = document.createElement('template'); t.innerHTML = window.__splash.html; t.content.firstElementChild.id = 'frozen_startup'; t.content.firstElementChild.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center'; document.body.prepend(t.content); window.__wakBrandV1.scan(); })()")
        SystemClock.sleep(1500L)
        log("frozen " + js("JSON.stringify([...document.querySelectorAll('[data-wak-brand]')].map(e => { const r = e.getBoundingClientRect(); return [e.tagName, e.dataset.wakBrand, r.left, r.top, r.width, r.height].map(v => typeof v === 'number' ? Math.round(v) : v); }))"))
        picture("splash")
        assertEquals("\"logo,room,room,text\"", js("[...document.querySelectorAll('[data-wak-brand]')].map(e => e.dataset.wakBrand).sort().join()"))
        assertEquals("the shine of the old logo is still drawn", "\"none\"", js("getComputedStyle(document.querySelector('div[data-wak-brand=room]'), '::after').content"))
        assertEquals("penguin in the middle", "true", js("(() => { const r = document.querySelector('[data-wak-brand=logo]').getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - innerWidth / 2) <= 2; })()"))
    }

    private fun floating(): Boolean {
        var shown = false
        instrumentation.runOnMainSync {
            val button = MainActivity::class.java.getDeclaredField("hubButton").apply { isAccessible = true }.get(activity) as android.view.View
            shown = button.visibility == android.view.View.VISIBLE
        }
        return shown
    }

    /** The penguin sits above the list; the floating one is hidden all the time and returns when there is no button. */
    @Test fun penguinAboveTheList() {
        js("""(() => { document.querySelectorAll('body > div').forEach(d => { if (!String(d.id).startsWith('wak')) d.remove(); });
            const svg = '<svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M10 3h4v4h-4z"/></svg>', b = l => '<button aria-label="' + l + '" style="width:40px;height:40px;border:0;background:none;color:#fff">' + svg + '</button>';
            const app = document.createElement('div'); app.id = 'app'; app.innerHTML = '<div id="side" style="position:fixed;inset:0;background:#000"><header style="display:flex;height:60px;align-items:center"><h1 style="flex:1">WhatsApp</h1><div style="display:flex">' + b('Menu') + b('Nowy czat') + '</div></header><div id="pane-side"></div></div>';
            document.body.prepend(app); })()""")
        until(15, "button above the list") { js("document.getElementById('wak-hub-top')?.offsetWidth > 0") == "true" }
        SystemClock.sleep(2500L)
        repeat(24) { assertFalse("floating penguin came back after ${it * 250} ms", floating()); SystemClock.sleep(250L) }
        picture("list")
        js("document.getElementById('wak-hub-top').click()")
        until(10, "Hub") { val hub = MainActivity::class.java.getDeclaredField("hub").apply { isAccessible = true }.get(activity); hub != null && (hub as WakHubDialog).isShowing }
        instrumentation.runOnMainSync {
            val hub = MainActivity::class.java.getDeclaredField("hub").apply { isAccessible = true }.get(activity)
            (WakHubDialog::class.java.getDeclaredField("dialog").apply { isAccessible = true }.get(hub) as android.app.Dialog).dismiss()
        }
        js("document.querySelector('#side header').remove()")
        until(25, "floating penguin back") { floating() }
    }
}
