package com.wak.app

import android.os.Bundle
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.dialog.MaterialAlertDialogBuilder

/** The question behind "Wycisz" in a notification, like in WhatsApp. Opens over whatever is on the screen. */
class MuteActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val chat = WakNotifications.chatOf(intent)
        if (chat == null) { finish(); return }
        val title = intent.getStringExtra(WakNotifications.EXTRA_TITLE).orEmpty()
        MaterialAlertDialogBuilder(this)
            .setTitle(if (title.isBlank()) "Wycisz powiadomienia" else "Wycisz: $title")
            .setItems(CHOICES.map { it.first }.toTypedArray()) { _, i ->
                val controller = WakNotifications.current.get()
                if (controller == null) Toast.makeText(applicationContext, "WAk nie działa. Otwórz go i spróbuj ponownie.", Toast.LENGTH_LONG).show()
                else controller.act(chat, title, "mute", CHOICES[i].second) {}
            }
            .setNegativeButton("Anuluj", null)
            .setOnDismissListener { finish() }
            .show()
    }

    companion object {
        /** Seconds; -1 = always. */
        internal val CHOICES = listOf("8 godzin" to 8 * 3600, "1 tydzień" to 7 * 24 * 3600, "Zawsze" to -1)
        internal fun label(seconds: Int) = CHOICES.firstOrNull { it.second == seconds }?.first?.lowercase()
    }
}
