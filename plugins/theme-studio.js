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
      const seen = Object.fromEntries(["in", "out"].map(k => [k, raw?.seen?.[k]]).filter(([, v]) => HEX.test(v)));
      return { theme: normalize(raw?.theme), saved, seen };
    } catch (_) { return { theme: normalize(null), saved: [], seen: {} }; }
  }
  function store() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, theme: state.theme, saved: state.saved, seen: state.seen }));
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
  const seen = state.seen;
  let pixel = null;
  /** Dowolny zapis koloru CSS jako #rrggbb; puste, gdy prawie przezroczysty. */
  function solid(color) {
    if (alpha(color) < 0.5) return "";
    pixel ||= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!pixel) return "";
    pixel.fillStyle = color;
    pixel.fillRect(0, 0, 1, 1);
    return toHex(Array.from(pixel.getImageData(0, 0, 1, 1).data).slice(0, 3));
  }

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
      // Kolory dymków z prawdziwego czatu, żeby podgląd "bez zmian" wyglądał jak u użytkownika.
      for (const side of ["in", "out"]) {
        const el = document.querySelector(`#main [data-wak-th-b="${side}"]`), kind = el?.dataset.wakThK;
        const color = el && solid(getComputedStyle(el, kind === "before" || kind === "after" ? "::" + kind : null).backgroundColor);
        if (color) seen[side] = color;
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
    // Nagłówek czatu bywa zagnieżdżony, a jego wnętrze ma czasem własne tło.
    if (t.bar || t.app) rules.push(`${on} :is(#main,#side) header{background-color:${t.bar || t.app} !important}`, `${on} :is(#main,#side) header > *{background-color:transparent !important}`);
    if (t.chat) rules.push(`${on} #main,${on} #main [data-wak-th-chat]{background-color:${t.chat} !important}`);
    if (!t.pattern) rules.push(`${on} [data-wak-th-wall~="own"]{background-image:none !important}`, `${on} [data-wak-th-wall~="hide"]{visibility:hidden !important}`,
      `${on} [data-wak-th-wall~="before"]::before,${on} [data-wak-th-wall~="after"]::after{background-image:none !important;-webkit-mask-image:none !important;mask-image:none !important;background-color:transparent !important}`);
    if (t.icon) {
      // Kolor bywa ustawiony dopiero na samym rysunku ikony, więc obejmujemy też jej wnętrze.
      const b = `${on} :is(#main header,#main footer,#side header) :is(button,[role="button"]):not(.wak-send-fab,#wak-newchat-fab,:has(span[title],img))`;
      rules.push(`${b},${b} :is([data-icon],svg,svg *){color:${t.icon} !important}`, `${b} svg :is(path,circle,rect)[fill]:not([fill="none"]){fill:${t.icon} !important}`);
    }

    for (const side of ["in", "out"]) {
      const color = t[side], b = `${on} [data-wak-th-b="${side}"]`;
      if (!color) continue;
      const text = textOn(color);
      const paint = `background-color:${color} !important;background-image:none !important`;
      rules.push(`${b}{${paint};color:${text} !important}`, `${b}[data-wak-th-k="before"]::before,${b}[data-wak-th-k="after"]::after{${paint}}`);
      rules.push(`${on} [data-wak-th-tail="${side}"],${on} [data-wak-th-tail="${side}"] path{color:${color} !important;fill:${color} !important}`);
      if (text === DARK_TEXT) rules.push(`${b} :is(span,div,p):not(a, a *){color:${text} !important}`);
    }
    if (t.radius !== null) {
      const r = t.radius + "px";
      rules.push(`${on} [data-wak-th-b],${on} [data-wak-th-k="before"]::before,${on} [data-wak-th-k="after"]::after{border-radius:${r} !important}`,
        `${on} [data-wak-th-b="in"][data-wak-th-corner]{border-top-left-radius:0 !important}`,
        `${on} [data-wak-th-b="out"][data-wak-th-corner]{border-top-right-radius:0 !important}`,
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
  // Budowa dymka zmienia się między wersjami WhatsAppa, więc szukamy warstwy, która go
  // naprawdę maluje. Gdy jej nie widać, kolor dostaje element o wymiarach dymka.
  function alpha(color) {
    if (!color || color === "transparent") return 0;
    const m = /\/\s*([\d.]+)(%?)\s*\)$/.exec(color) || /^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)(%?)\s*\)$/.exec(color);
    return m ? parseFloat(m[1]) / (m[2] ? 100 : 1) : 1;
  }
  const paints = cs => alpha(cs.backgroundColor) > 0.5 || cs.backgroundImage.includes("gradient(");
  function paintKind(el) {
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || Number(cs.opacity) < 0.5) return "";
    if (paints(cs)) return "own";
    for (const pseudo of ["::before", "::after"]) {
      const ps = getComputedStyle(el, pseudo);
      if (ps.content !== "none" && ps.content !== "normal" && ps.position === "absolute" && paints(ps) &&
        parseFloat(ps.width) >= el.offsetWidth * 0.9 && parseFloat(ps.height) >= el.offsetHeight * 0.8) return pseudo.slice(2);
    }
    return "";
  }
  function messageRows(main) {
    const rows = main.querySelectorAll(".message-in, .message-out");
    if (rows.length) return Array.from(rows);
    return Array.from(main.querySelectorAll("[data-id]")).filter(el => !el.parentElement.closest("#main [data-id]") && el.querySelector("[data-pre-plain-text], .copyable-text, audio, video, img"));
  }
  /** Element o wymiarach dymka: od treści w górę, dopóki nie zajmie całego wiersza. */
  function bubbleBox(row, rowRect) {
    let el = row.querySelector("[data-pre-plain-text], .copyable-text");
    if (!el) return null;
    let best = null;
    for (; el && el !== row; el = el.parentElement) {
      const r = el.getBoundingClientRect();
      if (r.width >= 40 && r.height >= 22 && r.width < rowRect.width * 0.965) best = el;
    }
    return best;
  }
  function sideOf(row, rect, rowRect) {
    if (row.classList.contains("message-out")) return "out";
    if (row.classList.contains("message-in")) return "in";
    const id = row.getAttribute("data-id") || "";
    if (id.startsWith("true_")) return "out";
    if (id.startsWith("false_")) return "in";
    return rect.left - rowRect.left > rowRect.right - rect.right ? "out" : "in";
  }
  const tries = new WeakMap();
  function markBubble(row) {
    if (row.querySelector("[data-wak-th-b]")) return;
    const rowRect = row.getBoundingClientRect();
    const n = tries.get(row) || 0;
    if (rowRect.width < 60 || rowRect.height < 20 || n >= 4) return; // jeszcze nieułożony albo bez dymka
    tries.set(row, n + 1);
    const box = bubbleBox(row, rowRect), boxRect = box?.getBoundingClientRect();
    let found = null, area = 0, kind = "";
    for (const el of Array.from(row.querySelectorAll("div, span")).slice(0, 80)) {
      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 26 || r.width * r.height <= area * 1.02) continue;
      if (boxRect && (r.width < boxRect.width * 0.9 || r.height < boxRect.height * 0.8)) continue;
      if (r.width >= rowRect.width * 0.98 && (!boxRect || r.width > boxRect.width * 1.1)) continue; // tło całego wiersza
      const k = paintKind(el);
      if (k) { found = el; kind = k; area = r.width * r.height; }
    }
    if (!found && box) { found = box; kind = "box"; }
    if (!found) return;
    const rect = found.getBoundingClientRect();
    found.setAttribute("data-wak-th-b", sideOf(row, rect, rowRect));
    found.setAttribute("data-wak-th-k", kind);
    for (const svg of row.querySelectorAll("svg")) {
      const holder = svg.closest("[data-icon]"), r = svg.getBoundingClientRect();
      const named = /tail/i.test((holder?.getAttribute("data-icon") || "") + (svg.querySelector("title")?.textContent || ""));
      const beside = r.width > 0 && r.width <= 14 && r.height <= 20 && Math.abs(r.top - rect.top) <= 4 &&
        (Math.abs(r.left - rect.right) <= 4 || Math.abs(r.right - rect.left) <= 4);
      if (!named && !beside) continue;
      svg.setAttribute("data-wak-th-tail", found.getAttribute("data-wak-th-b"));
      found.setAttribute("data-wak-th-corner", "");
    }
  }
  /** Wzorek bywa tłem, maską, pseudoelementem albo zwykłym obrazem, także obok #main. */
  function markWall(main) {
    if (main.querySelector("[data-wak-th-wall]") || main.closest("[data-wak-th-wall]") || main.parentElement?.querySelector(":scope > [data-wak-th-wall]")) return;
    const mw = main.offsetWidth, mh = main.offsetHeight;
    if (mw < 100 || mh < 100) return;
    const near = main.parentElement ? Array.from(main.parentElement.children).filter(el => el !== main) : [];
    for (const el of [main, ...near, ...main.querySelectorAll("div, span, img, canvas, svg")]) {
      if (el.closest('[role="row"], [data-id], header, footer, .message-in, .message-out')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < mw * 0.8 || r.height < mh * 0.5) continue;
      const kinds = [], cs = getComputedStyle(el), leaf = !el.querySelector('[role="row"], [data-id], header, footer');
      if (cs.backgroundImage.includes("url(")) kinds.push("own");
      if (leaf && (/url\(/.test(cs.maskImage || cs.webkitMaskImage || "") || /^(IMG|CANVAS|svg)$/.test(el.tagName))) kinds.push("hide");
      for (const pseudo of ["before", "after"]) {
        const ps = getComputedStyle(el, "::" + pseudo);
        if (ps.content !== "none" && ps.content !== "normal" && /url\(/.test(ps.backgroundImage + (ps.maskImage || ps.webkitMaskImage || ""))) kinds.push(pseudo);
      }
      if (!kinds.length) continue;
      el.setAttribute("data-wak-th-wall", kinds.join(" "));
      for (let p = el.parentElement; p && p !== main && main.contains(p); p = p.parentElement) if (alpha(getComputedStyle(p).backgroundColor) > 0.5) p.setAttribute("data-wak-th-chat", "");
    }
  }
  function mark(force) {
    const main = document.getElementById("main");
    if (!main || !(force === true || root.classList.contains("wak-th-on"))) return;
    markWall(main);
    messageRows(main).forEach(markBubble);
  }

  /** Budowa dymka do zgłoszenia błędu: znaczniki, wymiary i kolory. Nigdy treść ani numery. */
  function report() {
    const main = document.getElementById("main"), lines = ["Theme Studio 1.1 · " + (navigator.userAgent.match(/Chrome\/\d+/) || ["?"])[0]];
    const rows = main ? messageRows(main) : [];
    lines.push("wiersze: " + rows.length + " · oznaczone: " + (main?.querySelectorAll("[data-wak-th-b]").length || 0));
    for (const side of ["message-in", "message-out"]) {
      const row = rows.filter(r => r.classList.contains(side)).pop() || (side === "message-out" ? rows.at(-1) : null);
      if (!row) { lines.push(side + ": brak"); continue; }
      lines.push(side + ":");
      const walk = (el, depth) => {
        if (depth > 8 || lines.length > 70) return;
        const cs = getComputedStyle(el), r = el.getBoundingClientRect();
        const icon = (el.getAttribute("data-icon") || "").replace(/[^\w-]/g, "").slice(0, 24);
        lines.push(" ".repeat(depth) + el.tagName.toLowerCase() + " " + Math.round(r.width) + "x" + Math.round(r.height) + " bg=" + cs.backgroundColor +
          (cs.backgroundImage !== "none" ? " obraz=" + cs.backgroundImage.split("(")[0] : "") + " r=" + cs.borderTopLeftRadius + (icon ? " ikona=" + icon : "") +
          (el.dataset.wakThB ? " <" + el.dataset.wakThB + "/" + el.dataset.wakThK + ">" : ""));
        for (const child of el.children) if (child.tagName === "DIV" || child.tagName === "SPAN") walk(child, depth + 1);
      };
      walk(row, 0);
    }
    return lines.join("\n");
  }
  async function copyReport() {
    const text = report();
    try { await navigator.clipboard.writeText(text); toast("Skopiowano raport"); }
    catch (_) {
      const area = make("textarea", { value: text, readOnly: true, style: "position:fixed;left:-9999px;top:0" });
      shadow.append(area);
      area.select();
      toast(document.execCommand("copy") ? "Skopiowano raport" : "Nie udało się skopiować raportu");
      area.remove();
    }
  }

  let markFrame = 0;
  new MutationObserver(records => {
    if (host) lockInputs(); // WhatsApp mógł narysować pole pisania od nowa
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
    :host{all:initial;position:fixed;inset:0;height:100vh;height:100dvh;z-index:2147483200;display:flex;flex-direction:column;justify-content:flex-end;
      pointer-events:none;font-family:system-ui,Roboto,sans-serif}
    .sheet,.sample{pointer-events:auto}
    *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
    .sheet{background:#141b26;color:#eef4fa;border-radius:20px 20px 0 0;border-top:1px solid #2c3a52;box-shadow:0 -10px 34px rgba(0,0,0,.55);
      display:flex;flex-direction:column;max-height:56vh;max-height:56dvh;flex:0 0 auto;position:relative;z-index:2;padding-bottom:env(safe-area-inset-bottom,0)}
    .sheet.low .body,.sheet.low .tabs{display:none}
    .top{display:flex;align-items:center;gap:8px;padding:10px 12px 8px}
    .seg{display:flex;flex:1;min-width:0;background:#0c121b;border-radius:13px;padding:3px}
    .seg button{flex:1;min-height:40px;border-radius:10px;font-size:14px;color:#a9b8cc;white-space:nowrap;padding:0 4px}
    .seg [aria-pressed=true]{background:#7dd3fc;color:#08202e;font-weight:600}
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

    /* Przykładowa rozmowa: osobna od WhatsAppa, więc nic nie zasłania zmian */
    .sample{flex:1 1 0;min-height:0;position:relative;overflow:hidden;display:flex;flex-direction:column;margin-bottom:-18px;padding-bottom:18px;
      background:var(--app);color:#e9edef;font-family:var(--font);font-size:14.2px;line-height:1.35;cursor:pointer}
    .sample[data-screen=page]{display:none}
    .sample [data-screen]{display:none;flex:1;min-height:0;flex-direction:column}
    .sample[data-screen=chat] [data-screen=chat],.sample[data-screen=list] [data-screen=list]{display:flex}
    .sample svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;display:block;flex:none}
    .bar{display:flex;align-items:center;gap:12px;padding:8px 14px;background:var(--bar);flex:none}
    .bar .who{flex:1;min-width:0}.bar b{font-size:16px;font-weight:600;display:block}.bar small{font-size:12.5px;opacity:.7}
    .who b,.who small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.who small{display:block}
    .ic{color:var(--icon)}
    .face{width:38px;height:38px;border-radius:50%;background:#64748b;color:#fff;display:grid;place-items:center;font-weight:600;flex:none}
    .talk{flex:1;min-height:0;position:relative;background:var(--chat);display:flex;flex-direction:column;justify-content:flex-end;gap:5px;padding:8px 14px;overflow:hidden}
    .talk::before{content:"";position:absolute;inset:0;opacity:var(--pattern);
      background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' fill='none' stroke='white' stroke-width='1.5'%3E%3Ccircle cx='14' cy='16' r='6'/%3E%3Cpath d='M40 10l8 8m0-8l-8 8M10 46h12M44 40l7 12H37z'/%3E%3C/svg%3E")}
    .msg{position:relative;max-width:82%;padding:7px 10px;border-radius:var(--r);font-size:calc(14.2px*var(--k))}
    .msg.in{align-self:flex-start;background:var(--in);color:var(--in-t)}
    .msg.out{align-self:flex-end;background:var(--out);color:var(--out-t)}
    .msg.tail::before{content:"";position:absolute;top:0;width:9px;height:12px;background:inherit}
    .msg.in.tail{border-top-left-radius:0}.msg.in.tail::before{left:-8px;clip-path:polygon(0 0,100% 0,100% 100%)}
    .msg.out.tail{border-top-right-radius:0}.msg.out.tail::before{right:-8px;clip-path:polygon(0 0,100% 0,0 100%)}
    .msg time{font-size:11px;opacity:.7;margin-left:9px;float:right;margin-top:5px}
    .voice{display:flex;align-items:center;gap:9px}
    .voice i{height:4px;width:96px;border-radius:2px;background:linear-gradient(90deg,var(--accent) 45%,rgba(140,150,160,.55) 45%)}
    .write{display:flex;align-items:center;gap:8px;padding:7px 12px 9px;background:var(--chat);flex:none;position:relative}
    .field{flex:1;display:flex;align-items:center;gap:10px;background:var(--surface);border-radius:24px;height:44px;padding:0 14px}
    .field span{opacity:.65}
    .round{width:44px;height:44px;border-radius:50%;background:var(--accent);color:var(--accent-t);display:grid;place-items:center;flex:none}
    .find{margin:6px 14px 4px;flex:none}.find .field{height:40px}
    .rows{flex:1;min-height:0;overflow:hidden;position:relative}
    .line{display:flex;align-items:center;gap:12px;padding:8px 14px}.line .who{flex:1;min-width:0}
    .line b{display:block;font-size:15.5px;font-weight:500}.line small{font-size:13px;opacity:.65}
    .count{background:var(--accent);color:var(--accent-t);border-radius:10px;min-width:20px;height:20px;font-size:12px;font-weight:700;display:grid;place-items:center;padding:0 6px}
    .new{position:absolute;right:14px;bottom:10px;border-radius:15px}
    .nav{display:flex;background:var(--bar);padding:6px 0 7px;flex:none;border-top:1px solid rgba(255,255,255,.07)}
    .nav div{flex:1;display:grid;justify-items:center;font-size:11px;color:var(--icon)}
    .nav span{padding:3px 14px;border-radius:14px}.nav .on{color:#f1f5f9;font-weight:700}.nav .on span{background:var(--soft);color:var(--soft-t)}
    .tip{position:absolute;left:50%;top:62px;transform:translateX(-50%);background:#7dd3fc;color:#08202e;font:600 13px system-ui,sans-serif;border-radius:12px;
      padding:7px 13px;opacity:0;transition:opacity .18s;pointer-events:none;white-space:nowrap;z-index:3}
    .tip.show{opacity:1}
    .hit{outline:2.5px solid #7dd3fc;outline-offset:-2.5px}
    .msg.hit,.round.hit,.count.hit,.ic.hit{outline-offset:2px}
  `;
  const SWATCHES = ["#21c063", "#14b8a6", "#38bdf8", "#6366f1", "#c084fc", "#f472b6", "#fb7185", "#f97316",
    "#facc15", "#84cc16", "#000000", "#141414", "#1f2c34", "#17457a", "#5b2a92", "#7f1d3a"];
  const TABS = [["themes", "Motywy"], ["colors", "Kolory"], ["bubbles", "Dymki"], ["text", "Tekst"]];
  let host = null, shadow = null, sample = null, sheet = null, tab = "themes", openColor = "", low = false, screen = "chat";

  // WhatsApp po każdym dotknięciu wraca do pola pisania, a Android otwiera wtedy klawiaturę.
  // Na czas edycji pola strony są nieaktywne (inert), więc nie mogą przejąć zaznaczenia.
  let unlockTimer = 0;
  function lockInputs() {
    document.querySelectorAll('#main footer, #app [contenteditable="true"], #app input, #app textarea').forEach(el => {
      if (el.inert) return;
      el.inert = true;
      el.setAttribute("data-wak-th-inert", "");
    });
  }
  function unlockInputs() {
    unlockTimer = 0;
    document.querySelectorAll("[data-wak-th-inert]").forEach(el => {
      el.inert = false;
      el.removeAttribute("data-wak-th-inert");
    });
  }
  document.addEventListener("focusin", e => {
    if ((host || unlockTimer) && e.target !== host && e.target?.closest?.("#app") && (e.target.isContentEditable || /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) e.target.blur();
  }, true);

  function setDraft(next) {
    const before = draft;
    draft = normalize(next);
    apply(draft);
    updateSample(Object.keys(DEFAULTS).filter(k => before[k] !== draft[k]));
  }
  const preview = change => setDraft({ ...draft, ...change });
  function close(commit) {
    if (!host) return;
    if (commit) {
      state.theme = { ...draft };
      toast(store() ? "Zapisano wygląd" : "Nie udało się zapisać wyglądu");
    } else if (!same(draft, state.theme)) toast("Cofnięto niezapisane zmiany");
    draft = { ...state.theme };
    apply(draft);
    host.remove();
    host = shadow = sample = sheet = null;
    unlockTimer = setTimeout(unlockInputs, 700); // dopiero po spóźnionym powrocie WhatsAppa do pola
    openColor = "";
    low = false;
    screen = "chat";
    root.classList.remove("wak-theme-open");
  }
  function open() {
    if (host) return true;
    clearTimeout(unlockTimer);
    unlockTimer = 0;
    document.activeElement?.blur?.(); // zamyka klawiaturę, jeśli była otwarta
    lockInputs();
    mark(true);
    readPageVars();
    draft = { ...state.theme };
    apply(draft);
    host = make("div", { id: HOST_ID });
    shadow = host.attachShadow({ mode: "open" });
    // Przyciski nie zabierają zaznaczenia, a pisanie w edytorze nie trafia do WhatsAppa.
    shadow.addEventListener("mousedown", e => { if (!e.target.closest("input")) e.preventDefault(); });
    for (const name of ["keydown", "keypress", "keyup", "beforeinput", "input", "paste"]) host.addEventListener(name, e => e.stopPropagation());
    document.body.appendChild(host);
    root.classList.add("wak-theme-open");
    sample = buildSample();
    sheet = make("section", { class: "sheet", "aria-label": "Theme Studio" });
    shadow.append(make("style", {}, UI_CSS), sample, sheet);
    updateSample([]);
    render();
    return true;
  }

  // ------------------------------------------------------ przykładowa rozmowa
  const GLYPHS = {
    back: "M19 12H5m6-6-6 6 6 6", video: "M3 7h11v10H3zM14 11l6-4v10l-6-4", phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z",
    more: "M12 5.5v.1M12 12v.1M12 18.5v.1", mic: "M12 4a2.5 2.5 0 0 0-2.5 2.5v5a2.5 2.5 0 0 0 5 0v-5A2.5 2.5 0 0 0 12 4zM6 11.5a6 6 0 0 0 12 0M12 17.5V21",
    play: "M8 5l11 7-11 7z", find: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm4.5 10.5L20 20", chat: "M4 5h16v11H9l-5 4z", user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5 20a7 7 0 0 1 14 0",
    plus: "M12 5v14M5 12h14"
  };
  function glyph(name, cls, keys) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    if (cls) svg.setAttribute("class", cls);
    if (keys) svg.setAttribute("data-k", keys);
    path.setAttribute("d", GLYPHS[name]);
    svg.append(path);
    return svg;
  }
  const box = (cls, keys, ...children) => make("div", keys ? { class: cls, "data-k": keys } : { class: cls }, ...children);
  function buildSample() {
    const say = (cls, text, time) => box("msg " + cls, `${cls.split(" ")[0]} radius font scale`, text, make("time", {}, time));
    const face = letter => make("span", { class: "face" }, letter);
    const line = (name, text, count) => box("line", "", face(name[0]), box("who", "font", make("b", {}, name), make("small", {}, text)), count ? make("span", { class: "count", "data-k": "accent" }, count) : null);
    const nav = (name, text, on) => box(on ? "on" : "", "", make("span", on ? { "data-k": "accent" } : {}, glyph(name)), text);
    return make("div", { class: "sample", role: "group", "aria-label": "Podgląd motywu na przykładowej rozmowie", onclick: e => {
      const keys = e.target.closest("[data-k]")?.getAttribute("data-k");
      if (keys) goTo(keys.split(" ")[0]);
    } },
      make("div", { "data-screen": "chat" },
        box("bar", "bar", glyph("back", "ic", "icon"), face("P"), box("who", "bar font", make("b", {}, "Przykładowy czat"), make("small", {}, "Tylko podgląd, nic nie wysyła")),
          glyph("phone", "ic", "icon"), glyph("more", "ic", "icon")),
        box("talk", "chat pattern", say("in tail", "Hej, jak wygląda nowy motyw?", "19:52"), say("out tail", "Zobacz sam 🙂", "19:53"),
          box("msg in voice", "in radius", glyph("play"), make("i", { "data-k": "accent" }), "0:14"), say("out", "Tak będą wyglądać Twoje wiadomości, także te dłuższe.", "19:54")),
        box("write", "chat", box("field", "surface", glyph("plus", "ic", "icon"), make("span", {}, "Wpisz wiadomość")), box("round", "accent", glyph("mic")))),
      make("div", { "data-screen": "list" },
        box("bar", "bar", box("who", "bar font", make("b", {}, "Czaty")), glyph("more", "ic", "icon")),
        box("find", "", box("field", "surface", glyph("find", "ic", "icon"), make("span", {}, "Wyszukaj"))),
        box("rows", "app", line("Ania", "Do zobaczenia jutro!", "2"), line("Bartek", "Wysłał zdjęcie"), line("Rodzina", "Mama: obiad o 14"), line("Celina", "Dzięki"), box("round new", "accent", glyph("plus"))),
        box("nav", "bar", nav("chat", "Czaty", true), nav("phone", "Połączenia"), nav("user", "Ty"))),
      make("div", { class: "tip", role: "status" }));
  }
  const NAMES = { ...Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, v.label])), pattern: "Wzorek w tle", radius: "Zaokrąglenie dymków", font: "Czcionka", scale: "Rozmiar tekstu" };
  const partsOf = key => Array.from(sample.querySelectorAll(`:scope > [data-screen="${screen}"] [data-k~="${key}"]`));
  let tipTimer = 0;
  /** Pokazuje, której części ekranu dotyczy ustawienie, i w razie potrzeby zmienia ekran. */
  function point(keys) {
    if (!sample || screen === "page") return;
    const list = [].concat(keys);
    if (!list.length) return;
    const whole = list.length > 3;
    if (!whole && !partsOf(list[0]).length) setScreen(screen === "chat" ? "list" : "chat");
    sample.querySelectorAll(".hit").forEach(el => el.classList.remove("hit"));
    if (!whole) list.flatMap(partsOf).filter((el, _, all) => !all.some(o => o !== el && o.contains(el))).forEach(el => el.classList.add("hit"));
    const tip = sample.querySelector(".tip");
    tip.textContent = whole ? "Cały motyw" : "Zmieniasz: " + list.map(k => NAMES[k]).join(", ");
    tip.classList.add("show");
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => { sample?.querySelectorAll(".hit").forEach(el => el.classList.remove("hit")); tip.classList.remove("show"); }, 1400);
  }
  function updateSample(changed) {
    if (!sample) return;
    const v = k => draft[k] || seen[k] || (k === "bar" ? draft.app : "") || COLORS[k].base;
    const soft = draft.accent ? mix(draft.accent, v("app"), 0.26) : "#103529";
    const vars = { app: v("app"), bar: v("bar"), chat: v("chat"), surface: v("surface"), icon: v("icon"), accent: v("accent"), "accent-t": textOn(v("accent")),
      soft, "soft-t": draft.accent ? mix(draft.accent, "#ffffff", 0.35) : "#d9fdd3", in: v("in"), "in-t": textOn(v("in")), out: v("out"), "out-t": textOn(v("out")),
      r: (draft.radius ?? 8) + "px", k: draft.scale / 100, pattern: draft.pattern ? 0.07 : 0, font: FONTS[draft.font][1] || "Roboto, system-ui, sans-serif" };
    for (const [name, value] of Object.entries(vars)) sample.style.setProperty("--" + name, value);
    point(changed);
  }
  function setScreen(next) {
    screen = next;
    sample.dataset.screen = next;
    sheet.querySelectorAll("[data-show]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.show === next)));
  }
  /** Dotknięcie elementu w podglądzie otwiera jego ustawienie. */
  function goTo(key) {
    low = false;
    tab = ["in", "out", "radius"].includes(key) ? "bubbles" : ["font", "scale"].includes(key) ? "text" : "colors";
    openColor = COLORS[key] ? key : "";
    point(key);
    render();
    sheet.querySelector(`[data-color="${key}"]`)?.scrollIntoView({ block: "start" });
  }

  function miniature(theme) {
    const t = normalize(theme), v = k => t[k] || seen[k] || COLORS[k].base;
    return make("span", { class: "mini", style: `background:${v("chat")}`, "aria-hidden": "true" },
      make("i", { style: `left:8px;top:8px;width:46%;background:${v("in")}` }),
      make("i", { style: `right:8px;top:26px;width:42%;background:${v("out")}` }),
      make("i", { style: `right:8px;top:8px;width:12px;background:${v("accent")}` }));
  }
  function themeCard(name, theme) {
    return make("button", { type: "button", class: "card", "aria-pressed": String(same(normalize(theme), draft)),
      onclick: () => { setDraft(theme); render(); } }, miniature(theme), name);
  }
  function slider(text, value, min, max, step, unit, onInput) {
    const out = make("output", {}, value + unit);
    return make("label", {}, make("span", {}, text), make("input", { type: "range", min, max, step, value, "aria-label": text,
      oninput: e => { out.textContent = e.target.value + unit; onInput(Number(e.target.value)); } }), out);
  }

  function colorRow(key) {
    const info = COLORS[key], value = draft[key], dot = make("span", { class: value ? "dot" : "dot none", style: value ? `background:${value}` : "" });
    const row = make("button", { type: "button", class: "row", "aria-expanded": String(openColor === key), "data-color": key,
      onclick: () => { openColor = openColor === key ? "" : key; if (openColor) point(key); render(); } },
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
      slider("Jasność", hsl[2], 0, info.max ? 50 : 100, 1, "%", v => slide(2, v)),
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
          make("button", { type: "button", class: "t", style: "text-align:left", onclick: () => { setDraft(it.theme); render(); } },
            make("b", {}, it.name), make("small", {}, same(it.theme, draft) ? "Wybrany" : "Dotknij, aby zobaczyć")),
          make("button", { type: "button", class: "del", "aria-label": "Usuń motyw " + it.name,
            onclick: () => { state.saved = state.saved.filter(x => x !== it); store(); render(); } }, "✕"))),
        make("label", {}, name, make("button", { type: "button", class: "ghost", onclick: save }, "Dodaj")),
        make("button", { type: "button", class: "ghost", style: "width:100%;margin-top:10px", "data-act": "reset",
          onclick: () => { setDraft(null); render(); } }, "Przywróć domyślny wygląd")
      ];
    },
    colors: () => ["accent", "app", "bar", "surface", "chat", "icon"].flatMap(colorRow).concat(
      make("button", { type: "button", class: "row", role: "switch", "aria-checked": String(draft.pattern), "data-act": "pattern",
        onclick: () => { preview({ pattern: !draft.pattern }); render(); } },
        make("span", { class: "t" }, make("b", {}, "Wzorek w tle rozmowy"), make("small", {}, draft.pattern ? "Włączony" : "Wyłączony")))),
    bubbles: () => ["out", "in"].flatMap(colorRow).concat(
      make("h3", {}, "Zaokrąglenie dymków"),
      slider("Rogi", draft.radius ?? 8, 0, 24, 1, " px", v => preview({ radius: v })),
      make("button", { type: "button", class: "ghost", onclick: () => { preview({ radius: null }); render(); } }, "Zaokrąglenie bez zmian"),
      make("p", { class: "note" }, "Dymek się nie zmienia? Skopiuj raport i wyślij go do poprawki. Nie ma w nim treści rozmów."),
      make("button", { type: "button", class: "ghost", "data-act": "report", onclick: copyReport }, "Kopiuj raport techniczny")),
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
    const top = sheet.querySelector(".body")?.scrollTop || 0;
    const keep = sheet.querySelector(".body")?.dataset.tab === tab;
    const body = make("div", { class: "body", "data-tab": tab }, ...views[tab]());
    sheet.className = low ? "sheet low" : "sheet";
    sample.dataset.screen = screen;
    sheet.replaceChildren(
      make("div", { class: "top" }, make("div", { class: "seg", role: "group", "aria-label": "Podgląd" },
        ...[["chat", "Czat"], ["list", "Lista"], ["page", "Mój ekran"]].map(([key, title]) => make("button", { type: "button", "data-show": key,
          "aria-pressed": String(screen === key), onclick: () => setScreen(key) }, title))),
        make("button", { type: "button", class: "ghost", "data-act": "low", onclick: () => { low = !low; render(); } }, low ? "Edytuj" : "Powiększ")),
      make("div", { class: "tabs", role: "tablist" }, ...TABS.map(([key, title]) => make("button", { type: "button", role: "tab", "data-tab": key,
        "aria-selected": String(tab === key), onclick: () => { tab = key; openColor = ""; render(); } }, title))),
      body,
      make("footer", {}, make("button", { type: "button", "data-act": "cancel", onclick: () => close(false) }, "Anuluj"),
        make("button", { type: "button", class: "save", "data-act": "save", onclick: () => close(true) }, "Zapisz")));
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
