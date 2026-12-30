package com.wak.app

import org.junit.Assert.*
import org.junit.Test

class CallAnswerTest {
    @Test fun onlyTheNotificationCanAnswerAndOnlyOnce() {
        val token = WakNotifications.offerAnswer("CALL01", 1000L)
        assertNull(WakNotifications.takeAnswer(null, 1100L))
        assertNull(WakNotifications.takeAnswer("CALL01", 1100L)) // the identifier of the call is not the secret
        assertEquals("CALL01", WakNotifications.takeAnswer(token, 1200L))
        assertNull(WakNotifications.takeAnswer(token, 1300L))
    }
    @Test fun anOldOrReplacedNotificationDoesNotAnswer() {
        val first = WakNotifications.offerAnswer("CALL01", 1000L)
        val second = WakNotifications.offerAnswer("CALL02", 2000L)
        assertNull(WakNotifications.takeAnswer(first, 2100L))
        assertNull(WakNotifications.takeAnswer(second, 200_000L))
    }
    @Test fun identifiersOfCalls() {
        assertTrue(WakNotifications.validCall("3EB0A1B2C3D4"))
        for (bad in listOf("", "abc", "a b c d", "\"');alert(1)", "x".repeat(101))) assertFalse(bad, WakNotifications.validCall(bad))
    }
}
