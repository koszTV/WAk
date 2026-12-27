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

    /** Animations behind the messages on a real WebView: they move, stay below the bubbles and rest in the list. */
    @Test fun liveWallpaperMoves() {
        // phone-test.sh allows animations for this test; without them the picture rightly stands still.
        val mock = """<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>body{margin:0}#app>div,.ws{display:flex;height:100vh;flex:1}.rail{width:64px}.col{height:100%;flex:0 0 40%}.r{flex:1}footer button{width:52px;height:52px}</style></head><body><div id="app"><div>
            <header class="rail"><button aria-label="Czaty" aria-selected="true"><span data-icon="chats"></span></button><button aria-label="Połączenia"><span data-icon="calls"></span></button><button aria-label="Ustawienia"><span data-icon="settings"></span></button></header><div class="ws"><div class="col"><div id="side"><header>WhatsApp</header><div id="pane-side"><div role="listitem">Ola</div></div></div></div>
            <template><div class="col r"><div id="main" style="display:flex;flex-direction:column;height:100%"><header style="height:60px"><div role="button"><span title="Ola">Ola</span></div></header><div role="application" style="flex:1"><div role="row"><div data-id="false_1@c.us_A">Hej</div></div></div>
            <footer style="display:flex;height:62px"><button id="other" aria-label="Inny">i</button><div contenteditable="true" role="textbox" style="flex:1;min-height:44px"></div><button id="send" aria-label="Wyślij"><span data-icon="send">s</span></button></footer></div></div></template></div></div></div>
            <script>window.sent=[];document.querySelector('[role=listitem]').onclick=()=>{if(document.getElementById('main'))return;document.querySelector('.ws').append(document.querySelector('template').content.cloneNode(true));const box=document.querySelector('footer [contenteditable]');document.getElementById('send').onclick=()=>{sent.push(box.textContent);box.textContent='';box.focus()}}</script></body></html>"""
        instrumentation.runOnMainSync { page.loadDataWithBaseURL("https://web.whatsapp.com/", mock, "text/html", "utf-8", "https://web.whatsapp.com/") }
        until(60, "mock list with add-ons") { js("document.documentElement.classList.contains('wak-mode-list') && !!window.__wakLive && !!window.__wakThemeWall") == "true" }
        SystemClock.sleep(2000L)
        js("document.querySelector('#pane-side [role=listitem]').click()")
        until(30, "mock chat") { js("document.documentElement.classList.contains('wak-mode-chat') && !!document.getElementById('main')") == "true" }
        log("device: battery ${js("typeof navigator.getBattery")} orientation ${js("'ondeviceorientation' in window")} ratio ${js("devicePixelRatio")} calm ${js("matchMedia('(prefers-reduced-motion: reduce)').matches")}")
        val editor = "document.getElementById('wak-theme-studio-host').shadowRoot"
        until(20, "animations allowed") { js("__wakLive.calm()") == "false" }
        for (kind in listOf("rain", "snow", "stars", "aurora")) {
            js("__wakHubTools['live-wallpaper.js']()"); SystemClock.sleep(600L)
            js("$editor.querySelector('[data-live=$kind]').click()"); SystemClock.sleep(1200L)
            if (kind == "snow") picture("live-editor")
            js("$editor.querySelector('[data-act=save]').click()")
            val print = "(()=>{const c=document.getElementById('wak-live')?.shadowRoot.querySelector('canvas');return c?c.toDataURL().length+':'+c.toDataURL().slice(-4000).split('').reduce((a,b)=>(a*31+b.charCodeAt(0))|0,7):''})()"
            until(20, "$kind drawn") { js("__wakLive.state().running") == "true" && js(print)!!.length > 6 }
            SystemClock.sleep(1500L)
            val one = js(print); SystemClock.sleep(700L)
            assertNotEquals("$kind stands still", one, js(print))
            js("window.__f=0;(function l(){window.__f++;window.__r=requestAnimationFrame(l)})()"); SystemClock.sleep(3000L)
            log("$kind: page frames in 3 s ${js("cancelAnimationFrame(__r)||__f")}, state ${js("JSON.stringify(__wakLive.state())")}, sensor ${js("__wakLive.sensor()")}")
            picture("live-$kind")
        }
        // A photo floats by itself, and the app says how the phone is tilted while the page draws.
        val tilt = MainActivity::class.java.getDeclaredField("tilt${'$'}delegate").apply { isAccessible = true }.get(activity).let { (it as Lazy<*>).value as TiltSensor }
        assertFalse("sensor on although nobody asked", tilt.running)
        js("""(()=>{const c=document.createElement('canvas');c.width=400;c.height=900;const g=c.getContext('2d');g.fillStyle='#152238';g.fillRect(0,0,400,900);g.strokeStyle='#dbeafe';g.lineWidth=8;for(let i=0;i<9;i++)g.strokeRect(20+i*20,20+i*48,360-i*40,860-i*96);
            __wakLive.set({kind:'snow',tilt:true,power:100,photo:{url:c.toDataURL(),w:420,big:500,shade:'rgba(0,0,0,.2)'}})})()""")
        until(15, "sensor on") { tilt.running }
        until(15, "answer of the sensor") { js("/^-?[0-9.]+,-?[0-9.]+$/.test(WAk.tilt())") == "true" }
        val spot = "document.getElementById('wak-live').shadowRoot.querySelector('div').style.transform"
        val first = js(spot); picture("live-photo"); SystemClock.sleep(2500L); assertNotEquals("the photo stands still", first, js(spot)); picture("live-photo2")
        log("tilt from the app ${js("WAk.tilt()")}, from the page ${js("(()=>{window.__o=0;addEventListener('deviceorientation',()=>__o++)})()").let { SystemClock.sleep(1500L); js("__o") }}, photo $first -> ${js(spot)}")
        // phone-test.sh keeps tilting the emulator from side to side; without own movement only that moves the photo.
        js("(()=>{const c=document.createElement('canvas');c.width=400;c.height=900;c.getContext('2d').fillRect(0,0,400,900);__wakLive.set({kind:null,tilt:true,move:0,photo:{url:c.toDataURL(),w:420,big:500,shade:'rgba(0,0,0,0)'}})})()")
        val sides = mutableListOf<Double>(); val moves = mutableListOf<Double>()
        repeat(120) {
            js("WAk.tilt()")!!.trim('"').substringBefore(',').toDoubleOrNull()?.let(sides::add)
            Regex("translate3d\\(([-0-9.]+)px").find(js(spot).orEmpty())?.groupValues?.get(1)?.toDoubleOrNull()?.let(moves::add)
            SystemClock.sleep(200L)
        }
        log("tilt ${sides.minOrNull()}..${sides.maxOrNull()} degrees, photo ${moves.minOrNull()}..${moves.maxOrNull()} px")
        assertTrue("the emulator was not tilted", sides.max() - sides.min() > 20)
        assertTrue("the photo ignores the tilt", moves.max() - moves.min() > 10)
        js("__wakHandleBack()")
        until(15, "sensor off in the list") { !tilt.running }
        until(15, "rests in the list") { js("__wakLive.state().running") == "false" }
        js("localStorage.removeItem('wak_theme_studio_v1');indexedDB.deleteDatabase('wak_theme_images')")
        log("RESULT live wallpaper: four effects move behind the messages and rest in the list")
    }
}
