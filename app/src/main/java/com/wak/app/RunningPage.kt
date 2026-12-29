package com.wak.app

/**
 * What the open page was really loaded with. The Hub compares it with the choices made since, so
 * "Zastosuj zmiany" stays until the page truly loads again, also when a reload was refused with
 * "Pozostań na tej stronie" or the Hub was closed and opened in the meantime.
 */
internal data class RunningPage(
    val pack: String,
    val addons: Set<String>,
    val safe: Boolean,
    val hideShortcuts: Boolean,
    val own: Set<String>
) {
    companion object {
        /** The page as it would be loaded now. */
        fun of(pack: PluginPack, store: ScriptStore) = RunningPage(
            pack.fingerprint,
            pack.entries.filter { it.optional && store.isRemotePluginEnabled(it.asRemotePlugin()) }.map { it.file }.toSet(),
            store.isSafeMode(),
            store.hideShortcutIcons(),
            if (store.isSafeMode()) emptySet() else store.loadAll().filter { it.enabled && it.code.isNotBlank() }.map { it.name + "\n" + it.code }.toSet()
        )
    }
}
