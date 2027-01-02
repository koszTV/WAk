package com.wak.app

import org.junit.Assert.assertEquals
import org.junit.Test

class TiltSensorTest {
    private fun check(x: Float, y: Float, z: Float, left: Double, front: Double) {
        val got = TiltSensor.angles(x, y, z)
        assertEquals(left, got.first, 0.5); assertEquals(front, got.second, 0.5)
    }

    /** The same signs as deviceorientation: right edge down is plus, top edge up is plus. */
    @Test fun signsLikeOnThePage() {
        check(0f, 0f, 9.81f, 0.0, 0.0)
        check(0f, 9.81f, 0f, 0.0, 90.0)
        check(-6.94f, 0f, 6.94f, 45.0, 0.0)
        check(6.94f, 0f, 6.94f, -45.0, 0.0)
        check(0f, 6.94f, 6.94f, 0.0, 45.0)
    }
}
