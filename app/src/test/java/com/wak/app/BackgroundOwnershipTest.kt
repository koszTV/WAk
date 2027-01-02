package com.wak.app

import org.junit.Assert.*
import org.junit.Test

class BackgroundOwnershipTest {
    @Test fun workerRequiresExplicitOptInAndNoUi() {
        val owner = BackgroundOwnership()
        assertFalse(owner.canRunWorker(false))
        assertTrue(owner.canRunWorker(true))
        owner.attach("visible")
        assertFalse(owner.canRunWorker(true))
        assertTrue(owner.detach("visible"))
        assertTrue(owner.canRunWorker(true))
        assertFalse(owner.canRunWorker(false))
    }

    @Test fun replacementActivityKeepsOwnershipWhenOldActivityIsDestroyed() {
        val owner = BackgroundOwnership()
        owner.attach("old")
        owner.attach("new")
        assertFalse(owner.detach("old"))
        assertFalse(owner.canRunWorker(true))
        assertTrue(owner.detach("new"))
        assertTrue(owner.canRunWorker(true))
    }
}
