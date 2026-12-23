package com.wak.app

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.text.InputType
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.switchmaterial.SwitchMaterial

class ScriptsManagerDialog(
    private val context: Context,
    private val store: ScriptStore,
    private val onReloadRequested: () -> Unit,
    private val onSyncRemotePlugins: (((Boolean) -> Unit) -> Unit)? = null
) {

    fun show() {
        val content = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(14), dp(18), dp(10))
        }

        // 1. Przełącznik wbudowanego widoku mobilnego
        val mobileRow = makeCardRow().apply {
            val labelCol = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }
            labelCol.addView(TextView(context).apply {
                text = "WA Mobile View (wbudowany)"
                setTextColor(Color.parseColor("#F8FAFC"))
                textSize = 14f
                setTypeface(null, Typeface.BOLD)
            })
            labelCol.addView(TextView(context).apply {
                text = "Dopasowuje WhatsApp Web do pionowego ekranu"
                setTextColor(Color.parseColor("#94A3B8"))
                textSize = 11.5f
            })
            val sw = SwitchMaterial(context).apply {
                isChecked = store.isMobileViewEnabled()
                setOnCheckedChangeListener { _, checked ->
                    store.setMobileViewEnabled(checked)
                }
            }
            addView(labelCol)
            addView(sw)
        }
        content.addView(mobileRow)

        var dialogRef: androidx.appcompat.app.AlertDialog? = null

        // 2. Opcjonalne dodatki pobierane z GitHuba (List.json -> "optional": true)
        val remoteHeaderRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(4), dp(8), dp(4), dp(6))
        }
        remoteHeaderRow.addView(TextView(context).apply {
            text = "DODATKI WAK (OPCJONALNE)"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 11f
            setTypeface(null, Typeface.BOLD)
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        })
        val syncStatusText = TextView(context).apply {
            text = ""
            setTextColor(Color.parseColor("#64748B"))
            textSize = 10.5f
        }
        remoteHeaderRow.addView(syncStatusText)
        content.addView(remoteHeaderRow)

        val remoteListContainer = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
        }
        content.addView(remoteListContainer)

        fun refreshRemoteList() {
            remoteListContainer.removeAllViews()
            val plugins = store.loadRemotePluginsCatalog()
            if (plugins.isEmpty()) {
                remoteListContainer.addView(TextView(context).apply {
                    text = "Brak opcjonalnych dodatków na liście (lub trwa pobieranie z GitHuba)."
                    setTextColor(Color.parseColor("#94A3B8"))
                    textSize = 12f
                    setPadding(dp(6), dp(6), dp(6), dp(10))
                })
                return
            }

            for (plugin in plugins) {
                val row = makeCardRow()
                val left = LinearLayout(context).apply {
                    orientation = LinearLayout.VERTICAL
                    layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                        rightMargin = dp(8)
                    }
                }
                left.addView(TextView(context).apply {
                    text = plugin.name
                    setTextColor(Color.parseColor("#F8FAFC"))
                    textSize = 14f
                    setTypeface(null, Typeface.BOLD)
                })
                if (plugin.description.isNotBlank()) {
                    left.addView(TextView(context).apply {
                        text = plugin.description
                        setTextColor(Color.parseColor("#94A3B8"))
                        textSize = 11.5f
                    })
                }
                val sw = SwitchMaterial(context).apply {
                    isChecked = store.isRemotePluginEnabled(plugin)
                    setOnCheckedChangeListener { _, checked ->
                        store.setRemotePluginEnabled(plugin.file, checked)
                    }
                }
                row.addView(left)
                row.addView(sw)
                remoteListContainer.addView(row)
            }
        }

        // 3. Własne skrypty użytkownika
        val header = TextView(context).apply {
            text = "TWOJE WŁASNE SKRYPTY JS"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 11f
            setTypeface(null, Typeface.BOLD)
            setPadding(dp(4), dp(10), dp(4), dp(6))
        }
        content.addView(header)

        val listContainer = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
        }

        fun refreshList() {
            listContainer.removeAllViews()
            val scripts = store.loadAll()
            if (scripts.isEmpty()) {
                listContainer.addView(TextView(context).apply {
                    text = "Brak własnych skryptów.\nKliknij „+ Dodaj skrypt” albo „Importuj paczkę”, żeby wgrać zestaw od znajomego."
                    setTextColor(Color.parseColor("#94A3B8"))
                    textSize = 12.5f
                    setPadding(dp(6), dp(8), dp(6), dp(12))
                })
                return
            }

            for (script in scripts) {
                val row = makeCardRow()

                val left = LinearLayout(context).apply {
                    orientation = LinearLayout.VERTICAL
                    layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
                }
                left.addView(TextView(context).apply {
                    text = script.name
                    setTextColor(Color.parseColor("#F8FAFC"))
                    textSize = 14f
                    setTypeface(null, Typeface.BOLD)
                })
                left.addView(TextView(context).apply {
                    text = "${script.code.length} znaków"
                    setTextColor(Color.parseColor("#94A3B8"))
                    textSize = 11f
                })

                val sw = SwitchMaterial(context).apply {
                    isChecked = script.enabled
                    setOnCheckedChangeListener { _, checked ->
                        script.enabled = checked
                        store.updateScript(script)
                    }
                }

                val editBtn = Button(context).apply {
                    text = "Edytuj"
                    textSize = 11.5f
                    setPadding(dp(10), 0, dp(10), 0)
                    setOnClickListener {
                        dialogRef?.dismiss()
                        showEditor(script) {
                            show()
                        }
                    }
                }

                row.addView(left)
                row.addView(sw)
                row.addView(editBtn)
                listContainer.addView(row)
            }
        }

        // Pasek udostępniania paczek skryptów znajomym
        val shareRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply {
                topMargin = dp(2)
                bottomMargin = dp(8)
            }
        }

        val exportBtn = Button(context).apply {
            text = "Kopiuj paczkę"
            textSize = 11.5f
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                rightMargin = dp(6)
            }
            setOnClickListener {
                val json = store.exportPackJson()
                val cb = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cb.setPrimaryClip(ClipData.newPlainText("WAk Pack", json))
                Toast.makeText(context, "Skopiowano paczkę skryptów do schowka", Toast.LENGTH_SHORT).show()
            }
        }

        val importBtn = Button(context).apply {
            text = "Importuj paczkę"
            textSize = 11.5f
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            setOnClickListener {
                val cb = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                val clipText = cb.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString().orEmpty()
                if (clipText.isBlank()) {
                    Toast.makeText(context, "Schowek jest pusty — najpierw skopiuj paczkę JSON", Toast.LENGTH_SHORT).show()
                    return@setOnClickListener
                }
                try {
                    val count = store.importPackJson(clipText)
                    if (count > 0) {
                        refreshList()
                        Toast.makeText(context, "Zaimportowano $count skryptów — kliknij Zapisz i przeładuj", Toast.LENGTH_LONG).show()
                    } else {
                        Toast.makeText(context, "Nie znaleziono skryptów w tej paczce", Toast.LENGTH_SHORT).show()
                    }
                } catch (_: Exception) {
                    Toast.makeText(context, "Nieprawidłowy format paczki w schowku", Toast.LENGTH_SHORT).show()
                }
            }
        }

        shareRow.addView(exportBtn)
        shareRow.addView(importBtn)
        content.addView(shareRow)
        content.addView(listContainer)

        val scroll = ScrollView(context).apply {
            addView(content)
        }

        refreshRemoteList()
        refreshList()

        val dialog = MaterialAlertDialogBuilder(context)
            .setTitle("WAk — Dodatki i skrypty")
            .setView(scroll)
            .setPositiveButton("Zapisz i przeładuj") { _, _ ->
                onReloadRequested()
            }
            .setNeutralButton("+ Dodaj skrypt") { _, _ ->
                showEditor(null) {
                    show()
                }
            }
            .setNegativeButton("Zamknij", null)
            .create()

        dialogRef = dialog
        dialog.show()

        if (onSyncRemotePlugins != null) {
            syncStatusText.text = "Odświeżanie..."
            onSyncRemotePlugins.invoke { ok ->
                if (dialogRef?.isShowing == true) {
                    syncStatusText.text = if (ok) "Aktualne" else "Offline"
                    if (ok) {
                        refreshRemoteList()
                    }
                }
            }
        }
    }

    private fun showEditor(existing: UserScript?, onDone: () -> Unit) {
        val box = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(12), dp(18), dp(8))
        }

        val nameInput = EditText(context).apply {
            hint = "Nazwa skryptu (np. WA Glassmorphism)"
            setText(existing?.name ?: "")
            setSingleLine(true)
            setTextColor(Color.parseColor("#F8FAFC"))
            setHintTextColor(Color.parseColor("#64748B"))
        }

        val pasteBtn = Button(context).apply {
            text = "Wklej kod ze schowka"
            textSize = 12f
        }

        val codeInput = EditText(context).apply {
            hint = "Wklej tutaj kod JavaScript..."
            setText(existing?.code ?: "")
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            gravity = Gravity.TOP or Gravity.START
            minLines = 10
            maxLines = 14
            textSize = 11.5f
            typeface = Typeface.MONOSPACE
            setTextColor(Color.parseColor("#E2E8F0"))
            setHintTextColor(Color.parseColor("#64748B"))
            isVerticalScrollBarEnabled = true
        }

        pasteBtn.setOnClickListener {
            val cb = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            val clipText = cb.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString()
            if (!clipText.isNullOrBlank()) {
                codeInput.setText(clipText)
                Toast.makeText(context, "Wklejono ${clipText.length} znaków", Toast.LENGTH_SHORT).show()
            } else {
                Toast.makeText(context, "Schowek jest pusty", Toast.LENGTH_SHORT).show()
            }
        }

        box.addView(nameInput)
        box.addView(pasteBtn)
        box.addView(codeInput)

        val builder = MaterialAlertDialogBuilder(context)
            .setTitle(if (existing == null) "Nowy skrypt" else "Edycja: ${existing.name}")
            .setView(box)
            .setPositiveButton("Zapisz") { _, _ ->
                val n = nameInput.text.toString().trim()
                val c = codeInput.text.toString()
                if (existing == null) {
                    store.addScript(n.ifBlank { "Własny skrypt" }, c, true)
                } else {
                    existing.name = n.ifBlank { existing.name }
                    existing.code = c
                    store.updateScript(existing)
                }
                Toast.makeText(context, "Zapisano — przeładuj, aby zastosować", Toast.LENGTH_SHORT).show()
                onDone()
            }
            .setNegativeButton("Anuluj") { _, _ -> onDone() }

        if (existing != null) {
            builder.setNeutralButton("Usuń") { _, _ ->
                store.deleteScript(existing.id)
                Toast.makeText(context, "Usunięto skrypt", Toast.LENGTH_SHORT).show()
                onDone()
            }
        }

        builder.show()
    }

    private fun makeCardRow(): LinearLayout {
        val bg = GradientDrawable().apply {
            setColor(Color.parseColor("#1A2235"))
            cornerRadius = dp(10).toFloat()
            setStroke(dp(1), Color.parseColor("#2A3650"))
        }
        return LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = bg
            setPadding(dp(12), dp(10), dp(10), dp(10))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply {
                bottomMargin = dp(8)
            }
        }
    }

    private fun dp(value: Int): Int {
        return (value * context.resources.displayMetrics.density).toInt()
    }
}
