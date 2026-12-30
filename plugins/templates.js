/* Szablony: własne gotowe teksty. Dotknięcie wpisuje tekst w pole wiadomości, a wysyłasz zawsze sam.
 * Teksty zostają w tym telefonie. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakTemplatesV1) return;
  window.__wakTemplatesV1 = true;

  const FILE = "templates.js", NAME = "templates", KEY = "wak_templates_v1", BTN = "wak-tpl-btn", MAX = 60, MAX_TEXT = 2000;
  const FIRST = ["Oddzwonię za 10 minut.", "Jestem w drodze.", "Nie mogę teraz rozmawiać, napisz.", "Dam znać później."];
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };

  // ------------------------------------------------------------- pamięć
  // Plik w aplikacji przetrwa wylogowanie z WhatsAppa; w starszym WAku pamięć strony.
  const app = typeof window.WAk?.storeGet === "function" && typeof window.WAk?.storeSet === "function";
  let list = FIRST.slice(), broken = false;
  try {
    const raw = app ? window.WAk.storeGet(NAME) : localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data?.type !== "szablony" || !Array.isArray(data.list)) throw Error("format");
      list = data.list.filter(t => typeof t === "string" && t.trim()).map(t => t.slice(0, MAX_TEXT)).slice(0, MAX);
    }
  } catch (_) { broken = true; list = []; } // nieczytelnego pliku nie nadpisujemy
  function save(next) {
    if (broken) return false;
    const raw = JSON.stringify({ app: "WAk", type: "szablony", v: 1, list: next });
    try { if (app) { if (window.WAk.storeSet(NAME, raw) !== true) return false; } else localStorage.setItem(KEY, raw); } catch (_) { return false; }
    list = next;
    return true;
  }

  // ------------------------------------------------------------- pole wiadomości
  const field = () => document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
  const plain = s => String(s || "").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
  const textOf = box => plain(box?.innerText || box?.textContent);
  const person = () => document.querySelector("#main header span[title]")?.getAttribute("title") || "";
  const pause = ms => new Promise(ok => setTimeout(ok, ms));
  function caretToEnd(box) {
    const range = document.createRange(), sel = getSelection();
    range.selectNodeContents(box); range.collapse(false);
    sel.removeAllRanges(); sel.addRange(range);
  }
  /** Wpisuje tak, jak robi to klawiatura albo wklejanie, więc WhatsApp widzi zwykły tekst. Niczego nie wysyła. */
  async function insert(text, where) {
    const box = field();
    if (!box || where && (box !== where.box || person() !== where.name)) { toast("Otwórz rozmowę, w której chcesz użyć szablonu"); return false; }
    const before = textOf(box), wanted = plain(before + " " + text), done = () => textOf(field()) === wanted || textOf(field()) === plain(before + text);
    const value = before && !/\s$/.test(box.innerText || "") ? " " + text : text;
    box.focus({ preventScroll: true });
    caretToEnd(box);
    await pause(30); // edytor WhatsAppa musi zobaczyć nowe miejsce kursora
    if (field() !== box) return false;
    const steps = [
      () => document.execCommand("insertText", false, value),
      () => { const data = new DataTransfer(); data.setData("text/plain", value); box.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true })); }
    ];
    if (value.includes("\n")) steps.reverse(); // Enter w środku tekstu jest pewny tylko przy wklejaniu
    for (const step of steps) {
      try { step(); } catch (_) {}
      for (let i = 0; i < 8 && !done(); i++) await pause(30);
      await pause(90); // edytor potrafi wycofać tekst, którego nie przyjął
      if (done()) return true;
      if (field() !== box || textOf(box) !== before) break; // coś się wpisało: nie dokładaj drugi raz
    }
    toast(textOf(field()) === before ? "Nie udało się wpisać szablonu" : "Sprawdź tekst przed wysłaniem");
    return false;
  }

  // ------------------------------------------------------------- przycisk przy polu pisania
  const NS = "http://www.w3.org/2000/svg";
  function icon(d) {
    const svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); path.setAttribute("d", d); svg.append(path);
    return svg;
  }
  const QUICK = "M4 5.5h16v10.500h-9l-4 3.500v-3.500H4zM13 7.500l-3 3.700h4l-3 3.300";
  const style = document.createElement("style");
  style.textContent = `#${BTN}{position:absolute;z-index:3;width:40px;height:40px;margin:0;padding:8px;border:0;border-radius:50%;background:transparent;color:#aebac1;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    #${BTN}[hidden]{display:none !important}#${BTN} svg{width:24px;height:24px;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
    #${BTN}:active{opacity:.6}#${BTN}:focus-visible{outline:2px solid #7dd3fc}`;
  (document.head || document.documentElement).append(style);
  /** Leży nad pustym końcem pola, więc niczego nie przesuwa. Gdy piszesz, znika. */
  function button() {
    const box = field(), footer = box?.closest("footer");
    let btn = document.getElementById(BTN);
    if (!footer) { btn?.remove(); return; }
    if (btn && btn.parentElement !== footer) { btn.remove(); btn = null; }
    if (!btn) {
      btn = document.createElement("button");
      btn.id = BTN; btn.type = "button"; btn.hidden = true; btn.setAttribute("aria-label", "Szablony"); btn.append(icon(QUICK));
      for (const n of ["touchstart", "pointerdown", "mousedown"]) btn.addEventListener(n, e => e.stopPropagation(), { passive: true });
      btn.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); show(); });
      footer.append(btn);
    }
    const b = box.getBoundingClientRect(), text = textOf(box);
    let near = null, edge = Infinity;
    if (b.width > 110 && (!text || /^(wpisz wiadomość|type a message)$/i.test(text)))
      for (const el of footer.querySelectorAll('button, [role="button"]')) {
        const r = el === btn ? null : el.getBoundingClientRect();
        if (r?.width > 20 && r.height > 20 && r.left >= b.right - 24 && r.left < edge && r.bottom > b.top && r.top < b.bottom) { near = r; edge = r.left; }
      }
    if (!near) { if (!btn.hidden) btn.hidden = true; return; }
    if (btn.hidden) btn.hidden = false;
    const base = (btn.offsetParent || document.documentElement).getBoundingClientRect();
    const place = { left: Math.round(edge - 42 - base.left) + "px", bottom: Math.round(base.bottom - near.bottom + (near.height - 40) / 2) + "px" };
    for (const k in place) if (btn.style[k] !== place[k]) btn.style[k] = place[k];
    const like = Array.from(footer.querySelectorAll('button, [role="button"]')).find(el => el !== btn && el.offsetWidth && el.querySelector("svg") && el.getBoundingClientRect().right <= b.left + 24);
    const color = like && getComputedStyle(like).color;
    if (color && btn.dataset.color !== color) { btn.dataset.color = color; btn.style.color = color; }
  }

  // ------------------------------------------------------------- okno
  let host = null, ui = null, target = null, editing = -1, picked = false;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids.filter(k => k != null));
    return el;
  };
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}[hidden]{display:none !important}
    .back{position:fixed;inset:0;z-index:2147483646;background:#0008;display:flex;align-items:flex-end;justify-content:center}
    .box{width:100%;max-width:560px;max-height:min(76%,560px);display:flex;flex-direction:column;background:#10171c;color:#f1f5f7;border-radius:20px 20px 0 0;padding:6px 14px 14px;touch-action:manipulation}
    header{display:flex;align-items:center;min-height:52px}h2{flex:1;margin:0;font-size:18px;font-weight:600}
    button{min-width:44px;min-height:44px;border:0;border-radius:12px;background:none;color:#7dd3fc;font-size:15px;font-weight:600;padding:0 12px}button:active{background:#26333c}button:focus-visible,textarea:focus-visible{outline:2px solid #7dd3fc;outline-offset:-2px}
    .x{color:#f1f5f7;font-size:18px;padding:0}.hint{margin:0 2px 10px;font-size:14px;line-height:1.4;color:#c3ced5}
    .list{overflow:auto;overscroll-behavior:contain}.item{display:flex;gap:6px;margin-bottom:8px}
    .use{flex:1;min-width:0;min-height:50px;padding:10px 14px;text-align:left;color:#f1f5f7;background:#182127;font-size:15px;font-weight:400;line-height:1.4;border-radius:14px}
    .use span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;white-space:pre-line}
    .pen{flex:0 0 50px;background:#182127;border-radius:14px;font-size:17px;padding:0}
    textarea{width:100%;height:130px;resize:none;border:1px solid #33414b;border-radius:14px;background:#182127;color:#f1f5f7;font-size:16px;line-height:1.45;padding:12px;user-select:text;-webkit-user-select:text}textarea::placeholder{color:#8b9aa3}
    .low{display:flex;gap:8px;margin-top:10px}.low button{flex:1;background:#1b262d}.low .main{background:#7dd3fc;color:#08202e}.low .main:active{background:#5cc0ee}`;
  function build() {
    host = make("div", { id: "wak-templates" });
    const shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
    sheet.textContent = CSS;
    ui = {
      title: make("h2"), hint: make("p", { class: "hint", role: "status" }), list: make("div", { class: "list" }),
      text: make("textarea", { maxlength: MAX_TEXT, placeholder: "Na przykład: Będę za 15 minut.", "aria-label": "Treść szablonu" }),
      add: make("button", { type: "button", class: "main", "data-act": "add", onclick: () => edit(list.length) }, "Dodaj szablon"),
      drop: make("button", { type: "button", "data-act": "delete", onclick: () => { if (save(list.filter((_, i) => i !== editing))) edit(-1); else failed(); } }, "Usuń"),
      keep: make("button", { type: "button", class: "main", "data-act": "save", onclick: keep }, "Zapisz")
    };
    ui.many = make("div", { class: "low" }, ui.add); ui.one = make("div", { class: "low" }, ui.drop, ui.keep);
    ui.box = make("div", { class: "box", role: "dialog", "aria-modal": "true", "aria-label": "Szablony" },
      make("header", {}, ui.title, make("button", { type: "button", class: "x", "data-act": "close", "aria-label": "Zamknij", onclick: back }, "✕")), ui.hint, ui.list, ui.text, ui.many, ui.one);
    const shade = make("div", { class: "back" }, ui.box);
    shade.addEventListener("click", e => { if (e.target === shade && editing < 0) close(); });
    // Strona nie może przejąć pisania ani gestów z tego okna.
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "pointermove", "touchstart", "touchmove", "touchend", "keydown", "keyup", "keypress", "beforeinput", "input", "paste", "copy", "cut", "focusin", "focusout", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
    host.addEventListener("keydown", e => { if (e.key === "Escape") back(); });
    shadow.append(sheet, shade);
  }
  function show() {
    if (!host) build();
    const box = field();
    target = box?.offsetWidth ? { box, name: person() } : null;
    picked = false;
    if (!host.isConnected) { document.documentElement.append(host); try { window.WAk?.setOverlayOpen?.(true); } catch (_) {} }
    edit(-1);
  }
  const failed = () => { ui.hint.hidden = false; ui.hint.textContent = "Nie udało się zapisać. Spróbuj jeszcze raz."; };
  /** -1: lista, w innym razie edycja szablonu o tym numerze (list.length to nowy). */
  function edit(index) {
    editing = index;
    const one = index >= 0;
    ui.title.textContent = !one ? "Szablony" : index < list.length ? "Zmień szablon" : "Nowy szablon";
    ui.hint.hidden = one && !broken;
    ui.hint.textContent = broken ? "Nie udało się odczytać szablonów. Plik zostaje bez zmian." : !list.length ? "Nie masz jeszcze szablonów." : target ? "Dotknij, żeby wpisać w pole wiadomości. Wysyłasz sam." : "W rozmowie otworzysz je przyciskiem przy mikrofonie.";
    ui.list.hidden = one; ui.many.hidden = one || broken; ui.text.hidden = ui.one.hidden = !one;
    ui.add.hidden = list.length >= MAX; ui.drop.hidden = index >= list.length;
    if (one) { ui.text.value = list[index] || ""; ui.text.focus({ preventScroll: true }); return; }
    ui.list.replaceChildren(...list.map((text, i) => make("div", { class: "item" },
      make("button", { type: "button", class: "use", onclick: () => target ? use(text) : edit(i) }, make("span", {}, text)),
      make("button", { type: "button", class: "pen", "aria-label": "Zmień: " + text.slice(0, 40), onclick: () => edit(i) }, "✎"))));
  }
  function keep() {
    const text = ui.text.value.trim(), next = list.slice();
    if (!text) { ui.text.focus(); return; }
    next[editing] = text;
    if (save(next)) edit(-1); else failed();
  }
  async function use(text) {
    if (picked) return; // szybkie podwójne dotknięcie wpisuje raz
    picked = true;
    const where = target;
    close();
    await insert(text, where);
    button();
  }
  function close() { if (!host?.isConnected) return; host.remove(); editing = -1; target = null; try { window.WAk?.setOverlayOpen?.(window.__wakHubInList?.() === true); } catch (_) {} }
  function back() { if (editing >= 0) edit(-1); else close(); }

  // ------------------------------------------------------------- pilnowanie
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__templates) return;
    const wrapped = () => { if (!host?.isConnected) return typeof prev === "function" ? prev() : false; back(); return true; };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__templates = true;
    window.__wakHandleBack = wrapped;
  }
  let queued = 0;
  const later = () => { queued ||= setTimeout(() => { queued = 0; button(); }, 150); };
  new MutationObserver(records => {
    if (records.some(r => { const el = r.target.nodeType === 1 ? r.target : r.target.parentElement; return el && !el.closest(`#${BTN}`) && (el.closest("footer") || el.querySelector?.("#main")); })) later();
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("input", e => { if (e.target.closest?.("#main footer")) button(); }, true);
  window.addEventListener("wak-screen", button);
  window.addEventListener("resize", later);
  setInterval(() => { if (document.hidden) return; button(); hookBack(); }, 2000);
  (window.__wakHubTools ||= {})[FILE] = () => { show(); return true; };
  hookBack(); button();
})();
