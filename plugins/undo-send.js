/* Cofnij wysłanie: po dotknięciu „Wyślij” wiadomość czeka kilka sekund w polu pisania i dopiero wtedy wychodzi.
 * Do tego czasu nic nie opuszcza telefonu, więc rozmówca nie zobaczy nawet „usunięto wiadomość”.
 * Sam przycisk „Wyślij” naciska WhatsApp jak zwykle: ten skrypt tylko opóźnia Twoje dotknięcie, raz na wiadomość. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakUndoSendV1) return;
  window.__wakUndoSendV1 = true;

  const FILE = "undo-send.js", NAME = "undo-send", KEY = "wak_undo_send_v1", TIMES = [3, 5, 10];
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };
  const app = typeof window.WAk?.storeGet === "function" && typeof window.WAk?.storeSet === "function";
  let seconds = 5;
  try { const s = JSON.parse((app ? window.WAk.storeGet(NAME) : localStorage.getItem(KEY)) || "{}").seconds; if (TIMES.includes(s)) seconds = s; } catch (_) {}
  function choose(s) {
    const raw = JSON.stringify({ seconds: s });
    try { if (app ? window.WAk.storeSet(NAME, raw) !== true : (localStorage.setItem(KEY, raw), false)) throw Error("save"); seconds = s; }
    catch (_) { toast("Nie udało się zapisać"); }
  }

  const field = () => document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
  const textOf = box => String(box?.innerText || box?.textContent || "").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
  // Emoji i wzmianki bywają obrazkami, więc sam tekst nie wystarczy do porównania.
  const contentOf = box => textOf(box) + "|" + Array.from(box?.querySelectorAll?.("img") || []).map(i => i.getAttribute("data-plain-text") || i.alt || "").join("");
  const hasContent = box => contentOf(box) !== "|" && !/^(wpisz wiadomość|type a message)\|$/i.test(contentOf(box));
  const person = () => document.querySelector("#main header span[title]")?.getAttribute("title") || "";
  function isSend(btn) {
    const label = (btn.getAttribute("aria-label") || "") + " " + (btn.title || "");
    if (/zaplanuj|schedul|później|later|głosow|voice/i.test(label)) return false;
    return /wyślij|\bsend\b/i.test(label) || !!btn.querySelector('[data-icon*="send" i]');
  }
  function sendButton() {
    const all = Array.from(document.querySelectorAll('#main footer button, #main footer [role="button"]')).filter(b => b.offsetWidth && isSend(b));
    return all.find(b => b.classList.contains("wak-send-fab")) || all[all.length - 1] || null;
  }

  // ------------------------------------------------------------- odliczanie
  let wait = null, passing = false;
  /** Zwraca true, gdy wiadomość została przekazana do wysłania. Tylko ta sama rozmowa i ten sam tekst. */
  function sendNow() {
    const now = wait;
    if (!now) return false;
    stop();
    const box = field(), btn = sendButton();
    if (!box || box !== now.box || person() !== now.name) { toast("Nie wysłano. Tekst czeka w rozmowie: " + (now.name || "poprzednia")); return false; }
    if (contentOf(box) !== now.content) { toast("Nie wysłano, bo tekst się zmienił"); return false; }
    if (!btn || btn.disabled) { toast("Nie wysłano. Dotknij „Wyślij” jeszcze raz"); return false; }
    passing = true;
    try { btn.click(); } finally { passing = false; }
    return true;
  }
  function stop() {
    if (!wait) return;
    clearInterval(wait.tick);
    wait = null;
    bar?.remove();
  }
  function begin(box) {
    const now = wait = { box, name: person(), content: contentOf(box), at: Date.now(), until: Date.now() + seconds * 1000, tick: 0 };
    now.tick = setInterval(() => { if (wait !== now) return; if (Date.now() >= now.until) sendNow(); else draw(); }, 100);
    draw();
  }

  window.addEventListener("click", e => {
    if (passing) return;
    const btn = e.target?.closest?.('#main footer button, #main footer [role="button"]');
    if (btn && isSend(btn) && btn === sendButton() && !btn.closest('[data-wak-media-editor], [data-wak-vsf-editor]')) {
      const box = field();
      if (!box || !hasContent(box)) return; // głosówka albo coś, czego nie znamy: bez zmian
      // Drugie dotknięcie: wyślij teraz, zwykłą drogą WhatsAppa. Drżenie palca się nie liczy.
      if (wait && wait.box === box && Date.now() - wait.at > 450) { stop(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
      if (wait?.box !== box) { stop(); begin(box); }
      return;
    }
    // Wychodzisz z rozmowy: wiadomość ma dojść, a nie zostać w polu.
    if (wait && e.target?.closest?.('#wak-back-btn, #wak-bottom-nav, #pane-side [role="listitem"], #pane-side [role="row"], #main header [data-icon*="back"]')) sendNow();
  }, true);
  document.addEventListener("input", e => {
    if (!wait || !wait.box.contains(e.target) || contentOf(wait.box) === wait.content) return;
    stop();
    toast("Zatrzymano wysyłanie, bo zmieniasz tekst");
  }, true);
  // W tle zegary stają, więc nie czekaj.
  document.addEventListener("visibilitychange", () => { if (document.hidden) sendNow(); });
  window.addEventListener("pagehide", sendNow);

  // ------------------------------------------------------------- strzałka przy „Wyślij”
  let bar = null, ring = null;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids);
    return el;
  };
  const BASE = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
    button{min-width:44px;min-height:44px;border:0;border-radius:12px;background:none;color:#7dd3fc;font-size:15px;font-weight:600;padding:0 12px;touch-action:manipulation}button:active{background:#26333c}button:focus-visible{outline:2px solid #7dd3fc;outline-offset:-2px}`;
  function shell(id, css, ...kids) {
    const host = make("div", { id }), shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
    sheet.textContent = BASE + css;
    shadow.append(sheet, ...kids);
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchmove", "touchend", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
    return host;
  }
  const SIZE = 40, ROUND = 2 * Math.PI * 17.5;
  function shape(tag, attrs) { const el = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; }
  /** Mały przycisk w polu pisania, nad zegarem WhatsAppa. Rozmowy nie zasłania; ubywające kółko pokazuje czas. */
  function draw() {
    if (!bar) {
      const svg = shape("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" });
      ring = shape("circle", { cx: 20, cy: 20, r: 17.5, class: "ring", "stroke-dasharray": ROUND.toFixed(1), transform: "rotate(-90 20 20)" });
      svg.append(ring, shape("path", { d: "M17 24l-5-5 5-5M12 19h9.500a4.500 4.500 0 0 1 0 9H19" }));
      bar = shell("wak-undo-send", `.undo{position:fixed;z-index:2147483000;width:${SIZE}px;height:${SIZE}px;min-width:0;min-height:0;padding:0;border-radius:50%;background:#10171c;color:#f1f5f7}
        .undo::before{content:"";position:absolute;inset:-6px -2px -6px -8px}svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.ring{stroke:#7dd3fc}`,
        make("button", { type: "button", class: "undo", "data-act": "undo", "aria-label": "Cofnij wysłanie", onclick: stop }, svg));
      // Dotknięcie strzałki nie chowa klawiatury.
      bar.addEventListener("mousedown", e => e.preventDefault());
    }
    if (!wait) return;
    const left = Math.max(0, wait.until - Date.now()), btn = bar.shadowRoot.querySelector(".undo");
    ring.setAttribute("stroke-dashoffset", (ROUND * (1 - left / (seconds * 1000))).toFixed(1));
    const send = sendButton()?.getBoundingClientRect(), field = wait.box.getBoundingClientRect();
    if (send) {
      // Przycisk między polem a „Wyślij” to zegar. Gdy go nie ma, strzałka staje na końcu pola.
      const clock = Array.from(wait.box.closest("footer")?.querySelectorAll('button, [role="button"]') || []).map(el => el.getBoundingClientRect())
        .filter(r => r.width > 20 && r.width < 70 && r.left >= field.right - 24 && r.right <= send.left + 6 && r.bottom > send.top && r.top < send.bottom).pop();
      const x = Math.min(clock ? clock.left + clock.width / 2 : Infinity, send.left - SIZE / 2 - 3), y = send.top + send.height / 2;
      const place = { left: Math.round(x - SIZE / 2) + "px", top: Math.round(y - SIZE / 2) + "px" };
      for (const k in place) if (btn.style[k] !== place[k]) btn.style[k] = place[k];
    }
    if (!bar.isConnected) document.documentElement.append(bar);
  }

  // ------------------------------------------------------------- ustawienie czasu
  let panel = null;
  function closePanel() { if (!panel) return false; panel.remove(); panel = null; try { window.WAk?.setOverlayOpen?.(window.__wakHubInList?.() === true); } catch (_) {} return true; }
  function openPanel() {
    closePanel();
    const rows = TIMES.map(s => make("button", { type: "button", role: "radio", "data-s": s, "aria-checked": String(s === seconds), onclick: () => { choose(s); for (const b of rows) b.setAttribute("aria-checked", String(Number(b.getAttribute("data-s")) === seconds)); } }, s + " s"));
    const box = make("div", { class: "box", role: "dialog", "aria-modal": "true", "aria-label": "Cofnij wysłanie" },
      make("header", {}, make("h2", {}, "Cofnij wysłanie"), make("button", { type: "button", class: "x", "data-act": "close", "aria-label": "Zamknij", onclick: closePanel }, "✕")),
      make("p", {}, "Ile wiadomość ma czekać, zanim wyjdzie? Cofasz ją strzałką ↩ obok „Wyślij”. Drugie dotknięcie „Wyślij” wysyła od razu, a zmiana tekstu zatrzymuje wysyłanie."),
      make("div", { class: "row", role: "radiogroup", "aria-label": "Czas" }, ...rows),
      make("p", { class: "small" }, "Dotyczy wiadomości tekstowych. Zdjęcia i głosówki wychodzą od razu. Gdy wyjdziesz z rozmowy albo z WAka, wiadomość wyśle się bez czekania."));
    const shade = make("div", { class: "back" }, box);
    shade.addEventListener("click", e => { if (e.target === shade) closePanel(); });
    panel = shell("wak-undo-send-panel", `.back{position:fixed;inset:0;z-index:2147483646;background:#0008;display:flex;align-items:flex-end;justify-content:center}
      .box{width:100%;max-width:560px;background:#10171c;color:#f1f5f7;border-radius:20px 20px 0 0;padding:6px 16px 20px}header{display:flex;align-items:center;min-height:52px}h2{flex:1;margin:0;font-size:18px;font-weight:600}.x{color:#f1f5f7;font-size:18px;padding:0}
      p{margin:0 0 14px;font-size:15px;line-height:1.45}.small{margin:14px 0 0;font-size:14px;color:#c3ced5}.row{display:flex;gap:8px}.row button{flex:1;min-height:50px;background:#182127;color:#f1f5f7;font-size:16px}.row [aria-checked="true"]{background:#7dd3fc;color:#08202e}`, shade);
    document.documentElement.append(panel);
    try { window.WAk?.setOverlayOpen?.(true); } catch (_) {}
  }
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__undoSend) return;
    const wrapped = () => {
      if (closePanel()) return true;
      if (wait && !document.querySelector('[data-wak-emoji-panel="1"]')) sendNow(); // panel emoji: „wstecz” zamyka tylko jego
      return typeof prev === "function" ? prev() : false;
    };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__undoSend = true;
    window.__wakHandleBack = wrapped;
  }
  setInterval(hookBack, 2000);
  (window.__wakHubTools ||= {})[FILE] = () => { openPanel(); return true; };
  hookBack();
})();
