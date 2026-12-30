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
    private val FILM = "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"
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

    private fun openList() {
        js("""(() => { document.querySelectorAll('body > div').forEach(d => { if (!String(d.id).startsWith('wak')) d.remove(); });
            const svg = '<svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M10 3h4v4h-4z"/></svg>', b = l => '<button aria-label="' + l + '" style="width:40px;height:40px;border:0;background:none;color:#fff">' + svg + '</button>';
            const app = document.createElement('div'); app.id = 'app'; app.innerHTML = '<div id="side" style="position:fixed;inset:0;background:#000"><header style="display:flex;height:60px;align-items:center"><h1 style="flex:1">WhatsApp</h1><div style="display:flex">' + b('Menu') + b('Nowy czat') + '</div></header><div id="pane-side"></div></div>';
            document.body.prepend(app); })()""")
        until(15, "button above the list") { js("document.getElementById('wak-hub-top')?.offsetWidth > 0") == "true" }
    }

    /** In the list of recent apps WAk is a navy card without the chat; the open app can still be photographed. */
    @Test fun plainCardInRecents() {
        js("(() => { const d = document.createElement('div'); d.id = 'wak-test-red'; d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#ff0000'; document.body.append(d); })()")
        SystemClock.sleep(1500L)
        fun share(what: (Int, Int, Int) -> Boolean): Int {
            val shot = instrumentation.uiAutomation.takeScreenshot()!!.copy(Bitmap.Config.ARGB_8888, false)
            var hit = 0; var all = 0
            for (y in 0 until shot.height step 12) for (x in 0 until shot.width step 12) { val c = shot.getPixel(x, y); all++; if (what(c shr 16 and 255, c shr 8 and 255, c and 255)) hit++ }
            return hit * 100 / all
        }
        val red = { r: Int, g: Int, b: Int -> r > 200 && g < 60 && b < 60 }
        val open = share(red); assertTrue("the open app cannot be photographed: $open", open > 60)
        val press = { action: Int, wait: Long -> instrumentation.uiAutomation.performGlobalAction(action); SystemClock.sleep(wait) }
        val recents = android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_RECENTS; val home = android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_HOME
        val seen = ArrayList<String>()
        fun look(name: String) {
            picture(name); val page = share(red); val navy = share { r, g, b -> r in 5..13 && g in 9..17 && b in 21..31 }
            log("$name: page $page %, navy card $navy %"); if (page != 0 || navy < 12) seen += "$name $page/$navy"
        }
        press(recents, 5000L); look("recents-from-the-app") // Android shows the living app here
        press(home, 3000L); press(recents, 5000L); look("recents-from-home") // and its card here
        press(home, 2000L)
        // Another app in front of WAk without the home button: whatever the card shows, it must not be the chat.
        repeat(8) { round -> // the picture was taken a moment too early once in three phones
            app.startActivity(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)); SystemClock.sleep(3000L)
            app.startActivity(Intent(android.provider.Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); SystemClock.sleep(3000L); press(recents, 3500L)
            val leaked = share(red); log("recents-other-app $round: page $leaked %"); if (leaked != 0 || round == 0) picture("recents-other-app-$round"); if (leaked != 0) seen += "other app $round: $leaked"
            press(home, 1500L)
        }
        app.startActivity(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)); SystemClock.sleep(4000L)
        val back = share(red); log("back in the app: page $back %"); picture("recents-back")
        assertTrue("the chat is seen in recent apps: $seen", seen.isEmpty()); assertTrue("WAk stays covered after the return: $back", back > 60)
    }

    /** The penguin sits above the list; the floating one is hidden all the time and returns when there is no button. */
    @Test fun penguinAboveTheList() {
        openList()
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

    private fun openMockChat() {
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
    }

    /** Animations behind the messages on a real WebView: they move, stay below the bubbles and rest in the list. */
    @Test fun liveWallpaperMoves() {
        // phone-test.sh allows animations for this test; without them the picture rightly stands still.
        openMockChat()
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
        // Without a touch the wallpaper rests after 30 s to save the battery; a finger wakes it up.
        val finger = "document.dispatchEvent(new Event('touchstart',{bubbles:true}))"
        repeat(120) {
            if (it % 10 == 0) js(finger)
            js("WAk.tilt()")!!.trim('"').substringBefore(',').toDoubleOrNull()?.let(sides::add)
            Regex("translate3d\\(([-0-9.]+)px").find(js(spot).orEmpty())?.groupValues?.get(1)?.toDoubleOrNull()?.let(moves::add)
            SystemClock.sleep(200L)
        }
        log("tilt ${sides.minOrNull()}..${sides.maxOrNull()} degrees, photo ${moves.minOrNull()}..${moves.maxOrNull()} px")
        assertTrue("the emulator was not tilted", sides.max() - sides.min() > 20)
        assertTrue("the photo ignores the tilt", moves.max() - moves.min() > 10)
        until(45, "rests without a touch") { !tilt.running }
        js(finger); until(10, "a touch wakes it up") { tilt.running }
        // An own film (H.264, like from the camera) plays behind the messages, silently and only here.
        js("window.__film=new Blob([Uint8Array.from(atob('$FILM'),c=>c.charCodeAt(0))],{type:'video/mp4'});__wakLive.set({kind:null,tilt:false,photo:{url:'',film:URL.createObjectURL(__film),w:420,big:500,shade:'rgba(0,0,0,.2)'}})")
        val movie = "document.getElementById('wak-live').shadowRoot.querySelector('video')"
        until(20, "film plays") { js("__wakLive.state().film&&$movie.currentTime>0") == "true" }
        val at = js("$movie.currentTime"); SystemClock.sleep(700L); assertNotEquals("film stands still", at, js("$movie.currentTime"))
        log("film: ${js("JSON.stringify({t:$movie.currentTime,w:$movie.videoWidth,muted:$movie.muted,dropped:$movie.getVideoPlaybackQuality().droppedVideoFrames})")}"); picture("live-film")
        assertFalse("a silent film took the sound from other apps", (app.getSystemService(android.content.Context.AUDIO_SERVICE) as android.media.AudioManager).isMusicActive)
        js("window.__movie=$movie;__wakHandleBack()")
        until(15, "film stops in the list") { js("__movie.paused") == "true" }
        until(15, "sensor off in the list") { !tilt.running }
        until(15, "rests in the list") { js("__wakLive.state().running") == "false" }
        js("localStorage.removeItem('wak_theme_studio_v1');indexedDB.deleteDatabase('wak_theme_images')")
        log("RESULT live wallpaper: four effects move behind the messages and rest in the list")
    }

    /** The wallpaper can leave the app as an ordinary picture, and a replaced one waits in the editor. */
    @Test fun wallpaperBecomesAFile() {
        openMockChat()
        val editor = "document.getElementById('wak-theme-studio-host').shadowRoot"
        val give = { color: String -> """(()=>{const c=document.createElement('canvas');c.width=900;c.height=1800;const g=c.getContext('2d');g.fillStyle='$color';g.fillRect(0,0,900,1800);
            c.toBlob(b=>{const real=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){const d=new DataTransfer();d.items.add(new File([b],'a.png',{type:'image/png'}));this.files=d.files;this.dispatchEvent(new Event('change'))};
            $editor.querySelector('[data-act=wall-file]').click();HTMLInputElement.prototype.click=real})})()""" }
        val wall = "JSON.parse(localStorage.getItem('wak_theme_studio_v1')||'{}').theme?.wall||''"
        fun choose(color: String) {
            js("__wakThemeWall()"); SystemClock.sleep(600L)
            val before = js("getComputedStyle(document.getElementById('main')).backgroundImage")
            js(give(color)); until(20, "$color photo") { js("getComputedStyle(document.getElementById('main')).backgroundImage") != before }
            js("$editor.querySelector('[data-act=save]').click()"); SystemClock.sleep(600L)
        }
        choose("#c2410c"); val first = js(wall)
        choose("#1d4ed8"); assertNotEquals("second photo not saved", first, js(wall))
        js("__wakThemeWall()"); until(15, "previous wallpaper") { js("$editor.querySelector('.oldwall')?.dataset.old") == first }
        js("$editor.querySelector('.olds').scrollIntoView({block:'center'})"); SystemClock.sleep(500L); picture("old-walls")
        js("$editor.querySelector('.oldwall').click()"); SystemClock.sleep(500L)
        js("$editor.querySelector('[data-act=wall-save]').click()")
        val files = android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI
        var uri: android.net.Uri? = null; var name = ""
        until(20, "wallpaper file") {
            app.contentResolver.query(files, arrayOf("_id", "_display_name"), "_display_name LIKE 'WAk-tapeta-%'", null, "_id DESC")?.use { if (it.moveToFirst()) { uri = android.content.ContentUris.withAppendedId(files, it.getLong(0)); name = it.getString(1) } }
            uri != null
        }
        val image = app.contentResolver.openInputStream(uri!!)!!.use { android.graphics.BitmapFactory.decodeStream(it) }
        assertNotNull("the file is not a picture", image)
        val dot = image.getPixel(image.width / 2, image.height / 2)
        log("wallpaper file $name ${image.width}x${image.height} colour ${Integer.toHexString(dot)}")
        assertTrue("wrong picture in the file", image.width == 900 && image.height == 1800 && android.graphics.Color.red(dot) > 150 && android.graphics.Color.blue(dot) < 60)
        app.contentResolver.delete(uri!!, null, null)
        js("$editor.querySelector('[data-act=save]').click()"); SystemClock.sleep(600L); assertEquals("the previous wallpaper did not come back", first, js(wall))
        js("localStorage.removeItem('wak_theme_studio_v1');indexedDB.deleteDatabase('wak_theme_images')")
        log("RESULT wallpaper: written to a readable file, the previous one comes back")
    }

    /** Frames around bubbles on a real WebView: drawn, and the fire changes without disappearing for a moment. */
    @Test fun bubbleFrames() {
        openMockChat()
        js("""(()=>{const list=document.querySelector('#main [role=application]');list.innerHTML=[['in','Hej 13:01'],['out','nice 00:33'],['in','17 z hakiem, bo wracam autobusem'],['out','A i jeszcze jedno: ta wiadomosc jest dluzsza i ma kilka linijek, zeby bylo widac boki.']].map(([k,t],i)=>
            '<div role="row"><div data-id="m'+i+'" class="message-'+k+'" style="display:flex;justify-content:'+(k==='in'?'flex-start':'flex-end')+';padding:2px 8px"><div class="bub" style="background:#363533;color:#fff;border-radius:8px;padding:7px 10px;max-width:75%"><div data-pre-plain-text="x"><span class="selectable-text">'+t+'</span></div></div></div></div>').join('')})()""")
        SystemClock.sleep(500L)
        val editor = "document.getElementById('wak-theme-studio-host').shadowRoot"
        fun choose(mine: String, other: String) {
            js("window.__wakHubTools['theme-studio.js']()"); SystemClock.sleep(500L)
            js("$editor.querySelector('[data-tab=bubbles]').click()"); js("$editor.querySelector('[data-frame=out-$mine]').click()"); js("$editor.querySelector('[data-frame=in-$other]').click()")
            if (other == "fire") { SystemClock.sleep(600L); picture("frames-editor") }
            js("$editor.querySelector('[data-act=save]').click()"); SystemClock.sleep(1200L)
            assertEquals("frames not drawn", "4", js("Array.from(document.querySelectorAll('.bub')).filter(b=>getComputedStyle(b).borderImageSource.startsWith('url(')).length"))
            picture("frames-$mine-$other")
        }
        fun flameDots(): Int {
            val shot = instrumentation.uiAutomation.takeScreenshot()!!.copy(Bitmap.Config.ARGB_8888, false); var n = 0
            for (y in 0 until shot.height step 3) for (x in 0 until shot.width step 3) { val c = shot.getPixel(x, y); if (android.graphics.Color.red(c) > 225 && android.graphics.Color.green(c) in 30..200 && android.graphics.Color.blue(c) < 60) n++ }
            return n
        }
        choose("cloud", "fire"); val from = SystemClock.elapsedRealtime()
        until(30, "moving fire") { js("document.querySelectorAll('.bub[data-wak-th-flame]').length") == "2" }
        log("fire ready after ${SystemClock.elapsedRealtime() - from + 1200} ms")
        val counts = List(14) { flameDots().also { SystemClock.sleep(90L) } }
        log("flame pixels $counts")
        assertTrue("fire not visible", counts.max() > 60); assertTrue("fire blinks", counts.min() > counts.max() * 0.6); assertTrue("fire stands still", counts.toSet().size > 1)
        choose("ice", "slime"); choose("neon", "hearts")
        js("localStorage.removeItem('wak_theme_studio_v1');indexedDB.deleteDatabase('wak_theme_images')")
        log("RESULT frames: six frames drawn, the fire moves without blinking")
    }

    /** The dot on the penguin: counted by the app from the list of versions, gone after the update. */
    @Test fun penguinShowsUpdates() {
        openList()
        fun <T> field(of: Any, name: String): T = @Suppress("UNCHECKED_CAST") (of.javaClass.getDeclaredField(name).apply { isAccessible = true }.get(of) as T)
        val repository = field<PluginPackRepository>(activity, "packRepository"); val pack = field<PluginPack>(activity, "activePack")
        // The app asks by itself, without opening the Hub, and does not wait for the next start.
        val asked = MainActivity::class.java.getDeclaredField("newsAt").apply { isAccessible = true }
        until(20, "own question about updates") { asked.getLong(activity) != 0L }
        SystemClock.sleep(3000L); asked.setLong(activity, SystemClock.elapsedRealtime()) // quiet for the rest of this test
        fun read(change: Set<String>) = repository.javaClass.getDeclaredField("index").apply { isAccessible = true }
            .set(repository, PackIndex("a".repeat(40), 9_999_999_999L, repository.apkVersion, 25, pack.entries.associate { it.file to if (it.file in change) "0".repeat(64) else PluginPackRepository.sha256(it.bytes) }))
        val dot = "getComputedStyle(document.getElementById('wak-hub-top'),'::after').content!=='none'"
        read(emptySet()); assertEquals("0", js("WAk.packNews()")); SystemClock.sleep(3500L); assertEquals("false", js(dot))
        read(setOf("theme-studio.js", "mobile-view-v68.js", "modal-fix.js")); assertEquals("2", js("WAk.packNews()"))
        until(15, "blue dot") { js(dot) == "true" }; SystemClock.sleep(700L); picture("dot")
        read(emptySet()); until(15, "dot gone") { js(dot) == "false" }
        log("RESULT dot: shown while updates wait, gone after them")
    }
}
