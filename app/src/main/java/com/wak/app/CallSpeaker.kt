package com.wak.app

import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit

/** The loudspeaker of a running call. Android itself says what is on, so the button never lies; after the call everything goes back.
 *  Android answers questions about the output only after it has finished a switch, up to 1.6 s later. The page waits for its bridge,
 *  so the switching and the first question after it happen on a thread of their own, one after another. */
@Suppress("DEPRECATION")
internal class CallSpeaker(context: Context, private val inCall: () -> Boolean) {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val worker = ThreadPoolExecutor(1, 1, 10, TimeUnit.SECONDS, LinkedBlockingQueue()).apply { allowCoreThreadTimeOut(true) }
    // only on the worker
    private var mine = false
    private var before: AudioDeviceInfo? = null
    // what was asked for last, until Android has done it
    private var pending: Boolean? = null
    private var turn = 0

    /** "on", "off", or empty when there is no call or no loudspeaker to choose. Does not wait for a switch in progress. */
    fun state(): String = runCatching {
        val a = audio
        if (a == null || !inCall()) return ""
        synchronized(this) { pending }?.let { return if (it) "on" else "off" }
        if (Build.VERSION.SDK_INT >= 31 && loudspeaker(a) == null) "" else if (isOn(a)) "on" else "off"
    }.getOrDefault("")

    /** False when there is nothing to switch. The switch itself follows in a moment; state() tells how it ended. */
    fun set(on: Boolean): Boolean = runCatching {
        val a = audio
        if (a == null || !inCall()) return false
        if (on && Build.VERSION.SDK_INT >= 31 && loudspeaker(a) == null) return false
        val mineTurn = synchronized(this) { pending = on; ++turn }
        worker.execute {
            runCatching { if (inCall()) switch(a, on); isOn(a) }
            synchronized(this) { if (turn == mineTurn) pending = null }
        }
        true
    }.getOrDefault(false)

    private fun switch(a: AudioManager, on: Boolean) {
        if (Build.VERSION.SDK_INT >= 31) {
            if (on) {
                val target = loudspeaker(a) ?: return
                if (!isOn(a)) before = a.communicationDevice
                if (a.setCommunicationDevice(target)) mine = true
            } else quiet(a)
        } else {
            a.isSpeakerphoneOn = on
            mine = on
        }
    }

    /** Only what this button changed. */
    fun release() {
        synchronized(this) { turn++; pending = null }
        worker.execute {
            if (!mine) return@execute
            mine = false
            val a = audio ?: return@execute
            runCatching {
                if (Build.VERSION.SDK_INT >= 31) a.clearCommunicationDevice()
                else a.isSpeakerphoneOn = false
            }
            before = null
        }
    }

    @androidx.annotation.RequiresApi(31)
    private fun loudspeaker(a: AudioManager) = a.availableCommunicationDevices.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }

    private fun isOn(a: AudioManager): Boolean = if (Build.VERSION.SDK_INT >= 31) a.communicationDevice?.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER
        else a.isSpeakerphoneOn

    /** Back to the headset used before, or to the earpiece. */
    @androidx.annotation.RequiresApi(31)
    private fun quiet(a: AudioManager) {
        val there = a.availableCommunicationDevices
        val old = before?.let { b -> there.firstOrNull { it.id == b.id && it.type != AudioDeviceInfo.TYPE_BUILTIN_SPEAKER } }
        a.clearCommunicationDevice()
        mine = false
        val next = old ?: if (isOn(a)) there.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE } else null
        if (next != null && a.setCommunicationDevice(next)) mine = true
        before = null
    }
}
