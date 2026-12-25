/* WAk Theme Studio, etap 1: kolory, dymki, czcionka, AMOLED, podgląd na żywo.
 * Tylko CSS i zmienne. Ustawienie "null" oznacza "nie ruszaj wyglądu WhatsAppa",
 * więc domyślny zestaw nie zmienia niczego, a wyłączenie cofa wszystko.
 * Zapis wyłącznie lokalnie na telefonie; dodatek nie czyta treści wiadomości. */
(() => {
  "use strict";
  if (window.__wakThemeStudioV1) return;
  window.__wakThemeStudioV1 = true;

  const FILE = "theme-studio.js";
  const KEY = "wak_theme_studio_v1";
  const POS_KEY = "wak_theme_studio_pos_v1";
  const STYLE_ID = "wak-theme-studio-style";
  const HOST_ID = "wak-theme-studio-host";
  const BTN_ID = "wak-theme-studio-btn";
  const root = document.documentElement;

  // ---------------------------------------------------------------- kolory
  const HEX = /^#[0-9a-f]{6}$/;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const toRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const toHex = rgb => "#" + rgb.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => toHex(toRgb(a).map((v, i) => v * t + toRgb(b)[i] * (1 - t)));
  const luminance = hex => {
    const [r, g, b] = toRgb(hex).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const DARK_TEXT = "#0b141a", LIGHT_TEXT = "#f1f5f7";
  const contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  const textOn = hex => contrast(hex, DARK_TEXT) >= contrast(hex, LIGHT_TEXT) ? DARK_TEXT : LIGHT_TEXT;
  function toHsl(hex) {
    const [r, g, b] = toRgb(hex).map(v => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    if (!d) return [0, 0, Math.round(l * 100)];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [Math.round(h * 60) % 360, Math.round(s * 100), Math.round(l * 100)];
  }
  function fromHsl(h, s, l) {
    s /= 100; l /= 100;
    const f = n => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return toHex([f(0), f(8), f(4)].map(v => v * 255));
  }

  // ------------------------------------------------------------- ustawienia
  // max: najjaśniejsze dozwolone tło. Napisy WhatsAppa są tu zawsze jasne.
  const COLORS = {
    accent: { label: "Kolor główny", hint: "Przyciski i zaznaczenia", base: "#21c063" },
    app: { label: "Tło aplikacji", hint: "Lista czatów i ustawienia", base: "#0b141a", max: 0.09 },
    bar: { label: "Górny i dolny pasek", hint: "Nagłówki i zakładki", base: "#0b141a", max: 0.09 },
    surface: { label: "Pola i panele", hint: "Wyszukiwarka i pole pisania", base: "#1f2c34", max: 0.09 },
    chat: { label: "Tło rozmowy", hint: "Ekran czatu", base: "#0b141a", max: 0.09 },
    icon: { label: "Ikony", hint: "Paski i pole pisania", base: "#aebac1" },
    out: { label: "Wiadomości wysłane", hint: "Twoje dymki", base: "#144d37" },
    in: { label: "Wiadomości odebrane", hint: "Dymki rozmówcy", base: "#1f2c34" }
  };
  const FONTS = {
    default: ["Domyślna", ""],
    system: ["Systemowa", "system-ui, sans-serif"],
    condensed: ["Zwarta", "sans-serif-condensed, 'Roboto Condensed', sans-serif"],
    serif: ["Szeryfowa", "serif"],
    mono: ["Maszynowa", "monospace"],
    casual: ["Swobodna", "casual, 'Coming Soon', cursive"],
    cursive: ["Odręczna", "cursive"]
  };
  const DEFAULTS = Object.freeze({
    accent: null, app: null, bar: null, surface: null, chat: null, icon: null, out: null, in: null,
    pattern: true, radius: null, font: "default", scale: 100
  });
  const PRESETS = [
    ["Domyślny", {}],
    ["AMOLED", { app: "#000000", bar: "#000000", chat: "#000000", surface: "#141414", in: "#1c1c1e", pattern: false }],
    ["Granat", { accent: "#38bdf8", app: "#0b1220", bar: "#0f1a2e", surface: "#1b2940", chat: "#0a101c", out: "#17457a", in: "#1b2940" }],
    ["Las", { accent: "#84cc16", app: "#0d1510", bar: "#122018", surface: "#1d2d22", chat: "#0b120d", out: "#2f5d23", in: "#1d2d22" }],
    ["Fiolet", { accent: "#c084fc", app: "#130d1f", bar: "#1a1229", surface: "#291d3d", chat: "#100a1a", out: "#5b2a92", in: "#291d3d" }],
    ["Bordo", { accent: "#fb7185", app: "#170c10", bar: "#201116", surface: "#321b22", chat: "#130a0d", out: "#7f1d3a", in: "#321b22" }]
  ];

  /** Jedyna droga danych do CSS: przepuszcza tylko znane pola i formaty. */
  function normalize(raw) {
    const out = { ...DEFAULTS };
    if (!raw || typeof raw !== "object") return out;
    for (const key of Object.keys(COLORS)) {
      const value = typeof raw[key] === "string" ? raw[key].toLowerCase() : "";
      if (!HEX.test(value)) continue;
      let color = value;
      const max = COLORS[key].max;
      for (let i = 0; max && luminance(color) > max && i < 40; i++) color = mix(color, "#000000", 0.92);
      out[key] = color;
    }
    if (raw.pattern === false) out.pattern = false;
    if (Number.isFinite(raw.radius)) out.radius = clamp(Math.round(raw.radius), 0, 24);
    if (Object.hasOwn(FONTS, raw.font)) out.font = raw.font;
    if (Number.isFinite(raw.scale)) out.scale = clamp(Math.round(raw.scale / 5) * 5, 80, 150);
    return out;
  }
  const same = (a, b) => Object.keys(DEFAULTS).every(k => a[k] === b[k]);
  const cleanName = v => String(v || "").replace(/\s+/g, " ").trim().slice(0, 24);

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      const saved = Array.isArray(raw?.saved) ? raw.saved.slice(0, 12)
        .map(it => ({ name: cleanName(it?.name), theme: normalize(it?.theme) })).filter(it => it.name) : [];
      return { theme: normalize(raw?.theme), saved };
    } catch (_) { return { theme: normalize(null), saved: [] }; }
  }
  function store() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, theme: state.theme, saved: state.saved }));
      return true;
    } catch (_) { return false; }
  }
  const state = load();
  let draft = { ...state.theme };

  // ------------------------------------------- zmienne kolorystyczne strony
  // Nazwy zmiennych WhatsAppa się zmieniają, dlatego rozpoznajemy je po wartości.
  const style = document.createElement("style");
  style.id = STYLE_ID;
  document.getElementById(STYLE_ID)?.remove();
  (document.head || root).appendChild(style);
  let pageVars = [];

  function parseColor(text) {
    const v = text.trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(v)) return { hex: v, form: "hex" };
    if (/^#[0-9a-f]{3}$/.test(v)) return { hex: "#" + v.slice(1).replace(/./g, "$&$&"), form: "hex" };
    const m = /^(rgb\()?\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(\))?$/.exec(v);
    if (!m || !!m[1] !== !!m[5] || [m[2], m[3], m[4]].some(n => n > 255)) return null;
    return { hex: toHex([+m[2], +m[3], +m[4]]), form: m[1] ? "hex" : v.includes(",") ? "list" : "space" };
  }
  function classify(name, hex) {
    const [h, s, l] = toHsl(hex);
    if (/outgoing|incoming|bubble|sticker|chart|avatar|call|success|positive|danger|negative|warning|shadow|overlay/i.test(name)) return "";
    if (h >= 135 && h <= 172 && s >= 45 && l >= 28 && l <= 62) return "accent";
    if (h >= 135 && h <= 172 && s >= 35 && l < 24) return "soft";
    if (!/background|surface|panel|-bg/i.test(name) || s > 50) return "";
    return l <= 10 ? "app" : l <= 22 ? "surface" : "";
  }
  function readPageVars() {
    if (typeof root.computedStyleMap !== "function" || !document.body) return;
    const found = new Map();
    style.disabled = true;
    try {
      for (const el of [root, document.body]) {
        for (const [name, value] of el.computedStyleMap()) {
          if (!name.startsWith("--") || name.startsWith("--wak-") || !/^--[\w-]+$/.test(name)) continue;
          const color = parseColor(String(value));
          const kind = color && classify(name, color.hex);
          if (kind) found.set(name, { name, kind, form: color.form });
        }
      }
    } catch (_) {} finally { style.disabled = false; }
    pageVars = Array.from(found.values()).slice(0, 1500);
  }

  // -------------------------------------------------------------------- CSS
  function buildCss(t) {
    const vars = [], rules = [];
    const on = "html.wak-th-on";
    const put = (name, value) => vars.push(`${name}:${value} !important;`);
    const base = t.app || "#0b141a";
    const soft = t.accent && mix(t.accent, base, 0.26);
    if (t.accent) {
      put("--wak-accent", t.accent);
      put("--wak-on-accent", textOn(t.accent));
      put("--wak-accent-soft", soft);
      put("--wak-on-accent-soft", mix(t.accent, "#ffffff", 0.35));
    }
    if (t.app) put("--wak-app-bg", t.app);
    if (t.bar || t.app) put("--wak-bar-bg", t.bar || t.app);
    if (t.surface) put("--wak-surface", t.surface);
    if (t.chat) put("--wak-chat-bg", t.chat);
    if (t.icon) put("--wak-icon", t.icon);
    const target = { accent: t.accent, soft, app: t.app, surface: t.surface };
    for (const v of pageVars) {
      const hex = target[v.kind];
      if (hex) put(v.name, v.form === "hex" ? hex : toRgb(hex).join(v.form === "list" ? "," : " "));
    }
    if (vars.length) rules.push(`${on},${on} body{${vars.join("")}}`);

    if (t.app) rules.push(`${on}.wak-v62:not(.wa-glass-on),${on}.wak-v62:not(.wa-glass-on) body{background-color:${t.app} !important}`);
    if (t.app) rules.push(`${on} #side,${on} .wak-workspace > .wak-pane-full:not(:has(#main)){background-color:${t.app} !important}`);
    if (t.bar || t.app) rules.push(`${on} #main > header,${on} #side > header{background-color:${t.bar || t.app} !important}`);
    if (t.chat) rules.push(`${on} #main,${on} #main [data-wak-th-chat]{background-color:${t.chat} !important}`);
    if (!t.pattern) rules.push(`${on} #main [data-wak-th-wall]{background-image:none !important}`);
    if (t.icon) rules.push(`${on} #main > header button:not(.wak-send-fab),${on} #main footer button:not(.wak-send-fab),` +
      `${on} #side > header button:not(#wak-newchat-fab){color:${t.icon} !important}`);

    for (const side of ["in", "out"]) {
      const color = t[side], b = `${on} [data-wak-th-b="${side}"]`;
      if (!color) continue;
      const text = textOn(color);
      rules.push(`${b}{background-color:${color} !important;color:${text} !important}`);
      rules.push(`${on} .message-${side} [data-icon^="tail"],${on} .message-${side} [data-icon^="tail"] path{color:${color} !important;fill:${color} !important}`);
      if (text === DARK_TEXT) rules.push(`${b} :is(span,div,p):not(a, a *){color:${text} !important}`);
    }
    if (t.radius !== null) {
      const r = t.radius + "px";
      rules.push(`${on} [data-wak-th-b]{border-radius:${r} !important}`,
        `${on} .message-in:has([data-icon^="tail"]) [data-wak-th-b]{border-top-left-radius:0 !important}`,
        `${on} .message-out:has([data-icon^="tail"]) [data-wak-th-b]{border-top-right-radius:0 !important}`,
        `${on} [data-wak-th-b] .wak-media-el{border-radius:${Math.max(0, t.radius - 3)}px !important}`);
    }
    const family = FONTS[t.font][1];
    if (family) rules.push(`${on} :is(#app,#wak-bottom-nav),${on} :is(#app,#wak-bottom-nav) :not(code,pre,code *,pre *){font-family:${family} !important}`);
    if (t.scale !== 100) {
      const k = t.scale / 100;
      rules.push(`${on} #main [data-pre-plain-text] .selectable-text,${on} #main footer [contenteditable="true"]` +
        `{font-size:${(14.2 * k).toFixed(1)}px !important;line-height:${(19 * k).toFixed(1)}px !important}`);
    }
    return rules.join("\n");
  }

  function apply(theme) {
    const css = buildCss(theme);
    if (style.textContent !== css) style.textContent = css;
    root.classList.toggle("wak-th-on", !!css);
    if (css) mark();
  }

  // ------------------------------- oznaczanie dymków i tła (bez czytania treści)
  const isOpaque = el => {
    const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(el).backgroundColor);
    const parts = m ? m[1].split(/[ ,/]+/) : [];
    return parts.length >= 3 && (parts[3] === undefined || parseFloat(parts[3]) > 0.5);
  };
  const tries = new WeakMap();
  function markBubble(msg) {
    if (msg.querySelector("[data-wak-th-b]")) return;
    const n = tries.get(msg) || 0;
    if (n >= 4) return;
    tries.set(msg, n + 1);
    const queue = [msg];
    for (let i = 0; i < queue.length && i < 24; i++) {
      const el = queue[i];
      if (i && el.offsetWidth >= 40 && el.offsetHeight >= 26 && isOpaque(el)) {
        el.setAttribute("data-wak-th-b", msg.classList.contains("message-out") ? "out" : "in");
        return;
      }
      for (const child of el.children) if (child.tagName === "DIV" || child.tagName === "SPAN") queue.push(child);
    }
  }
  function markWall(main) {
    if (main.querySelector("[data-wak-th-wall]")) return;
    for (const el of main.querySelectorAll("div")) {
      if (el.childElementCount || el.closest('[role="row"], header, footer, .message-in, .message-out')) continue;
      if (el.offsetWidth < main.offsetWidth * 0.8 || el.offsetHeight < main.offsetHeight * 0.5) continue;
      if (!getComputedStyle(el).backgroundImage.includes("url(")) continue;
      el.setAttribute("data-wak-th-wall", "");
      for (let p = el.parentElement; p && p !== main; p = p.parentElement) if (isOpaque(p)) p.setAttribute("data-wak-th-chat", "");
      return;
    }
  }
  function mark() {
    const main = document.getElementById("main");
    if (!main || !root.classList.contains("wak-th-on")) return;
    markWall(main);
    main.querySelectorAll(".message-in, .message-out").forEach(markBubble);
  }
  let markFrame = 0;
  new MutationObserver(records => {
    if (markFrame || !root.classList.contains("wak-th-on")) return;
    if (!records.some(r => r.addedNodes.length && (r.target.id === "main" || r.target.closest?.("#main") || document.getElementById("main")))) return;
    markFrame = requestAnimationFrame(() => { markFrame = 0; mark(); }); // przed narysowaniem klatki
  }).observe(document.body, { childList: true, subtree: true });

  // ------------------------------------------------------------------ edytor
  const make = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (k === "class") node.className = v;
      else if (k === "style") node.style.cssText = v;
      else if (k in node && k !== "list") node[k] = v;
      else node.setAttribute(k, v);
    }
    node.append(...children.filter(c => c !== null && c !== undefined));
    return node;
  };
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };

  const UI_CSS = `
    :host{all:initial;position:fixed;left:0;right:0;bottom:0;z-index:2147483200;display:block;font-family:system-ui,Roboto,sans-serif}
    *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
    .sheet{background:#141b26;color:#eef4fa;border-radius:20px 20px 0 0;border-top:1px solid #2c3a52;box-shadow:0 -10px 34px rgba(0,0,0,.55);
      display:flex;flex-direction:column;max-height:62vh;max-height:62dvh;padding-bottom:env(safe-area-inset-bottom,0)}
    .sheet.low .body,.sheet.low .tabs{display:none}
    header{display:flex;align-items:center;gap:8px;padding:10px 12px 8px 18px}
    h2{font-size:17px;font-weight:600;margin:0;flex:1}
    button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;min-height:44px;touch-action:manipulation}
    button:focus-visible,input:focus-visible{outline:2px solid #7dd3fc;outline-offset:2px}
    .ghost{padding:0 14px;border-radius:12px;background:#223048;font-size:14px}
    .tabs{display:flex;gap:6px;padding:0 12px 8px}
    .tabs button{flex:1;border-radius:12px;font-size:14px;color:#a9b8cc}
    .tabs [aria-selected=true]{background:#223048;color:#fff;font-weight:600}
    .body{overflow-y:auto;overscroll-behavior:contain;padding:2px 14px 12px;flex:1 1 auto}
    .row{display:flex;align-items:center;gap:12px;width:100%;padding:8px 4px;text-align:left;border-bottom:1px solid #202b3e}
    .row .t{flex:1;min-width:0}.row b{display:block;font-size:15px;font-weight:500}.row small{color:#93a3b8;font-size:12.5px}
    .dot{width:34px;height:34px;border-radius:50%;border:2px solid #4a5d7d;flex:none}
    .dot.none{background:repeating-linear-gradient(45deg,#33425c 0 5px,#1b2638 5px 10px)}
    .pick{background:#101722;border-radius:14px;padding:12px;margin:8px 0}
    .sw{display:grid;grid-template-columns:repeat(8,1fr);gap:8px;margin-bottom:10px}
    .sw button{min-height:0;aspect-ratio:1;border-radius:50%;border:2px solid transparent;width:100%}
    .sw [aria-pressed=true]{border-color:#fff}
    label{display:flex;align-items:center;gap:10px;font-size:13.5px;color:#c3cfde;min-height:40px}
    label span{width:78px;flex:none}label output{width:46px;text-align:right;flex:none}
    input[type=range]{flex:1;min-width:0;height:32px;accent-color:#7dd3fc;touch-action:pan-y}
    input[type=text]{flex:1;min-width:0;height:44px;border-radius:12px;border:1px solid #33425c;background:#0c121b;color:#fff;padding:0 12px;font-size:16px}
    .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:6px 0 12px}
    .card{border-radius:14px;background:#1b2638;border:2px solid transparent;padding:8px;font-size:13.5px;text-align:left}
    .card[aria-pressed=true]{border-color:#7dd3fc}
    .mini{display:block;height:46px;border-radius:9px;margin-bottom:7px;padding:7px;position:relative}
    .mini i{position:absolute;height:12px;border-radius:7px}
    .note{color:#93a3b8;font-size:12.5px;margin:6px 4px}
    .chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}
    .chips button{padding:0 14px;border-radius:12px;background:#1b2638;font-size:15px;border:2px solid transparent}
    .chips [aria-pressed=true]{border-color:#7dd3fc}
    h3{font-size:13.5px;font-weight:600;color:#c3cfde;margin:12px 4px 4px}
    footer{display:flex;gap:10px;padding:10px 14px 12px;border-top:1px solid #202b3e}
    footer button{flex:1;border-radius:14px;font-size:15px;font-weight:600;background:#223048}
    footer .save{background:#7dd3fc;color:#08202e}
    .del{width:44px;flex:none;color:#fda4af}
  `;
  const SWATCHES = ["#21c063", "#14b8a6", "#38bdf8", "#6366f1", "#c084fc", "#f472b6", "#fb7185", "#f97316",
    "#facc15", "#84cc16", "#000000", "#141414", "#1f2c34", "#17457a", "#5b2a92", "#7f1d3a"];
  const TABS = [["themes", "Motywy"], ["colors", "Kolory"], ["bubbles", "Dymki"], ["text", "Tekst"]];
  let host = null, shadow = null, tab = "themes", openColor = "", low = false;

  function preview(change) {
    draft = normalize({ ...draft, ...change });
    apply(draft);
  }
  function close(commit) {
    if (!host) return;
    if (commit) {
      state.theme = { ...draft };
      toast(store() ? "Zapisano wygląd" : "Nie udało się zapisać wyglądu");
    } else if (!same(draft, state.theme)) toast("Cofnięto niezapisane zmiany");
    draft = { ...state.theme };
    apply(draft);
    host.remove();
    host = shadow = null;
    openColor = "";
    low = false;
    root.classList.remove("wak-theme-open");
  }
  function open() {
    if (host) return true;
    readPageVars();
    draft = { ...state.theme };
    apply(draft);
    host = make("div", { id: HOST_ID });
    shadow = host.attachShadow({ mode: "open" });
    document.body.appendChild(host);
    root.classList.add("wak-theme-open");
    render();
    return true;
  }

  function miniature(theme) {
    const t = normalize(theme), v = k => t[k] || COLORS[k].base;
    return make("span", { class: "mini", style: `background:${v("chat")}`, "aria-hidden": "true" },
      make("i", { style: `left:8px;top:8px;width:46%;background:${v("in")}` }),
      make("i", { style: `right:8px;top:26px;width:42%;background:${v("out")}` }),
      make("i", { style: `right:8px;top:8px;width:12px;background:${v("accent")}` }));
  }
  function themeCard(name, theme) {
    return make("button", { type: "button", class: "card", "aria-pressed": String(same(normalize(theme), draft)),
      onclick: () => { draft = normalize(theme); apply(draft); render(); } }, miniature(theme), name);
  }
  function slider(text, value, min, max, step, unit, onInput) {
    const out = make("output", {}, value + unit);
    return make("label", {}, make("span", {}, text), make("input", { type: "range", min, max, step, value, "aria-label": text,
      oninput: e => { out.textContent = e.target.value + unit; onInput(Number(e.target.value)); } }), out);
  }

  function colorRow(key) {
    const info = COLORS[key], value = draft[key], dot = make("span", { class: value ? "dot" : "dot none", style: value ? `background:${value}` : "" });
    const row = make("button", { type: "button", class: "row", "aria-expanded": String(openColor === key), "data-color": key,
      onclick: () => { openColor = openColor === key ? "" : key; render(); } },
      make("span", { class: "t" }, make("b", {}, info.label), make("small", {}, value ? info.hint : info.hint + " · bez zmian")), dot);
    if (openColor !== key) return [row];
    const hsl = toHsl(value || info.base);
    const hexField = make("input", { type: "text", value: value || "", placeholder: "#rrggbb", maxLength: 7, "aria-label": "Kod koloru",
      autocapitalize: "off", autocomplete: "off", spellcheck: false,
      onchange: e => { const v = e.target.value.trim().toLowerCase(); if (HEX.test(v)) { preview({ [key]: v }); render(); } else toast("Wpisz kolor w formacie #rrggbb"); } });
    const refresh = () => {
      const now = draft[key];
      dot.className = now ? "dot" : "dot none";
      dot.style.background = now || "";
      hexField.value = now || "";
    };
    const slide = (i, v) => { hsl[i] = v; preview({ [key]: fromHsl(...hsl) }); refresh(); };
    const pick = make("div", { class: "pick" },
      make("div", { class: "sw" }, ...SWATCHES.map(c => make("button", { type: "button", style: `background:${c}`, "aria-label": "Kolor " + c,
        "aria-pressed": String(c === value), onclick: () => { preview({ [key]: c }); render(); } }))),
      slider("Odcień", hsl[0], 0, 359, 1, "°", v => slide(0, v)),
      slider("Nasycenie", hsl[1], 0, 100, 1, "%", v => slide(1, v)),
      slider("Jasność", hsl[2], 0, 100, 1, "%", v => slide(2, v)),
      make("label", {}, make("span", {}, "Kod"), hexField,
        make("button", { type: "button", class: "ghost", onclick: () => { preview({ [key]: null }); render(); } }, "Bez zmian")),
      info.max ? make("p", { class: "note" }, "Zbyt jasne tło jest przyciemniane, bo napisy WhatsAppa są tu jasne.") : null);
    return [row, pick];
  }

  const views = {
    themes: () => {
      const name = make("input", { type: "text", placeholder: "Nazwa mojego motywu", maxLength: 24, "aria-label": "Nazwa motywu" });
      const save = () => {
        const title = cleanName(name.value);
        if (!title) { toast("Wpisz nazwę motywu"); return; }
        const old = state.saved.find(it => it.name === title);
        if (!old && state.saved.length >= 12) { toast("Możesz mieć najwyżej 12 motywów"); return; }
        if (old) old.theme = { ...draft }; else state.saved.push({ name: title, theme: { ...draft } });
        toast(store() ? "Dodano do moich motywów" : "Nie udało się zapisać motywu");
        render();
      };
      return [
        make("div", { class: "grid" }, ...PRESETS.map(([n, t]) => themeCard(n, t))),
        make("h3", {}, "Moje motywy"),
        ...state.saved.map(it => make("div", { class: "row" },
          make("button", { type: "button", class: "t", style: "text-align:left", onclick: () => { draft = normalize(it.theme); apply(draft); render(); } },
            make("b", {}, it.name), make("small", {}, same(it.theme, draft) ? "Wybrany" : "Dotknij, aby zobaczyć")),
          make("button", { type: "button", class: "del", "aria-label": "Usuń motyw " + it.name,
            onclick: () => { state.saved = state.saved.filter(x => x !== it); store(); render(); } }, "✕"))),
        make("label", {}, name, make("button", { type: "button", class: "ghost", onclick: save }, "Dodaj")),
        make("button", { type: "button", class: "ghost", style: "width:100%;margin-top:10px", "data-act": "reset",
          onclick: () => { draft = normalize(null); apply(draft); render(); } }, "Przywróć domyślny wygląd")
      ];
    },
    colors: () => ["accent", "app", "bar", "surface", "chat", "icon"].flatMap(colorRow).concat(
      make("button", { type: "button", class: "row", role: "switch", "aria-checked": String(draft.pattern), "data-act": "pattern",
        onclick: () => { preview({ pattern: !draft.pattern }); render(); } },
        make("span", { class: "t" }, make("b", {}, "Wzorek w tle rozmowy"), make("small", {}, draft.pattern ? "Włączony" : "Wyłączony")))),
    bubbles: () => ["out", "in"].flatMap(colorRow).concat(
      make("h3", {}, "Zaokrąglenie dymków"),
      slider("Rogi", draft.radius ?? 8, 0, 24, 1, " px", v => preview({ radius: v })),
      make("button", { type: "button", class: "ghost", onclick: () => { preview({ radius: null }); render(); } }, "Zaokrąglenie bez zmian")),
    text: () => [
      make("h3", {}, "Czcionka"),
      make("div", { class: "chips" }, ...Object.entries(FONTS).map(([key, [title, family]]) => make("button", { type: "button",
        style: family ? `font-family:${family}` : "", "aria-pressed": String(draft.font === key), onclick: () => { preview({ font: key }); render(); } }, title))),
      make("p", { class: "note" }, "Wygląd czcionek zależy od telefonu."),
      make("h3", {}, "Rozmiar tekstu wiadomości"),
      slider("Rozmiar", draft.scale, 80, 150, 5, "%", v => preview({ scale: v }))
    ]
  };

  function render() {
    if (!shadow) return;
    const top = shadow.querySelector(".body")?.scrollTop || 0;
    const keep = shadow.querySelector(".body")?.dataset.tab === tab;
    const body = make("div", { class: "body", "data-tab": tab }, ...views[tab]());
    shadow.replaceChildren(make("style", {}, UI_CSS), make("section", { class: low ? "sheet low" : "sheet", "aria-label": "Theme Studio" },
      make("header", {}, make("h2", {}, "Theme Studio"),
        make("button", { type: "button", class: "ghost", "data-act": "low", onclick: () => { low = !low; render(); } }, low ? "Rozwiń" : "Zobacz ekran")),
      make("div", { class: "tabs", role: "tablist" }, ...TABS.map(([key, title]) => make("button", { type: "button", role: "tab", "data-tab": key,
        "aria-selected": String(tab === key), onclick: () => { tab = key; openColor = ""; render(); } }, title))),
      body,
      make("footer", {}, make("button", { type: "button", "data-act": "cancel", onclick: () => close(false) }, "Anuluj"),
        make("button", { type: "button", class: "save", "data-act": "save", onclick: () => close(true) }, "Zapisz"))));
    if (keep) body.scrollTop = top;
  }

  // ------------------------------------------------- wejście, Wstecz, start
  // Hub od 1.1.11 ma własny przycisk; w starszym APK edytor otwiera ruchoma ikona.
  (window.__wakHubTools ||= {})[FILE] = open;
  function floatingButton() {
    let native = false;
    try { native = window.WAk?.hubTools?.() === true; } catch (_) {}
    if (native || document.getElementById(BTN_ID)) return;
    const btn = make("button", { id: BTN_ID, type: "button", "aria-label": "Theme Studio", "data-wak-hub-shortcut": "1",
      style: "position:fixed;left:10px;top:206px;width:42px;height:42px;border-radius:50%;border:2px solid #7dd3fc;background:rgba(17,27,33,.92);" +
        "font-size:19px;line-height:1;padding:0;z-index:9940;touch-action:none;user-select:none" }, "🎨");
    const place = (x, y) => {
      btn.style.left = clamp(x, 4, Math.max(4, innerWidth - 46)) + "px";
      btn.style.top = clamp(y, 4, Math.max(4, innerHeight - 90)) + "px";
    };
    try { const p = JSON.parse(localStorage.getItem(POS_KEY) || "null"); if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) place(p.x, p.y); } catch (_) {}
    let drag = null;
    btn.addEventListener("pointerdown", e => {
      const r = btn.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false };
      btn.setPointerCapture?.(e.pointerId);
    });
    btn.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 8) drag.moved = true;
      if (drag.moved) place(drag.left + dx, drag.top + dy);
    });
    btn.addEventListener("pointerup", () => {
      const moved = drag?.moved;
      drag = null;
      if (!moved) { open(); return; }
      const r = btn.getBoundingClientRect();
      try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (_) {}
    });
    btn.addEventListener("pointercancel", () => { drag = null; });
    document.body.appendChild(btn);
  }

  // Inne dodatki co jakiś czas nakładają własną obsługę Wstecz, więc pilnujemy swojej.
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__themeStudio) return;
    const wrapped = () => {
      if (!host) return typeof prev === "function" ? prev() : false;
      close(false);
      return true;
    };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key]; // znaczniki innych dodatków
    wrapped.__themeStudio = true;
    window.__wakHandleBack = wrapped;
  }

  function refresh() {
    if (!host && same(state.theme, DEFAULTS)) return;
    readPageVars();
    apply(host ? draft : state.theme);
  }
  refresh();
  floatingButton();
  hookBack();
  [1500, 6000].forEach(ms => setTimeout(() => { refresh(); hookBack(); }, ms)); // style WhatsAppa dochodzą później
})();
