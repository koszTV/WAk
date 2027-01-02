package com.wak.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MediaPickTest {
    private fun kind(vararg accept: String) = MediaPick.kind(arrayOf(*accept))

    @Test fun picturesAndFilmsOpenTheGallery() {
        assertEquals(MediaPick.Kind.BOTH, kind("image/*", "video/mp4", "video/3gpp", "video/quicktime"))
        assertEquals(MediaPick.Kind.BOTH, kind("image/*,video/mp4,video/3gpp,video/quicktime"))
        assertEquals(MediaPick.Kind.IMAGES, kind("image/gif", " IMAGE/PNG ", ".jpg"))
        assertEquals(MediaPick.Kind.FILMS, kind("video/*", ".MP4"))
    }

    @Test fun everythingElseOpensFiles() {
        assertNull(MediaPick.kind(null)); assertNull(kind()); assertNull(kind("")); assertNull(kind("*")); assertNull(kind("*/*"))
        assertNull(kind(".json", "application/json")); assertNull(kind("image/*", "application/pdf")); assertNull(kind("audio/*"))
    }
}
