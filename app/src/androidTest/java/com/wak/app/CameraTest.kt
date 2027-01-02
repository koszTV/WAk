package com.wak.app

import android.content.Intent
import android.os.SystemClock
import android.util.Log
import android.view.InputDevice
import android.view.MotionEvent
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

/** The real WebView with the camera of the emulator; only WhatsApp's call window is played by the test. */
@RunWith(AndroidJUnit4::class)
class CameraTest {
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
        // Who refused: WAk, Android or the page itself.
        log("refusals: " + js("window.WAk?.captureNotes?.()") + "; permissions " + listOf("CAMERA", "RECORD_AUDIO").map { app.checkSelfPermission("android.permission.$it") } + "; focus " + activity.hasWindowFocus())
        fail("Timed out: $what; " + js("JSON.stringify([window.__wakCallCameraV1?.(), window.__t, window.__wakCallAudioTraceV1?.().events])"))
    }
    private fun tap(cssX: Float, cssY: Float) {
        val at = IntArray(2); var scale = 1f
        instrumentation.runOnMainSync { page.getLocationOnScreen(at); scale = page.resources.displayMetrics.density }
        val time = SystemClock.uptimeMillis()
        for ((action, later) in listOf(MotionEvent.ACTION_DOWN to 0L, MotionEvent.ACTION_UP to 70L)) {
            SystemClock.sleep(later)
            val event = MotionEvent.obtain(time, time + later, action, at[0] + cssX * scale, at[1] + cssY * scale, 0).apply { source = InputDevice.SOURCE_TOUCHSCREEN }
            instrumentation.uiAutomation.injectInputEvent(event, true)
            event.recycle()
        }
    }

    @Before fun open() {
        for (name in listOf("CAMERA", "RECORD_AUDIO", "POST_NOTIFICATIONS")) instrumentation.uiAutomation.grantRuntimePermission(app.packageName, "android.permission.$name")
        app.getSharedPreferences("wak_background_delivery", 0).edit().putBoolean("offered", true).commit()
        activity = instrumentation.startActivitySync(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        until(90, "camera script in the page") { js("document.readyState === 'complete' && !!window.__wakCallCameraV1") == "true" }
        SystemClock.sleep(3000L)
    }
    @After fun close() { instrumentation.runOnMainSync { activity.finish() }; SystemClock.sleep(2000L) }

    @Test fun cameraInACall() {
        js("""(() => {
            const t = window.__t = { taps: 0, on: false, first: '', raw: '', frames: 0, list: '', error: '' };
            if (!window.__wakCallAudioTraceV1) window.__wakCallAudioTraceV1 = () => ({ inCall: true });
            const list = async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput').map(d => (d.deviceId ? 'id' : '-') + (d.label ? '+label' : '')).join();
            // Older WebViews have no such question at all; a page then simply goes on.
            const ask = async w => w.navigator.permissions ? (await w.navigator.permissions.query({ name: 'camera' })).state : 'granted';
            const root = document.createElement('div'); root.setAttribute('data-wak-call-root', '');
            root.style.cssText = 'position:fixed;left:40px;top:200px;width:300px;height:120px;z-index:2147483647;background:#234';
            root.innerHTML = '<button aria-label="Kamera" style="position:absolute;left:0;top:0;width:200px;height:120px"><span data-icon="videocam-off"></span></button><button aria-label="Rozłącz" style="position:absolute;left:220px;top:30px;width:70px;height:48px;background:rgb(234,0,56)"><svg width="20" height="20"></svg></button>';
            document.body.append(root);
            const frame = document.createElement('iframe'); frame.style.display = 'none'; document.body.append(frame);
            t.step = navigator.userAgentData?.brands?.map(b => b.version).join('/') + ' ' + typeof navigator.permissions + ' ' + typeof PermissionStatus + ' ' + document.visibilityState;
            (async () => { try {
                const p = navigator.permissions ? await navigator.permissions.query({ name: 'camera' }) : { name: '-', state: 'no-question' }; t.step += ' name=' + p.name + ' state=' + p.state;
                // A call: the microphone in use and a connection, as the call script of WAk recognises it.
                try { t.mic = (await navigator.mediaDevices.getUserMedia({ audio: true })).getAudioTracks()[0]; t.pc = new RTCPeerConnection(); t.step += ' mic'; } catch (e) { t.step += ' mic:' + e.name; }
                t.step += ' inCall=' + window.__wakCallAudioTraceV1().inCall;
                t.first = p.state + ' [' + await list() + ']';
            } catch (e) { t.error = String(e); } })();
            // The page gives up unless the browser says "granted", as WhatsApp does.
            root.firstChild.onclick = async () => { t.taps++; try {
                if (await ask(window) !== 'granted') return;
                const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640 } }), v = document.createElement('video');
                t.on = true; v.muted = true; v.srcObject = stream; await v.play();
                const until = Date.now() + 15000; while (!v.videoWidth && Date.now() < until) await new Promise(r => setTimeout(r, 200));
                t.frames = v.videoWidth; t.list = await list(); t.raw = await ask(frame.contentWindow); stream.getTracks().forEach(x => x.stop());
            } catch (e) { t.error = String(e); } };
        })()""")
        until(40, "first answer") { js("!!window.__t?.first") == "true" }
        log("camera before: " + js("window.__t.step + ' ' + window.__t.first"))
        val asks = js("!!navigator.permissions") == "true"
        assertTrue("WebView no longer answers prompt", !asks || js("window.__t.first")!!.contains("prompt"))
        until(20, "call window") { js("!!document.querySelector('[data-wak-call-root] [aria-label=Kamera]')") == "true" }
        SystemClock.sleep(2500L)
        val at = js("(() => { const r = document.querySelector('[aria-label=Kamera]').getBoundingClientRect(); return (r.left + r.width / 2) + ' ' + (r.top + r.height / 2); })()")!!.trim('"').split(" ").map { it.toFloat() }
        tap(at[0], at[1])
        until(40, "camera of the call") { js("window.__t.frames > 0 && !!window.__t.raw") == "true" }
        log("camera after: " + js("JSON.stringify([window.__t, window.__wakCallCameraV1()])"))
        assertEquals("\"granted\"", js("window.__wakCallCameraV1().granted ? 'granted' : 'no'"))
        assertEquals("presses", if (asks) "2" else "1", js("window.__t.taps"))
    }

    /** WhatsApp sometimes starts at /login/, whose answer forbids the microphone and the camera until the page is loaded again. */
    @Test fun cameraInAPageThatStartedAtLogin() {
        val may = "(() => { const p = document.permissionsPolicy || document.featurePolicy; return !p?.allowsFeature ? 'unknown' : p.allowsFeature('microphone') && p.allowsFeature('camera') ? 'yes' : 'no'; })()"
        js("window.__old = true; sessionStorage.removeItem('wak_barred_page'); location.href = '/login/'")
        until(60, "a page that may use the camera") { js("!window.__old && document.readyState === 'complete' && !!window.__wakCallCameraV1") == "true" && js(may) != "\"no\"" }
        val tries = js("JSON.parse(sessionStorage.getItem('wak_barred_page') || '[]').length")
        js("navigator.mediaDevices.getUserMedia({ audio: true }).then(s => { s.getTracks().forEach(t => t.stop()); window.__mic = 'ok'; }, e => window.__mic = e.name)")
        until(20, "microphone") { js("window.__mic || ''") != "\"\"" }
        log("RESULT login page: may ${js(may)}, loaded again $tries, microphone ${js("window.__mic")}")
        assertEquals("\"ok\"", js("window.__mic"))
    }

    /** Android's own audio settings; the sound itself can only be heard on a phone. */
    @Test fun speakerInACall() {
        val audio = app.getSystemService(android.media.AudioManager::class.java)
        var inCall = false
        val speaker = CallSpeaker(app) { inCall }
        assertEquals("", speaker.state()); assertFalse(speaker.set(true))
        val kinds = audio.availableCommunicationDevices.map { it.type }
        log("speaker: devices $kinds now ${audio.communicationDevice?.type}")
        inCall = true
        audio.mode = android.media.AudioManager.MODE_IN_COMMUNICATION
        try {
            // the page waits for this answer, so it must not wait for Android; what Android really did is asked separately
            fun quick(on: Boolean) { val from = SystemClock.elapsedRealtime(); assertTrue(speaker.set(on)); assertEquals(if (on) "on" else "off", speaker.state()); val took = SystemClock.elapsedRealtime() - from; log("speaker: $on answered in $took ms"); assertTrue("held the page for $took ms", took < 250) }
            fun really(on: Boolean) = (audio.communicationDevice?.type == android.media.AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) == on
            quick(true); until(5, "loudspeaker on") { really(true) && speaker.state() == "on" }
            quick(false)
            if (android.media.AudioDeviceInfo.TYPE_BUILTIN_EARPIECE in kinds) until(5, "earpiece") { really(false) && speaker.state() == "off" }
            quick(false); quick(true); until(5, "on again, the last tap wins") { really(true) && speaker.state() == "on" }
            speaker.release()
            if (android.media.AudioDeviceInfo.TYPE_BUILTIN_EARPIECE in kinds) until(5, "given back after the call") { really(false) && speaker.state() == "off" }
        } finally { speaker.release(); audio.mode = android.media.AudioManager.MODE_NORMAL }
        assertEquals("\"\"", js("WAk.callSpeaker()")); assertEquals("false", js("WAk.setCallSpeaker(true)")) // no call in the page
        log("RESULT speaker: on, off, given back after the call, nothing outside a call")
    }

    /** "Photos and videos" opens the gallery, a document opens the files, and the chosen pictures reach the page. */
    @Test fun galleryForPictures() {
        val uris = (1..2).map { n ->
            val values = android.content.ContentValues().apply { put("_display_name", "wak-test-$n.png"); put("mime_type", "image/png") }
            app.contentResolver.insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)!!.also { uri ->
                app.contentResolver.openOutputStream(uri)!!.use { android.graphics.Bitmap.createBitmap(40 * n, 40, android.graphics.Bitmap.Config.ARGB_8888).compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            }
        }
        val pick = android.provider.MediaStore.ACTION_PICK_IMAGES
        val chosen = Intent().apply { clipData = android.content.ClipData.newRawUri("", uris[0]).apply { addItem(android.content.ClipData.Item(uris[1])) } }
        fun monitor(action: String, result: Intent) = instrumentation.addMonitor(android.content.IntentFilter(action).apply { addDataType("image/*"); addDataType("video/*") },
            android.app.Instrumentation.ActivityResult(android.app.Activity.RESULT_OK, result), true)
        fun plain(action: String, result: Intent) = instrumentation.addMonitor(android.content.IntentFilter(action), android.app.Instrumentation.ActivityResult(android.app.Activity.RESULT_OK, result), true)
        try {
            js("""(() => { const add = (id, top, accept) => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = accept; i.id = id;
                i.style.cssText = 'position:fixed;left:20px;top:' + top + 'px;width:300px;height:80px;z-index:2147483647;background:#234;display:block;opacity:1'; document.body.append(i);
                i.onchange = async () => { window['__' + id] = (await Promise.all([...i.files].map(async f => f.type + ':' + (await createImageBitmap(f)).width))).join(); }; };
                add('media', 200, 'image/*,video/mp4,video/3gpp,video/quicktime'); add('doc', 320, '*'); })()""")
            // The page gets both pictures in the chosen order.
            val typed = monitor(pick, chosen); val untyped = plain(pick, chosen)
            tap(120f, 240f); until(20, "pictures in the page") { js("window.__media||''") == "\"image/png:40,image/png:80\"" }
            instrumentation.removeMonitor(typed); instrumentation.removeMonitor(untyped)
            val files = plain(Intent.ACTION_CHOOSER, chosen)
            tap(120f, 360f); until(20, "a document opens the files") { files.hits == 1 }
            // Switched off in the Hub, the old window is back.
            ScriptStore(app).setGalleryPicker(false); SystemClock.sleep(1500L)
            tap(120f, 240f); until(20, "the file window after switching off") { files.hits == 2 }
            ScriptStore(app).setGalleryPicker(true); instrumentation.removeMonitor(files)
            // The real window of Android.
            SystemClock.sleep(1500L); tap(120f, 240f)
            var top = ""
            until(20, "gallery of Android") { top = instrumentation.uiAutomation.rootInActiveWindow?.packageName?.toString().orEmpty(); top.contains("photopicker") || top.contains("providers.media") }
            SystemClock.sleep(1500L); instrumentation.uiAutomation.performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_BACK)
            until(20, "back in WAk") { instrumentation.uiAutomation.rootInActiveWindow?.packageName?.toString() == app.packageName }
            log("RESULT gallery: $top, two pictures in the page, a document opens the files, the old window after switching off")
        } finally { ScriptStore(app).setGalleryPicker(true); uris.forEach { app.contentResolver.delete(it, null, null) } }
    }
}
