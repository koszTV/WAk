package com.wak.app

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import java.util.Locale
import kotlin.math.atan2
import kotlin.math.hypot

/**
 * How the phone is tilted, for moving wallpapers. The page asks while it draws; the sensor starts with the
 * first question and stops by itself [IDLE_MS] after the last one, so nothing runs when nobody looks.
 */
internal class TiltSensor(context: Context) : SensorEventListener {
    private val manager = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    private val sensor = manager?.let { it.getDefaultSensor(Sensor.TYPE_GRAVITY) ?: it.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) }
    private val handler = Handler(Looper.getMainLooper())
    private val watch = Runnable { rest() }
    private var allowed = true
    @Volatile private var asked = 0L
    @Volatile private var answer = ""
    @Volatile var running = false
        private set

    /** "left-right,front-back" in degrees like the page's own deviceorientation event, or an empty text. */
    fun read(): String {
        asked = SystemClock.elapsedRealtime()
        if (!running && sensor != null) handler.post(::start)
        return answer
    }

    private fun start() {
        if (running || !allowed || sensor == null) return
        running = manager?.registerListener(this, sensor, SensorManager.SENSOR_DELAY_GAME) == true
        if (running) handler.postDelayed(watch, IDLE_MS)
    }

    private fun rest() {
        if (!running) return
        val quiet = SystemClock.elapsedRealtime() - asked
        if (quiet < IDLE_MS) handler.postDelayed(watch, IDLE_MS - quiet) else stop()
    }

    private fun stop() {
        handler.removeCallbacks(watch)
        if (running) manager?.unregisterListener(this)
        running = false
        answer = ""
    }

    /** Off together with the screen of the app. Main thread only. */
    fun visible(yes: Boolean) { allowed = yes; if (!yes) stop() }

    override fun onSensorChanged(event: SensorEvent) {
        val (left, front) = angles(event.values[0], event.values[1], event.values[2])
        answer = String.format(Locale.US, "%.1f,%.1f", left, front)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

    companion object {
        const val IDLE_MS = 3000L

        /** From the direction of gravity. No compass, so nothing says where the phone points. */
        fun angles(x: Float, y: Float, z: Float): Pair<Double, Double> =
            -Math.toDegrees(atan2(x.toDouble(), hypot(y.toDouble(), z.toDouble()))) to Math.toDegrees(atan2(y.toDouble(), z.toDouble()))
    }
}
