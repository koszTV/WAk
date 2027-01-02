package com.wak.app

import android.accessibilityservice.AccessibilityService
import android.app.Notification
import android.app.NotificationManager
import android.content.Intent
import android.graphics.Bitmap
import android.os.SystemClock
import android.util.Base64
import android.util.Log
import android.view.accessibility.AccessibilityNodeInfo
import android.webkit.WebView
import androidx.core.app.NotificationCompat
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

/** Real notifications on a real Android; the functions of WhatsApp behind them are played by the test. */
@RunWith(AndroidJUnit4::class)
class NotificationTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val app = instrumentation.targetContext
    private val shade get() = app.getSystemService(NotificationManager::class.java)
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
    private fun of(chat: String): Notification? = shade.activeNotifications.firstOrNull { it.id == WakNotifications.idFor(chat) }?.notification
    private fun lines(n: Notification) = NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(n)!!.messages
    private fun press(n: Notification, title: String) = n.actions.first { it.title.toString() == title }.actionIntent.send()
    private fun picture(name: String) {
        SystemClock.sleep(1200L)
        val shot = instrumentation.uiAutomation.takeScreenshot()?.copy(Bitmap.Config.ARGB_8888, false) ?: return
        val small = Bitmap.createScaledBitmap(shot, 420, 420 * shot.height / shot.width, true)
        val bytes = ByteArrayOutputStream().also { small.compress(Bitmap.CompressFormat.JPEG, 62, it) }.toByteArray()
        Base64.encodeToString(bytes, Base64.NO_WRAP).chunked(3000).forEachIndexed { i, part -> log("PIC $name $i $part"); SystemClock.sleep(8L) }
    }

    /** Everything on the screen, also in the panel of notifications, which is a window of its own. */
    private fun nodes(): List<AccessibilityNodeInfo> {
        val out = mutableListOf<AccessibilityNodeInfo>()
        fun walk(n: AccessibilityNodeInfo?) { if (n == null) return; out += n; for (i in 0 until n.childCount) walk(n.getChild(i)) }
        instrumentation.uiAutomation.windows.forEach { walk(it.root) }
        return out
    }

    @Before fun open() {
        instrumentation.uiAutomation.serviceInfo = instrumentation.uiAutomation.serviceInfo.apply { flags = flags or android.accessibilityservice.AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS }
        instrumentation.uiAutomation.grantRuntimePermission(app.packageName, "android.permission.POST_NOTIFICATIONS")
        app.getSharedPreferences("wak_background_delivery", 0).edit().putBoolean("offered", true).commit()
        java.io.File(app.noBackupFilesDir, "avatars").deleteRecursively()
        activity = instrumentation.startActivitySync(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        until(90, "notifications in the page") { js("document.readyState === 'complete' && !!window.__wakNotificationsV3?.act") == "true" }
        SystemClock.sleep(3000L)
    }
    @After fun close() { ScriptStore(app).setCallScreen(true); instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_DISMISS_NOTIFICATION_SHADE.takeIf { android.os.Build.VERSION.SDK_INT >= 31 } ?: AccessibilityService.GLOBAL_ACTION_HOME); shade.cancelAll(); instrumentation.runOnMainSync { activity.finish() }; SystemClock.sleep(3000L) }

    @Test fun buttonsOfNotifications() {
        js("""(() => { const real = window.require, pic = (c, t) => { const e = document.createElement('canvas'); e.width = e.height = 160; const x = e.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 160, 160); x.fillStyle = '#fff'; x.font = '90px sans-serif'; x.fillText(t, 45, 112); return e.toDataURL('image/jpeg', .8); };
            window.__pics = { ola: pic('#c2410c', '☀'), romek: pic('#7c3aed', '★'), ekipa: pic('#15803d', '♣') }; window.__calls = [];
            const chat = (id, name) => ({ id: { _serialized: id }, name, unreadCount: 2, mute: { expiration: 0, async mute(o) { __calls.push('mute ' + id + ' ' + (o.expiration === -1 ? -1 : Math.round((o.expiration - Date.now() / 1000) / 3600)) + 'h'); this.expiration = o.expiration; }, async unmute() { __calls.push('unmute ' + id); this.expiration = 0; } } });
            const all = [chat('48500100100@c.us', 'Ola Nowak'), chat('120363000000000001@g.us', 'Ekipa')]; window.__chats = all;
            const Chat = { get: id => all.find(c => c.id._serialized === (id?._serialized || id)), getModelsArray: () => all, on() {}, off() {} };
            window.require = n => n === 'WAWebCollections' ? { Chat, Msg: { on() {}, off() {}, get: () => null } } : n === 'WAWebUpdateUnreadChatAction' ? { async sendSeen(o) { __calls.push('seen ' + o.chat.id._serialized); o.chat.unreadCount = 0; } } : n === 'WAWebSendTextMsgChatAction' ? { async sendTextMsgToChat() {} } : real?.(n);
            window.__say = d => WakNativeNotifications.postMessage(JSON.stringify({ type: 'message', source: 'store', replyable: true, avatar: '', key: 'k' + Math.random(), sender: '', senderId: '', ...d })); __wakNotificationsV3.scan(); })()""")
        instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME)
        SystemClock.sleep(2500L)
        val ola = "48500100100@c.us"; val crew = "120363000000000001@g.us"

        js("__say({ title: 'Ola Nowak', body: 'Hej, jesteś?', chat: '$ola' })")
        until(10, "notification") { of(ola) != null }
        assertEquals(listOf("Odpowiedz", "Przeczytane", "Wycisz"), of(ola)!!.actions.map { it.title.toString() })
        val before = of(ola)!!.getLargeIcon().loadDrawable(app)
        js("WakNativeNotifications.postMessage(JSON.stringify({ type: 'picture', chat: '$ola', avatar: __pics.ola, url: '' }))")
        fun middle(chat: String): Int { val d = of(chat)!!.getLargeIcon().loadDrawable(app)!!; val b = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888); d.setBounds(0, 0, 64, 64); d.draw(android.graphics.Canvas(b)); return b.getPixel(12, 32) }
        until(10, "picture added to the shown notification") { val c = middle(ola); android.graphics.Color.red(c) > 150 && android.graphics.Color.blue(c) < 60 }
        assertNotNull(before)

        js("WakNativeNotifications.postMessage(JSON.stringify({ type: 'picture', chat: '48500200200@c.us', avatar: __pics.romek, url: '' }));WakNativeNotifications.postMessage(JSON.stringify({ type: 'picture', chat: '$crew', avatar: __pics.ekipa, url: '' }))")
        js("__say({ title: 'Ekipa', body: 'Romek: Kto jedzie jutro?', chat: '$crew', sender: 'Romek', senderId: '48500200200@c.us' })")
        js("__say({ title: 'Ola Nowak', body: 'Kup chleb', chat: '$ola' })")
        until(10, "group") { of(crew) != null && lines(of(ola)!!).size == 2 }
        val line = lines(of(crew)!!).single()
        assertEquals("Romek" to "Kto jedzie jutro?", line.person!!.name.toString() to line.text.toString())
        assertNotNull(line.person!!.icon)
        instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS); picture("powiadomienia")
        instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK); SystemClock.sleep(800L)

        // read
        press(of(ola)!!, "Przeczytane")
        until(12, "read") { of(ola) == null }
        assertEquals("\"seen $ola\"", js("__calls.join('|')"))

        // mute asks for how long, over whatever is on the screen
        // tapped in the panel like by a finger: Android opens windows only for that
        instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS)
        SystemClock.sleep(2000L)
        // the one just read may still be sliding out of the panel, with a button of the same name
        fun left() = nodes().filter { it.text?.contains("Kup chleb") == true }
        val gone = SystemClock.elapsedRealtime() + 8000L
        while (left().isNotEmpty() && SystemClock.elapsedRealtime() < gone) SystemClock.sleep(250L)
        if (left().isNotEmpty()) {
            // Does Android still have it, or does only the panel draw it?
            fun tell(at: String) {
                val fresh = left().map { it.refresh().toString() + (if (it.isVisibleToUser) " visible " else " hidden ") + android.graphics.Rect().also { r -> it.getBoundsInScreen(r) }.toShortString() }
                log("LEFT $at: android has ${shade.activeNotifications.map { it.id.toString() + "/" + it.tag + "/" + it.notification.flags.toString(16) }}, read one ${WakNotifications.idFor(ola)}; panel $fresh")
            }
            tell("after 8 s"); picture("zostalo")
            val dump = android.os.ParcelFileDescriptor.AutoCloseInputStream(instrumentation.uiAutomation.executeShellCommand("dumpsys notification")).bufferedReader().readLines()
            dump.filter { it.contains("NotificationRecord(") && it.contains("com.wak.app") }.take(8).forEach { log("LEFT record " + it.trim().take(230)) }
            instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK); SystemClock.sleep(1500L)
            instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS); SystemClock.sleep(2500L)
            tell("panel opened again"); picture("zostalo-2")
            fail("the read one stayed in the panel")
        }
        fun find(): AccessibilityNodeInfo? = nodes().firstOrNull { it.text?.toString() == "Wycisz" }?.let { n -> generateSequence(n) { it.parent }.firstOrNull { it.isClickable } }
        val end = SystemClock.elapsedRealtime() + 12_000L
        while (find() == null && SystemClock.elapsedRealtime() < end) {
            // folded under a message of the system: unfold it first
            val expand = AccessibilityNodeInfo.AccessibilityAction.ACTION_EXPAND.id
            nodes().firstOrNull { it.text?.contains("Kto jedzie jutro?") == true }?.let { n -> generateSequence(n) { it.parent }.firstOrNull { v -> v.actionList.any { it.id == expand } } }?.performAction(expand)
            SystemClock.sleep(1000L)
        }
        val mute = find()
        assertNotNull("no button in the panel: " + nodes().mapNotNull { it.text?.toString() }.joinToString(" | ").take(700), mute)
        mute!!.performAction(AccessibilityNodeInfo.ACTION_CLICK)
        var choice: AccessibilityNodeInfo? = null
        until(12, "question") { choice = nodes().firstOrNull { it.text?.toString() == "1 tydzień" }; choice != null }
        picture("wycisz")
        assertTrue("asked about another chat", nodes().any { it.text?.toString() == "Wycisz: Ekipa" })
        var tap = choice; while (tap != null && !tap.isClickable) tap = tap.parent
        tap!!.performAction(AccessibilityNodeInfo.ACTION_CLICK)
        until(12, "muted") { of(crew)?.extras?.getCharSequence(Notification.EXTRA_TEXT)?.toString() == "Wyciszono na 1 tydzień" }
        assertEquals("\"seen $ola|mute $crew 168h\"", js("__calls.join('|')"))
        press(of(crew)!!, "Cofnij")
        until(12, "unmuted") { of(crew) == null }
        assertTrue(js("__calls.join('|')")!!.endsWith("unmute $crew\""))

        // read on another device: the notification goes away by itself, and a late picture does not bring it back
        js("__chats[0].unreadCount = 1; __wakNotificationsV3.scan(); __say({ title: 'Ola Nowak', body: 'Halo', chat: '$ola' })")
        until(10, "again") { of(ola) != null }
        assertEquals("picture kept", true, android.graphics.Color.red(middle(ola)) > 150)
        SystemClock.sleep(600L); js("__chats[0].unreadCount = 0; __wakNotificationsV3.scan()")
        until(10, "cleared") { of(ola) == null }
        js("WakNativeNotifications.postMessage(JSON.stringify({ type: 'picture', chat: '$ola', avatar: __pics.romek, url: '' }))"); SystemClock.sleep(1500L)
        assertNull(of(ola))
        log("RESULT notifications: picture, sender in a group, read, mute with a question, undo, cleared after reading elsewhere")
    }

    /** The window of the call and its two buttons, played by the test. */
    private fun playCalls() {
        js("""(() => { const real = window.require; window.__did = [];
            const ola = { id: { _serialized: '48500100100@c.us' }, name: 'Ola Nowak', unreadCount: 0 };
            const calls = { activeCall: null, on() {}, off() {} };
            const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:20px;top:200px;z-index:99999;background:#234'; document.body.append(box);
            window.__ring = id => { const call = { id, peerJid: '48500100100@c.us', outgoing: false, isVideo: false, isGroup: false, s: 3, getState() { return this.s; } };
                box.innerHTML = '<b>Ola Nowak</b> Przychodząca rozmowa <button aria-label="Odrzuć">x</button><button aria-label="Odbierz">v</button>';
                const [no, yes] = box.querySelectorAll('button');
                no.onclick = () => { __did.push('no ' + id); __stop(); }; yes.onclick = () => { __did.push('yes ' + id); call.s = 6; call.wasEverActive = true; box.innerHTML = ''; };
                calls.activeCall = call; __wakNotificationsV3.scan(); };
            window.__stop = () => { calls.activeCall = null; box.innerHTML = ''; };
            window.require = n => n === 'WAWebCollections' ? { Chat: { get: id => (id?._serialized || id) === ola.id._serialized ? ola : null, getModelsArray: () => [ola], on() {}, off() {} }, Msg: { on() {}, off() {}, get: () => null } } :
                n === 'WAWebCallCollection' ? { default: calls } : n === 'WAWebVoipWaCallEnums' ? { CallState: { ReceivedCall: 3 } } : real?.(n); })()""")
    }

    /** The window of the call and its two buttons are played by the test; notifications, touches and opening WAk are real. */
    @Test fun buttonsOfACall() {
        ScriptStore(app).setCallScreen(false) // the plain notification
        playCalls()
        fun shown() = shade.activeNotifications.firstOrNull { it.id == WakNotifications.CALL_ID }?.notification
        fun did() = js("__did.join('|')")

        js("__ring('CALLVISIBLE')"); SystemClock.sleep(2500L)
        assertNull("WhatsApp's own window is enough while WAk is open", shown())
        instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME)
        until(12, "WAk left while it rings") { shown() != null }
        assertEquals("Ola Nowak", shown()!!.extras.getCharSequence(Notification.EXTRA_TITLE).toString())
        assertEquals(Notification.CATEGORY_CALL, shown()!!.category)
        assertEquals(listOf("Odrzuć", "Odbierz"), shown()!!.actions.map { it.title.toString() })
        picture("rozmowa")
        press(shown()!!, "Odrzuć")
        until(12, "declined") { did() == "\"no CALLVISIBLE\"" && shown() == null }

        js("__ring('CALLMISSED')"); until(10, "second call") { shown() != null }
        js("__stop()"); until(6, "the caller gave up") { shown() == null }

        // Another app cannot answer: it does not know the secret of the notification.
        js("__ring('CALLWANTED')"); until(10, "third call") { shown() != null }
        app.startActivity(Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(WakNotifications.EXTRA_ANSWER, "CALLWANTED"))
        SystemClock.sleep(4000L)
        assertEquals("\"no CALLVISIBLE\"", did())
        instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME)
        until(12, "third call again") { shown() != null }

        instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS); SystemClock.sleep(2000L)
        fun find() = nodes().firstOrNull { it.text?.toString().equals("Odbierz", true) }?.let { n -> generateSequence(n) { it.parent }.firstOrNull { it.isClickable } }
        val end = SystemClock.elapsedRealtime() + 12_000L
        while (find() == null && SystemClock.elapsedRealtime() < end) {
            val expand = AccessibilityNodeInfo.AccessibilityAction.ACTION_EXPAND.id
            nodes().firstOrNull { it.text?.toString() == "Ola Nowak" }?.let { n -> generateSequence(n) { it.parent }.firstOrNull { v -> v.actionList.any { it.id == expand } } }?.performAction(expand)
            SystemClock.sleep(1000L)
        }
        val answer = find()
        assertNotNull("no button in the panel: " + nodes().mapNotNull { it.text?.toString() }.joinToString(" | ").take(700), answer)
        answer!!.performAction(AccessibilityNodeInfo.ACTION_CLICK)
        until(20, "answered") { did() == "\"no CALLVISIBLE|yes CALLWANTED\"" }
        until(10, "WAk open, notification gone") { shown() == null && activity.hasWindowFocus() }
        // "Zastosuj zmiany" also brings the new script of notifications.
        val source = MainActivity::class.java.getDeclaredField("notificationSource").apply { isAccessible = true }
        val before = source.get(activity) as String
        instrumentation.runOnMainSync {
            source.set(activity, "an older script")
            MainActivity::class.java.getDeclaredMethod("renewNotificationScript").apply { isAccessible = true }.invoke(activity)
            page.reload()
        }
        assertEquals(before, source.get(activity))
        SystemClock.sleep(3000L)
        until(60, "notifications after applying") { js("document.readyState === 'complete' && !window.__did && !!window.__wakNotificationsV3?.act") == "true" }
        log("RESULT call: shown only outside WAk, declined and answered once, hidden when the caller gives up, a foreign app cannot answer")
    }

    /** The call screen: after a touch on the notification, above the lock screen, closed when the caller gives up, and answering. */
    @Test fun callOnTheWholeScreen() {
        ScriptStore(app).setCallScreen(true)
        playCalls()
        val power = app.getSystemService(android.os.PowerManager::class.java)
        fun shown() = shade.activeNotifications.firstOrNull { it.id == WakNotifications.CALL_ID }?.notification
        fun did() = js("__did.join('|')")
        fun button(title: String) = nodes().firstOrNull { it.contentDescription?.toString() == title && it.isClickable && it.packageName?.toString() == app.packageName }
        fun touch(title: String) { until(8, "button $title") { button(title) != null }; button(title)!!.performAction(AccessibilityNodeInfo.ACTION_CLICK) }
        assertTrue("Android allows the call screen", WakNotifications.mayFillScreen(app))

        js("__ring('CALLVISIBLE')"); SystemClock.sleep(4500L)
        assertNull("WhatsApp's own window is enough while WAk is open", shown()); assertFalse(IncomingCallActivity.isShown("CALLVISIBLE"))
        js("__stop()"); SystemClock.sleep(1500L)

        // The phone is in use: a banner, and the screen only after a touch.
        instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME); SystemClock.sleep(1500L)
        js("__ring('CALLINUSE')"); until(12, "notification") { shown() != null }
        assertNotNull(shown()!!.fullScreenIntent)
        if (android.os.Build.VERSION.SDK_INT >= 31) assertTrue(shown()!!.extras.getString(Notification.EXTRA_TEMPLATE).orEmpty().contains("CallStyle"))
        SystemClock.sleep(1500L); assertFalse("nothing jumps out while the phone is in use", IncomingCallActivity.isShown("CALLINUSE"))
        picture("baner")
        // A real finger on the banner: Android refuses a window opened from the background by the app itself.
        val banner = nodes().firstOrNull { it.text?.toString() == "Ola Nowak" && it.packageName?.toString() != app.packageName }
        assertNotNull("no banner: " + nodes().mapNotNull { it.text?.toString() }.joinToString(" | ").take(500), banner)
        val at = android.graphics.Rect().also { banner!!.getBoundsInScreen(it) }; val down = SystemClock.uptimeMillis()
        for (what in listOf(android.view.MotionEvent.ACTION_DOWN, android.view.MotionEvent.ACTION_UP)) {
            val e = android.view.MotionEvent.obtain(down, SystemClock.uptimeMillis(), what, at.exactCenterX(), at.exactCenterY(), 0)
            e.source = android.view.InputDevice.SOURCE_TOUCHSCREEN; instrumentation.uiAutomation.injectInputEvent(e, true); e.recycle(); SystemClock.sleep(60L)
        }
        until(12, "call screen after a touch") { IncomingCallActivity.isShown("CALLINUSE") }
        SystemClock.sleep(4500L); assertTrue("it stays while it rings", IncomingCallActivity.isShown("CALLINUSE"))
        assertTrue(nodes().any { it.text?.toString() == "Ola Nowak" }); picture("ekran-rozmowy")
        touch("Odrzuć")
        until(12, "declined") { did() == "\"no CALLINUSE\"" && shown() == null && !IncomingCallActivity.isShown("CALLINUSE") }

        // Locked and dark: Android opens the screen itself.
        instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_LOCK_SCREEN)
        until(12, "dark screen") { !power.isInteractive }; SystemClock.sleep(2500L)
        js("__ring('CALLLOCKED')")
        until(15, "call screen on a locked phone") { IncomingCallActivity.isShown("CALLLOCKED") && power.isInteractive }
        picture("zablokowany")
        js("__stop()"); until(8, "the caller gave up") { !IncomingCallActivity.isShown("CALLLOCKED") && shown() == null }

        if (power.isInteractive) instrumentation.uiAutomation.performGlobalAction(AccessibilityService.GLOBAL_ACTION_LOCK_SCREEN)
        until(12, "dark again") { !power.isInteractive }; SystemClock.sleep(2500L)
        js("__ring('CALLWANTED')"); until(15, "call screen again") { IncomingCallActivity.isShown("CALLWANTED") && power.isInteractive }
        SystemClock.sleep(1500L); touch("Odbierz")
        until(25, "answered") { did() == "\"no CALLINUSE|yes CALLWANTED\"" }
        until(10, "WAk open, the rest gone") { shown() == null && !IncomingCallActivity.isShown("CALLWANTED") && activity.hasWindowFocus() }
        log("RESULT call screen: banner in use, screen after a touch and on a locked phone, closed when the caller gives up, declined and answered once")
    }
}
