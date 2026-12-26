package com.wak.app

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.content.res.ColorStateList
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.switchmaterial.SwitchMaterial

/** The penguin stays draggable; the optional floating shortcuts are a preference. */
internal class WakHubDialog(
    private val activity: MainActivity,
    private val store: ScriptStore,
    private val repository: PluginPackRepository,
    private val pack: PluginPack,
    private val onPackChanged: (PluginPack) -> Unit,
    private val onApply: () -> Unit,
    private val onOpenScripts: () -> Unit,
    private val onOpenTool: (String) -> Unit,
    private val callStatus: CallIsolationStatus,
    private val onCalls: (Boolean) -> Unit
) {
    private var dialog: AlertDialog? = null
    val isShowing: Boolean get() = dialog?.isShowing == true
    private var busy = false
    val isBusy: Boolean get() = busy
    private val buttons = mutableListOf<Button>()
    private lateinit var status: TextView
    private lateinit var optionalList: LinearLayout

    fun show() {
        val content = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(12), dp(18), dp(8))
        }

        if (callStatus != CallIsolationStatus.UNAVAILABLE) content.addView(card().apply {
            addView(textColumn("Połączenia", "Słuchawka i kamera w zwykłym WAku. Zmiana przeładuje stronę."))
            addView(SwitchMaterial(activity).apply {
                contentDescription = "Połączenia w WAku"
                isChecked = store.callsEnabled()
                setOnClickListener {
                    if (busy) { isChecked = !isChecked; return@setOnClickListener }
                    if (isChecked) CallDiagnosticsDialog.confirmCalls(activity, { dialog?.dismiss(); onCalls(true) }, { isChecked = false })
                    else { dialog?.dismiss(); onCalls(false) }
                }
            })
        })
        content.addView(action("WAk Call Diagnostics") {
            dialog?.dismiss()
            onOpenTool("call-diagnostics")
        })
        content.addView(action("Powiadomienia") {
            dialog?.dismiss()
            onOpenTool("notification-settings")
        })
        content.addView(label("Dodatki", 16f, true))
        content.addView(label("Włącz lub wyłącz funkcje. Zmiany zastosujesz jednym przeładowaniem.", 12f))
        optionalList = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL }
        content.addView(optionalList)
        refreshOptionalList()

        content.addView(card().apply {
            addView(textColumn("Ukryj pływające skróty", "Dostęp do paneli pozostanie w WAk Hub. Pingwin nadal będzie przesuwalny."))
            addView(SwitchMaterial(activity).apply {
                contentDescription = "Ukryj pływające skróty"
                isChecked = store.hideShortcutIcons()
                setOnCheckedChangeListener { _, checked -> store.setHideShortcutIcons(checked) }
            })
        })
        content.addView(card().apply {
            addView(textColumn("Tryb awaryjny", "Na czas diagnostyki pomija dodatki opcjonalne i własne skrypty."))
            addView(SwitchMaterial(activity).apply {
                contentDescription = "Tryb awaryjny"
                isChecked = store.isSafeMode()
                setOnCheckedChangeListener { _, checked ->
                    store.setSafeMode(checked)
                    refreshOptionalList()
                }
            })
        })
        content.addView(action("Własne skrypty (${store.loadAll().size})") {
            dialog?.dismiss()
            onOpenScripts()
        })

        content.addView(label("Aktualizacje", 16f, true).apply {
            setPadding(0, dp(12), 0, dp(2))
        })
        status = label("Aktywna paczka: ${pack.label} · ${pack.entries.size} dodatków\nDziała także offline.", 12f)
        content.addView(status)
        content.addView(action("Sprawdź aktualizację skryptów") { checkUpdate() })
        if (pack.revision != null) {
            content.addView(action("Przywróć wersję z APK") {
                if (busy) return@action
                MaterialAlertDialogBuilder(activity)
                    .setTitle("Przywrócić dodatki z APK?")
                    .setMessage("Pobrana paczka zostanie usunięta. Twoje rozmowy, ustawienia i własne skrypty pozostaną.")
                    .setNegativeButton("Anuluj", null)
                    .setPositiveButton("Przywróć") { _, _ ->
                        runTask("Przywracanie…", { repository.restoreBundled() }) { restored ->
                            finishWithPack(restored)
                        }
                    }.show()
            })
        }

        val scroll = DialogContentScroll(activity).apply { addView(content) }
        dialog = MaterialAlertDialogBuilder(activity)
            .setTitle("WAk Hub")
            .setView(scroll)
            .setPositiveButton("Zastosuj") { _, _ -> onApply() }
            .setNegativeButton("Zamknij", null)
            .create()
        dialog?.show()
    }

    private fun refreshOptionalList() {
        optionalList.removeAllViews()
        val safe = store.isSafeMode()
        val optional = pack.entries.filter { it.optional }
        if (optional.isEmpty()) optionalList.addView(label("Brak opcjonalnych dodatków.", 12f))
        for (entry in optional) {
            val plugin = entry.asRemotePlugin()
            val block = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL }
            val row = card()
            row.addView(textColumn(plugin.name, plugin.description))
            val sw = SwitchMaterial(activity).apply {
                contentDescription = plugin.name
                isChecked = store.isRemotePluginEnabled(plugin)
                isEnabled = !safe
            }
            row.addView(sw)
            block.addView(row)

            val tool = when (plugin.file) {
                "ghost-mode.js" -> "Ustawienia trybu ducha" to "ghost"
                "anti-delete.js" -> "Otwórz archiwum" to "archive"
                "mini-console.js" -> "Otwórz konsolę" to "console"
                else -> entry.tool.takeIf { it.isNotBlank() }?.let { it to "plugin:${plugin.file}" }
            }
            val open = tool?.let { (title, key) ->
                Button(activity).apply {
                    text = title
                    styleAsWakButton()
                    textSize = 13f
                    isEnabled = !safe && sw.isChecked
                    setOnClickListener {
                        if (busy) return@setOnClickListener
                        dialog?.dismiss()
                        onOpenTool(key)
                    }
                }
            }
            if (open != null) block.addView(open)
            sw.setOnCheckedChangeListener { _, checked ->
                store.setRemotePluginEnabled(plugin.file, checked)
                open?.isEnabled = checked && !safe
            }
            optionalList.addView(block)
        }
    }

    private fun checkUpdate() {
        if (busy) return
        runTask("Sprawdzanie paczki z GitHuba…", { repository.fetchCandidate() }) { candidate ->
            if (!isShowing) return@runTask
            if (candidate.fingerprint == pack.fingerprint) {
                status.text = "Masz aktualną paczkę. • ${pack.label}"
                return@runTask
            }
            val old = pack.entries.associateBy { it.file }
            val changed = candidate.entries.filter { next ->
                val before = old[next.file]
                before == null || !before.bytes.contentEquals(next.bytes) ||
                    before.enabled != next.enabled || before.optional != next.optional ||
                    before.name != next.name || before.description != next.description
            }
            val removed = old.keys - candidate.entries.map { it.file }.toSet()
            val details = buildString {
                append("Rewizja: ${candidate.revision?.take(12)}\n")
                append("Zmienione lub nowe: ${changed.size} · usunięte: ${removed.size}\n")
                if (changed.isNotEmpty()) append(changed.joinToString("\n") { "• ${it.name}" }).append("\n")
                if (removed.isNotEmpty()) append("Usunięte: ${removed.joinToString()}\n")
                append("\nPliki pochodzą z jednej rewizji i są zgodne z sumami Git. Aktualizację zatwierdzaj tylko z zaufanego repozytorium.")
            }
            status.text = "Dostępna paczka ${candidate.revision?.take(8)}."
            MaterialAlertDialogBuilder(activity)
                .setTitle("Zainstalować aktualizację?")
                .setMessage(details)
                .setNegativeButton("Później", null)
                .setPositiveButton("Zainstaluj") { _, _ ->
                    runTask("Zapisywanie…", {
                        repository.approve(candidate)
                        candidate
                    }) { installed -> finishWithPack(installed) }
                }.show()
        }
    }

    private fun finishWithPack(next: PluginPack) {
        dialog?.dismiss()
        onPackChanged(next)
        Toast.makeText(activity, "Paczka gotowa. Przeładowuję WAk.", Toast.LENGTH_SHORT).show()
        onApply()
    }

    private fun <T> runTask(message: String, work: () -> T, success: (T) -> Unit) {
        if (busy) return
        busy = true
        status.text = message
        buttons.forEach { it.isEnabled = false }
        dialog?.getButton(android.content.DialogInterface.BUTTON_POSITIVE)?.isEnabled = false
        Thread {
            val result = runCatching { work() }
            activity.runOnUiThread {
                if (activity.isFinishing || activity.isDestroyed) return@runOnUiThread
                busy = false
                buttons.forEach { it.isEnabled = true }
                dialog?.getButton(android.content.DialogInterface.BUTTON_POSITIVE)?.isEnabled = true
                result.fold(success, {
                    status.text = "Nie udało się sprawdzić lub zapisać paczki. Aktywna wersja nie została zmieniona."
                    Toast.makeText(activity, "Aktualizacja nieudana: ${it.message ?: "błąd"}", Toast.LENGTH_LONG).show()
                })
            }
        }.start()
    }

    private fun action(title: String, click: () -> Unit): Button = Button(activity).apply {
        text = title
        styleAsWakButton()
        setOnClickListener { if (!busy) click() }
        buttons.add(this)
    }

    private fun textColumn(title: String, subtitle: String): LinearLayout = LinearLayout(activity).apply {
        orientation = LinearLayout.VERTICAL
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        addView(label(title, 14f, true))
        if (subtitle.isNotBlank()) addView(label(subtitle, 12f))
    }

    private fun card(): LinearLayout = LinearLayout(activity).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        background = GradientDrawable().apply {
            setColor(Color.parseColor("#1A2235"))
            cornerRadius = dp(12).toFloat()
            setStroke(dp(1), Color.parseColor("#2A3650"))
        }
        setPadding(dp(12), dp(10), dp(10), dp(10))
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            topMargin = dp(8)
        }
    }

    private fun label(value: String, size: Float, bold: Boolean = false) = TextView(activity).apply {
        text = value
        textSize = size
        setTextColor(Color.parseColor(if (bold) "#F8FAFC" else "#94A3B8"))
        if (bold) setTypeface(null, Typeface.BOLD)
    }

    private fun dp(value: Int) = (value * activity.resources.displayMetrics.density).toInt()
}

/** One rounded button style shared by the WAk panels, matching the add-on cards. */
internal fun Button.styleAsWakButton() {
    val density = resources.displayMetrics.density
    fun dp(value: Int) = (value * density).toInt()
    setAllCaps(false)
    val shape = GradientDrawable().apply {
        setColor(Color.parseColor("#22304A"))
        cornerRadius = dp(12).toFloat()
        setStroke(dp(1), Color.parseColor("#34507A"))
    }
    background = RippleDrawable(ColorStateList.valueOf(Color.parseColor("#4038BDF8")), shape, null)
    setTextColor(ColorStateList(
        arrayOf(intArrayOf(-android.R.attr.state_enabled), intArrayOf()),
        intArrayOf(Color.parseColor("#64748B"), Color.parseColor("#E0F2FE"))
    ))
    stateListAnimator = null
    minHeight = dp(48)
    minimumHeight = dp(48)
    setPadding(dp(14), dp(8), dp(14), dp(8))
    layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
        topMargin = dp(8)
    }
}

/** Bound the custom panel to the available display; native dialog actions remain outside it. */
internal class DialogContentScroll(context: Context) : ScrollView(context) {
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val configHeightDp = resources.configuration.screenHeightDp
        val available = if (configHeightDp > 0) {
            (configHeightDp * resources.displayMetrics.density).toInt()
        } else {
            resources.displayMetrics.heightPixels
        }
        // Leave space for the title and native button panel (including large fonts).
        val cap = (available * 0.62f).toInt().coerceAtLeast(1)
        val mode = View.MeasureSpec.getMode(heightMeasureSpec)
        val limit = if (mode == View.MeasureSpec.UNSPECIFIED) cap else
            minOf(cap, View.MeasureSpec.getSize(heightMeasureSpec))
        super.onMeasure(widthMeasureSpec, View.MeasureSpec.makeMeasureSpec(limit, View.MeasureSpec.AT_MOST))
    }
}
