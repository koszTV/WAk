package com.wak.app

import org.junit.Assert.*
import org.junit.Test
import java.io.ByteArrayInputStream

class PluginPackTest {
    @Test fun gitBlobHashMatchesGitKnownVector() {
        assertEquals("ce013625030ba8dba906f756967f9e9ca394464a",
            PluginPackRepository.gitBlobSha("hello\n".toByteArray()))
        assertNotEquals(PluginPackRepository.gitBlobSha("hello\n".toByteArray()),
            PluginPackRepository.gitBlobSha("hello!".toByteArray()))
    }

    @Test fun boundedReadRejectsOversize() {
        assertArrayEquals(byteArrayOf(1, 2), PluginPackRepository.readBounded(ByteArrayInputStream(byteArrayOf(1,2)), 2))
        assertThrows(IllegalArgumentException::class.java) {
            PluginPackRepository.readBounded(ByteArrayInputStream(byteArrayOf(1,2,3)), 2)
        }
    }

    @Test fun packSavedForAnotherApkIsIgnored() {
        assertTrue(PluginPackRepository.savedForApk(11L, 11L))
        assertFalse(PluginPackRepository.savedForApk(0L, 11L)) // saved before 1.1.9, from main
        assertFalse(PluginPackRepository.savedForApk(11L, 12L))
    }

    @Test fun packFingerprintDependsOnCatalogAndCodeNotRevision() {
        fun pack(revision: String?, content: String, catalog: String) = PluginPack(
            revision, catalog.toByteArray(), listOf(PackPlugin("a.js","A","",true,false,content.toByteArray()))
        )
        val base = pack(null,"abc","catalog").fingerprint
        assertEquals(base, pack("a".repeat(40),"abc","catalog").fingerprint)
        assertNotEquals(base, pack(null,"abcd","catalog").fingerprint)
        assertNotEquals(base, pack(null,"abc","another catalog").fingerprint)
    }
}
