package com.wak.app

import android.app.KeyguardManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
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
    private data class Line(val text: String, val time: Long, val outgoing: Boolean = false)
    private data class Conversation(val id: Int, val chat: String, val title: String,
                                    var avatar: Bitmap?, var replyable: Boolean = false, val lines: MutableList<Line> = mutableListOf(),
                                    var token: String = "", var status: String? = null)
    private data class Request(val conversation: Conversation, val text: String, val done: () -> Unit)
    private data class Recent(val time: Long, val conversation: Conversation, val rich: Boolean, val key: String)
    private val handler = Handler(Looper.getMainLooper())
    private val conversations = LinkedHashMap<String, Conversation>()
    private val tokens = mutableMapOf<String, Conversation>()
    private val requests = mutableMapOf<String, Request>()
    private val recent = LinkedHashMap<String, Recent>()
    private val seen = LinkedHashSet<String>()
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
                prev.conversation.lines.lastOrNull()?.takeIf { it.text == text && !it.outgoing }
                    ?.let { prev.conversation.lines.removeAt(prev.conversation.lines.lastIndex) }
            } else {
                runCatching { manager.cancel(prev.conversation.id) }
                tokens.remove(prev.conversation.token)
                conversations.values.remove(prev.conversation)
            }
        }
        val mapKey = chat.ifEmpty { "unidentified:${UUID.randomUUID()}" }
        val conversation = conversations[mapKey] ?: Conversation(nextId++, chat, title, null).also { conversations[mapKey] = it }
        conversation.replyable = chat.isNotEmpty() && data.optBoolean("replyable", false)
        avatar(data.optString("avatar"))?.let { conversation.avatar = it }
        conversation.lines.add(Line(text, now))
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

    private fun avatar(data: String): Bitmap? = runCatching {
        if (data.length !in 24..64000 || !data.matches(Regex("data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+"))) return null
        val bytes = Base64.decode(data.substringAfter(','), Base64.DEFAULT)
        val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, opts)
        if (opts.outWidth !in 1..256 || opts.outHeight !in 1..256) return null
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
    }.getOrNull()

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
        val icon = c.avatar ?: initials(c.title)
        val person = Person.Builder().setName(c.title).setIcon(IconCompat.createWithBitmap(icon)).build()
        val style = NotificationCompat.MessagingStyle(self).setConversationTitle(c.title)
            .setGroupConversation(c.chat.endsWith("@g.us"))
        c.lines.forEach { line -> style.addMessage(line.text, line.time, if (line.outgoing) self else person) }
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
        runCatching { manager.notify(c.id, builder.build()) }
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
        internal var current = WeakReference<WakNotifications>(null)
            private set
        internal fun validChat(id: String) = id.matches(Regex("[0-9]{1,25}(-[0-9]{1,25})?@(c\\.us|s\\.whatsapp\\.net|lid|g\\.us)"))
    }
}

/** Only an explicit, Android-authenticated notification action reaches this non-exported receiver. */
class WakReplyReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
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
