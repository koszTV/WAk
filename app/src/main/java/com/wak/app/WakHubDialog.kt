package com.wak.app

import android.app.Dialog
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
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.switchmaterial.SwitchMaterial

/**
 * WAk Hub: a store of add-ons and the settings of WAk. Every change waits for one reload.
 * The penguin stays draggable; the optional floating shortcuts are a preference.
 */
internal class WakHubDialog(
    private val activity: MainActivity,
    private val store: ScriptStore,
    private val repository: PluginPackRepository,
    private var pack: PluginPack,
    private val running: RunningPage,
    private val onPackChanged: (PluginPack) -> Unit,
    private val onApply: () -> Unit,
    private val onOpenScripts: () -> Unit,
    private val onOpenTool: (String) -> Unit,
    private val callStatus: CallIsolationStatus,
    private val onCalls: (Boolean) -> Unit
) {
    internal enum class Shelf(val title: String) { ALL("Wszystkie"), MINE("Zainstalowane"), NEWS("Nowe") }

    private var dialog: Dialog? = null
    val isShowing: Boolean get() = dialog?.isShowing == true
    private var busy = false
    val isBusy: Boolean get() = busy

    private lateinit var page: LinearLayout
    private lateinit var scroll: ScrollView
    private lateinit var applyBar: View
    private lateinit var tabs: List<TextView>
    private var settings = false
    private var shelf = Shelf.ALL
    private var expanded: String? = null
    private val unfolded = HashSet<String>()
    private var candidate: PluginPack? = null
    private var status = ""

    private fun isOn(entry: PackPlugin) = store.isRemotePluginEnabled(entry.asRemotePlugin())
    // [running] is what the open page really runs; anything different needs a reload.
    private val pending get() = RunningPage.of(pack, store) != running

    fun show() {
        page = column().apply { setPadding(dp(16), dp(4), dp(16), dp(20)) }
        scroll = ScrollView(activity).apply { isFillViewport = true; addView(page) }
        applyBar = Button(activity).apply {
            text = "Zastosuj zmiany (przeładuje WAka)"
            styleAsWakButton()
            background = rounded("#38BDF8", 14)
            setTextColor(Color.parseColor("#082030"))
            setTypeface(null, Typeface.BOLD)
            (layoutParams as LinearLayout.LayoutParams).setMargins(dp(16), dp(8), dp(16), dp(12))
            setOnClickListener { if (!busy) { dialog?.dismiss(); onApply() } }
        }
        tabs = listOf("Dodatki", "Ustawienia WAka").mapIndexed { i, title ->
            pill(title, 15f) { if (settings != (i == 1)) { settings = i == 1; scroll.scrollTo(0, 0); draw() } }
                .apply { layoutParams = LinearLayout.LayoutParams(0, dp(48), 1f).apply { leftMargin = if (i == 0) 0 else dp(8) } }
        }
        val root = column().apply {
            setBackgroundColor(Color.parseColor("#090D1A"))
            addView(row().apply {
                setPadding(dp(16), dp(6), dp(6), dp(2))
                addView(label("🐧  WAk Hub", 20f, true).apply { layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f) })
                addView(TextView(activity).apply {
                    text = "✕"; textSize = 20f; gravity = Gravity.CENTER
                    setTextColor(Color.parseColor("#F8FAFC"))
                    contentDescription = "Zamknij WAk Hub"
                    isClickable = true; isFocusable = true
                    layoutParams = LinearLayout.LayoutParams(dp(52), dp(52))
                    setOnClickListener { leave() }
                })
            })
            addView(row().apply { setPadding(dp(16), dp(2), dp(16), dp(8)); tabs.forEach { addView(it) } })
            addView(scroll, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
            addView(applyBar)
        }
        dialog = object : Dialog(activity, R.style.Theme_WAk) {
            @Deprecated("Android calls it for the back gesture")
            override fun onBackPressed() = leave()
        }.apply {
            setContentView(root)
            window?.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            show()
        }
        draw()
        lookForNews(false)
    }

    private fun leave() {
        if (busy) return
        if (!pending) { dialog?.dismiss(); return }
        MaterialAlertDialogBuilder(activity)
            .setTitle("Zastosować zmiany?")
            .setMessage("Zaczną działać po przeładowaniu WAka. Rozmowy i parowanie zostają.")
            .setNegativeButton("Później") { _, _ -> dialog?.dismiss() }
            .setPositiveButton("Przeładuj teraz") { _, _ -> dialog?.dismiss(); onApply() }
            .show()
    }

    private fun draw() {
        if (!isShowing) return
        page.removeAllViews()
        tabs.forEachIndexed { i, tab -> tab.mark((i == 1) == settings) }
        applyBar.visibility = if (pending) View.VISIBLE else View.GONE
        if (settings) drawSettings() else drawAddons()
    }

    // ------------------------------------------------------------------ add-ons

    /** One line of the store: what is on the phone, what waits on the server. */
    private class Offer(val mine: PackPlugin?, val next: PackPlugin?) { val shown = next ?: mine!! }

    private fun news() = candidate?.let { pack.news(it) }

    private fun drawAddons() {
        val news = news()
        val waiting = news?.addons.orEmpty().associateBy { it.file }
        val mine = pack.entries.filter { it.optional }
        val offers = mine.sortedByDescending { isOn(it) }.map { Offer(it, waiting[it.file]) } + waiting.values.filter { n -> mine.none { it.file == n.file } }.map { Offer(null, it) }

        page.addView(row().apply {
            setPadding(0, 0, 0, dp(4))
            for (s in Shelf.values()) addView(pill(if (s == Shelf.NEWS && (news?.count ?: 0) > 0) "${s.title}\u00a0(${news!!.count})" else s.title, 13f) {
                shelf = s; expanded = null; scroll.scrollTo(0, 0); draw()
            }.apply { mark(s == shelf) })
        })
        if (store.isSafeMode()) page.addView(note("Tryb awaryjny jest włączony, więc dodatki teraz nie działają. Wyłączysz go w „Ustawienia WAka”."))
        if (status.isNotEmpty()) page.addView(label(status, 12.5f).apply { setPadding(dp(2), dp(6), dp(2), dp(4)) })

        if (shelf == Shelf.NEWS && news != null && news.count > 0) {
            page.addView(action("Zaktualizuj wszystko, co mam") {
                install(news.addons.filter { n -> mine.any { it.file == n.file } }.map { it.file }.toSet() + news.gone, news.base, null)
            })
            if (news.base) page.addView(card().apply {
                addView(badge("🐧"))
                addView(texts("Podstawa WAka", "Poprawki wyglądu i działania na telefonie. Aktualizują się razem."))
                addView(small("Aktualizuj") { install(emptySet(), true, null) })
            })
        }
        val visible = offers.filter {
            when (shelf) {
                Shelf.ALL -> true
                Shelf.MINE -> it.mine != null && isOn(it.mine)
                Shelf.NEWS -> it.next != null
            }
        }
        // What is new stays one short list; everything else lies in folders.
        if (shelf == Shelf.NEWS) visible.forEach { page.addView(offer(it)) }
        else visible.groupBy { it.shown.category }.toSortedMap(compareBy<String>({ FOLDERS.keys.indexOf(it).let { i -> if (i < 0) FOLDERS.size else i } }, { it }))
            .forEach { (name, inside) -> folder(name, inside) }
        if (visible.isEmpty() && !(shelf == Shelf.NEWS && (news?.count ?: 0) > 0)) page.addView(note(when (shelf) {
            Shelf.NEWS -> if (candidate == null && status.isNotEmpty()) "Nie wiem jeszcze, czy jest coś nowego." else "Masz najnowsze wersje."
            else -> "Nie masz żadnych dodatków. Znajdziesz je w „Wszystkie”."
        }))
    }

    private fun folder(name: String, inside: List<Offer>) {
        val open = name in unfolded
        page.addView(card().apply {
            addView(badge(FOLDERS[name] ?: "🧩"))
            addView(texts("$name (${inside.size})" + if (inside.any { it.next != null && it.mine != null }) "  ●" else "", inside.joinToString(", ") { it.shown.name }, 2))
            addView(label(if (open) "▲" else "▼", 14f, true).apply { setPadding(dp(12), 0, dp(8), 0); importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO })
            isClickable = true; isFocusable = true
            contentDescription = "$name. " + if (open) "Zwiń" else "Pokaż dodatki"
            setOnClickListener { if (open) unfolded.remove(name) else unfolded.add(name); expanded = null; draw() }
        })
        if (open) page.addView(column().apply {
            setPadding(dp(10), 0, 0, dp(8))
            inside.forEach { addView(offer(it)) }
        })
    }

    private fun offer(o: Offer): View {
        val entry = o.shown
        val on = o.mine != null && isOn(o.mine)
        val runs = on && !running.safe && entry.file in running.addons
        val open = expanded == entry.file
        val tool = o.mine?.let { toolOf(it) }
        val block = column().apply {
            background = rounded("#1A2235", 16, "#2A3650")
            setPadding(dp(12), dp(10), dp(10), dp(if (open) 12 else 10))
            layoutParams = wide(8)
        }
        block.addView(row().apply {
            addView(badge(entry.icon.ifBlank { "🧩" }))
            addView(texts(entry.name + (if (o.mine != null && o.next != null) "  ●" else ""), entry.description, if (open) 20 else 2))
            addView(when {
                o.mine == null -> small("Zainstaluj") { install(setOf(entry.file), false, entry.file) }
                tool == null -> SwitchMaterial(activity).apply { // nothing to open, so simply on or off
                    contentDescription = entry.name
                    isChecked = on
                    isEnabled = !busy
                    layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(48)).apply { leftMargin = dp(8) }
                    setOnCheckedChangeListener { _, checked -> store.setRemotePluginEnabled(entry.file, checked); draw() }
                }
                !on -> small("Zainstaluj") { store.setRemotePluginEnabled(entry.file, true); draw() }
                o.next != null -> small("Aktualizuj") { install(setOf(entry.file), false, null) }
                else -> small("Otwórz", runs) { dialog?.dismiss(); onOpenTool(tool.second) }
            })
            isClickable = true; isFocusable = true
            contentDescription = entry.name + ". " + (if (open) "Zwiń szczegóły" else "Pokaż szczegóły")
            setOnClickListener { expanded = if (open) null else entry.file; draw() }
        })
        if (open) {
            fun line(title: String, text: String) {
                if (text.isBlank()) return
                block.addView(label(title, 12f, true).apply { setPadding(dp(2), dp(10), dp(2), 0) })
                block.addView(label(text, 13f).apply { setPadding(dp(2), dp(2), dp(2), 0) })
            }
            val before = o.mine?.version.orEmpty()
            line("Wersja", if (o.mine != null && o.next != null && before != entry.version) "${before.ifBlank { "starsza" }} → ${entry.version}" else entry.version)
            line("Co nowego", entry.changes)
            line("Z czego korzysta", entry.uses)
            if (tool == null && o.mine != null && o.next != null) block.addView(action("Aktualizuj") { install(setOf(entry.file), false, null) })
            if (tool != null && on) block.addView(action(tool.first, runs) { dialog?.dismiss(); onOpenTool(tool.second) })
            if (on && !runs && !store.isSafeMode()) block.addView(label("Zacznie działać po przeładowaniu.", 12.5f).apply { setPadding(dp(2), dp(8), dp(2), 0) })
            if (o.mine != null && on && tool != null) block.addView(action("Usuń dodatek") { askRemove(o.mine) })
        }
        return block
    }

    private fun toolOf(entry: PackPlugin): Pair<String, String>? = when (entry.file) {
        "ghost-mode.js" -> "Ustawienia trybu ducha" to "ghost"
        "anti-delete.js" -> "Otwórz archiwum" to "archive"
        "mini-console.js" -> "Otwórz konsolę" to "console"
        else -> entry.tool.takeIf { it.isNotBlank() }?.let { it to "plugin:${entry.file}" }
    }

    private fun askRemove(entry: PackPlugin) {
        MaterialAlertDialogBuilder(activity)
            .setTitle("Usunąć „${entry.name}”?")
            .setMessage("Dodatek przestanie działać. Jego ustawienia i zapisane rzeczy zostaną w telefonie, więc po ponownej instalacji wrócą.")
            .setNegativeButton("Anuluj", null)
            .setPositiveButton("Usuń") { _, _ -> store.setRemotePluginEnabled(entry.file, false); expanded = null; draw() }
            .show()
    }

    private fun install(files: Set<String>, withBase: Boolean, turnOn: String?) {
        val next = candidate ?: return
        val result = pack.with(next, files, withBase)
        runTask("Zapisuję…", { repository.approve(result) }) {
            turnOn?.let { store.setRemotePluginEnabled(it, true) }
            pack = result
            onPackChanged(result)
            status = "Gotowe. Zmiany zaczną działać po przeładowaniu."
            if (news()?.count == 0) shelf = Shelf.ALL
        }
    }

    /** Only asks what is new. Nothing is saved or run without a tap. */
    private fun lookForNews(asked: Boolean) {
        if (busy) return
        val known = repository.recent()
        if (!asked && known != null) { candidate = known; draw(); return }
        status = "Sprawdzam, czy jest coś nowego…"
        draw()
        Thread {
            val result = runCatching { repository.fetchCandidate() }
            activity.runOnUiThread {
                if (activity.isFinishing || activity.isDestroyed || !isShowing) return@runOnUiThread
                candidate = result.getOrNull() ?: candidate
                status = result.fold({ if (asked && (news()?.count ?: 0) == 0) "Masz najnowsze wersje." else "" },
                    { "Nie udało się sprawdzić nowości: ${it.message?.take(120) ?: "brak internetu"}. To, co masz, działa dalej." })
                if (asked && (news()?.count ?: 0) > 0) { settings = false; shelf = Shelf.NEWS }
                if (!busy) draw()
            }
        }.start()
    }

    // ------------------------------------------------------------------ settings

    private fun drawSettings() {
        if (callStatus != CallIsolationStatus.UNAVAILABLE) page.addView(card().apply {
            addView(texts("Połączenia", "Słuchawka i kamera w zwykłym WAku. Zmiana przeładuje stronę."))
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
        page.addView(action("Powiadomienia") { dialog?.dismiss(); onOpenTool("notification-settings") })
        page.addView(toggle("Ukryj pływające skróty", "Dostęp do paneli zostaje w WAk Hub. Pingwin nadal będzie przesuwalny.", store.hideShortcutIcons()) {
            store.setHideShortcutIcons(it)
        })
        page.addView(toggle("Zdjęcia z galerii", "Zdjęcia i filmy wybierasz z galerii telefonu. Po wyłączeniu wraca okno z plikami.", store.galleryPicker()) {
            store.setGalleryPicker(it)
        })
        page.addView(toggle("Rozmowa na cały ekran", "Gdy ktoś dzwoni, a ekran jest zgaszony lub zablokowany. Po wyłączeniu zostaje samo powiadomienie.", store.callScreen()) {
            store.setCallScreen(it)
        })
        page.addView(toggle("Tryb awaryjny", "Na czas szukania usterki pomija dodatki i własne skrypty.", store.isSafeMode()) { store.setSafeMode(it) })
        page.addView(action("Własne skrypty (${store.loadAll().size})") { dialog?.dismiss(); onOpenScripts() })
        page.addView(action("WAk Call Diagnostics") { dialog?.dismiss(); onOpenTool("call-diagnostics") })

        page.addView(label("Wersja", 16f, true).apply { setPadding(dp(2), dp(18), 0, dp(2)) })
        page.addView(label("WAk ${repository.apkName}\nDodatki: ${pack.label}, ${pack.entries.size} plików. Działają też bez internetu.", 12.5f).apply { setPadding(dp(2), 0, dp(2), 0) })
        page.addView(action("Sprawdź nowości") { lookForNews(true) })
        if (status.isNotEmpty()) page.addView(label(status, 12.5f).apply { setPadding(dp(2), dp(8), dp(2), 0) })
        if (pack.revision != null) page.addView(action("Przywróć dodatki z APK") {
            MaterialAlertDialogBuilder(activity)
                .setTitle("Przywrócić dodatki z APK?")
                .setMessage("Pobrane aktualizacje zostaną usunięte. Rozmowy, ustawienia, notatki i własne skrypty zostają.")
                .setNegativeButton("Anuluj", null)
                .setPositiveButton("Przywróć") { _, _ ->
                    runTask("Przywracam…", { repository.restoreBundled() }) { pack = it; onPackChanged(it); status = "Przywrócono dodatki z APK." }
                }.show()
        })
    }

    private fun <T> runTask(message: String, work: () -> T, success: (T) -> Unit) {
        if (busy) return
        busy = true
        status = message
        draw()
        Thread {
            val result = runCatching { work() }
            activity.runOnUiThread {
                busy = false
                if (activity.isFinishing || activity.isDestroyed) return@runOnUiThread
                result.fold(success) {
                    status = "Nie udało się zapisać. Nic się nie zmieniło."
                    Toast.makeText(activity, "Nie udało się: ${it.message ?: "błąd"}", Toast.LENGTH_LONG).show()
                }
                draw()
            }
        }.start()
    }

    // ------------------------------------------------------------------ building blocks

    private fun column() = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL }
    private fun row() = LinearLayout(activity).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
    private fun wide(top: Int) = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(top) }

    private fun rounded(color: String, radius: Int, line: String? = null) = GradientDrawable().apply {
        setColor(Color.parseColor(color))
        cornerRadius = dp(radius).toFloat()
        line?.let { setStroke(dp(1), Color.parseColor(it)) }
    }

    private fun action(title: String, enabled: Boolean = true, click: () -> Unit) = Button(activity).apply {
        text = title
        styleAsWakButton()
        isEnabled = enabled && !busy
        setOnClickListener { if (!busy) click() }
    }

    /** The button at the right edge of a card. */
    private fun small(title: String, enabled: Boolean = true, click: () -> Unit) = action(title, enabled, click).apply {
        textSize = 13f
        setPadding(dp(12), 0, dp(12), 0)
        minWidth = 0; minimumWidth = 0
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(48)).apply { leftMargin = dp(8) }
    }

    private fun pill(title: String, size: Float = 14f, click: () -> Unit) = TextView(activity).apply {
        text = title
        textSize = size
        gravity = Gravity.CENTER
        isClickable = true; isFocusable = true
        minHeight = dp(44)
        maxLines = 1
        setPadding(dp(12), 0, dp(12), 0)
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(44)).apply { rightMargin = dp(6) }
        setOnClickListener { if (!busy) click() }
    }

    private fun TextView.mark(chosen: Boolean) {
        background = if (chosen) rounded("#38BDF8", 22) else rounded("#141B2C", 22, "#2A3650")
        setTextColor(Color.parseColor(if (chosen) "#082030" else "#E0F2FE"))
        setTypeface(null, if (chosen) Typeface.BOLD else Typeface.NORMAL)
        isSelected = chosen
    }

    private fun badge(sign: String) = TextView(activity).apply {
        text = sign
        textSize = 22f
        gravity = Gravity.CENTER
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        background = rounded("#22304A", 12)
        layoutParams = LinearLayout.LayoutParams(dp(46), dp(46)).apply { rightMargin = dp(12) }
    }

    private fun texts(title: String, subtitle: String, lines: Int = 20) = column().apply {
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        addView(label(title, 15f, true))
        if (subtitle.isNotBlank()) addView(label(subtitle, 12.5f).apply { maxLines = lines; ellipsize = android.text.TextUtils.TruncateAt.END })
    }

    private fun card() = row().apply {
        background = rounded("#1A2235", 16, "#2A3650")
        setPadding(dp(12), dp(10), dp(10), dp(10))
        layoutParams = wide(8)
    }

    private fun toggle(title: String, subtitle: String, on: Boolean, change: (Boolean) -> Unit) = card().apply {
        addView(texts(title, subtitle))
        addView(SwitchMaterial(activity).apply {
            contentDescription = title
            isChecked = on
            setOnCheckedChangeListener { _, checked -> change(checked); applyBar.visibility = if (pending) View.VISIBLE else View.GONE }
        })
    }

    private fun note(text: String) = label(text, 13.5f).apply { setPadding(dp(4), dp(14), dp(4), dp(10)) }

    private fun label(value: String, size: Float, bold: Boolean = false) = TextView(activity).apply {
        text = value
        textSize = size
        setTextColor(Color.parseColor(if (bold) "#F8FAFC" else "#A9B6C9"))
        if (bold) setTypeface(null, Typeface.BOLD)
    }

    private fun dp(value: Int) = (value * activity.resources.displayMetrics.density).toInt()

    private companion object {
        /** Folders in the order of the Hub. A name that is not here goes to the end. */
        val FOLDERS = linkedMapOf("Wygląd" to "🎨", "Wiadomości" to "💬", "Prywatność" to "🔒", "Narzędzia" to "🔧", PackPlugin.OTHER to "🧩")
    }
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
