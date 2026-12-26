package com.wak.app

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import androidx.core.app.NotificationCompat

/** Explicit opt-in for continuing the linked messaging session after the UI closes. */
class KeepAliveService : Service() {
    private val handler = Handler(Looper.getMainLooper())
    private var worker: BackgroundMessagingSession? = null
    private var foreground = false
    private var handoffAt = 0L
    private val retry = RetryPlan()
    private var retryPending = false
    private var wakeLock: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        instance = this
        createChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            setBackgroundEnabled(this, false)
            shutDown()
            stopSelf()
            return START_NOT_STICKY
        }
        // Foreground service starts from the visible Activity. A sticky restart
        // is useful only when the user explicitly enabled closed-window delivery.
        if (ownership.uiOwner == null && !backgroundEnabled(this)) {
            stopSelf()
            return START_NOT_STICKY
        }
        val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING
            else ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
        // Only during a call in call mode, and only started from the visible window.
        val withMic = callActive && ownership.uiOwner != null && Build.VERSION.SDK_INT >= 30 &&
            checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED
        val n = notification(if (callActive && ownership.uiOwner != null) "Trwa rozmowa, mikrofon jest włączony" else if (ownership.uiOwner != null) "Połączenie obsługuje otwarte okno WAk" else "Łączenie po zamknięciu okna…")
        try {
            if (withMic) try {
                startForeground(NOTIF_ID, n, type or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
            } catch (_: Exception) { startForeground(NOTIF_ID, n, type) }
            else if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ID, n, type)
            else startForeground(NOTIF_ID, n)
            foreground = true
        } catch (_: Exception) {
            // Android refuses a background start unless battery saving is off for WAk.
            if (backgroundEnabled(this)) reportStopped(this)
            shutDown()
            stopSelf()
            return START_NOT_STICKY
        }
        scheduleCheck(this)
        reconcile()
        return if (backgroundEnabled(this)) START_STICKY else START_NOT_STICKY
    }

    /** The processor may sleep unless the user asked for reliable delivery and no window is visible. */
    private fun syncWakeLock() {
        val needed = foreground && backgroundEnabled(this) && !(ownership.uiOwner != null && uiVisible)
        if (needed == (wakeLock != null)) return
        if (needed) {
            wakeLock = runCatching {
                getSystemService(PowerManager::class.java)?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "WAk:messages")
                    ?.apply { setReferenceCounted(false); acquire() }
            }.getOrNull()
        } else {
            runCatching { wakeLock?.release() }
            wakeLock = null
        }
    }

    private fun retryLater() {
        if (!ownership.canRunWorker(backgroundEnabled(this))) return
        val delay = retry.next()
        retryPending = true
        updateStatus("Połączenie przerwane, ponowię za " + (if (delay < 60_000L) "${delay / 1000} s" else "${delay / 60_000} min"))
        handler.postDelayed({ retryPending = false; reconcile() }, delay)
    }

    private fun reconcile() {
        syncWakeLock()
        if (!foreground) return
        if (ownership.uiOwner != null) {
            worker?.close(); worker = null
            handler.removeCallbacksAndMessages(null)
            retryPending = false
            retry.reset()
            updateStatus(if (callActive) "Trwa rozmowa, mikrofon jest włączony" else "Połączenie obsługuje otwarte okno WAk")
            return
        }
        if (!ownership.canRunWorker(backgroundEnabled(this))) {
            shutDown()
            stopSelf()
            return
        }
        if (worker != null || retryPending) return
        updateStatus("Łączenie po zamknięciu okna…")
        lateinit var session: BackgroundMessagingSession
        session = BackgroundMessagingSession(this, handoffAt, { text ->
            if (worker === session) updateStatus(text)
        }, {
            if (worker === session) retry.reset()
        }, {
            // Page process gone or not answering. Ignore a late callback from a replaced page.
            if (worker === session) {
                worker?.close()
                worker = null
                BackgroundJournal.add(this, "strona w tle padła, uruchamiam ponownie")
                retryLater()
            }
        })
        worker = session
        if (!session.start()) {
            session.close()
            worker = null
            retryLater()
        }
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        super.onTaskRemoved(rootIntent)
        // The Activity destroys its own WebView before handing off. Never have
        // two concurrent WhatsApp WebView sessions intentionally running.
        if (!backgroundEnabled(this)) stopSelf()
        else if (ownership.uiOwner == null) reconcile()
    }

    private fun updateStatus(text: String) {
        if (!foreground) return
        runCatching { getSystemService(NotificationManager::class.java)?.notify(NOTIF_ID, notification(text)) }
    }

    private fun notification(text: String): Notification {
        val open = PendingIntent.getActivity(this, 0,
            Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 1, Intent(this, KeepAliveService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_wak_fab)
            .setContentTitle("WAk · powiadomienia")
            .setContentText(text)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setContentIntent(open)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Zatrzymaj", stop)
            .build()
    }

    private fun createChannel() {
        val channel = NotificationChannel(CHANNEL_ID, "Połączenie WAk w tle", NotificationManager.IMPORTANCE_LOW).apply {
            setShowBadge(false)
            setSound(null, null)
        }
        getSystemService(NotificationManager::class.java)?.createNotificationChannel(channel)
    }

    private fun shutDown() {
        foreground = false
        retryPending = false
        syncWakeLock()
        handler.removeCallbacksAndMessages(null)
        worker?.close()
        worker = null
        stopForeground(STOP_FOREGROUND_REMOVE)
    }

    override fun onDestroy() {
        shutDown()
        if (instance === this) instance = null
        if (backgroundEnabled(this)) BackgroundJournal.add(this, "usługa zatrzymana przez Androida")
        super.onDestroy()
    }

    companion object {
        private const val CHANNEL_ID = "wak_keep_alive_v2"
        private const val NOTIF_ID = 1001
        private const val ACTION_STOP = "com.wak.app.STOP_BACKGROUND_MESSAGES"
        private const val PREFS = "wak_background_delivery"
        private const val ENABLED = "after_window_close"
        // All Activity and Service callbacks run on the main looper. Store a token,
        // never the Activity, and close the worker before a new UI WebView exists.
        private val ownership = BackgroundOwnership()
        private var instance: KeepAliveService? = null

        internal fun backgroundEnabled(context: Context): Boolean =
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(ENABLED, false)

        internal fun setBackgroundEnabled(context: Context, enabled: Boolean) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(ENABLED, enabled).apply()
            scheduleCheck(context)
            instance?.reconcile()
        }

        internal const val ACTION_CHECK = "com.wak.app.CHECK_BACKGROUND_MESSAGES"
        private const val CHECK_MS = 15 * 60_000L
        private const val STOPPED_ID = 1003
        private var uiVisible = false

        /** The window came to the screen or left it; the page itself keeps running either way. */
        internal fun setUiVisible(visible: Boolean) {
            uiVisible = visible
            instance?.syncWakeLock()
        }

        /** For the settings panel and the emulator test. */
        internal fun describeState(): String = instance.let { service ->
            if (service == null || !service.foreground) "zatrzymana"
            else (if (service.worker != null) "strona w tle" else if (ownership.uiOwner != null) "okno WAka" else "oczekiwanie") +
                (if (service.wakeLock != null) ", telefon czuwa" else "")
        }

        internal fun workerBeat(): Long = instance?.worker?.lastBeat ?: 0L

        /** Inexact and repeated by hand, so it also fires while the phone rests. */
        private fun scheduleCheck(context: Context) {
            val intent = PendingIntent.getBroadcast(context, 3, Intent(context, WakStartReceiver::class.java).setAction(ACTION_CHECK),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val alarms = context.getSystemService(AlarmManager::class.java) ?: return
            runCatching {
                if (backgroundEnabled(context)) alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP,
                    SystemClock.elapsedRealtime() + CHECK_MS, intent)
                else alarms.cancel(intent)
            }
        }

        internal fun wake(context: Context, why: String?) {
            if (!backgroundEnabled(context)) return
            val service = instance
            if (service != null && service.foreground) {
                scheduleCheck(context)
                service.reconcile()
                return
            }
            BackgroundJournal.add(context, "wznawiam nasłuch" + (why?.let { ", $it" } ?: " po zatrzymaniu"))
            scheduleCheck(context)
            try { context.startForegroundService(Intent(context, KeepAliveService::class.java)) }
            catch (_: Exception) { reportStopped(context) }
        }

        /** Say it instead of silently losing messages. */
        private fun reportStopped(context: Context) {
            BackgroundJournal.add(context, "Android nie pozwolił wznowić nasłuchu")
            runCatching {
                val open = PendingIntent.getActivity(context, 4, Intent(context, MainActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                context.getSystemService(NotificationManager::class.java)?.notify(STOPPED_ID, NotificationCompat.Builder(context, CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_wak_fab).setContentTitle("WAk nie odbiera wiadomości")
                    .setContentText("Android zatrzymał nasłuch. Dotknij, aby wznowić.")
                    .setContentIntent(open).setAutoCancel(true).build())
            }
        }

        private var callActive = false

        /** Keeps Android from muting the microphone when the user switches apps during a call. */
        internal fun setCall(context: Context, active: Boolean) {
            if (callActive == active) return
            callActive = active
            // Outside a call the service simply returns to its usual type.
            runCatching { context.startForegroundService(Intent(context, KeepAliveService::class.java)) }
        }

        internal fun attachUi(token: String) {
            ownership.attach(token)
            runCatching { instance?.getSystemService(NotificationManager::class.java)?.cancel(STOPPED_ID) }
            instance?.reconcile()
        }

        internal fun detachUi(token: String, finishing: Boolean) {
            if (!ownership.detach(token)) return
            val service = instance ?: return
            service.handoffAt = System.currentTimeMillis()
            if (finishing) service.reconcile()
            else {
                // Activity.recreate() and system recreation should not churn
                // the linked session before the replacement Activity attaches.
                service.handler.postDelayed({ if (ownership.uiOwner == null) service.reconcile() }, 1500L)
            }
        }
    }
}
