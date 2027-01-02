package com.wak.app

import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import java.lang.ref.WeakReference

/**
 * Who is calling, on the whole screen and above the lock screen, like in WhatsApp. Android opens it itself when the screen is off or locked;
 * on a phone in use it shows a banner instead, and a touch on the banner opens this.
 * It only shows the call and passes on a touch. Nothing from a chat is here, and answering still goes through the lock of WAk.
 */
class IncomingCallActivity : AppCompatActivity() {
    private val handler = Handler(Looper.getMainLooper())
    private var call = ""
    private lateinit var face: ImageView
    private lateinit var name: TextView
    private lateinit var about: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
        else @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        setContentView(view())
        shown = WeakReference(this)
        show()
    }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); show() }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        if (shown.get() === this) shown = WeakReference(null)
        super.onDestroy()
    }

    private fun show() {
        // The caller gave up before Android opened the window.
        val ring = WakNotifications.ring?.takeIf { it.call == WakNotifications.callOf(intent) } ?: run { close(); return }
        call = ring.call
        face.setImageBitmap(ring.face)
        name.text = ring.title
        about.text = ring.text
        handler.removeCallbacksAndMessages(null)
        handler.postDelayed({ close() }, 90_000L)
    }

    private fun close() { if (!isFinishing) finishAndRemoveTask() }

    private fun decline() {
        val controller = WakNotifications.current.get()
        if (controller == null) Toast.makeText(applicationContext, "WAk nie działa. Otwórz go i spróbuj ponownie.", Toast.LENGTH_LONG).show()
        else controller.callAct(call, "decline") {}
        close()
    }

    private fun answer() {
        val open = {
            val token = WakNotifications.offerAnswer(call)
            startActivity(Intent(this, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra(WakNotifications.EXTRA_ANSWER, token))
            close()
        }
        val guard = getSystemService(KeyguardManager::class.java)
        if (guard?.isKeyguardLocked != true) { open(); return }
        val before = about.text
        about.text = "Odblokuj telefon, żeby odebrać"
        guard.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
            override fun onDismissSucceeded() { open() }
            override fun onDismissError() { open() }
            override fun onDismissCancelled() { about.text = before }
        })
    }

    private fun view(): View {
        val d = resources.displayMetrics.density
        fun dp(n: Int) = (n * d).toInt()
        fun line(size: Float, color: Int) = TextView(this).apply { textSize = size; setTextColor(color); gravity = Gravity.CENTER; maxLines = 2 }
        name = line(30f, getColor(R.color.wak_text))
        about = line(17f, Color.rgb(148, 163, 184))
        face = ImageView(this).apply { scaleType = ImageView.ScaleType.FIT_CENTER; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }
        fun button(title: String, icon: Int, color: Int, run: () -> Unit) = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
            isClickable = true; isFocusable = true; contentDescription = title
            setPadding(dp(16), dp(12), dp(16), dp(12))
            addView(ImageView(context).apply {
                setImageResource(icon); setColorFilter(Color.WHITE); setPadding(dp(20), dp(20), dp(20), dp(20))
                background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(color) }
            }, LinearLayout.LayoutParams(dp(76), dp(76)))
            addView(line(15f, getColor(R.color.wak_text)).apply { text = title; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO },
                LinearLayout.LayoutParams(-2, -2).apply { topMargin = dp(10) })
            setOnClickListener { run() }
        }
        val buttons = LinearLayout(this).apply {
            gravity = Gravity.CENTER
            addView(button("Odrzuć", R.drawable.ic_call_end, Color.rgb(220, 38, 38)) { decline() }, LinearLayout.LayoutParams(0, -2, 1f))
            addView(button("Odbierz", R.drawable.ic_call, Color.rgb(22, 163, 74)) { answer() }, LinearLayout.LayoutParams(0, -2, 1f))
        }
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
            setBackgroundColor(getColor(R.color.wak_bg)); setPadding(dp(24), dp(40), dp(24), dp(48))
            addView(line(15f, getColor(R.color.wak_accent)).apply { text = "WAk" }, LinearLayout.LayoutParams(-1, -2))
            addView(View(context), LinearLayout.LayoutParams(1, 0, 1f))
            addView(face, LinearLayout.LayoutParams(dp(132), dp(132)))
            addView(name, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(22) })
            addView(about, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(8) })
            addView(View(context), LinearLayout.LayoutParams(1, 0, 2f))
            addView(buttons, LinearLayout.LayoutParams(-1, -2))
        }
    }

    companion object {
        private var shown = WeakReference<IncomingCallActivity>(null)
        internal fun isShown(call: String) = shown.get()?.let { it.call == call && !it.isFinishing } == true
        /** The call ended, or was answered or declined somewhere else. */
        internal fun close(call: String) { shown.get()?.takeIf { it.call == call }?.close() }
        internal fun intent(context: Context, call: String) = Intent(context, IncomingCallActivity::class.java)
            .setData(android.net.Uri.fromParts("wak-call", call, null))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
    }
}
