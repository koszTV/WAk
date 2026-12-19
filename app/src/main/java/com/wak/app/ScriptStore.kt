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

    companion object {
        private const val PREFS_NAME = "wak_scripts_prefs"
        private const val KEY_SCRIPTS = "scripts_json_v1"
        private const val KEY_MOBILE_VIEW = "mobile_view_enabled"
    }
}
