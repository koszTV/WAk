package com.wak.app

import android.content.Intent
import android.graphics.Bitmap
import android.os.SystemClock
import android.util.Base64
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import android.widget.TextView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.io.ByteArrayOutputStream
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** The store of add-ons and private notes on a real Android; login page of WhatsApp Web, no account. */
@RunWith(AndroidJUnit4::class)
class StoreTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val app = instrumentation.targetContext
    private lateinit var activity: MainActivity

    private fun log(text: String) { Log.i("WAkTest", text) }
    private fun main(block: () -> Unit) { var problem: Throwable? = null; instrumentation.runOnMainSync { problem = runCatching(block).exceptionOrNull() }; problem?.let { throw it } }
    private fun <T> field(of: Any, name: String): T = @Suppress("UNCHECKED_CAST") (of.javaClass.getDeclaredField(name).apply { isAccessible = true }.get(of) as T)
    private val page get() = field<WebView>(activity, "webView")
    private val hub get() = field<WakHubDialog>(activity, "hub")
    private fun js(code: String): String? {
        val latch = CountDownLatch(1); var value: String? = null
        main { page.evaluateJavascript(code) { value = it; latch.countDown() } }
        return if (latch.await(20, TimeUnit.SECONDS)) value else null
    }
    private fun until(seconds: Int, what: String, ok: () -> Boolean) {
        val end = SystemClock.elapsedRealtime() + seconds * 1000L
        while (SystemClock.elapsedRealtime() < end) { if (ok()) return; SystemClock.sleep(300L) }
        fail("Timed out: $what")
    }

    private fun views(): List<View> {
        val out = mutableListOf<View>()
        fun walk(v: View) { if (v.visibility != View.VISIBLE) return; out += v; if (v is ViewGroup) for (i in 0 until v.childCount) walk(v.getChildAt(i)) }
        main { field<android.app.Dialog>(hub, "dialog").window?.decorView?.let(::walk) }
        return out
    }
    private fun texts() = views().filterIsInstance<TextView>().map { it.text.toString() }
    private fun tap(text: String, nth: Int = 0) {
        val v = views().filterIsInstance<TextView>().filter { it.text.toString().startsWith(text) && it.isClickable }.getOrNull(nth)
        assertNotNull("no button $text in ${texts()}", v)
        main { v!!.performClick() }
        SystemClock.sleep(400L)
    }
    /** The button on the card of an add-on. */
    private fun tapOn(addon: String, button: String) {
        val card = views().first { it.contentDescription?.startsWith("$addon.") == true } as ViewGroup
        var target: View? = null
        main { for (i in 0 until card.childCount) (card.getChildAt(i) as? TextView)?.let { if (it.text.toString() == button) target = it } }
        assertNotNull("no $button on $addon", target)
        main { target!!.performClick() }
        SystemClock.sleep(400L)
    }

    /** Pictures leave the emulator through the log. */
    private fun picture(name: String) {
        SystemClock.sleep(900L)
        val shot = instrumentation.uiAutomation.takeScreenshot() ?: return
        val soft = shot.copy(Bitmap.Config.ARGB_8888, false)
        val small = Bitmap.createScaledBitmap(soft, 420, 420 * soft.height / soft.width, true)
        val bytes = ByteArrayOutputStream().also { small.compress(Bitmap.CompressFormat.JPEG, 62, it) }.toByteArray()
        Base64.encodeToString(bytes, Base64.NO_WRAP).chunked(3000).forEachIndexed { i, part -> log("PIC $name $i $part"); SystemClock.sleep(8L) }
    }

    @Before fun open() {
        instrumentation.uiAutomation.grantRuntimePermission(app.packageName, "android.permission.POST_NOTIFICATIONS")
        app.getSharedPreferences("wak_background_delivery", 0).edit().putBoolean("offered", true).commit()
        activity = instrumentation.startActivitySync(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        until(90, "add-ons in the page") { js("document.readyState === 'complete' && !!window.__wakChatNotesV1 && !!window.__wakVoicePlusV1") == "true" }
    }
    @After fun close() { main { activity.finish() }; SystemClock.sleep(3000L) }

    @Test fun storeOfAddons() {
        val scripts = ScriptStore(app)
        main { MainActivity::class.java.getDeclaredMethod("openScriptsManager").apply { isAccessible = true }.invoke(activity) }
        until(10, "Hub") { hub.isShowing }
        SystemClock.sleep(4000L)
        log("store: " + texts().joinToString(" | ").take(900))
        // folders first; the add-ons are inside and stay there after a tap elsewhere
        fun folder(name: String) { views().first { it.contentDescription?.startsWith("$name. ") == true }.let { card -> main { card.performClick() } }; SystemClock.sleep(400L) }
        assertTrue(texts().toString(), listOf("Wygląd", "Wiadomości", "Prywatność", "Narzędzia").all { name -> texts().any { it.startsWith("$name (") } } && "Theme Studio" !in texts())
        assertTrue("the folder tells what is inside", texts().any { "Theme Studio" in it && "Żywe tapety" in it })
        picture("wszystkie")
        folder("Wygląd"); assertTrue(texts().toString(), "Theme Studio" in texts() && "Notatki" !in texts()); picture("wyglad")
        folder("Wygląd"); assertFalse("Theme Studio" in texts())
        listOf("Wygląd", "Wiadomości", "Prywatność", "Narzędzia").forEach { folder(it) }
        assertTrue(texts().containsAll(listOf("Notatki", "Voice+", "Theme Studio", "Tryb ducha")))

        // a copy of an add-on with a newer version, and one that is not on the phone yet
        val pack = field<PluginPack>(hub, "pack")
        val fresh = pack.entries.map { if (it.file == "voice-plus.js") it.copy(version = "9.9", changes = "Szybszy tekst.", item = it.item.replaceFirst("{", "{\"n\":1,")) else it } +
            pack.entries.first { it.file == "chat-notes.js" }.copy(file = "demo.js", name = "Przykład", icon = "🧪", description = "Nowy dodatek z serwera", bytes = "window.__demo=1".toByteArray(), item = """{"file":"demo.js","name":"Przykład","optional":true,"enabled":false}""", tool = "")
        main {
            hub.javaClass.getDeclaredField("candidate").apply { isAccessible = true }.set(hub, PluginPack("d".repeat(40), pack.catalog, fresh))
            hub.javaClass.getDeclaredField("status").apply { isAccessible = true }.set(hub, "")
        }
        tap("Nowe"); assertTrue(texts().toString(), texts().any { it == "Nowe\u00a0(2)" } && "Przykład" in texts() && "Theme Studio" !in texts())
        views().first { it.contentDescription?.startsWith("Voice+.") == true }.let { card -> main { card.performClick() } }
        SystemClock.sleep(400L)
        assertTrue(texts().toString(), texts().any { it.endsWith("→ 9.9") } && "Szybszy tekst." in texts())
        picture("nowe")
        tapOn("Przykład", "Zainstaluj")
        until(10, "installed") { field<PluginPack>(hub, "pack").entries.any { it.file == "demo.js" } }
        assertEquals("only the chosen one", pack.entries.first { it.file == "voice-plus.js" }.version, field<PluginPack>(hub, "pack").entries.first { it.file == "voice-plus.js" }.version)
        assertTrue("reload offered", texts().any { it.startsWith("Zastosuj zmiany") })

        // remove and put back; the switch is remembered, data stay
        tap("Wszystkie"); views().first { it.contentDescription?.startsWith("Notatki.") == true }.let { card -> main { card.performClick() } }
        SystemClock.sleep(400L); picture("szczegoly"); tap("Usuń dodatek")
        SystemClock.sleep(700L); picture("pytanie")
        instrumentation.uiAutomation.rootInActiveWindow.findAccessibilityNodeInfosByText("Usuń").last { it.isClickable && it.text?.toString() == "Usuń" }.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_CLICK)
        SystemClock.sleep(700L)
        val notes = field<PluginPack>(hub, "pack").entries.first { it.file == "chat-notes.js" }.asRemotePlugin()
        assertFalse(scripts.isRemotePluginEnabled(notes)); tapOn("Notatki", "Zainstaluj"); assertTrue(scripts.isRemotePluginEnabled(notes))
        // no panel to open: a plain switch, on and off
        val clean = field<PluginPack>(hub, "pack").entries.first { it.file == "anti-clutter.js" }.asRemotePlugin()
        val was = scripts.isRemotePluginEnabled(clean)
        fun switch() = views().filterIsInstance<android.widget.CompoundButton>().first { it.contentDescription == "Czysty WhatsApp" }
        assertEquals(was, switch().isChecked)
        switch().let { s -> main { s.performClick() } }; SystemClock.sleep(400L); assertEquals(!was, scripts.isRemotePluginEnabled(clean)); assertEquals(!was, switch().isChecked); picture("przelacznik")
        switch().let { s -> main { s.performClick() } }; SystemClock.sleep(400L); assertEquals(was, scripts.isRemotePluginEnabled(clean))
        tap("Ustawienia WAka"); assertTrue(texts().toString(), texts().any { it.startsWith("WAk 1.") } && texts().contains("Powiadomienia")); picture("ustawienia")
        // "Pozostań na tej stronie": the page did not load again, so a Hub opened later still offers it
        val openHub = { main { MainActivity::class.java.getDeclaredMethod("openScriptsManager").apply { isAccessible = true }.invoke(activity) }; until(10, "Hub again") { hub.isShowing }; SystemClock.sleep(1500L) }
        js("window.__before = 1"); main { field<android.app.Dialog>(hub, "dialog").dismiss() }; openHub()
        assertTrue("reload still offered: " + texts(), texts().any { it.startsWith("Zastosuj zmiany") }); assertEquals("1", js("window.__before"))
        tap("Zastosuj zmiany")
        until(60, "new add-on runs after the reload") { js("!window.__before && window.__demo === 1") == "true" }
        openHub(); assertFalse("nothing waits after the reload: " + texts(), texts().any { it.startsWith("Zastosuj zmiany") })
        main { field<android.app.Dialog>(hub, "dialog").dismiss() }
        main { PluginPackRepository(app).restoreBundled(); MainActivity::class.java.getDeclaredField("activePack").apply { isAccessible = true }.set(activity, PluginPackRepository(app).loadActive()) }
        log("RESULT store: one add-on installed without touching the others, removed, put back, running after the reload")
    }

    @Test fun storeOfNotes() {
        val chat = """(() => { document.getElementById('main')?.remove(); const m = document.createElement('div'); m.id = 'main';
            const make = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...kids); return e; };
            m.append(make('header', { style: 'display:flex;height:60px;position:fixed;top:0;left:0;right:0;background:#111;z-index:9999' }, make('span', { title: 'Ola', style: 'flex:1;color:#fff' }, 'Ola')));
            document.body.append(m); const real = window.require; window.require = n => n === 'WAWebCollections' ? { Chat: { getActive: () => ({ id: { _serialized: '48100200300@c.us' }, formattedTitle: 'Ola' }) } } : real?.(n); })()"""
        val shadow = "document.getElementById('wak-chat-notes')?.shadowRoot"
        js(chat); until(10, "button") { js("!!document.getElementById('wak-notes-btn')") == "true" }
        js("document.getElementById('wak-notes-btn').click()"); until(10, "panel") { js("!!$shadow") == "true" }
        js("(() => { const t = $shadow.querySelector('textarea'); t.value = 'Urodziny 5 maja, lubi tulipany'; t.dispatchEvent(new Event('input')); })()")
        until(10, "saved") { js("$shadow.querySelector('.low span').textContent.includes('Zapisano')") == "true" }
        picture("notatka")
        assertEquals("back closes the note", "true", js("window.__wakHandleBack()"))
        // what logging out of WhatsApp does to the page
        js("localStorage.clear()"); main { page.reload() }; SystemClock.sleep(4000L)
        until(90, "reloaded") { js("document.readyState === 'complete' && !!window.__wakChatNotesV1") == "true" }
        js(chat); until(10, "note found again") { js("document.getElementById('wak-notes-btn')?.dataset.has") == "\"1\"" }
        assertTrue(java.io.File(app.noBackupFilesDir, "plugin-data/chat-notes.json").readText().contains("tulipany"))
        js("WAk.storeSet('../evil','x')"); assertFalse(java.io.File(app.noBackupFilesDir, "evil.json").exists())
        java.io.File(app.noBackupFilesDir, "plugin-data/chat-notes.json").delete()
        log("RESULT notes: kept after the storage of the page was cleared")
    }

    /** Android puts the object of the app into every frame and every page; only WhatsApp Web itself may use it. */
    @Test fun bridgeOnlyForWhatsApp() {
        assertEquals("true", js("WAk.storeSet('bridge-test','secret')")); assertEquals("\"secret\"", js("WAk.storeGet('bridge-test')"))
        assertEquals("the raw object is gone from the page", "\"undefined\"", js("typeof window.${PageBridge.RAW}"))
        assertEquals("\"undefined\"", js("(()=>{const f=document.createElement('iframe');f.id='wak-test-frame';document.body.append(f);return typeof f.contentWindow.WAk})()"))
        val asked = "(w=>{const o=w.${PageBridge.RAW};if(!o)return 'none';try{return JSON.stringify([o.storeGet('guess','bridge-test'),o.storeSet('guess','bridge-test','x'),o.storeGet(null,'bridge-test')])}catch(e){return 'none'}})"
        val inFrame = js("$asked(document.getElementById('wak-test-frame').contentWindow)")!!
        log("frame: $inFrame"); assertFalse("a frame read the store", inFrame.contains("secret"))
        assertEquals("a frame wrote to the store", "\"secret\"", js("WAk.storeGet('bridge-test')"))
        main { page.loadDataWithBaseURL("https://example.com/", "<html><body>other</body></html>", "text/html", "utf-8", null) }
        until(20, "another page") { js("location.origin + document.body?.textContent")?.contains("example.comother") == true }
        assertEquals("\"undefined\"", js("typeof window.WAk"))
        val elsewhere = js("$asked(window)")!!
        log("other page: $elsewhere"); assertFalse("another page read the store", elsewhere.contains("secret"))
        java.io.File(app.noBackupFilesDir, "plugin-data/bridge-test.json").let { assertEquals("secret", it.readText()); it.delete() }
        log("RESULT bridge: answers only to WhatsApp Web")
    }
}
