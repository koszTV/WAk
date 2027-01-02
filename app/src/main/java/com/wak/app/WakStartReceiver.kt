package com.wak.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Resumes listening after a phone restart, an app update or when Android stopped the service. Opt-in only. */
class WakStartReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val why = when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED -> "telefon uruchomiony"
            Intent.ACTION_MY_PACKAGE_REPLACED -> "aktualizacja WAka"
            KeepAliveService.ACTION_CHECK -> null
            else -> return
        }
        KeepAliveService.wake(context.applicationContext, why)
    }
}
