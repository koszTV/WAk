/* Menu dodatków na iPhonie. Otwiera je pingwin nad listą czatów. */
(() => {
  "use strict";
  const own = window.__wakIOS;
  if (!own || !window.WAk || window.__wakOpenHub) return;
  const make = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (v != null) el.setAttribute(k, v); el.append(...kids.filter(k => k != null)); return el; };
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:-apple-system,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
    .page{position:fixed;inset:0;z-index:2147483645;display:flex;flex-direction:column;background:#0f1522;color:#f1f5f7}header{display:flex;align-items:center;gap:8px;padding:10px 8px 10px 18px}h1{flex:1;margin:0;font-size:22px}
    button{min-height:44px;border:0;border-radius:12px;background:#22304a;color:#7dd3fc;font-size:15px;font-weight:600;padding:0 14px}button:active{opacity:.6}.x{min-width:44px;background:none;color:#f1f5f7;font-size:18px;padding:0}
    .list{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:0 14px 20px}.item{display:flex;align-items:center;gap:12px;margin-bottom:8px;padding:12px;border-radius:16px;background:#172033}.icon{font-size:22px;width:30px;text-align:center}.text{flex:1;min-width:0}
    b{display:block;font-size:16px}small{display:block;margin-top:2px;font-size:13px;line-height:1.35;color:#b6c2ca}.sw{flex:0 0 50px;width:50px;min-height:30px;height:30px;padding:0;border-radius:15px;background:#3b4a54;position:relative}.sw::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .15s}.sw[aria-checked=true]{background:#38bdf8}.sw[aria-checked=true]::after{transform:translateX(20px)}
    .up{margin-bottom:12px;padding:14px;border-radius:16px;background:#172033}.up.new{background:#12324a}.up ul{margin:8px 0 0;padding-left:18px;font-size:14px;line-height:1.45}.up .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.up .do{background:#7dd3fc;color:#08202e}
    .go{margin:0 14px 14px;min-height:50px;background:#7dd3fc;color:#08202e}.foot{padding:4px 4px 0;font-size:13px;line-height:1.45;color:#b6c2ca}`;
  let host = null, changed = false;
  const at = new Map(own.list.map(p => [p.file, own.isOn(p)]));
  function close() { if (!host) return false; host.remove(); host = null; own.onPack = null; return true; }
  /** Aktualizacja samych dodatków, bez wgrywania aplikacji od nowa. */
  function updates() {
    const box = make("div", { class: "up", "aria-live": "polite" });
    const draw = () => {
      const s = own.packState, n = own.news, busy = /^(check|install|restore)$/.test(s);
      box.className = "up" + (n.length ? " new" : "");
      const title = s === "install" ? "Pobieram i sprawdzam dodatki…" : s === "restore" ? "Przywracam…" : s === "check" ? "Sprawdzam aktualizację…" : s === "error" ? "Nie udało się" : n.length ? "Jest aktualizacja dodatków" : s === "checked" ? "Masz najnowsze dodatki" : "Aktualizacja dodatków";
      const from = own.pack?.downloaded ? "Pobrane z GitHuba · " + own.pack.revision.slice(0, 7) : "Wgrane razem z aplikacją";
      box.replaceChildren(make("b", {}, title), make("small", {}, s === "error" ? own.packText : from));
      if (n.length && !busy) box.append(make("ul", {}, ...n.map(i => make("li", {}, i.name + (i.version ? " " + i.version : "") + (i.changes ? ": " + i.changes : "")))));
      if (busy) return;
      box.append(make("div", { class: "row" },
        n.length ? make("button", { type: "button", class: "do", "data-act": "install", onclick: () => own.askPack("install") }, "Zainstaluj i przeładuj") : make("button", { type: "button", "data-act": "check", onclick: () => own.askPack("check") }, "Sprawdź teraz"),
        own.pack?.downloaded ? make("button", { type: "button", "data-act": "restore", onclick: () => own.askPack("restore") }, "Wróć do wersji z aplikacji") : null));
    };
    own.onPack = draw; draw();
    return box;
  }
  function open() {
    if (host) return;
    host = make("div", { id: "wak-ios-hub" });
    const shadow = host.attachShadow({ mode: "open" }), sheet = make("style"), list = make("div", { class: "list" }), page = make("div", { class: "page", role: "dialog", "aria-label": "WAk Hub" });
    sheet.textContent = CSS;
    const go = make("button", { class: "go", type: "button", "data-act": "reload", onclick: () => location.reload() }, "Zastosuj zmiany");
    go.style.display = changed ? "" : "none";
    list.append(updates());
    for (const item of own.list.filter(p => p.optional)) {
      const tool = window.__wakHubTools?.[item.file] || (item.file === "ghost-mode.js" && window.__wakHubOpenGhost), broken = own.broken.includes(item.file);
      const sw = make("button", { type: "button", class: "sw", role: "switch", "aria-checked": String(own.isOn(item)), "aria-label": item.name, onclick: () => {
        const on = sw.getAttribute("aria-checked") !== "true";
        if (!own.pick(item.file, on)) { window.WAk.toast("Nie udało się zapisać"); return; }
        sw.setAttribute("aria-checked", String(on)); changed = own.list.some(p => own.isOn(p) !== at.get(p.file)); go.style.display = changed ? "" : "none";
      } });
      list.append(make("div", { class: "item", "data-file": item.file }, make("span", { class: "icon", "aria-hidden": "true" }, item.icon || "🧩"), make("div", { class: "text" }, make("b", {}, item.name), make("small", {}, broken ? "Ten dodatek nie działa jeszcze na iPhonie" : item.description || "")),
        tool && !broken ? make("button", { type: "button", "data-open": item.file, onclick: () => { close(); tool(); } }, "Otwórz") : null, sw));
    }
    list.append(make("p", { class: "foot" }, "WAk " + own.version + " na iPhone'a, wersja próbna. Powiadomienia o wiadomościach nie działają, gdy aplikacja jest zamknięta."));
    page.append(make("header", {}, make("h1", {}, "🐧 WAk Hub"), make("button", { type: "button", class: "x", "aria-label": "Zamknij", onclick: close }, "✕")), list, go);
    shadow.append(sheet, page);
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchmove", "touchend"]) host.addEventListener(n, e => e.stopPropagation());
    document.documentElement.append(host);
  }
  window.__wakOpenHub = open;
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__iosHub) return;
    const wrapped = () => close() || (typeof prev === "function" ? prev() : false);
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__iosHub = true; window.__wakHandleBack = wrapped;
  }
  hookBack(); setInterval(hookBack, 2000);
  // Gdyby pingwin nad listą się nie pojawił, do menu prowadzi mały przycisk.
  let pin = null;
  setInterval(() => {
    const top = document.getElementById("wak-hub-top"), seen = !!top && top.offsetWidth > 0, list = !!document.getElementById("pane-side") && !document.documentElement.classList.contains("wak-mode-chat");
    if (seen || !list) { pin?.remove(); pin = null; return; }
    if (!pin) { pin = make("button", { type: "button", id: "wak-ios-pin", "aria-label": "WAk Hub", style: "position:fixed;right:14px;bottom:150px;z-index:9000;width:48px;height:48px;border-radius:50%;border:2px solid #0ea5e9;background:#0f172a;font-size:22px", onclick: open }, "🐧"); pin.wait = Date.now() + 9000; }
    if (!pin.isConnected && Date.now() > pin.wait) document.documentElement.append(pin);
  }, 1500);
})();
