package com.wak.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

data class UserScript(
    val id: String,
    var name: String,
    var enabled: Boolean,
    var code: String,
    val builtIn: Boolean = false
)

data class RemotePlugin(
    val file: String,
    val name: String,
    val description: String = "",
    val defaultEnabled: Boolean = false
)

class ScriptStore(private val context: Context) {

    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun loadAll(): MutableList<UserScript> {
        val raw = prefs.getString(KEY_SCRIPTS, null)
        if (raw.isNullOrBlank()) {
            val defaults = mutableListOf<UserScript>()
            saveAll(defaults)
            return defaults
        }

        val list = mutableListOf<UserScript>()
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                list.add(
                    UserScript(
                        id = obj.optString("id", UUID.randomUUID().toString()),
                        name = obj.optString("name", "Skrypt"),
                        enabled = obj.optBoolean("enabled", true),
                        code = obj.optString("code", ""),
                        builtIn = obj.optBoolean("builtIn", false)
                    )
                )
            }
        } catch (_: Exception) {
            return mutableListOf()
        }
        return list
    }

    fun saveAll(scripts: List<UserScript>) {
        val arr = JSONArray()
        for (s in scripts) {
            val obj = JSONObject()
            obj.put("id", s.id)
            obj.put("name", s.name)
            obj.put("enabled", s.enabled)
            obj.put("code", s.code)
            obj.put("builtIn", s.builtIn)
            arr.put(obj)
        }
        prefs.edit().putString(KEY_SCRIPTS, arr.toString()).apply()
    }

    fun addScript(name: String, code: String, enabled: Boolean = true): UserScript {
        val list = loadAll()
        val item = UserScript(
            id = UUID.randomUUID().toString(),
            name = name.ifBlank { "Nowy skrypt" },
            enabled = enabled,
            code = code,
            builtIn = false
        )
        list.add(item)
        saveAll(list)
        return item
    }

    fun updateScript(updated: UserScript) {
        val list = loadAll()
        val idx = list.indexOfFirst { it.id == updated.id }
        if (idx >= 0) {
            list[idx] = updated
            saveAll(list)
        }
    }

    fun deleteScript(id: String) {
        val list = loadAll().filterNot { it.id == id }
        saveAll(list)
    }

    fun exportPackJson(): String {
        val root = JSONObject()
        root.put("app", "WAk")
        root.put("version", 1)
        val arr = JSONArray()
        for (s in loadAll()) {
            val obj = JSONObject()
            obj.put("name", s.name)
            obj.put("enabled", s.enabled)
            obj.put("code", s.code)
            arr.put(obj)
        }
        root.put("scripts", arr)
        return root.toString()
    }

    fun importPackJson(raw: String): Int {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return 0

        val incomingArr = if (trimmed.startsWith("[")) {
            JSONArray(trimmed)
        } else {
            val root = JSONObject(trimmed)
            root.getJSONArray("scripts")
        }

        val current = loadAll()
        var importedCount = 0

        for (i in 0 until incomingArr.length()) {
            val obj = incomingArr.optJSONObject(i) ?: continue
            val name = obj.optString("name", "").trim().ifBlank { "Importowany skrypt" }
            val code = obj.optString("code", "")
            val enabled = obj.optBoolean("enabled", true)
            if (code.isBlank()) continue

            val existingIdx = current.indexOfFirst { it.name.equals(name, ignoreCase = true) }
            if (existingIdx >= 0) {
                current[existingIdx].code = code
                current[existingIdx].enabled = enabled
            } else {
                current.add(
                    UserScript(
                        id = UUID.randomUUID().toString(),
                        name = name,
                        enabled = enabled,
                        code = code,
                        builtIn = false
                    )
                )
            }
            importedCount++
        }

        if (importedCount > 0) {
            saveAll(current)
        }
        return importedCount
    }

    // ==================== OPCJONALNE DODATKI Z GITHUBA ====================

    fun saveRemotePluginsCatalog(plugins: List<RemotePlugin>) {
        val arr = JSONArray()
        for (p in plugins) {
            val obj = JSONObject()
            obj.put("file", p.file)
            obj.put("name", p.name)
            obj.put("description", p.description)
            obj.put("defaultEnabled", p.defaultEnabled)
            arr.put(obj)
        }
        prefs.edit().putString(KEY_REMOTE_CATALOG, arr.toString()).apply()
    }

    fun loadRemotePluginsCatalog(): List<RemotePlugin> {
        val raw = prefs.getString(KEY_REMOTE_CATALOG, null) ?: return emptyList()
        val result = mutableListOf<RemotePlugin>()
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val file = obj.optString("file", "").trim()
                if (file.isEmpty()) continue
                result.add(
                    RemotePlugin(
                        file = file,
                        name = obj.optString("name", file),
                        description = obj.optString("description", ""),
                        defaultEnabled = obj.optBoolean("defaultEnabled", false)
                    )
                )
            }
        } catch (_: Exception) {
            return emptyList()
        }
        return result
    }

    fun isRemotePluginEnabled(plugin: RemotePlugin): Boolean {
        val overrides = loadRemoteOverrides()
        return if (overrides.has(plugin.file)) {
            overrides.optBoolean(plugin.file, plugin.defaultEnabled)
        } else {
            plugin.defaultEnabled
        }
    }

    fun setRemotePluginEnabled(file: String, enabled: Boolean) {
        val overrides = loadRemoteOverrides()
        overrides.put(file, enabled)
        prefs.edit().putString(KEY_REMOTE_PREFS, overrides.toString()).apply()
    }

    private fun loadRemoteOverrides(): JSONObject {
        val raw = prefs.getString(KEY_REMOTE_PREFS, null) ?: return JSONObject()
        return try {
            JSONObject(raw)
        } catch (_: Exception) {
            JSONObject()
        }
    }

    fun isMobileViewEnabled(): Boolean {
        return prefs.getBoolean(KEY_MOBILE_VIEW, true)
    }

    fun setMobileViewEnabled(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_MOBILE_VIEW, enabled).apply()
    }

    fun readAssetScript(fileName: String): String {
        return try {
            context.assets.open(fileName).bufferedReader().use { it.readText() }
        } catch (_: Exception) {
            ""
        }
    }

    fun isSafeMode() = prefs.getBoolean("wak_safe_mode", false)
    fun setSafeMode(enabled: Boolean) {
        prefs.edit().putBoolean("wak_safe_mode", enabled).apply()
    }

    /** Informed opt-in: calls available in the normal WAk, with add-ons. */
    fun callsEnabled() = prefs.getBoolean("wak_calls_enabled", false)
    fun setCallsEnabled(enabled: Boolean) {
        prefs.edit().putBoolean("wak_calls_enabled", enabled).apply()
    }

    /** Off brings back the file window for pictures and films. */
    fun galleryPicker() = prefs.getBoolean("wak_gallery_picker", true)
    fun setGalleryPicker(on: Boolean) {
        prefs.edit().putBoolean("wak_gallery_picker", on).apply()
    }

    /** Off brings back the plain notification about a call. */
    fun callScreen() = prefs.getBoolean("wak_call_screen", true)
    fun setCallScreen(on: Boolean) {
        prefs.edit().putBoolean("wak_call_screen", on).apply()
    }

    fun hideShortcutIcons() = prefs.getBoolean("wak_hide_shortcuts", false)
    fun setHideShortcutIcons(hidden: Boolean) {
        prefs.edit().putBoolean("wak_hide_shortcuts", hidden).apply()
    }

    fun saveHubPosition(x: Float, y: Float) {
        prefs.edit().putFloat("hub_x", x).putFloat("hub_y", y).apply()
    }

    fun hubPosition(): Pair<Float, Float>? = if (prefs.contains("hub_x") && prefs.contains("hub_y")) {
        prefs.getFloat("hub_x", 0f) to prefs.getFloat("hub_y", 0f)
    } else null

    companion object {
        private const val PREFS_NAME = "wak_scripts_prefs"
        private const val KEY_SCRIPTS = "scripts_json_v1"
        private const val KEY_MOBILE_VIEW = "mobile_view_enabled"
        private const val KEY_REMOTE_CATALOG = "remote_plugins_catalog_v1"
        private const val KEY_REMOTE_PREFS = "remote_plugins_prefs_v1"
    }
}
