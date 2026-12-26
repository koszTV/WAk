/* Voice+: sterowanie głosówkami WhatsAppa. Prędkość, przewijanie i wznawianie.
 * Działa na odtwarzaczu, którego i tak używa strona: nie kopiuje, nie zapisuje i nie wysyła nagrań.
 * Pamięta tylko sekundę, na której skończono, pod skrótem identyfikatora wiadomości.
 * Jednorazowe głosówki i dźwięk rozmów telefonicznych są pomijane. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakVoicePlusV1) return;
  window.__wakVoicePlusV1 = true;

  const KEY = "wak_voice_plus_v1", FILE = "voice-plus.js", MIN = 0.5, MAX = 3, KEEP = 300;
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };

  // ------------------------------------------------------------- ustawienia
  const round = v => Math.round(v * 20) / 20;
  const state = { speed: null, resume: true, low: false, bar: true, at: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (Number.isFinite(raw.speed) && raw.speed >= MIN && raw.speed <= MAX) state.speed = round(raw.speed);
    for (const k of ["resume", "low", "bar"]) if (typeof raw[k] === "boolean") state[k] = raw[k];
    for (const [id, v] of Object.entries(raw.at && typeof raw.at === "object" ? raw.at : {}).slice(-KEEP))
      if (/^[a-z0-9]{6,14}$/.test(id) && Array.isArray(v) && v.every(Number.isFinite)) state.at[id] = v.slice(0, 2);
  } catch (_) {}
  function save() {
    const ids = Object.keys(state.at);
    if (ids.length > KEEP) ids.sort((a, b) => state.at[a][1] - state.at[b][1]).slice(0, ids.length - KEEP).forEach(id => delete state.at[id]);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  }
  /** Skrót zamiast identyfikatora: w pamięci nie zostaje żaden numer. */
  function hash(text) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(6, "0");
  }

  // ------------------------------------------------------------- która to wiadomość
  let tap = { at: -9999, row: null, voice: false };
  const rowOf = el => el?.closest?.("#main [data-id]") || el?.closest?.('#main [role="row"]')?.querySelector("[data-id]") || null;
  const PAUSE = '[data-icon*="pause"], [aria-label*="Wstrzymaj"], [aria-label*="Pauz"], [aria-label*="Pause"]';
  const PLAY = '[data-icon*="play"], [aria-label*="Odtwórz"], [aria-label*="Play"]';
  window.addEventListener("click", e => {
    const row = rowOf(e.target);
    tap = { at: performance.now(), row, voice: !!row && !!e.target.closest('button, [role="button"]')?.matches(`:is(${PLAY}), :has(${PLAY})`) };
  }, true);
  const playingRow = () => rowOf(Array.from(document.querySelectorAll("#main [data-id]")).map(r => r.querySelector(PAUSE)).find(Boolean));
  const ONCE = /view[-_ ]?once/i;
  function viewOnce(row) {
    const id = row.getAttribute("data-id") || "";
    try {
      const store = window.require?.("WAWebCollections");
      const msg = store?.Msg?.get?.(id) || store?.Chat?.getActive?.()?.msgs?.getModelsArray?.().find(m => m?.id?.id === id);
      if (msg && (msg.isViewOnce === true || msg.__x_isViewOnce === true || ONCE.test(String(msg.type)) || ONCE.test(String(msg.subtype)))) return true;
    } catch (_) {}
    return Array.from(row.querySelectorAll("[data-icon], [data-testid], [aria-label]")).some(el =>
      ONCE.test(el.getAttribute("data-icon") || "") || ONCE.test(el.getAttribute("data-testid") || "") || /jednoraz|view once/i.test(el.getAttribute("aria-label") || ""));
  }
  const inCall = () => { try { return window.__wakCallAudioTraceV1?.().inCall === true; } catch (_) { return false; } };

  // ------------------------------------------------------------- odtwarzacz
  let cur = null; // { el, key, row, saved, resumedAt }
  let fights = [], hideTimer = 0;
  const length = el => Number.isFinite(el.duration) && el.duration > 0 ? el.duration : el.seekable.length ? el.seekable.end(el.seekable.length - 1) : 0;
  const clock = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const label = v => String(round(v)).replace(".", ",") + "×";

  function setRate(el, v) {
    if (Math.abs(el.playbackRate - v) < 0.01) return;
    try { el.preservesPitch = true; el.playbackRate = v; } catch (_) {}
  }
  function remember(force) {
    if (!cur?.key || !state.resume) return;
    const t = cur.el.currentTime, d = length(cur.el);
    if (!force && Math.abs(t - cur.saved) < 3) return;
    cur.saved = t;
    if (d >= 10 && t > 3 && t < d - 3) state.at[cur.key] = [Math.round(t * 10) / 10, Date.now()];
    else if (d && t >= d - 3) delete state.at[cur.key]; // dosłuchana
    else return;
    save();
  }
  function seek(t) {
    if (!cur) return;
    const d = length(cur.el);
    try { cur.el.currentTime = Math.max(0, d ? Math.min(d - 0.05, t) : t); } catch (_) {}
    draw();
  }
  function attach(el) {
    if (!(el instanceof HTMLAudioElement) || el.srcObject || el.loop || el.muted || inCall()) return;
    if (el.isConnected && el.closest('[id^="wak-"], [role="dialog"]')) return;
    // Głosówka pobierana przy słabym internecie rusza dopiero po kilku sekundach.
    const recent = performance.now() - tap.at < (tap.voice ? 20000 : 2500);
    let row = recent ? tap.row : null;
    // Następna głosówka rusza sama po poprzedniej; dźwięki powiadomień nie mają ani dotknięcia, ani poprzedniczki.
    if (!row && !(cur && (cur.el === el || performance.now() - (cur.endedAt || -9999) < 2500))) return;
    if (row && viewOnce(row)) { drop(); return; }
    clearTimeout(hideTimer);
    const same = cur?.el === el && cur.src === (el.currentSrc || el.src) && !cur.endedAt;
    if (!same) {
      remember(true);
      if (cur && cur.el !== el) unlisten(cur.el);
      cur = { el, src: el.currentSrc || el.src, row, key: "", saved: 0, resumedAt: 0, fresh: true };
      closed = false;
      listen(el);
      // Ikona pauzy pojawia się chwilę po starcie i jest pewniejsza niż miejsce dotknięcia.
      const started = cur;
      setTimeout(() => { if (cur === started) identify(started, true); }, row ? 0 : 350);
    }
    if (state.speed) setRate(el, state.speed);
    draw();
  }
  function identify(item) {
    item.row ||= playingRow();
    const id = item.row?.getAttribute("data-id");
    if (!id) return;
    if (viewOnce(item.row)) { drop(); return; }
    item.key = hash(id);
    const past = state.resume && state.at[item.key];
    if (!past || !item.fresh) return;
    item.fresh = false;
    const go = () => {
      const d = length(item.el);
      if (cur !== item || item.el.currentTime > 1.5 || past[0] < 3 || (d && past[0] > d - 3)) return;
      item.resumedAt = past[0];
      try { item.el.currentTime = Math.max(0, past[0] - 1); } catch (_) {}
      draw();
      setTimeout(() => { if (cur === item) { item.resumedAt = 0; draw(); } }, 6000);
    };
    if (item.el.readyState >= 1) go(); else item.el.addEventListener("loadedmetadata", go, { once: true });
  }
  function onRate() {
    if (!cur || !state.speed) { draw(); return; }
    const v = cur.el.playbackRate;
    if (Math.abs(v - state.speed) < 0.01) { draw(); return; }
    if (performance.now() - tap.at < 800 && tap.row) { state.speed = Math.min(MAX, Math.max(MIN, round(v))); save(); draw(); return; } // przycisk prędkości WhatsAppa
    const now = performance.now();
    fights = fights.filter(t => now - t < 3000).concat(now);
    if (fights.length <= 5) setRate(cur.el, state.speed);
    draw();
  }
  function onEnded() { if (!cur) return; cur.endedAt = performance.now(); if (cur.key) { delete state.at[cur.key]; save(); } later(2500); draw(); }
  function onPause() { remember(true); later(60000); draw(); }
  function onTime() { remember(false); draw(); }
  const EVENTS = { ratechange: onRate, ended: onEnded, pause: onPause, timeupdate: onTime, seeked: onTime, emptied: () => later(1500) };
  const listen = el => { for (const [n, fn] of Object.entries(EVENTS)) el.addEventListener(n, fn); };
  const unlisten = el => { for (const [n, fn] of Object.entries(EVENTS)) el.removeEventListener(n, fn); };
  function later(ms) { clearTimeout(hideTimer); hideTimer = setTimeout(() => { if (cur && !cur.el.paused && !cur.el.ended) return; drop(); }, ms); }
  function drop() { clearTimeout(hideTimer); if (cur) unlisten(cur.el); cur = null; draw(); }

  // Odtwarzacz strony często nie jest wpięty w stronę, więc jego zdarzenia tu nie docierają.
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const result = play.apply(this, arguments);
    try { attach(this); } catch (e) { console.error("[Voice+]", e?.name); }
    return result;
  };
  document.addEventListener("play", e => { if (cur?.el !== e.target) try { attach(e.target); } catch (_) {} }, true);

  function toggle() {
    if (!cur) return;
    const row = cur.row?.isConnected ? cur.row : null, el = cur.el, was = el.paused;
    // Najpierw przycisk WhatsAppa, żeby jego ikonka się zgadzała.
    const icon = row?.querySelector(was ? PLAY : PAUSE), btn = icon?.closest('button, [role="button"]');
    btn?.click();
    setTimeout(() => { if (cur?.el === el && el.paused === was) { if (was) el.play()?.catch?.(() => {}); else el.pause(); } }, btn ? 150 : 0);
  }
  function choose(v) {
    state.speed = Math.min(MAX, Math.max(MIN, round(v)));
    save();
    if (cur) setRate(cur.el, state.speed);
    draw();
  }

  // ------------------------------------------------------------- pasek
  let host = null, ui = null, closed = false, panel = false, dragging = false;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids.filter(k => k != null));
    return el;
  };
  function icon(d) {
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); path.setAttribute("d", d); svg.append(path);
    return svg;
  }
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif}
    .box{position:fixed;left:8px;right:8px;max-width:520px;margin:0 auto;z-index:2147483647;background:#10171c;color:#f1f5f7;border:1px solid #33414b;border-radius:16px;padding:4px 6px 6px;box-shadow:0 6px 22px #000a;touch-action:manipulation;user-select:none}
    .line{display:flex;align-items:center;justify-content:space-between}
    button{min-width:44px;height:44px;padding:0 6px;border:0;border-radius:12px;background:none;color:inherit;font-size:14px;font-weight:600}
    button:active{background:#26333c}button:focus-visible{outline:2px solid #7dd3fc}
    svg{width:24px;height:24px;fill:currentColor;display:block;margin:auto}.main{background:#7dd3fc;color:#0b1a22;border-radius:50%;padding:0}.main:active{background:#bae6fd}
    .speed{background:#1f2b33;min-width:56px}.speed[aria-expanded=true]{background:#7dd3fc;color:#0b1a22}
    .track{flex:1;height:28px;display:flex;align-items:center;margin:0 10px;touch-action:none}.track i{display:block;width:100%;height:5px;border-radius:3px;background:linear-gradient(to right,#7dd3fc var(--p),#3b4a54 var(--p))}
    time{font-size:12px;color:#c3ced5;min-width:34px;text-align:center;font-variant-numeric:tabular-nums}
    .note{display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#c3ced5;padding-left:10px}.note button{color:#7dd3fc}
    .panel{padding:6px 6px 2px;border-top:1px solid #26333c;margin-top:4px}.panel b{display:block;font-size:14px;margin:6px 4px}
    .chips{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.chips button{background:#1f2b33;min-width:0}.chips button[aria-pressed=true]{background:#7dd3fc;color:#0b1a22}
    input[type=range]{width:100%;height:36px;accent-color:#7dd3fc;margin:4px 0}
    label{display:flex;align-items:center;justify-content:space-between;min-height:44px;font-size:14px;padding:0 4px}label input{width:22px;height:22px;accent-color:#7dd3fc}
    .foot{display:flex;gap:6px;margin-top:4px}.foot button{flex:1;background:#1f2b33}.main{flex:0 0 44px}@media(max-width:359px){.line button{min-width:36px;padding:0 3px}.line .speed{min-width:46px}}[hidden]{display:none !important}`;
  function build() {
    host = make("div", { id: "wak-voice-plus" });
    const shadow = host.attachShadow({ mode: "open" }), style = make("style");
    style.textContent = CSS;
    const jump = s => make("button", { type: "button", "data-jump": s, "aria-label": (s < 0 ? "Cofnij o " : "Do przodu o ") + Math.abs(s) + " sekund", onclick: () => seek(cur ? cur.el.currentTime + s : 0) }, (s > 0 ? "+" : "−") + Math.abs(s));
    const bar = make("i"), track = make("div", { class: "track", role: "slider", tabindex: "0", "aria-label": "Miejsce w głosówce", "aria-valuemin": "0" }, bar);
    const to = e => { const r = track.getBoundingClientRect(); if (cur) seek(length(cur.el) * Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); };
    track.addEventListener("pointerdown", e => { dragging = true; try { track.setPointerCapture(e.pointerId); } catch (_) {} to(e); });
    track.addEventListener("pointermove", e => { if (dragging) to(e); });
    for (const n of ["pointerup", "pointercancel"]) track.addEventListener(n, () => { dragging = false; });
    track.addEventListener("keydown", e => { const s = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (s && cur) { e.preventDefault(); seek(cur.el.currentTime + s); } });
    const range = make("input", { type: "range", min: MIN, max: MAX, step: 0.05, "aria-label": "Prędkość", oninput: e => choose(Number(e.target.value)) });
    const check = (text, key, invert) => { const i = make("input", { type: "checkbox", "data-set": key, onchange: () => { state[key] = i.checked; save(); draw(); } }); return make("label", {}, make("span", {}, text), i); };
    ui = {
      track, range,
      now: make("time"), all: make("time"),
      go: make("button", { type: "button", class: "main", onclick: toggle }),
      speed: make("button", { type: "button", class: "speed", "data-act": "speed", onclick: () => { panel = !panel; draw(); } }),
      close: make("button", { type: "button", "aria-label": "Ukryj pasek", onclick: () => { closed = true; panel = false; draw(); } }, "✕"),
      noteText: make("span"),
      chips: SPEEDS.map(v => make("button", { type: "button", "data-speed": v, onclick: () => choose(v) }, label(v)))
    };
    ui.note = make("div", { class: "note" }, ui.noteText, make("button", { type: "button", "data-act": "begin", onclick: () => { if (cur) { cur.resumedAt = 0; seek(0); } } }, "Od początku"));
    ui.player = make("div", {}, make("div", { class: "line" }, jump(-10), jump(-5), ui.go, jump(5), jump(10), ui.speed, ui.close),
      make("div", { class: "line" }, ui.now, track, ui.all), ui.note);
    ui.panel = make("div", { class: "panel" }, make("b", {}, "Prędkość głosówek"), make("div", { class: "chips" }, ...ui.chips), range,
      check("Wznawiaj tam, gdzie skończyłem", "resume"), check("Pasek na dole ekranu", "low"), check("Pokazuj pasek przy głosówkach", "bar"),
      make("div", { class: "foot" }, make("button", { type: "button", "data-act": "forget", onclick: () => { state.at = {}; save(); toast("Zapomniano miejsca w głosówkach"); } }, "Zapomnij miejsca"),
        make("button", { type: "button", "data-act": "native", onclick: () => { state.speed = null; save(); if (cur) setRate(cur.el, 1); draw(); } }, "Jak w WhatsAppie"),
        make("button", { type: "button", "data-act": "done", onclick: () => { panel = false; draw(); } }, "Gotowe")));
    ui.box = make("div", { class: "box", role: "region", "aria-label": "Voice+" }, ui.player, ui.panel);
    // Pasek nie może zabierać kursora z pola pisania ani zamykać okien WhatsAppa.
    ui.box.addEventListener("mousedown", e => { if (!e.target.closest("input")) e.preventDefault(); });
    for (const n of ["click", "pointerdown", "touchstart", "touchend", "mouseup", "keydown"]) ui.box.addEventListener(n, e => e.stopPropagation());
    shadow.append(style, ui.box);
  }
  const PATHS = { play: "M8 5v14l11-7z", pause: "M7 5h4v14H7zM13 5h4v14h-4z" };
  function place() {
    const seen = q => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && r.width > 100 && r.height ? r : null; };
    if (state.low) {
      const floor = [seen("#main footer"), seen("#wak-bottom-nav")].filter(r => r && r.top > innerHeight * 0.3).map(r => r.top);
      ui.box.style.top = "auto"; ui.box.style.bottom = Math.max(8, innerHeight - Math.min(innerHeight, ...floor) + 6) + "px";
    } else {
      const head = seen("#main header");
      ui.box.style.bottom = "auto"; ui.box.style.top = (head && head.top < 40 ? Math.min(head.bottom, 120) + 6 : 62) + "px";
    }
  }
  function draw() {
    const show = !document.documentElement.classList.contains("wak-theme-open") && (panel || (cur && state.bar && !closed));
    if (!show) { host?.remove(); return; }
    if (!host) build();
    if (!host.isConnected) { document.documentElement.append(host); }
    place();
    ui.player.hidden = !cur;
    ui.panel.hidden = !panel;
    if (cur) {
      const el = cur.el, d = length(el), t = Math.min(el.currentTime, d || el.currentTime), mode = el.paused ? "play" : "pause";
      ui.now.textContent = clock(t); ui.all.textContent = d ? clock(d) : "–";
      ui.track.style.setProperty("--p", (d ? t / d * 100 : 0) + "%");
      ui.track.setAttribute("aria-valuemax", Math.round(d)); ui.track.setAttribute("aria-valuenow", Math.round(t)); ui.track.setAttribute("aria-valuetext", clock(t));
      if (ui.go.dataset.mode !== mode) { ui.go.dataset.mode = mode; ui.go.setAttribute("aria-label", mode === "play" ? "Odtwórz" : "Wstrzymaj"); ui.go.replaceChildren(icon(PATHS[mode])); }
      ui.note.hidden = !cur.resumedAt;
      if (cur.resumedAt) ui.noteText.textContent = "Wznowiono od " + clock(cur.resumedAt);
    }
    const rate = cur ? cur.el.playbackRate : state.speed || 1;
    ui.speed.textContent = label(rate); ui.speed.setAttribute("aria-label", "Prędkość " + label(rate)); ui.speed.setAttribute("aria-expanded", String(panel));
    if (panel) {
      ui.chips.forEach(b => b.setAttribute("aria-pressed", String(Math.abs(Number(b.dataset.speed) - rate) < 0.01)));
      ui.range.value = rate;
      ui.panel.querySelectorAll("[data-set]").forEach(i => { i.checked = state[i.dataset.set]; });
    }
  }
  addEventListener("resize", () => { if (host?.isConnected) place(); });
  (window.__wakHubTools ||= {})[FILE] = () => { panel = true; closed = false; draw(); return true; };
})();
