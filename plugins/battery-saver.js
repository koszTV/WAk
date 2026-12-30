/* Oszczędzanie baterii: zamiast ruchomej tapety zwykłe tło, a animacje kończą się od razu. Jeden przełącznik, działa bez przeładowania.
 * Klasę wak-saver na <html> czytają też żywe tapety, płynne przejścia i Theme Studio. */
(() => {
  "use strict";
  if (window.__wakBatterySaver) return;
  window.__wakBatterySaver = true;

  const FILE = "battery-saver.js", KEY = "wak_battery_saver_v1", CLASS = "wak-saver", LOW = 0.3, root = document.documentElement;
  const MODES = [["auto", "Gdy bateria spadnie poniżej 30%", "Włącza się samo. Przy ładowaniu wszystko się rusza."], ["on", "Zawsze", "Najmniej zużytej baterii."], ["off", "Nigdy", "Tapeta i animacje działają zawsze."]];
  let mode = "auto", battery = null;
  try { const was = localStorage.getItem(KEY); if (MODES.some(m => m[0] === was)) mode = was; } catch (_) {}

  // Czas prawie zerowy zamiast wyłączenia: WhatsApp czeka na koniec niektórych animacji. Raz, bo animacja bez końca w takim tempie męczyłaby telefon.
  const style = document.createElement("style");
  style.textContent = `html.${CLASS} *,html.${CLASS} *::before,html.${CLASS} *::after{animation-duration:.01ms !important;animation-delay:0s !important;animation-iteration-count:1 !important;transition-duration:.01ms !important;transition-delay:0s !important;scroll-behavior:auto !important}`;
  (document.head || root).append(style);

  const wanted = () => mode === "on" || mode === "auto" && !!battery && !battery.charging && battery.level < LOW;
  function apply() {
    const on = wanted();
    if (root.classList.contains(CLASS) !== on) { root.classList.toggle(CLASS, on); window.dispatchEvent(new Event("wak-saver")); }
    if (ui) draw();
  }
  navigator.getBattery?.().then(b => { battery = b; b.addEventListener("levelchange", apply); b.addEventListener("chargingchange", apply); apply(); }).catch(() => {});

  // ------------------------------------------------------------- okno
  let host = null, ui = null;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids);
    return el;
  };
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
    .back{position:fixed;inset:0;z-index:2147483646;background:#0008;display:flex;align-items:flex-end;justify-content:center}
    .box{width:100%;max-width:560px;background:#10171c;color:#f1f5f7;border-radius:20px 20px 0 0;padding:6px 14px 18px}
    header{display:flex;align-items:center;min-height:52px}h2{flex:1;margin:0;font-size:18px;font-weight:600}
    button{border:0;border-radius:14px;background:none;color:#f1f5f7;font-size:15px;min-height:44px;min-width:44px}button:focus-visible{outline:2px solid #7dd3fc}
    .now{margin:0 2px 12px;font-size:14px;color:#c3ced5}
    .pick{display:block;width:100%;text-align:left;padding:12px 14px;margin-bottom:8px;background:#182127;border:2px solid transparent;line-height:1.4}
    .pick[aria-checked=true]{border-color:#7dd3fc;background:#1b2a33}.pick b{display:block;font-weight:600}.pick span{font-size:13px;color:#aebac1}`;
  function draw() {
    ui.now.textContent = wanted() ? "Teraz: oszczędza. Zamiast ruchomej tapety jest zwykłe tło, a animacje są wyłączone." : "Teraz: nie oszczędza.";
    for (const b of ui.picks) b.setAttribute("aria-checked", String(b.dataset.mode === mode));
  }
  function show() {
    if (host) return;
    host = make("div", { id: "wak-battery-saver" });
    const shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
    sheet.textContent = CSS;
    const picks = MODES.map(([id, name, text]) => make("button", { type: "button", class: "pick", role: "radio", "data-mode": id, onclick: () => {
      mode = id;
      try { localStorage.setItem(KEY, id); } catch (_) {}
      apply();
    } }, make("b", {}, name), make("span", {}, text)));
    const now = make("p", { class: "now", role: "status" });
    const shade = make("div", { class: "back", onclick: e => { if (e.target === shade) close(); } }, make("div", { class: "box", role: "dialog", "aria-modal": "true", "aria-label": "Oszczędzanie baterii" },
      make("header", {}, make("h2", {}, "Oszczędzanie baterii"), make("button", { type: "button", "data-act": "close", "aria-label": "Zamknij", onclick: close }, "✕")), now, ...picks));
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchmove", "touchend", "keydown", "keyup"]) host.addEventListener(n, e => e.stopPropagation());
    shadow.append(sheet, shade);
    ui = { now, picks };
    root.append(host);
    try { window.WAk?.setOverlayOpen?.(true); } catch (_) {}
    draw();
  }
  function close() {
    if (!host) return;
    host.remove(); host = ui = null;
    try { window.WAk?.setOverlayOpen?.(window.__wakHubInList?.() === true); } catch (_) {}
  }
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__batterySaver) return;
    const wrapped = () => { if (host) { close(); return true; } return typeof prev === "function" ? prev() : false; };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__batterySaver = true;
    window.__wakHandleBack = wrapped;
  }
  (window.__wakHubTools ||= {})[FILE] = () => { hookBack(); show(); return true; };
  apply();
})();
