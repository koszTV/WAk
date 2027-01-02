package com.wak.app

import android.app.KeyguardManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Base64
import android.webkit.WebView
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person
import androidx.core.app.RemoteInput
import androidx.core.graphics.drawable.IconCompat
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.UUID

/** Entire conversation routing is session-local. A reply is never guessed from a display name. */
internal class WakNotifications(
    private val context: Context,
    private val webView: WebView,
    private val canReceive: () -> Boolean,
    private val canReply: () -> Boolean,
    private val secret: String
) {
    private data class Line(val text: String, val time: Long, val outgoing: Boolean = false, val sender: String = "", val senderId: String = "")
    private data class Act(val id: Int, val chat: String, val title: String, val what: String, val value: Int, val done: () -> Unit)
    private data class CallAct(val call: String, val what: String, val done: () -> Unit)
    private data class Conversation(val id: Int, val chat: String, val title: String,
                                    var replyable: Boolean = false, val lines: MutableList<Line> = mutableListOf(),
                                    var token: String = "", var status: String? = null)
    private data class Request(val conversation: Conversation, val text: String, val done: () -> Unit)
    private data class Recent(val time: Long, val conversation: Conversation, val rich: Boolean, val key: String)
    private val handler = Handler(Looper.getMainLooper())
    private val conversations = LinkedHashMap<String, Conversation>()
    private val tokens = mutableMapOf<String, Conversation>()
    private val requests = mutableMapOf<String, Request>()
    private val recent = LinkedHashMap<String, Recent>()
    private val seen = LinkedHashSet<String>()
    private val acts = mutableMapOf<String, Act>()
    private val callActs = mutableMapOf<String, CallAct>()
    private var shownCall = ""
    private var shownAt = 0L
    private val avatars = avatarStore(context)
    private var nextId = kotlin.random.Random.nextInt(10_000, Int.MAX_VALUE - 100_000)
    private val self = Person.Builder().setName("Ty").build()
    private val manager = NotificationManagerCompat.from(context)

    init { current = WeakReference(this) }

    fun receive(raw: String) {
        if (raw.length > 72_000) return
        val data = runCatching { JSONObject(raw) }.getOrNull() ?: return
        when (data.optString("type")) {
            "message" -> if (canReceive()) receiveMessage(data)
            "reply" -> finish(data.optString("request"), data.optString("status"))
            "act" -> data.optString("request").let { if (it in callActs) callActed(it, data.optString("status")) else acted(it, data.optString("status")) }
            "call" -> receiveCall(data)
            "picture" -> picture(data)
            "clear" -> data.optString("chat").takeIf { validChat(it) }?.let { clear(it) }
        }
    }

    private fun receiveMessage(data: JSONObject) {
        if (!manager.areNotificationsEnabled()) return
        val title = data.optString("title").trim().take(120).ifBlank { "WAk" }
        val text = data.optString("body").trim().take(2000).ifBlank { "Nowa wiadomość" }
        val chat = data.optString("chat").takeIf { validChat(it) }.orEmpty()
        val key = data.optString("key").take(180)
        val source = data.optString("source")
        if (source !in setOf("store", "web", "dom")) return
        val rich = chat.isNotEmpty() && source == "store"
        if (key.isNotEmpty() && !seen.add(key)) return
        if (seen.size > 400) seen.remove(seen.first())
        val now = System.currentTimeMillis()
        val signature = "$title\u0000$text"
        val prev = recent[signature]?.takeIf { now - it.time < 4500 }
        // Only cross-source duplicates. Two distinct messages with actual message IDs remain distinct.
        if (prev != null && (!rich || !prev.rich) && (chat.isEmpty() || prev.conversation.chat.isEmpty() || chat == prev.conversation.chat)) {
            if (!rich || prev.rich) return
            // Upgrade a generic browser notification to the verified conversation.
            if (prev.conversation.chat == chat && chat.isNotEmpty()) {
                // Keep earlier chat history; replace just the duplicate last preview.
                prev.conversation.lines.lastOrNull()?.takeIf { !it.outgoing && (it.text == text || "${it.sender}: ${it.text}" == text) }
                    ?.let { prev.conversation.lines.removeAt(prev.conversation.lines.lastIndex) }
            } else {
                runCatching { manager.cancel(prev.conversation.id) }
                tokens.remove(prev.conversation.token)
                conversations.values.remove(prev.conversation)
            }
        }
        val mapKey = chat.ifEmpty { "unidentified:${UUID.randomUUID()}" }
        val conversation = conversations[mapKey] ?: Conversation(if (chat.isEmpty()) nextId++ else idFor(chat), chat, title)
            .also { conversations[mapKey] = it; earlierLines(it) }
        conversation.replyable = chat.isNotEmpty() && data.optBoolean("replyable", false)
        pictureBytes(data.optString("avatar"))?.let { if (chat.isNotEmpty()) avatars.put(chat, it) }
        val sender = data.optString("sender").trim().take(60)
        // The page sends "Ola: text"; Android shows the name of the sender itself.
        val own = if (sender.isNotEmpty() && text.startsWith("$sender: ")) text.removePrefix("$sender: ") else text
        conversation.lines.add(Line(own, now, false, if (own == text) "" else sender, data.optString("senderId").takeIf { validChat(it) }.orEmpty()))
        while (conversation.lines.size > 6) conversation.lines.removeAt(0)
        conversation.status = null
        recent[signature] = Recent(now, conversation, rich, key)
        while (recent.size > 80) recent.remove(recent.keys.first())
        while (conversations.size > 48) {
            val old = conversations.remove(conversations.keys.first()) ?: break
            tokens.remove(old.token)
        }
        publish(conversation, silent = false)
    }

    /** The page repeats a ringing call every second, so the notification also comes when WAk is left while it rings. */
    private fun receiveCall(data: JSONObject) {
        val call = data.optString("call").takeIf { validCall(it) } ?: return
        if (data.optString("state") != "ringing") { if (shownCall == call) hideCall(); return }
        if (!canReceive()) { // WhatsApp's own window is on the screen, unless the call screen has just been opened above it
            if (!IncomingCallActivity.isShown(call) && SystemClock.elapsedRealtime() - shownAt > 3000L) hideCall()
            return
        }
        if (shownCall == call || !manager.areNotificationsEnabled()) return
        shownCall = call
        shownAt = SystemClock.elapsedRealtime()
        val chat = data.optString("chat").takeIf { validChat(it) }.orEmpty()
        pictureBytes(data.optString("avatar"))?.let { if (chat.isNotEmpty()) avatars.put(chat, it) }
        val title = data.optString("title").trim().take(120).ifBlank { "Nieznany numer" }
        val text = (if (data.optBoolean("group")) "Dzwoni grupa" else "Dzwoni") + if (data.optBoolean("video")) " z wideo" else ""
        context.getSystemService(NotificationManager::class.java)?.createNotificationChannel(
            NotificationChannel(CALL_CHANNEL, "Rozmowy przychodzące", NotificationManager.IMPORTANCE_HIGH).apply { description = "Kto dzwoni, z przyciskami Odbierz i Odrzuć" })
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        fun activity(code: Int, token: String?) = PendingIntent.getActivity(context, code, Intent(context, MainActivity::class.java).apply {
            this.flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            token?.let { putExtra(EXTRA_ANSWER, it) }
        }, flags)
        val decline = PendingIntent.getBroadcast(context, CALL_ID, Intent(context, WakReplyReceiver::class.java)
            .setAction(ACTION_DECLINE).setData(Uri.fromParts("wak-call", call, null)), flags)
        val face = avatars.get(chat) ?: initials(title)
        ring = Ring(call, title, text, face)
        val wide = ScriptStore(context).callScreen()
        val screen = PendingIntent.getActivity(context, CALL_ID + 2, IncomingCallActivity.intent(context, call), flags)
        val accept = activity(CALL_ID + 1, offerAnswer(call))
        val builder = NotificationCompat.Builder(context, CALL_CHANNEL).setSmallIcon(R.drawable.ic_wak_fab)
            .setLargeIcon(face).setContentTitle(title).setContentText(text)
            .setCategory(NotificationCompat.CATEGORY_CALL).setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setPublicVersion(NotificationCompat.Builder(context, CALL_CHANNEL).setSmallIcon(R.drawable.ic_wak_fab).setContentTitle("WAk").setContentText("Dzwoni telefon").build())
            .setContentIntent(if (wide) screen else activity(CALL_ID, null)).setTimeoutAfter(90_000L)
        // Android shows the call screen at once when the phone is locked or dark, and a lasting banner when it is in use.
        if (wide) builder.setFullScreenIntent(screen, true).setStyle(NotificationCompat.CallStyle.forIncomingCall(
            Person.Builder().setName(title).setIcon(IconCompat.createWithBitmap(face)).setImportant(true).build(), decline, accept).setIsVideo(data.optBoolean("video")))
        else builder.addAction(NotificationCompat.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "Odrzuć", decline).setShowsUserInterface(false).build())
            .addAction(NotificationCompat.Action.Builder(android.R.drawable.ic_menu_call, "Odbierz", accept)
                .setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_CALL).build())
        runCatching { manager.notify(CALL_ID, builder.build()) }
    }

    private fun hideCall() {
        if (shownCall.isEmpty()) return
        endRing(shownCall)
        shownCall = ""
        runCatching { manager.cancel(CALL_ID) }
    }

    /** "accept" or "decline" for exactly this call. The page presses WhatsApp's own button and answers whether it worked. */
    fun callAct(call: String, what: String, done: () -> Unit) {
        val request = UUID.randomUUID().toString()
        callActs[request] = CallAct(call, what, done)
        endRing(call)
        runCatching { manager.cancel(CALL_ID) } // shownCall stays, so the same call does not come back
        if (!validCall(call) || !canReply()) { callActed(request, "unavailable"); return }
        val args = listOf(secret, request, call, what).joinToString(",") { JSONObject.quote(it) }
        try {
            webView.evaluateJavascript("""
                (()=> {
                  if(location.origin !== "https://web.whatsapp.com" || !window.__wakNotificationsV3?.call) return false;
                  window.__wakNotificationsV3.call($args); return true;
                })()
            """.trimIndent()) { if (it != "true") callActed(request, "unavailable") }
        } catch (_: Exception) { callActed(request, "unavailable") }
        // A broadcast has to end within ten seconds.
        handler.postDelayed({ callActed(request, "unknown") }, if (what == "accept") 26_000L else 8000L)
    }

    private fun callActed(request: String, status: String) {
        val a = callActs.remove(request) ?: return
        try {
            if (status != "done") Toast.makeText(context, if (a.what == "accept") "Nie udało się odebrać. Rozmowa mogła się już skończyć."
                else "Nie udało się odrzucić. Otwórz WAk.", Toast.LENGTH_LONG).show()
        } finally { a.done() }
    }

    private fun pictureBytes(data: String): ByteArray? = runCatching {
        if (data.length !in 24..64000 || !data.matches(Regex("data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+"))) return null
        Base64.decode(data.substringAfter(','), Base64.DEFAULT)
    }.getOrNull()

    /** A profile picture that came after the message, or only its address when the page could not read it. */
    private fun picture(data: JSONObject) {
        val chat = data.optString("chat").takeIf { validChat(it) } ?: return
        val ready = pictureBytes(data.optString("avatar"))
        if (ready != null) { if (avatars.put(chat, ready)) redraw(chat); return }
        val address = data.optString("url").takeIf { AvatarStore.allowed(it) } ?: return
        loader.execute {
            val bytes = AvatarStore.download(address) ?: return@execute
            if (avatars.put(chat, bytes)) handler.post { redraw(chat) }
        }
    }

    /** Only notifications still on the screen; a dismissed one must not come back. */
    private fun redraw(person: String) {
        conversations.values.filter { c -> c.chat == person || c.lines.any { it.senderId == person } }
            .filter { isShown(it.id) }.forEach { publish(it, true) }
    }

    private fun isShown(id: Int) = runCatching { manager.activeNotifications.any { it.id == id } }.getOrDefault(false)

    /** After WAk moved between its window and the background the older lines are taken over from the notification. */
    private fun earlierLines(c: Conversation) {
        if (c.chat.isEmpty()) return
        val shown = runCatching { manager.activeNotifications.firstOrNull { it.id == c.id }?.notification }.getOrNull() ?: return
        val style = NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(shown) ?: return
        style.messages.takeLast(5).forEach { m ->
            val name = m.person?.name?.toString().orEmpty()
            val mine = m.person == null || name == "Ty"
            c.lines.add(Line(m.text?.toString().orEmpty(), m.timestamp, mine, if (mine || name == c.title) "" else name, if (mine) "" else m.person?.key.orEmpty()))
        }
    }

    /** The chat was read somewhere else. */
    private fun clear(chat: String) {
        conversations.remove(chat)?.let { tokens.remove(it.token) }
        runCatching { manager.cancel(idFor(chat)) }
    }

    private fun initials(title: String): Bitmap {
        val bitmap = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(35, 83, 87) }
        canvas.drawCircle(48f, 48f, 48f, paint)
        paint.color = Color.WHITE
        paint.textSize = 39f
        paint.textAlign = Paint.Align.CENTER
        val label = title.split(Regex("\\s+")).filter { it.isNotBlank() }.take(2)
            .map { it.first().uppercaseChar() }.joinToString("").ifBlank { "W" }
        canvas.drawText(label, 48f, 61f, paint)
        return bitmap
    }

    private fun publish(c: Conversation, silent: Boolean) {
        val icon = avatars.get(c.chat) ?: initials(c.title)
        val people = HashMap<String, Person>()
        fun person(line: Line) = people.getOrPut(line.sender + "\u0000" + line.senderId) {
            val name = line.sender.ifEmpty { c.title }
            val face = if (line.sender.isEmpty()) icon else avatars.get(line.senderId) ?: initials(name)
            Person.Builder().setName(name).setKey(line.senderId.ifEmpty { null }).setIcon(IconCompat.createWithBitmap(face)).build()
        }
        val style = NotificationCompat.MessagingStyle(self).setConversationTitle(c.title)
            .setGroupConversation(c.chat.endsWith("@g.us"))
        c.lines.forEach { line -> style.addMessage(line.text, line.time, if (line.outgoing) self else person(line)) }
        val open = PendingIntent.getActivity(context, c.id, Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            if (c.chat.isNotEmpty()) putExtra(EXTRA_CHAT, c.chat)
            // Opening an unidentified chat by display name can select a different person.
        }, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val public = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_wak_fab).setContentTitle("WAk").setContentText("Nowa wiadomość")
            .build()
        val builder = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_wak_fab).setLargeIcon(icon)
            .setContentTitle(c.title).setContentText(c.status ?: c.lines.lastOrNull()?.text.orEmpty())
            .setStyle(style).setContentIntent(open).setAutoCancel(true)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE).setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE).setPublicVersion(public).setSilent(silent)
        c.status?.let { builder.setSubText(it) }
        tokens.remove(c.token)
        c.token = ""
        if (c.replyable && c.chat.isNotEmpty() && canReply() && c.status == null) {
            val token = UUID.randomUUID().toString()
            c.token = token; tokens[token] = c
            val intent = Intent(context, WakReplyReceiver::class.java).apply {
                action = ACTION_REPLY
                data = Uri.parse("wak-reply://local/$token")
                putExtra("notification_id", c.id)
            }
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0)
            val pi = PendingIntent.getBroadcast(context, c.id, intent, flags)
            val action = NotificationCompat.Action.Builder(android.R.drawable.ic_menu_send, "Odpowiedz", pi)
                .addRemoteInput(RemoteInput.Builder(INPUT).setLabel("Napisz odpowiedź").build())
                .setAllowGeneratedReplies(false)
                .setShowsUserInterface(false)
                .setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_REPLY)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) action.setAuthenticationRequired(true)
            builder.addAction(action.build())
        }
        if (c.chat.isNotEmpty()) {
            builder.addAction(NotificationCompat.Action.Builder(android.R.drawable.ic_menu_view, "Przeczytane", button(c.id, c.chat, c.title, ACTION_READ))
                .setShowsUserInterface(false).setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_MARK_AS_READ).build())
            val question = PendingIntent.getActivity(context, c.id, chatIntent(Intent(context, MuteActivity::class.java), c.chat, c.title)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            builder.addAction(NotificationCompat.Action.Builder(android.R.drawable.ic_lock_silent_mode, "Wycisz", question)
                .setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_MUTE).build())
        }
        runCatching { manager.notify(c.id, builder.build()) }
    }

    /** Not exported and immutable, so nobody else can choose the chat. The page checks the identifier once more. */
    private fun button(id: Int, chat: String, title: String, what: String): PendingIntent =
        PendingIntent.getBroadcast(context, id, chatIntent(Intent(context, WakReplyReceiver::class.java).setAction(what), chat, title),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    private fun chatIntent(intent: Intent, chat: String, title: String) =
        intent.setData(Uri.fromParts("wak-chat", chat, null)).putExtra(EXTRA_TITLE, title)

    /** "read", "mute" and "unmute". Nothing is sent to anybody by these; the page answers whether it worked. */
    fun act(chat: String, title: String, what: String, value: Int, done: () -> Unit) {
        val request = UUID.randomUUID().toString()
        acts[request] = Act(idFor(chat), chat, title, what, value, done)
        if (!canReply()) { acted(request, "unavailable"); return }
        val ghost = runCatching {
            val scripts = ScriptStore(context)
            !scripts.isSafeMode() && scripts.isRemotePluginEnabled(RemotePlugin("ghost-mode.js", ""))
        }.getOrDefault(true)
        val args = listOf(secret, request, chat, what).joinToString(",") { JSONObject.quote(it) }
        try {
            webView.evaluateJavascript("""
                (()=> {
                  if(location.origin !== "https://web.whatsapp.com" || !window.__wakNotificationsV3?.act) return false;
                  window.__wakNotificationsV3.act($args, $value, $ghost); return true;
                })()
            """.trimIndent()) { if (it != "true") acted(request, "unavailable") }
        } catch (_: Exception) { acted(request, "unavailable") }
        handler.postDelayed({ acted(request, "unknown") }, 8000)
    }

    private fun acted(request: String, status: String) {
        val a = acts.remove(request) ?: return
        try {
            val worked = status == "done" || status == "ghost"
            if (worked && a.what != "unmute") { conversations.remove(a.chat)?.let { tokens.remove(it.token) }; runCatching { manager.cancel(a.id) } }
            if (status == "done" && a.what == "mute") muted(a)
            if (status == "done" && a.what == "unmute") runCatching { manager.cancel(a.id) }
            val say = when {
                status == "ghost" -> "Tryb ducha: nie wysłano potwierdzenia odczytu"
                status == "done" -> if (a.what == "unmute") "Powiadomienia znów włączone" else null
                a.what == "read" -> "Nie udało się oznaczyć jako przeczytane. Otwórz WAk."
                else -> "Nie udało się zmienić wyciszenia. Otwórz WAk."
            }
            say?.let { Toast.makeText(context, it, Toast.LENGTH_LONG).show() }
        } finally { a.done() }
    }

    /** Says what happened and lets the user take it back for a minute. */
    private fun muted(a: Act) {
        val until = MuteActivity.label(a.value)?.let { if (a.value == -1) "na zawsze" else "na $it" }.orEmpty()
        val n = NotificationCompat.Builder(context, CHANNEL).setSmallIcon(R.drawable.ic_wak_fab)
            .setLargeIcon(avatars.get(a.chat) ?: initials(a.title)).setContentTitle(a.title).setContentText("Wyciszono $until".trim())
            .setSilent(true).setAutoCancel(true).setTimeoutAfter(60_000L).setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .addAction(android.R.drawable.ic_menu_revert, "Cofnij", button(a.id, a.chat, a.title, ACTION_UNMUTE))
        runCatching { manager.notify(a.id, n.build()) }
    }

    fun reply(token: String, text: String, done: () -> Unit) {
        val c = tokens.remove(token)
        if (c == null) {
            Toast.makeText(context, "Powiadomienie jest nieaktualne — otwórz WAk", Toast.LENGTH_SHORT).show()
            done(); return
        }
        c.token = ""
        val keyguard = context.getSystemService(KeyguardManager::class.java)
        if (!canReply() || keyguard?.isDeviceLocked != false || text.isBlank() || text.length > 4096) {
            c.status = "Nie wysłano — otwórz WAk"; publish(c, true); done(); return
        }
        val request = UUID.randomUUID().toString()
        requests[request] = Request(c, text, done)
        c.status = "Przekazywanie odpowiedzi…"
        publish(c, true)
        val args = listOf(secret, request, c.chat, text).joinToString(",") { JSONObject.quote(it) }
        try {
            webView.evaluateJavascript("""
                (()=> {
                  if(location.origin !== "https://web.whatsapp.com" || !window.__wakNotificationsV3) return false;
                  window.__wakNotificationsV3.reply($args); return true;
                })()
            """.trimIndent()) { if (it != "true") finish(request, "unavailable") }
        } catch (_: Exception) { finish(request, "unavailable") }
        handler.postDelayed({ finish(request, "unknown") }, 7000)
    }

    private fun finish(request: String, status: String) {
        val r = requests.remove(request) ?: return
        try {
            if (status == "submitted") {
                r.conversation.lines.add(Line(r.text, System.currentTimeMillis(), true))
                while (r.conversation.lines.size > 6) r.conversation.lines.removeAt(0)
                r.conversation.status = null
            } else r.conversation.status = if (status == "unavailable") "Nie wysłano — otwórz WAk"
                else "Brak potwierdzenia — sprawdź czat"
            publish(r.conversation, true)
        } finally { r.done() }
    }

    fun resetPage() {
        // Old tokens cannot send to a new login/document.
        tokens.clear()
        requests.keys.toList().forEach { finish(it, "unknown") }
        acts.keys.toList().forEach { acted(it, "unknown") }
        callActs.keys.toList().forEach { callActed(it, "unknown") }
        hideCall()
        conversations.values.forEach { it.token = "" }
        conversations.clear(); recent.clear(); seen.clear()
    }

    fun dispose() {
        resetPage()
        handler.removeCallbacksAndMessages(null)
        if (current.get() === this) current.clear()
    }

    companion object {
        const val CHANNEL = "wak_messages"
        const val ACTION_REPLY = "com.wak.app.REPLY_NOTIFICATION"
        const val INPUT = "wak_notification_reply"
        const val EXTRA_CHAT = "wak_notification_chat_id"
        const val ACTION_READ = "com.wak.app.READ_CHAT"
        const val ACTION_UNMUTE = "com.wak.app.UNMUTE_CHAT"
        const val EXTRA_TITLE = "wak_notification_title"
        const val CALL_CHANNEL = "wak_calls"
        const val CALL_ID = 1010
        const val ACTION_DECLINE = "com.wak.app.DECLINE_CALL"
        const val EXTRA_ANSWER = "wak_answer_call"
        /** What the call screen shows. Outside the instance, because WAk may move from its window to the background while it rings. */
        internal class Ring(val call: String, val title: String, val text: String, val face: Bitmap)
        internal var ring: Ring? = null
            private set
        private fun endRing(call: String) { if (ring?.call == call) ring = null; IncomingCallActivity.close(call) }
        internal fun mayFillScreen(context: Context) = Build.VERSION.SDK_INT < 34 ||
            context.getSystemService(NotificationManager::class.java)?.canUseFullScreenIntent() == true
        // MainActivity is open to other apps, so "answer" is accepted only with a single-use secret known to the notification alone.
        // Kept outside the instance: WAk may move from the background to its window between the touch and the answer.
        private var answer: Triple<String, String, Long>? = null
        // The notification and the call screen offer the same call, so they share the secret.
        internal fun offerAnswer(call: String, now: Long = SystemClock.elapsedRealtime()): String {
            val token = answer?.takeIf { it.second == call && now - it.third in 0..120_000L }?.first ?: UUID.randomUUID().toString()
            answer = Triple(token, call, now)
            return token
        }
        internal fun takeAnswer(token: String?, now: Long = SystemClock.elapsedRealtime()): String? {
            val a = answer?.takeIf { token != null && it.first == token } ?: return null
            answer = null
            return a.second.takeIf { now - a.third in 0..120_000L }
        }
        internal fun validCall(id: String) = id.matches(Regex("[A-Za-z0-9._:@-]{4,100}"))
        internal fun callOf(intent: Intent): String? = intent.data?.takeIf { it.scheme == "wak-call" }?.schemeSpecificPart?.takeIf { validCall(it) }
        private val loader = java.util.concurrent.Executors.newSingleThreadExecutor()
        private var pictures: AvatarStore? = null
        @Synchronized private fun avatarStore(context: Context) =
            pictures ?: AvatarStore(java.io.File(context.applicationContext.noBackupFilesDir, "avatars")).also { pictures = it }

        /** The same chat always has the same notification, also after WAk moved to the background. */
        internal fun idFor(chat: String) = 10_000 + (chat.hashCode() and 0x3fffffff)
        internal fun chatOf(intent: Intent): String? = intent.data?.takeIf { it.scheme == "wak-chat" }?.schemeSpecificPart?.takeIf { validChat(it) }

        /** The script as shipped in the active pack, so that it can be corrected without a new APK. */
        fun script(context: Context): String = source(context).replace("const nativeCalls = false;", "const nativeCalls = true;")
        private fun source(context: Context): String = runCatching { PluginPackRepository(context).loadActive().entries.first { it.file == SCRIPT }.code }
            .getOrElse { context.assets.open(SCRIPT).bufferedReader(Charsets.UTF_8).use { it.readText() } }
        private const val SCRIPT = "wak-notifications-v3.js"

        internal var current = WeakReference<WakNotifications>(null)
            private set
        internal fun validChat(id: String) = id.matches(Regex("[0-9]{1,25}(-[0-9]{1,25})?@(c\\.us|s\\.whatsapp\\.net|lid|g\\.us)"))
    }
}

/** Only an explicit, Android-authenticated notification action reaches this non-exported receiver. */
class WakReplyReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val what = when (intent.action) { WakNotifications.ACTION_READ -> "read"; WakNotifications.ACTION_UNMUTE -> "unmute"; else -> null }
        if (what != null) {
            val chat = WakNotifications.chatOf(intent) ?: return
            val controller = WakNotifications.current.get()
            if (controller == null) {
                Toast.makeText(context, "WAk nie działa. Otwórz go i spróbuj ponownie.", Toast.LENGTH_LONG).show()
                return
            }
            val pending = goAsync()
            Handler(Looper.getMainLooper()).post { controller.act(chat, intent.getStringExtra(WakNotifications.EXTRA_TITLE).orEmpty(), what, 0) { pending.finish() } }
            return
        }
        if (intent.action == WakNotifications.ACTION_DECLINE) {
            val call = WakNotifications.callOf(intent) ?: return
            val controller = WakNotifications.current.get() ?: return
            val pending = goAsync()
            Handler(Looper.getMainLooper()).post { controller.callAct(call, "decline") { pending.finish() } }
            return
        }
        if (intent.action != WakNotifications.ACTION_REPLY) return
        val token = intent.data?.takeIf { it.scheme == "wak-reply" && it.host == "local" }?.lastPathSegment ?: return
        val text = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(WakNotifications.INPUT)?.toString() ?: return
        val controller = WakNotifications.current.get()
        if (controller == null) {
            Toast.makeText(context, "WAk nie działa — odpowiedź nie została wysłana", Toast.LENGTH_LONG).show()
            return
        }
        val pending = goAsync()
        Handler(Looper.getMainLooper()).post { controller.reply(token, text) { pending.finish() } }
    }
}
