package com.wak.app

import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build

/** The loudspeaker of a running call. Android itself says what is on, so the button never lies; after the call everything goes back. */
@Suppress("DEPRECATION")
internal class CallSpeaker(context: Context, private val inCall: () -> Boolean) {
    private val audio = context.getSystemService(AudioManager::class.java)
    private var mine = false
    private var before: AudioDeviceInfo? = null

    /** "on", "off", or empty when there is no call or no loudspeaker to choose. */
    @Synchronized fun state(): String = runCatching {
        val a = audio
        when {
            a == null || !inCall() -> ""
            Build.VERSION.SDK_INT >= 31 -> if (loudspeaker(a) == null) "" else if (isOn(a)) "on" else "off"
            else -> if (isOn(a)) "on" else "off"
        }
    }.getOrDefault("")

    @Synchronized fun set(on: Boolean): Boolean = runCatching {
        val a = audio
        if (a == null || !inCall()) return false
        if (Build.VERSION.SDK_INT >= 31) {
            if (on) {
                val target = loudspeaker(a) ?: return false
                if (!isOn(a)) before = a.communicationDevice
                a.setCommunicationDevice(target).also { if (it) mine = true }
            } else { quiet(a); true }
        } else {
            a.isSpeakerphoneOn = on
            mine = on
            true
        }
    }.getOrDefault(false)

    /** Only what this button changed. */
    @Synchronized fun release() {
        if (!mine) return
        mine = false
        val a = audio ?: return
        runCatching {
            if (Build.VERSION.SDK_INT >= 31) a.clearCommunicationDevice()
            else a.isSpeakerphoneOn = false
        }
        before = null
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
