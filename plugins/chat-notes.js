/* Notatki: prywatna notatka przy każdej rozmowie i lista wszystkich notatek.
 * Zostają w tym telefonie. Rozmówca ich nie widzi, nic nie jest wysyłane.
 * Czat rozpoznajemy po identyfikatorze, nigdy po samej nazwie: dwie osoby mogą się nazywać tak samo. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakChatNotesV1) return;
  window.__wakChatNotesV1 = true;

  const FILE = "chat-notes.js", NAME = "chat-notes", BTN = "wak-notes-btn", MAX_TEXT = 20000, MAX_NOTES = 2000;
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };
  const clip = (v, n) => typeof v === "string" ? v.slice(0, n) : "";

  // ------------------------------------------------------------- pamięć
  // Od WAka 1.2.0 plik w aplikacji: przetrwa wylogowanie z WhatsAppa. W starszym pamięć strony.
  const app = typeof window.WAk?.storeGet === "function" && typeof window.WAk?.storeSet === "function";
  const KEY = "wak_chat_notes_v1";
  let notes = [], broken = false;
  function clean(list) {
    const seen = new Set();
    return (Array.isArray(list) ? list : []).slice(0, MAX_NOTES).flatMap(n => {
      const ids = [...new Set((Array.isArray(n?.ids) ? n.ids : []).filter(id => typeof id === "string" && /^[\w.+-]{3,60}@[a-z.]{2,20}$/.test(id)))].slice(0, 6);
      const text = clip(n?.text, MAX_TEXT);
      if (!ids.length || !text.trim() || ids.some(id => seen.has(id))) return [];
      ids.forEach(id => seen.add(id));
      return [{ ids, title: clip(n.title, 120), text, at: Number.isFinite(n.at) ? n.at : 0 }];
    });
  }
  function parse(raw) { const data = JSON.parse(raw); if (data?.type !== "notatki" || !Array.isArray(data.notes)) throw Error("format"); return clean(data.notes); }
  const pack = () => JSON.stringify({ app: "WAk", type: "notatki", v: 1, notes });
  const old = () => { try { return localStorage.getItem(KEY) || ""; } catch (_) { return ""; } };
  try {
    const raw = app ? window.WAk.storeGet(NAME) : old();
    if (raw) notes = parse(raw);
    else if (app && old()) { notes = parse(old()); if (window.WAk.storeSet(NAME, pack())) localStorage.removeItem(KEY); }
  } catch (_) { broken = true; } // nieczytelny plik zostaje nietknięty, nie nadpisujemy go pustym
  function save() {
    if (broken) return false;
    try {
      if (app) return window.WAk.storeSet(NAME, pack()) === true;
      localStorage.setItem(KEY, pack());
      return true;
    } catch (_) { return false; }
  }

  // ------------------------------------------------------------- która to rozmowa
  const load = name => { try { return typeof window.require === "function" ? window.require(name) : null; } catch (_) { return null; } };
  const str = id => { try { return typeof id === "string" ? id : id?._serialized || id?.toString?.() || ""; } catch (_) { return ""; } };
  const same = s => String(s || "").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();
  const CHAT_ID = /^[\w.+-]{3,60}@(c\.us|s\.whatsapp\.net|lid|g\.us)$/;
  /** Rozmowa, z której strona narysowała ten nagłówek. Znana od razu, bez czekania na „aktywny czat”. */
  function chatOfHeader(header) {
    for (const start of [header.querySelector("span[title]"), header]) {
      const key = start && Object.keys(start).find(k => k.startsWith("__reactFiber$"));
      for (let fiber = key && start[key], i = 0; fiber && i < 45; fiber = fiber.return, i++) {
        const props = fiber.memoizedProps;
        if (!props || typeof props !== "object") continue;
        for (const name of ["chat", "chatModel", "model"]) if (CHAT_ID.test(str(props[name]?.id))) return props[name];
      }
    }
    return null;
  }
  function chatNow() {
    const main = document.getElementById("main"), header = main?.querySelector("header");
    if (!header) return null;
    const all = load("WAWebCollections"), chats = all?.Chat || load("WAWebChatCollection")?.ChatCollection;
    const shown = same(header.querySelector("span[title]")?.getAttribute("title"));
    const nameOf = chat => { try { return same(chat.formattedTitle || chat.name || chat.contact?.name); } catch (_) { return ""; } };
    // W trakcie przełączania rozmów nagłówek i pamięć strony mogą mówić o różnych osobach.
    const fits = chat => { const t = nameOf(chat); return !shown || !t || shown.startsWith(t) || t.startsWith(shown); };
    let chat = null;
    try { chat = chatOfHeader(header); } catch (_) {}
    if (!chat) try { const active = chats?.getActive?.(); if (active && fits(active)) chat = active; } catch (_) {}
    if (!chat && shown) try { // ostatnia droga: jedyna rozmowa o dokładnie takiej nazwie
      const twins = (chats?.getModelsArray?.() || chats?._models || []).filter(c => nameOf(c) === shown);
      if (twins.length === 1) chat = twins[0];
    } catch (_) {}
    const id = str(chat?.id);
    if (!CHAT_ID.test(id)) return null;
    const title = nameOf(chat);
    const ids = [id];
    // Ta sama osoba miewa dwa identyfikatory: numer i @lid.
    try {
      for (const other of [chat.contact?.phoneNumber, chat.contact?.lid, /@lid$/.test(id) ? load("WAWebApiContact")?.getPhoneNumber?.(chat.id) : load("WAWebApiContact")?.getCurrentLid?.(chat.id)]) {
        const v = str(other);
        if (/^\d{5,20}@(c\.us|s\.whatsapp\.net|lid)$/.test(v)) ids.push(v);
      }
    } catch (_) {}
    return { ids: [...new Set(ids.map(v => v.replace("@s.whatsapp.net", "@c.us")))], title: fits(chat) ? shown || title : title }; // we własnym czacie podpowiedź ma tylko podpis „Wyślij wiadomość do siebie”
  }
  const find = chat => chat && notes.find(n => n.ids.some(id => chat.ids.includes(id)));
  function write(chat, text) {
    let note = find(chat);
    if (!text.trim()) { if (note) notes = notes.filter(n => n !== note); return save(); }
    if (!note) {
      if (notes.length >= MAX_NOTES) { toast("Jest już " + MAX_NOTES + " notatek. Usuń którąś."); return false; }
      notes.push(note = { ids: [], title: "", text: "", at: 0 });
    }
    note.ids = [...new Set([...note.ids, ...chat.ids])].slice(0, 6);
    note.title = clip(chat.title, 120) || note.title;
    note.text = clip(text, MAX_TEXT);
    note.at = Date.now();
    return save();
  }

  // ------------------------------------------------------------- przycisk w nagłówku
  const NS = "http://www.w3.org/2000/svg";
  function icon(d) {
    const svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); path.setAttribute("d", d); svg.append(path);
    return svg;
  }
  const NOTE = "M6 3.5h12v12l-5 5H6zM13 20.5v-5h5M9 8h6M9 11.5h4";
  const style = document.createElement("style");
  style.textContent = `#${BTN}{position:relative;flex:0 0 40px;width:40px;height:40px;margin:0;padding:8px;border:0;border-radius:50%;background-color:transparent;color:var(--icon-strong,var(--panel-header-icon,#aebac1));cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    #${BTN} svg{width:24px;height:24px;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
    #${BTN}[data-has="1"]::after{content:"";position:absolute;right:5px;top:5px;width:9px;height:9px;border-radius:50%;background:#7dd3fc;border:2px solid #0b141a}
    #${BTN}:active{opacity:.6}#${BTN}:focus-visible{outline:2px solid #7dd3fc}`;
  (document.head || document.documentElement).append(style);
  function button() {
    const header = document.querySelector("#main header");
    if (!header) return;
    let btn = document.getElementById(BTN);
    if (btn && !header.contains(btn)) { btn.remove(); btn = null; }
    if (!btn) {
      const name = header.querySelector("span[title]") || header.querySelector('span[dir="auto"]');
      const last = Array.from(header.querySelectorAll('button, [role="button"]')).filter(b => b.id !== "wak-back-btn" && !b.contains(name) && b.querySelector("svg, [data-icon]")).pop();
      let place = last;
      while (place && place.parentElement !== header) place = place.parentElement;
      if (place && name && place.contains(name)) place = null; // nieznany układ: na koniec nagłówka
      btn = document.createElement("button");
      btn.id = BTN; btn.type = "button"; btn.append(icon(NOTE));
      for (const n of ["touchstart", "pointerdown", "mousedown"]) btn.addEventListener(n, e => e.stopPropagation(), { passive: true });
      btn.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openNote(); });
      header.insertBefore(btn, place || null);
    }
    // Kolor jak sąsiednie ikonki, także po zmianie motywu.
    const near = Array.from(header.querySelectorAll('button, [role="button"]')).filter(b => b !== btn && b.id !== "wak-back-btn" && b.querySelector("svg, [data-icon]") && !b.querySelector("span[title]") && b.offsetWidth).pop();
    const color = near && getComputedStyle(near).color;
    if (color && btn.dataset.color !== color) { btn.dataset.color = color; btn.style.color = color; }
    const has = find(chatNow()) ? "1" : "0";
    if (btn.dataset.has !== has) { btn.dataset.has = has; btn.setAttribute("aria-label", has === "1" ? "Otwórz notatkę o tej rozmowie" : "Dodaj notatkę do tej rozmowy"); }
  }

  // ------------------------------------------------------------- okno
  let host = null, ui = null, view = null, timer = 0, dirty = false;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids.filter(k => k != null));
    return el;
  };
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
    .back{position:fixed;inset:0;z-index:2147483646;background:#0008;display:flex;align-items:flex-end;justify-content:center}
    .box{width:100%;max-width:560px;height:min(76%,560px);display:flex;flex-direction:column;background:#10171c;color:#f1f5f7;border-radius:20px 20px 0 0;padding:6px 14px 12px;touch-action:manipulation}
    header{display:flex;align-items:center;gap:4px;min-height:52px}h2{flex:1;min-width:0;margin:0;font-size:18px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    button{min-width:44px;min-height:44px;border:0;border-radius:12px;background:none;color:#7dd3fc;font-size:15px;font-weight:600;padding:0 12px}button:active{background:#26333c}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #7dd3fc;outline-offset:-2px}
    button.x{color:#f1f5f7;font-size:18px;padding:0}
    textarea,input{width:100%;border:1px solid #33414b;border-radius:14px;background:#182127;color:#f1f5f7;font-size:16px;line-height:1.45;padding:12px;user-select:text;-webkit-user-select:text}
    textarea{flex:1;min-height:80px;resize:none}input{height:46px;padding:0 14px;margin-bottom:8px}::placeholder{color:#8b9aa3}
    .low{display:flex;align-items:center;gap:6px;min-height:48px;font-size:13px;color:#c3ced5}.low span{flex:1}
    .list{flex:1;overflow:auto;overscroll-behavior:contain;margin:0 -4px}.item{display:block;width:100%;text-align:left;color:#f1f5f7;background:#182127;margin:0 0 8px;padding:10px 14px;min-height:60px;border-radius:14px}
    .item b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.item i{font-style:normal;font-weight:400;font-size:14px;color:#c3ced5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
    .none{color:#c3ced5;font-size:15px;line-height:1.5;padding:16px 6px;white-space:pre-line}[hidden]{display:none !important}`;
  function build() {
    host = make("div", { id: "wak-chat-notes" });
    const shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
    sheet.textContent = CSS;
    const file = make("input", { type: "file", accept: ".json,application/json", hidden: "", onchange: e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) bringBack(f); } });
    ui = {
      file, title: make("h2"),
      text: make("textarea", { maxlength: MAX_TEXT, placeholder: "Na przykład: urodziny, adres, co obiecałeś…", "aria-label": "Treść notatki", oninput: () => { forget(); dirty = true; ui.state.textContent = "Zapisuję…"; clearTimeout(timer); timer = setTimeout(flush, 400); } }),
      state: make("span", { role: "status" }),
      drop: make("button", { type: "button", "data-act": "delete", onclick: drop }, "Usuń"),
      all: make("button", { type: "button", "data-act": "all", onclick: () => { flush(); show({ list: true, from: view }); } }, "Wszystkie"),
      search: make("input", { type: "search", placeholder: "Szukaj w notatkach", "aria-label": "Szukaj w notatkach", oninput: draw }),
      list: make("div", { class: "list" }),
      out: make("button", { type: "button", "data-act": "export", onclick: takeOut }, "Zapisz kopię"),
      into: make("button", { type: "button", "data-act": "import", onclick: () => file.click() }, "Wczytaj kopię")
    };
    ui.one = make("div", { style: "display:contents" }, ui.text, make("div", { class: "low" }, ui.state, ui.drop, ui.all));
    ui.many = make("div", { style: "display:contents" }, ui.search, ui.list, make("div", { class: "low" }, ui.out, ui.into, file));
    ui.box = make("div", { class: "box", role: "dialog", "aria-modal": "true", "aria-label": "Notatki" },
      make("header", {}, ui.title, make("button", { type: "button", class: "x", "data-act": "close", "aria-label": "Zamknij", onclick: back }, "✕")), ui.one, ui.many);
    const shade = make("div", { class: "back" }, ui.box);
    shade.addEventListener("click", e => { if (e.target === shade) close(); });
    // Strona nie może przejąć pisania ani gestów z tego okna.
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "pointermove", "touchstart", "touchmove", "touchend", "keydown", "keyup", "keypress", "beforeinput", "input", "paste", "copy", "cut", "focusin", "focusout", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
    host.addEventListener("keydown", e => { if (e.key === "Escape") back(); });
    shadow.append(sheet, shade);
  }
  function show(next) {
    if (!host) build();
    view = next;
    if (!host.isConnected) { document.documentElement.append(host); try { window.WAk?.setOverlayOpen?.(true); } catch (_) {} }
    if (next.list) ui.search.value = next.search || "";
    else { const note = find(next.chat); ui.text.value = note?.text || ""; dirty = false; }
    draw();
    if (!next.list && !ui.text.value && !broken) ui.text.focus({ preventScroll: true }); // gotową notatkę najpierw się czyta
  }
  function draw() {
    if (!view) return;
    ui.one.hidden = !!view.list; ui.many.hidden = !view.list;
    ui.one.style.display = view.list ? "none" : "contents"; ui.many.style.display = view.list ? "contents" : "none";
    ui.text.disabled = broken;
    if (!view.list) {
      const note = find(view.chat);
      ui.title.textContent = view.chat.title || "Notatka";
      ui.drop.hidden = !note;
      if (!dirty) ui.state.textContent = broken ? "Nie udało się odczytać notatek. Wczytaj kopię." : note ? "Zapisano, tylko w tym telefonie" : "Zostanie tylko w tym telefonie";
      return;
    }
    ui.title.textContent = "Wszystkie notatki" + (notes.length ? " (" + notes.length + ")" : "");
    const q = same(ui.search.value).toLowerCase(), hits = notes.filter(n => !q || (n.title + " " + n.text).toLowerCase().includes(q)).sort((a, b) => b.at - a.at);
    ui.search.hidden = !notes.length; ui.out.hidden = !notes.length;
    ui.list.replaceChildren(...hits.map(n => make("button", { type: "button", class: "item", onclick: () => show({ chat: { ids: n.ids, title: n.title }, from: { list: true, search: ui.search.value } }) }, make("b", {}, n.title || "Rozmowa"), make("i", {}, n.text))),
      ...(hits.length ? [] : [make("div", { class: "none" }, broken ? "Nie udało się odczytać notatek. Plik zostaje bez zmian. Możesz wczytać kopię." : q ? "Nic nie znaleziono." : "Nie masz jeszcze notatek.\nOtwórz rozmowę i dotknij ikonki kartki u góry.")]));
  }
  function flush() {
    clearTimeout(timer);
    if (!dirty || !view || view.list) return;
    dirty = false;
    const ok = write(view.chat, ui.text.value);
    draw();
    if (!ok) { dirty = true; ui.state.textContent = "Nie udało się zapisać. Skopiuj tekst."; toast("Notatka nie zapisała się"); }
    button();
  }
  let undo = null;
  function drop() {
    if (undo) { // drugie dotknięcie tego samego przycisku cofa
      const { chat, text } = undo; undo = null; ui.drop.textContent = "Usuń";
      ui.text.value = text; dirty = true; flush(); return;
    }
    clearTimeout(timer);
    const note = find(view.chat);
    if (!note) return;
    undo = { chat: view.chat, text: ui.text.value };
    ui.text.value = ""; dirty = false;
    const ok = write(view.chat, "");
    draw(); button();
    ui.state.textContent = ok ? "Usunięto" : "Nie udało się usunąć";
    ui.drop.hidden = false; ui.drop.textContent = "Cofnij";
  }
  function forget() { undo = null; if (ui) ui.drop.textContent = "Usuń"; }
  function close() { if (!host?.isConnected) return; flush(); forget(); view = null; host.remove(); try { window.WAk?.setOverlayOpen?.(window.__wakHubInList?.() === true); } catch (_) {} button(); }
  function back() { flush(); forget(); if (view?.from) show(view.from.chat ? { chat: view.from.chat } : view.from); else close(); }
  let waiting = 0;
  /** Gdy strona dopiero wczytuje rozmowę, notatka otworzy się sama, chyba że w tym czasie ją zmienisz. */
  function openNote() {
    const turn = ++waiting, main = document.getElementById("main"), name = () => main?.querySelector("header span[title]")?.getAttribute("title"), wanted = name(), until = Date.now() + 6000;
    const look = () => {
      if (turn !== waiting || !main?.isConnected || !main.offsetWidth || name() !== wanted) return;
      const chat = chatNow();
      if (chat) { show({ chat }); return; }
      if (Date.now() < until) setTimeout(look, 80);
      else toast("Nie udało się rozpoznać tej rozmowy");
    };
    look();
  }

  // ------------------------------------------------------------- kopia
  function takeOut() {
    if (!window.WAk?.saveBase64File) { toast("Kopia działa tylko w aplikacji WAk"); return; }
    const reader = new FileReader(), day = new Date().toISOString().slice(0, 10);
    reader.onload = () => window.WAk.saveBase64File(String(reader.result), "WAk-notatki-" + day + ".json", "application/json");
    reader.readAsDataURL(new Blob([pack()], { type: "application/json" }));
  }
  async function bringBack(file) {
    let list;
    try { if (file.size > 60e6) throw Error("size"); list = parse(await file.text()); } catch (_) { toast("To nie jest kopia notatek WAka"); return; }
    const before = notes, wasBroken = broken;
    let added = 0;
    notes = notes.map(n => ({ ...n }));
    for (const n of list) {
      const mine = notes.find(m => m.ids.some(id => n.ids.includes(id)));
      if (!mine) { notes.push(n); added++; }
      else if (mine.text !== n.text && !mine.text.includes(n.text)) { // nic nie ginie: obie treści
        mine.text = clip(mine.text + "\n\n" + n.text, MAX_TEXT); mine.at = Date.now(); added++;
      }
    }
    broken = false;
    if (!save()) { notes = before; broken = wasBroken; toast("Nie udało się wczytać kopii"); return; }
    toast(added ? "Wczytano notatki: " + added : "Wszystkie te notatki już masz");
    draw(); button();
  }

  // ------------------------------------------------------------- pilnowanie
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__chatNotes) return;
    const wrapped = () => { if (!host?.isConnected) return typeof prev === "function" ? prev() : false; back(); return true; };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__chatNotes = true;
    window.__wakHandleBack = wrapped;
  }
  let queued = 0;
  const later = () => { queued ||= setTimeout(() => { queued = 0; button(); }, 200); };
  new MutationObserver(list => {
    if (!list.every(m => m.target.nodeType === 1 && (m.target.closest(`#${BTN}, [id^="wak-"]`) || m.target.closest('[role="row"]')))) later();
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("wak-screen", () => button()); // kartka jest od pierwszej klatki czatu
  setInterval(() => { if (document.hidden) return; button(); hookBack(); }, 2000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
  addEventListener("pagehide", flush);
  (window.__wakHubTools ||= {})[FILE] = () => { show({ list: true }); return true; };
  hookBack(); button();
})();
