/* WAk Theme Studio: kolory, dymki, czcionka, własna tapeta i ikonki, podgląd na żywo.
 * Tylko CSS i zmienne. Ustawienie "null" oznacza "nie ruszaj wyglądu WhatsAppa",
 * więc domyślny zestaw nie zmienia niczego, a wyłączenie cofa wszystko.
 * Zapis (także obrazów) wyłącznie lokalnie na telefonie; dodatek nie czyta treści wiadomości. */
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
  // Na mocnym różu czy fiolecie ciemny tekst wygrywa tylko w obliczeniach, oko lepiej czyta jasny.
  const textOn = hex => contrast(hex, LIGHT_TEXT) >= 3 ? LIGHT_TEXT : DARK_TEXT;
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
    // Puste znaczy "jak kolor główny".
    send: { label: "Wyślij i mikrofon", hint: "Okrągły przycisk w rozmowie", base: "#21c063", from: "accent" },
    fab: { label: "Nowy czat na dole", hint: "Duży przycisk nad paskiem", base: "#21c063", from: "accent" },
    top: { label: "Nowy czat u góry", hint: "Przycisk obok trzech kropek", base: "#21c063", from: "accent" },
    circle: { label: "Kółka w nowym czacie", hint: "Nowa grupa, kontakt, społeczność", base: "#21c063", from: "accent" },
    app: { label: "Tło aplikacji", hint: "Lista czatów i ustawienia", base: "#0b141a", max: 0.09 },
    bar: { label: "Górny i dolny pasek", hint: "Nagłówki i zakładki", base: "#0b141a", max: 0.09 },
    surface: { label: "Pola i panele", hint: "Wyszukiwarka i pole pisania", base: "#1f2c34", max: 0.09 },
    chat: { label: "Tło rozmowy", hint: "Ekran czatu", base: "#0b141a", max: 0.09 },
    icon: { label: "Ikony", hint: "Paski i pole pisania", base: "#aebac1" },
    out: { label: "Wiadomości wysłane", hint: "Twoje dymki", base: "#144d37" },
    in: { label: "Wiadomości odebrane", hint: "Dymki rozmówcy i dymek pisania", base: "#1f2c34" },
    quote: { label: "„Ty” w odpowiedziach", hint: "Twoje imię i pasek, gdy ktoś Cię cytuje", base: "#dba686" }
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
  // Przyciski, którym można dać własną ikonkę. "find" rozpoznaje przycisk WhatsAppa po nazwie.
  const ICONS = {
    back: { label: "Wyjście z czatu", at: "#wak-back-btn", emoji: ["🚪", "⬅️", "👈", "🏠", "❌"] },
    video: { label: "Rozmowa wideo (czat i Połączenia)", at: '[data-wak-th-i="video"]', emoji: ["🎥", "📹", "🎬", "👀", "🤳"] },
    call: { label: "Rozmowa głosowa (czat i Połączenia)", at: '[data-wak-th-i="call"]', emoji: ["☎️", "🔔", "📲", "👋", "🗣️"] },
    more: { label: "Trzy kropki (czat i Połączenia)", at: '[data-wak-th-i="more"]', emoji: ["⚙️", "🔧", "📋", "➕", "🍔"] },
    note: { label: "Notatnik (kartka w czacie)", at: "#wak-notes-btn", emoji: ["📝", "📌", "🗒️", "💡", "🔖"] },
    tpl: { label: "Szablony (przy mikrofonie)", at: "#wak-tpl-btn", emoji: ["⚡", "💬", "📋", "✍️", "⭐"] },
    stk: { label: "Ulubione naklejki (przy mikrofonie)", at: "#wak-stk-btn", emoji: ["🐸", "⭐", "❤️", "🎭", "🔥"] },
    attach: { label: "Załącznik", emoji: ["📎", "🖼️", "📁", "➕", "🎁"] },
    emoji: { label: "Emoji i naklejki", emoji: ["😎", "😂", "🤪", "🐸", "⭐"] },
    mic: { label: "Mikrofon", emoji: ["🎤", "🎙️", "🔴", "🐶", "🎵"] },
    clock: { label: "Zegar przy polu pisania", emoji: ["⏰", "⏳", "📅", "⌛", "🕒"] },
    send: { label: "Wyślij", emoji: ["🚀", "✈️", "📨", "✅", "👉"] },
    newchat: { label: "Nowy czat", at: "#wak-newchat-fab", size: 32, emoji: ["💬", "✏️", "➕", "🆕", "✨"] },
    chats: { label: "Zakładka Czaty", at: '#wak-bottom-nav [data-tab="chats"] .wbn-pill', size: 23, emoji: ["💬", "🏠", "📨", "🔥", "⭐"] },
    calls: { label: "Zakładka Połączenia", at: '#wak-bottom-nav [data-tab="calls"] .wbn-pill', size: 23, emoji: ["☎️", "🔔", "📲", "👋", "⭐"] },
    me: { label: "Zakładka Ty", at: '#wak-bottom-nav [data-tab="profile"] .wbn-pill', size: 23, emoji: ["😎", "👤", "🐧", "👑", "⚙️"] },
    listmore: { label: "Trzy kropki nad czatami", at: '[data-wak-th-i="listmore"]', emoji: ["⚙️", "🔧", "📋", "🍔", "⭐"] },
    listnew: { label: "Nowy czat u góry", at: '[data-wak-th-i="listnew"]', emoji: ["💬", "✏️", "➕", "🆕", "✨"] },
    callnew: { label: "Nowe połączenie u góry", at: '[data-wak-th-i="callnew"]', emoji: ["☎️", "📞", "➕", "🤙", "✨"] },
    // Ekran „Nowy czat” i inne wysuwane ekrany.
    dback: { label: "Strzałka wstecz", at: '[data-wak-th-i="dback"]', like: "back", emoji: ["⬅️", "👈", "🚪", "🏠", "❌"] },
    dial: { label: "Klawiatura numeryczna", at: '[data-wak-th-i="dial"]', emoji: ["🔢", "☎️", "📞", "📟", "#️⃣"] },
    ngroup: { label: "Nowa grupa", at: '[data-wak-th-i="ngroup"]', size: 28, emoji: ["👥", "👨‍👩‍👧", "🎉", "🍻", "🔥"] },
    ncontact: { label: "Nowy kontakt", at: '[data-wak-th-i="ncontact"]', size: 28, emoji: ["👤", "➕", "📇", "🤝", "⭐"] },
    nplace: { label: "Nowa społeczność", at: '[data-wak-th-i="nplace"]', size: 28, emoji: ["🏘️", "🌍", "📣", "🏟️", "👑"] },
    // Ruchome ikony WAka. Kółko, kropka i licznik zostają, zmienia się sam obrazek.
    ghost: { label: "Duszek (tryb ducha)", at: "#wak-ghost-btn", size: 28, float: true, emoji: ["🥷", "🕶️", "🙈", "💀", "🌙"] },
    trash: { label: "Kosz (usunięte wiadomości)", at: "#wak-ad-fab", size: 26, float: true, emoji: ["♻️", "📦", "🗃️", "🧹", "👀"] },
    console: { label: "Konsola", at: "#wak-con-btn", size: 20, float: true, emoji: ["🖥️", "🛠️", "🐞", "⚡", "📟"] },
    hub: { label: "Pingwin (WAk Hub)", at: "#wak-hub-top", app: true, emoji: ["🐧", "🚀", "⭐", "🔥", "👑"] }
  };
  /** Pingwina rysuje sama aplikacja, od wersji 1.1.18 przyjmuje własny obrazek. */
  const hubReady = () => typeof window.WAk?.setHubIcon === "function";
  const ICON_KEYS = Object.keys(ICONS).map(k => "i_" + k);
  const IMAGE_ID = /^[a-z0-9]{8,24}$/;
  // ---- ramki dymków
  /* Każdy dymek dostaje własny rysunek na swój wymiar, więc nic się nie powtarza jak na szlaczku.
   * out: ile px rysunek wystaje poza dymek (góra, prawo, dół, lewo), gap: odstęp od sąsiednich wiadomości. */
  const { FRAMES, frameArt } = (() => {
    const n1 = v => Math.round(v * 10) / 10;
    function dice(seed) { // powtarzalne liczby losowe: ta sama wiadomość wygląda zawsze tak samo
      let a = seed >>> 0;
      const next = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      return (lo = 0, hi = 1) => lo + next() * (hi - lo);
    }
    /** Gładka zamknięta linia przez punkty. */
    function smooth(p) {
      const n = p.length;
      return "M" + p[0].map(n1) + p.map((a, i) => {
        const z = p[(i + n - 1) % n], b = p[(i + 1) % n], c = p[(i + 2) % n];
        return `C${n1(a[0] + (b[0] - z[0]) / 6)} ${n1(a[1] + (b[1] - z[1]) / 6)} ${n1(b[0] - (c[0] - a[0]) / 6)} ${n1(b[1] - (c[1] - a[1]) / 6)} ${n1(b[0])} ${n1(b[1])}`;
      }).join("") + "Z";
    }
    /** Punkty wokół dymka co ok. step px, z kierunkiem na zewnątrz. */
    function around(w, h, r, step) {
      r = Math.min(r, w / 2, h / 2);
      const list = [], line = (x0, y0, x1, y1, nx, ny) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let i = 0; i < n; i++) list.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, nx, ny]); };
      const arc = (cx, cy, from) => { const n = Math.max(2, Math.round(r * 1.57 / step)); for (let i = 0; i < n; i++) { const a = from + Math.PI / 2 * i / n; list.push([cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } };
      line(r, 0, w - r, 0, 0, -1); arc(w - r, r, -Math.PI / 2); line(w, r, w, h - r, 1, 0); arc(w - r, h - r, 0);
      line(w - r, h, r, h, 0, 1); arc(r, h - r, Math.PI / 2); line(0, h - r, 0, r, -1, 0); arc(r, r, Math.PI);
      return list;
    }
    const grad = (id, y0, y1, stops, x0 = 0, x1 = 0) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n1(x0)}" y1="${n1(y0)}" x2="${n1(x1)}" y2="${n1(y1)}">${stops.map(([at, c, o = 1]) => `<stop offset="${at}" stop-color="${c}" stop-opacity="${o}"/>`).join("")}</linearGradient>`;
    const blur = (id, v) => `<filter id="${id}" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="${v}"/></filter>`;
    const box = (w, h, r, inset = 0, more = "") => `<rect x="${inset}" y="${inset}" width="${n1(w - 2 * inset)}" height="${n1(h - 2 * inset)}" rx="${Math.max(2, r - inset)}" ${more}/>`;
    const HEART = "M0-4C-1.5-9.5-10-9.5-10-2.4-10 3.6-3.4 7.4 0 11.6 3.4 7.4 10 3.6 10-2.4 10-9.5 1.5-9.5 0-4Z";

    const FRAMES = {
      cloud: { name: "Chmura", out: [24, 18, 24, 18], gap: [15, 12], first: 9, radius: 15, draw: (w, h, o, R) => {
        const c = o.color, dark = luminance(c) < 0.06, up = [], rest = [], peak = R(0.25, 0.75) * w;
        // Góra kłębi się wyżej, boki i spód są spokojniejsze.
        for (let x = R(3, 8); x < w - 3;) { const r = R(8.5, 13) + 8 * Math.exp(-(((x - peak) / Math.max(30, w * 0.16)) ** 2)); up.push([x, r * 0.34, r]); x += r * R(1.2, 1.65); }
        for (let x = R(6, 12); x < w - 5;) { const r = R(8, 14); rest.push([x, h - r * 0.45, r]); x += r * R(1.25, 1.75); }
        for (const x of [0, w]) { const n = Math.max(1, Math.round(h / 18)); for (let i = 0; i < n; i++) { const r = Math.min(R(10.5, 14), h * 0.44); rest.push([x ? w - r * (o.side === "out" ? 0.56 : 0.4) : r * (o.side === "in" ? 0.56 : 0.4), h * (i + 0.5) / n + R(-2, 2), r]); } }
        const all = [...rest, ...up], s = o.side === "in" ? 1 : -1, x0 = o.side === "in" ? 10 : w - 10, small = o.first ? [[x0, h + 12.5, 4.4], [x0 - s * 9.5, h + 18, 2.5]] : [];
        const ring = (list, more, fill) => `<g fill="${fill}">${list.map(([x, y, r]) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r + more)}"/>`).join("")}</g>`;
        const curl = up.filter(p => p[2] > 9 && R() < 0.8).map(([x, y, r]) => { const a = R(-2.75, -2.3), b = a + R(1.1, 1.7), q = r - R(2.4, 3.2); return `M${n1(x + q * Math.cos(a))} ${n1(y + q * Math.sin(a))}A${n1(q)} ${n1(q)} 0 0 1 ${n1(x + q * Math.cos(b))} ${n1(y + q * Math.sin(b))}`; }).join("");
        return `<defs>${grad("r", -20, h + 20, [[0, mix(c, "#ffffff", dark ? 0.12 : 0.3)], [0.5, mix(c, "#ffffff", dark ? 0.42 : 0.55)], [1, mix(c, "#ffffff", dark ? 0.6 : 0.7)]])}${grad("b", -20, 14, [[0, mix(c, "#ffffff", dark ? 0.62 : 0.72)], [0.55, mix(c, "#ffffff", dark ? 0.84 : 0.88)], [1, c]])}${blur("s", 5)}${blur("t", 0.7)}</defs>
          <g filter="url(#s)" opacity="${dark ? 0.32 : 0.4}">${ring(all, 2, dark ? "#cfdcff" : "#000")}</g>${ring([...all, ...small], 1.2, "url(#r)")}${ring([...all, ...small], 0, "url(#b)")}${box(w, h, 10, 2, 'fill="url(#b)"')}
          <path d="${curl}" fill="none" stroke="#fff" stroke-opacity="${dark ? 0.34 : 0.4}" stroke-width="1.5" stroke-linecap="round" filter="url(#t)"/>`;
      } },
      fire: { name: "Ogień", out: [40, 20, 20, 20], gap: [25, 7], radius: 14, phases: 6, draw: (w, h, o, R) => {
        const t = (o.phase || 0) * Math.PI / 3, sway = (f, a) => a * Math.sin(t + f);
        const layers = [[], [], []], sides = [[], [], []], sizes = [1, 0.66, 0.34];
        const tongue = (x, y, a, tall, lean, k) => { // jęzor: szeroki u dołu, wygięty, z cienkim czubkiem
          const W = a * (0.4 + 0.6 * k), H = tall * k, d = 4, L = lean * k;
          return `M${n1(x - W)} ${n1(y + d)}C${n1(x - W * 1.15)} ${n1(y - H * 0.28)} ${n1(x - W * 0.1 - L * 0.5)} ${n1(y - H * 0.42)} ${n1(x + L)} ${n1(y - H)}C${n1(x + L * 0.6 + W * 0.25)} ${n1(y - H * 0.62)} ${n1(x + W * 1.3)} ${n1(y - H * 0.36)} ${n1(x + W)} ${n1(y + d)}Z`;
        };
        for (let x = R(-1, 3), i = 0; x < w + 1; i++) {
          const big = R() < 0.42, a = big ? R(6.5, 9.5) : R(4, 6.5), near = Math.min(1, (Math.min(x, w - x) + 9) / 20), tall = (big ? R(20, 33) : R(7, 15)) * (0.6 + 0.4 * near) * (1 + sway(R(0, 6.3), 0.2)), lean = R(-4, 4) + sway(R(0, 6.3), 3);
          sizes.forEach((k, j) => layers[j].push(tongue(x, 2.5 + (near < 1 ? (1 - near) * 5 : 0), a, tall, lean, k)));
          x += a * R(0.95, 1.5);
        }
        // Boki: języki liżą krawędź i zawijają się do góry. Korzeń chowa się pod dymkiem, więc nie zostaje szew.
        const side = (x, s) => { const edge = (s < 0) === (o.side === "in") ? 0.7 : 1; for (let y = h + 2; y > 6;) { const a = R(16, 27), p = (R(7, 13) + sway(R(0, 6.3), 1.6)) * edge, up = R(3, 9) + sway(R(0, 6.3), 2.5); [1, 0.45].forEach((k, j) => sides[j].push(`M${n1(x - s * 6)} ${n1(y + 4)}C${n1(x + s * p * 0.7 * k)} ${n1(y)} ${n1(x + s * p * 1.35 * k)} ${n1(y - a * 0.45)} ${n1(x + s * p * 0.75 * k)} ${n1(y - a - up * k)}C${n1(x + s * p * 0.55 * k)} ${n1(y - a * 0.8)} ${n1(x + s * p * 0.2 * k)} ${n1(y - a * 0.7)} ${n1(x - s * 6)} ${n1(y - a * 0.55)}Z`)); y -= a * R(0.4, 0.62); } };
        side(0, -1); side(w, 1);
        const under = around(w, h, 14, 6).map(([x, y, nx, ny]) => { const d = ny > 0.2 ? R(0.6, 3.4) * ny : 0; return [x + nx * d, y + ny * d]; });
        const sparks = Array.from({ length: Math.round(4 + w / 34) }, () => { const f = R(0, 1), up = (f + t / 6.283) % 1, x = R(2, w - 2); return `<circle cx="${n1(x + Math.sin(up * 6 + f * 9) * 3)}" cy="${n1(-8 - up * 21)}" r="${n1(R(0.5, 1.3))}" fill="${R() < 0.5 ? "#ffd166" : "#ff8c1a"}" opacity="${n1(1 - up * 0.75)}"/>`; }).join("");
        const l = layers.map(d => d.join("")), q = sides.map(d => d.join(""));
        const fade = (id, c) => grad(id, 0, 0, [[0, c], [8 / (w + 20), c], [13 / (w + 20), c, 0], [1 - 13 / (w + 20), c, 0], [1 - 8 / (w + 20), c], [1, c]], -10, w + 10); // ku środkowi dymka płomień zanika
        const defs = `<defs>${fade("p", "#f23a00")}${fade("q", "#ff8c12")}${grad("a", -30, 12, [[0, "#ff3b00", 0.35], [0.3, "#ee2200"], [0.72, "#ff5200"], [0.9, "#ff5200", 0]])}${grad("m", -22, 11, [[0, "#ff6a00"], [0.62, "#ff9d0a"], [0.86, "#ff8a00", 0]])}${grad("y", -12, 9, [[0, "#ffb52e"], [0.5, "#ffe27a"], [0.78, "#ffc53d", 0]])}${blur("g", 4.5)}${blur("i", 4)}${blur("e", 0.35)}<clipPath id="c">${box(w, h, 14)}</clipPath></defs>`;
          const back = `<g filter="url(#g)" opacity=".75"><path d="${l[0]}${q[0]}" fill="#ff4a00"/>${box(w, h, 14, -1, 'fill="none" stroke="#ff4a00" stroke-width="5"')}</g>
          <path d="${smooth(under)}" fill="#ff7a14"/>${box(w, h, 13, 0.9, `fill="${o.color}"`)}
          <g clip-path="url(#c)"><g filter="url(#i)">${box(w, h, 14, 0, 'fill="none" stroke="#ff5a00" stroke-opacity=".75" stroke-width="7"')}</g></g>`;
          const front = `<g filter="url(#e)"><path d="${q[0]}" fill="url(#p)"/><path d="${q[1]}" fill="url(#q)"/><path d="${l[0]}" fill="url(#a)"/><path d="${l[1]}" fill="url(#m)"/><path d="${l[2]}" fill="url(#y)"/></g>${sparks}`;
          return defs + (o.part === "front" ? "" : back) + (o.part === "back" ? "" : front); // poświatę wystarczy narysować raz
      } },
      neon: { name: "Neon", out: [22, 22, 22, 22], gap: [9, 9], radius: 18, draw: (w, h, o, R) => {
        const [a, b] = o.accents, tube = (more, inset = 0, r = 18) => box(w, h, r, inset, `fill="none" ${more}`), L = 2 * (w + h);
        const cut = R(0.12, 0.3) * w; // cienka druga rurka z przerwami, jak w prawdziwym szyldzie
        return `<defs>${grad("g", 0, h, [[0, a], [0.5, mix(a, b, 0.5)], [1, b]], 0, w)}${blur("x", 6)}${blur("y", 2.2)}<clipPath id="c">${box(w, h, 18)}</clipPath></defs>
          <g filter="url(#x)" opacity=".85">${tube('stroke="url(#g)" stroke-width="6"')}</g><g clip-path="url(#c)">${box(w, h, 18, 0, `fill="${o.color}"`)}<g filter="url(#x)" opacity=".6">${tube('stroke="url(#g)" stroke-width="7"')}</g></g>
          <g filter="url(#y)">${tube('stroke="url(#g)" stroke-width="4"')}</g>${tube('stroke="url(#g)" stroke-width="2.6"')}${tube('stroke="#fff" stroke-opacity=".88" stroke-width="1"')}
          ${tube(`stroke="url(#g)" stroke-opacity=".55" stroke-width=".9" stroke-linecap="round" stroke-dasharray="${n1(w * 0.42)} ${n1(cut)} ${n1(h * 0.8)} ${n1(L * 0.2)}"`, 3.6)}`;
      } },
      ice: { name: "Lód", out: [17, 16, 32, 16], gap: [10, 23], radius: 11, draw: (w, h, o, R) => {
        const rim = around(w, h, 11, 7), jag = (lo, hi) => "M" + rim.map(([x, y, nx, ny]) => { const d = R(lo, hi); return `${n1(x + nx * d)} ${n1(y + ny * d)}`; }).join("L") + "Z";
        const drops = [];
        for (let x = R(5, 10); x < w - 5;) { const a = R(2.2, 4.6), long = R() ** 1.7 * 21 + 4 + a; drops.push([x, a, long, R(-1, 1)]); x += a + R(1.5, 3) + (R() < 0.22 ? R(6, 15) : 0) + 2; }
        const spike = ([x, a, l, k]) => `M${n1(x - a - 1.6)} ${n1(h - 1)}C${n1(x - a * 0.8)} ${n1(h + 2)} ${n1(x - a * 0.5)} ${n1(h + l * 0.5)} ${n1(x + k)} ${n1(h + l)}C${n1(x + a * 0.5)} ${n1(h + l * 0.5)} ${n1(x + a * 0.8)} ${n1(h + 2)} ${n1(x + a + 1.6)} ${n1(h - 1)}Z`;
        const shine = drops.filter(d => d[2] > 8).map(([x, a, l, k]) => `M${n1(x - a * 0.55)} ${n1(h + 0.5)}Q${n1(x - a * 0.3)} ${n1(h + l * 0.4)} ${n1(x + k - 0.4)} ${n1(h + l * 0.8)}L${n1(x - a * 0.05)} ${n1(h + 1)}Z`).join("");
        const shade = drops.map(([x, a, l, k]) => `M${n1(x + a * 0.95)} ${n1(h)}Q${n1(x + a * 0.45)} ${n1(h + l * 0.5)} ${n1(x + k)} ${n1(h + l)}L${n1(x + a * 0.3)} ${n1(h)}Z`).join("");
        const top = [], under = []; // zaspa: raz grubsza, raz cieńsza, przewiesza się przez rogi
        for (let x = -4, f = R(0, 6), g = R(0, 6); x <= w + 4; x += 9) { const e = Math.min(1, (Math.min(x, w - x) + 6) / 16); top.push([x, 3.5 - e * (6 + 2.6 * Math.sin(x / 17 + f) + 1.8 * Math.sin(x / 7.3 + g))]); under.push([x, 3.6 + (1 - e) * 5 + 1.7 * Math.sin(x / 9 + g) + R(-0.6, 0.9)]); }
        const snow = smooth([[-6, 7], ...top, [w + 6, 7], ...under.reverse()]);
        const flake = () => `<circle cx="${n1(R(4, w - 4))}" cy="${n1(R() < 0.6 ? R(-15, -8) : h + R(8, 27))}" r="${n1(R(0.6, 1.5))}" fill="#f2fbff" opacity="${n1(R(0.5, 0.95))}"/>`;
        return `<defs>${grad("r", 0, h, [[0, "#f3fcff"], [0.55, "#a9dff7"], [1, "#d9f4ff"]], 0, w * 0.4)}${grad("d", h - 1, h + 25, [[0, "#d8f4ff"], [0.35, "#9fdcf8", 0.92], [1, "#5fb9ea", 0.72]])}${grad("n", -9, 9, [[0, "#ffffff"], [0.6, "#eef8ff"], [1, "#a9cfe8"]])}${blur("i", 5)}${blur("g", 4)}${blur("k", 1.4)}<clipPath id="c">${box(w, h, 11)}</clipPath></defs>
          <g filter="url(#g)" opacity=".45">${box(w, h, 11, 0, 'fill="none" stroke="#7fd0ff" stroke-width="5"')}</g><path d="${jag(0.4, 2.6)}" fill="url(#r)"/><path d="${drops.map(spike).join("")}" fill="url(#d)"/><path d="${shade}" fill="#2f8fc9" opacity=".34"/><path d="${shine}" fill="#fff" opacity=".85"/>
          <path d="${jag(-2.1, -0.7)}" fill="${o.color}"/><g clip-path="url(#c)"><g filter="url(#i)">${box(w, h, 11, 0, 'fill="none" stroke="#8fd8ff" stroke-opacity=".6" stroke-width="8"')}</g><path d="${snow}" fill="#04131f" opacity=".5" transform="translate(0 2)" filter="url(#k)"/></g><path d="${snow}" fill="url(#n)"/>${Array.from({ length: Math.round(3 + w / 40) }, flake).join("")}`;
      } },
      slime: { name: "Szlam", out: [18, 18, 34, 18], gap: [6, 25], radius: 15, draw: (w, h, o, R) => {
        const f = [R(0, 6), R(0, 6), R(0, 6)], rim = around(w, h, 15, 8), goo = (base, amp) => smooth(rim.map(([x, y, nx, ny], i) => { const d = base + amp * (Math.sin(i * 0.73 + f[0]) + 0.7 * Math.sin(i * 1.5 + f[1])); return [x + nx * d, y + ny * d]; }));
        const drips = [];
        for (let x = R(9, 20); x < w - 8;) { const a = R(2.8, 4.8), l = R() < 0.35 ? R(14, 25) : R(4, 11); drips.push([x, a, l]); x += a * 2 + R(6, 20); }
        const drip = ([x, a, l]) => { const y = h + 1, e = y + l, n = a * 0.72; return `M${n1(x - a - 7)} ${n1(y)}C${n1(x - a - 1.5)} ${n1(y + 0.6)} ${n1(x - n)} ${n1(y + 2.5)} ${n1(x - n)} ${n1(y + Math.min(6, l * 0.5))}C${n1(x - n)} ${n1(e - a * 1.6)} ${n1(x - a)} ${n1(e - a * 1.2)} ${n1(x - a)} ${n1(e - a * 0.4)}A${n1(a)} ${n1(a)} 0 0 0 ${n1(x + a)} ${n1(e - a * 0.4)}C${n1(x + a)} ${n1(e - a * 1.2)} ${n1(x + n)} ${n1(e - a * 1.6)} ${n1(x + n)} ${n1(y + Math.min(6, l * 0.5))}C${n1(x + n)} ${n1(y + 2.5)} ${n1(x + a + 1.5)} ${n1(y + 0.6)} ${n1(x + a + 7)} ${n1(y)}V${n1(y - 5)}H${n1(x - a - 7)}Z`; };
        const wet = drips.map(([x, a, l]) => `<ellipse cx="${n1(x - a * 0.36)}" cy="${n1(h + l - a * 0.5)}" rx="${n1(a * 0.24)}" ry="${n1(a * 0.44)}" fill="#fff" opacity=".85"/>` + (l > 12 ? `<path d="M${n1(x - a * 0.4)} ${n1(h + 4)}V${n1(h + l - a * 1.7)}" stroke="#f3ffd0" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>` : "")).join("");
        const long = drips.filter(d => d[2] > 13 && d[2] < 21).slice(0, 2).map(([x, a, l]) => `<ellipse cx="${n1(x)}" cy="${n1(h + l + 5.6)}" rx="1.5" ry="2.1" fill="url(#s)"/>`).join("");
        return `<defs>${grad("s", -6, h + 27, [[0, "#d9ff66"], [0.35, "#8fe62a"], [0.75, "#54bd17"], [1, "#2f8a10"]])}${blur("g", 5)}${blur("k", 2)}${blur("t", 0.5)}<clipPath id="c">${box(w, h, 15, 1.5)}</clipPath></defs>
          <g filter="url(#g)" opacity=".4"><path d="${goo(3, 1)}" fill="#7ee02a"/></g><path d="${goo(3.4, 1.3)}${drips.map(drip).join("")}" fill="#1f5f0a" transform="translate(0 .9)"/><path d="${goo(3.1, 1.3)}" fill="url(#s)"/><path d="${drips.map(drip).join("")}" fill="url(#s)"/>
          <path d="${goo(-2.4, 1.1)}" fill="${o.color}"/><g clip-path="url(#c)"><path d="${goo(-1, 1.1)}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="3.4" filter="url(#k)"/></g>
          <path d="${goo(-0.2, 1.2)}" fill="none" stroke="url(#s)" stroke-width="4.6"/><path d="${goo(1.6, 1.3)}" fill="none" stroke="#fbffe0" stroke-opacity=".8" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="${n1(w * 0.3)} 7 5 ${n1(w * 0.5)} 14 ${n1(h)}" filter="url(#t)"/>${wet}${long}`;
      } },
      hearts: { name: "Serca", out: [22, 18, 20, 18], gap: [13, 11], radius: 18, draw: (w, h, o, R) => {
        const one = (x, y, k, turn, op = 1) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)}) scale(${n1(k * 100) / 100})" opacity="${op}"><path d="${HEART}" fill="url(#h)"/><path d="${HEART}" fill="none" stroke="#ffd3e2" stroke-opacity=".7" stroke-width=".8"/><ellipse cx="-4.6" cy="-4" rx="2.6" ry="1.7" transform="rotate(-38 -4.6 -4)" fill="#fff" opacity=".75"/></g>`;
        const soft = Array.from({ length: Math.round(2 + w / 55) }, () => { const up = R() < 0.6; return one(R(14, w - 40), up ? R(-10, -3) : h + R(3, 9), R(0.16, 0.34), R(-28, 28), n1(R(0.45, 0.85))); }).join("");
        const at = R() < 0.5 ? x => x : x => w - x, m = at(0) ? -1 : 1, k = R(0.85, 1.05), big = [at(w - 9), -4, k, 16 * m];
        const gang = one(...big) + one(at(w - 27), R(-10, -7), R(0.42, 0.56), -14 * m) + one(at(w - 39), R(-4, -1), R(0.24, 0.34), 10 * m, 0.9) + one(at(4.5), h + 0.5, R(0.52, 0.68), -18 * m) + (w > 90 ? one(at(17), h + R(4, 7), R(0.3, 0.4), 12 * m) : "");
        return `<defs><linearGradient id="h" x1=".3" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#ff9ac0"/><stop offset=".45" stop-color="#ff3d80"/><stop offset="1" stop-color="#c3124f"/></linearGradient>${grad("p", 0, h, [[0, "#ffb3cf"], [0.5, "#ff4f8b"], [1, "#ff9dc2"]], 0, w)}${blur("g", 5)}${blur("i", 5)}${blur("d", 1.6)}<clipPath id="c">${box(w, h, 18)}</clipPath></defs>
          <g filter="url(#g)" opacity=".6">${box(w, h, 18, 0, 'fill="none" stroke="#ff4f8b" stroke-width="5"')}</g>${box(w, h, 18, 0, `fill="${o.color}"`)}<g clip-path="url(#c)"><g filter="url(#i)">${box(w, h, 18, 0, 'fill="none" stroke="#ff4f8b" stroke-opacity=".6" stroke-width="8"')}</g></g>${box(w, h, 18, 0.7, 'fill="none" stroke="url(#p)" stroke-width="1.5"')}
          ${soft}<g filter="url(#d)" opacity=".45" transform="translate(0 1.6)"><path d="${HEART}" transform="translate(${n1(big[0])} -4) rotate(${n1(big[3])}) scale(${n1(k * 100) / 100})" fill="#30000f"/></g>${gang}`;
      } }
    };
    const accentsOf = accent => [accent || "#34d399", accent ? mix(accent, "#ffffff", 0.45) : "#38bdf8"];
    /** Rysunek ramki jako adres obrazka. */
    function frameArt(id, w, h, o) {
      const [t, r, b, l] = FRAMES[id].out, W = w + l + r, H = h + t + b;
      const body = FRAMES[id].draw(w, h, { ...o, accents: accentsOf(o.accent) }, dice(o.seed || 1)).replace(/>\s+</g, "><");
      return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${-l} ${-t} ${W} ${H}">${body}</svg>`)}`;
    }
    return { FRAMES, frameArt };
  })();
  const frameLook = { in: null, out: null }; // ramki tej rozmowy: { id, side, color, accent }
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  /** Style ramki. paint: selektor dymka, at(n): ten sam w n-tej klatce ognia. Sam rysunek wstawia paintFrame jako --wak-fr. */
  const FRAME_VARS = ["", 1, 2, 3, 4, 5].map(n => "--wak-fr" + n);
  for (const name of FRAME_VARS) try { CSS.registerProperty({ name, syntax: "*", inherits: false }); } catch (_) {} // długi rysunek nie przechodzi na wszystko w środku dymka
  const FRAME_PSEUDO = FRAME_VARS.map(name => name + ":inherit").join(";");
  function frameCss(id, paint, at) {
    const f = FRAMES[id];
    return [`${paint}{border-image:var(--wak-fr) 0 fill / 0 / ${f.out.map(v => v + "px").join(" ")} stretch;border-radius:${f.radius}px !important;box-shadow:none !important}`,
      ...Array.from({ length: at && f.phases ? f.phases - 1 : 0 }, (_, i) => `${at(i + 1)}{border-image-source:var(--wak-fr${i + 1},var(--wak-fr))}`)];
  }
  const hash = text => Array.from(text || "").reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  /** Wstawia rysunek na wymiar dymka. Ogień dostaje dodatkowo gotowe obrazki kolejnych klatek, bo rysowanie ich na żywo męczyłoby telefon. */
  const painted = new WeakMap(), burning = new Set();
  function wipeFrame(el) {
    const old = painted.get(el);
    if (!old) return;
    old.gone = true;
    el.removeAttribute("data-wak-th-flame");
    old.urls.forEach(url => URL.revokeObjectURL(url));
    painted.delete(el);
    burning.delete(el);
    waiting.delete(el);
    for (const name of FRAME_VARS) el.style.removeProperty(name);
  }
  function paintFrame(el, look, seed, still, w = el.offsetWidth, h = el.offsetHeight) {
    if (look) look = { ...look, first: look.first ?? el.hasAttribute("data-wak-th-corner") };
    if (!look || w < 20 || h < 14) { if (!look) wipeFrame(el); return; }
    const key = [look.id, look.side, look.first, w, h, look.color, look.accent || ""].join(), old = painted.get(el);
    if (old?.key === key && el.style.getPropertyValue("--wak-fr")) return;
    wipeFrame(el);
    const mine = { key, urls: [], gone: false }, art = (phase, part) => frameArt(look.id, w, h, { ...look, seed, phase, part });
    painted.set(el, mine);
    el.style.setProperty("--wak-fr", `url("${art(0)}")`);
    const { phases, out } = FRAMES[look.id];
    if (!phases || still || calm?.matches) return;
    mine.burn = () => ignite(el, mine, art, w + out[1] + out[3], h + out[0] + out[2], phases);
    clearTimeout(igniteWait);
    igniteWait = setTimeout(igniteNext, 220); // przewijanie ma pierwszeństwo
    waiting.add(el);
  }
  /** Klatki powstają po kolei i tylko dla dymków, które widać. */
  const waiting = new Set();
  let igniteWait = 0, igniting = false;
  const seenNow = el => { const at = el.getBoundingClientRect(); return el.isConnected && at.bottom > -40 && at.top < innerHeight + 40 && at.width > 0; };
  async function igniteNext() {
    if (igniting) return;
    igniting = true;
    for (const el of [...waiting]) {
      const mine = painted.get(el);
      if (!mine?.burn || mine.warm) { waiting.delete(el); continue; }
      if (document.hidden || !seenNow(el)) continue; // wróci, gdy dymek się pokaże
      waiting.delete(el);
      try { await mine.burn(); } catch (_) {} // zostaje nieruchomy ogień
    }
    igniting = false;
    burn();
    if ([...waiting].some(seenNow)) igniteSoon();
  }
  async function ignite(el, mine, art, W, H, phases) {
    const k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3e5 / (W * H))), warm = [];
    const load = async src => { const pic = new Image(); pic.src = src; await pic.decode(); return pic; }, back = await load(art(0, "back"));
    for (let i = 0; i < phases && !mine.gone; i++) {
      const front = await load(art(i, "front"));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
      const ctx = canvas.getContext("2d");
      for (const pic of [back, front]) ctx.drawImage(pic, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(ok => canvas.toBlob(ok));
      if (!blob || mine.gone) return;
      const url = URL.createObjectURL(blob), ready = new Image();
      mine.urls.push(url);
      ready.src = url;
      await ready.decode(); // bez tego pierwsza podmiana klatki mogłaby mignąć
      warm.push(ready);
    }
    if (mine.gone) return;
    mine.warm = warm;
    mine.urls.forEach((url, i) => el.style.setProperty("--wak-fr" + (i || ""), `url("${url}")`));
    burning.add(el);
  }

  /** "mix": każda rozmowa dostaje swoją ramkę, zawsze tę samą. key to skrót identyfikatora rozmowy. */
  const MIX = "mix";
  function frameOf(t, side, key) {
    const id = t[side + "Frame"], names = Object.keys(FRAMES);
    return id === MIX ? names[hash(key) % names.length] : id;
  }
  const DEFAULTS = Object.freeze({
    ...Object.fromEntries(ICON_KEYS.map(k => [k, null])), lock: true, wall: null, dim: 20,
    live: null, livePower: 60, liveVoice: true, liveTilt: false, liveMove: 20, liveSave: true,
    accent: null, send: null, fab: null, top: null, app: null, bar: null, surface: null, chat: null, icon: null, out: null, in: null, quote: null, outFrame: null, inFrame: null,
    pattern: true, radius: null, font: "default", scale: 100
  });
  const PRESETS = [
    ["Jak w WhatsAppie", {}],
    ["Klasyczny", { accent: "#21c063", app: "#0b141a", bar: "#0b141a", surface: "#1f2c34", chat: "#0b141a", out: "#144d37", in: "#1f2c34" }],
    ["AMOLED", { app: "#000000", bar: "#000000", chat: "#000000", surface: "#141414", in: "#1c1c1e", pattern: false }],
    ["Granat", { accent: "#38bdf8", app: "#0b1220", bar: "#0f1a2e", surface: "#1b2940", chat: "#0a101c", out: "#17457a", in: "#1b2940" }],
    ["Las", { accent: "#84cc16", app: "#0d1510", bar: "#122018", surface: "#1d2d22", chat: "#0b120d", out: "#2f5d23", in: "#1d2d22" }],
    ["Fiolet", { accent: "#c084fc", app: "#130d1f", bar: "#1a1229", surface: "#291d3d", chat: "#100a1a", out: "#5b2a92", in: "#291d3d" }],
    ["Bordo", { accent: "#fb7185", app: "#170c10", bar: "#201116", surface: "#321b22", chat: "#130a0d", out: "#7f1d3a", in: "#321b22" }]
  ];

  /** Pierwszy widoczny znak; emoji bywa złożone z kilku. */
  function firstSign(text) {
    const t = String(text || "").trim();
    if (!t) return "";
    const first = typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter("pl").segment(t.slice(0, 40))][0].segment : Array.from(t)[0];
    return first.length <= 16 ? first : "";
  }
  /** Czy motyw WAka cokolwiek zmienia. Sama blokada bez motywu nie robi nic. */
  const QUIET = new Set(["lock", "dim", "livePower", "liveVoice", "liveTilt", "liveMove", "liveSave"]); // same nic nie zmieniają na ekranie
  const themed = t => Object.keys(DEFAULTS).some(k => !QUIET.has(k) && t[k] !== DEFAULTS[k]);
  const locked = t => t.lock && themed(t);
  /** WhatsApp ma własne motywy czatu: zmieniają dymki i tapetę, także osobno dla rozmowy.
   *  Przy włączonej blokadzie każdą z tych rzeczy ustala WAk, więc oba motywy się nie mieszają. */
  const effective = t => locked(t) ? { ...t, in: t.in || COLORS.in.base, out: t.out || COLORS.out.base, chat: t.chat || t.app || COLORS.chat.base } : t;
  const LIVE = { rain: "Deszcz", snow: "Śnieg", stars: "Gwiazdy", aurora: "Zorza" };
  const EXTRAS = ["lock", "wall", "dim", "live", "livePower", "liveVoice", "liveTilt", "liveMove", "liveSave", "outFrame", "inFrame", ...ICON_KEYS]; // gotowy motyw kolorów ich nie kasuje
  const extras = t => Object.fromEntries(EXTRAS.map(k => [k, t[k]]));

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
    if (raw.lock === false) out.lock = false;
    if (Object.hasOwn(LIVE, raw.live)) out.live = raw.live;
    for (const key of ["outFrame", "inFrame"]) if (Object.hasOwn(FRAMES, raw[key]) || key === "inFrame" && raw[key] === MIX) out[key] = raw[key];
    if (Number.isFinite(raw.liveMove)) out.liveMove = clamp(Math.round(raw.liveMove / 10) * 10, 0, 100);
    if (Number.isFinite(raw.livePower)) out.livePower = clamp(Math.round(raw.livePower / 10) * 10, 20, 100);
    if (raw.liveVoice === false) out.liveVoice = false;
    if (raw.liveTilt === true) out.liveTilt = true;
    if (raw.liveSave === false) out.liveSave = false;
    if (typeof raw.wall === "string" && IMAGE_ID.test(raw.wall)) out.wall = raw.wall;
    if (Number.isFinite(raw.dim)) out.dim = clamp(Math.round(raw.dim / 5) * 5, 0, 80);
    for (const key of ICON_KEYS) {
      const v = raw[key];
      if (typeof v !== "string") continue;
      if (v.startsWith("e:") && firstSign(v.slice(2))) out[key] = "e:" + firstSign(v.slice(2));
      else if (v.startsWith("p:") && IMAGE_ID.test(v.slice(2))) out[key] = v;
    }
    if (Number.isFinite(raw.radius)) out.radius = clamp(Math.round(raw.radius), 0, 24);
    if (Object.hasOwn(FONTS, raw.font)) out.font = raw.font;
    if (Number.isFinite(raw.scale)) out.scale = clamp(Math.round(raw.scale / 5) * 5, 80, 150);
    return out;
  }
  const same = (a, b) => Object.keys(DEFAULTS).every(k => a[k] === b[k]);
  const cleanName = v => String(v || "").replace(/\s+/g, " ").trim().slice(0, 24);

  // Rozmowa może mieć własne dymki i tło; reszta wyglądu jest wspólna.
  const CHAT_KEYS = ["chat", "in", "out", "outFrame", "inFrame", "wall", "dim", "pattern", "live", "livePower"];
  const CHAT_ID = /^[a-z0-9]{6,12}$/;
  const pick = (obj, keys) => Object.fromEntries(keys.filter(k => Object.hasOwn(obj, k)).map(k => [k, obj[k]]));
  const normalizeChat = raw => raw && typeof raw === "object" ? pick(normalize(raw), CHAT_KEYS.filter(k => Object.hasOwn(raw, k))) : {};
  const plain = v => !!v && typeof v === "object" && !Array.isArray(v);
  const OLD_MAX = 6; // tyle poprzednich tapet zostaje w telefonie
  function parseState(raw) {
    const saved = Array.isArray(raw?.saved) ? raw.saved.slice(0, 12)
      .map(it => ({ name: cleanName(it?.name), theme: normalize(it?.theme) })).filter(it => it.name) : [];
    const seen = Object.fromEntries(["in", "out"].map(k => [k, raw?.seen?.[k]]).filter(([, v]) => HEX.test(v)));
    const chats = Object.fromEntries(Object.entries(plain(raw?.chats) ? raw.chats : {}).slice(0, 200).filter(([id]) => CHAT_ID.test(id))
      .map(([id, look]) => [id, normalizeChat(look)]).filter(([, look]) => Object.keys(look).length));
    const bak = Number.isFinite(raw?.bak?.at) && typeof raw.bak.sig === "string" ? { at: raw.bak.at, sig: raw.bak.sig.slice(0, 20) } : null;
    const old = Array.isArray(raw?.old) ? [...new Set(raw.old.filter(id => typeof id === "string" && IMAGE_ID.test(id)))].slice(0, OLD_MAX) : [];
    return { theme: normalize(raw?.theme), saved, seen, chats, bak, old };
  }
  let hadState = false;
  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_) {}
    hadState = plain(raw);
    return parseState(raw);
  }
  const allThemes = () => [state.theme, ...state.saved.map(it => it.theme), ...Object.values(state.chats)];
  function store() {
    const data = { v: 1, theme: state.theme, saved: state.saved, seen: state.seen, chats: state.chats, bak: state.bak, old: state.old };
    // Drugi zapis: WhatsApp przy wylogowaniu może wyczyścić pierwszy.
    table("readwrite", st => st.put(data, MIRROR)).catch(() => {});
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (_) { return false; }
  }
  const MIRROR = "_state";
  const state = load();
  /** Krótki skrót tekstu. Zamiast numeru rozmówcy zapisujemy tylko taki skrót. */
  function digest(text) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(6, "0");
  }

  // ------------------------------------------------------- która to rozmowa
  let chatStore = null, chatStoreAt = -9999, activeKey = "";
  function chatList() {
    if (chatStore || performance.now() - chatStoreAt < 1500) return chatStore;
    chatStoreAt = performance.now();
    const get = name => { try { return typeof window.require === "function" ? window.require(name) : null; } catch (_) { return null; } };
    const own = get("WAWebChatCollection"), found = get("WAWebCollections")?.Chat || own?.ChatCollection || own?.default;
    return chatStore = typeof found?.getActive === "function" ? found : null;
  }
  const chatId = chat => { try { const id = chat?.id, text = typeof id === "string" ? id : id?._serialized || ""; return text.includes("@") ? digest(text) : ""; } catch (_) { return ""; } };
  const activeChat = () => { try { return chatId(chatList()?.getActive?.()); } catch (_) { return ""; } };
  function chatOnScreen() {
    const main = document.getElementById("main");
    return !!main && main.offsetWidth >= 100 && (!root.classList.contains("wak-v62") || root.classList.contains("wak-mode-chat"));
  }
  /** Nazwy tylko do pokazania w edytorze; nie są nigdzie zapisywane. */
  function chatNames() {
    const names = new Map();
    try {
      const list = chatList(), models = list?.getModelsArray?.() || list?._models || [];
      for (const chat of models) { const id = chatId(chat); if (state.chats[id]) names.set(id, cleanName(chat.formattedTitle || chat.name || "")); }
    } catch (_) {}
    return names;
  }
  const lookOf = id => id && state.chats[id] ? { ...state.theme, ...state.chats[id] } : state.theme;
  /** Wygląd zapisany dla otwartej rozmowy albo wspólny. */
  const current = () => lookOf(activeKey);
  function follow() {
    if (!Object.keys(state.chats).length && state.theme.inFrame !== MIX) return;
    const id = activeChat();
    if (!id || id === activeKey) return;
    const look = () => JSON.stringify([current(), frameOf(current(), "in", activeKey)]), before = look();
    activeKey = id;
    if (!host && look() !== before) apply(current());
  }
  let draft = { ...state.theme };

  // ------------------------------------------- własne obrazy (tylko w telefonie)
  // Osobna baza, żeby zdjęcia nie zajmowały miejsca, z którego korzysta WhatsApp.
  const images = new Map(); // id -> { url, w, h, film }, film to adres filmu, a url to jego klatka
  let dbReady = null;
  const db = () => dbReady ||= new Promise((ok, fail) => {
    const req = indexedDB.open("wak_theme_images", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("img");
    req.onsuccess = () => ok(req.result);
    req.onerror = req.onblocked = () => { dbReady = null; fail(req.error || new Error("baza")); };
  });
  async function table(mode, action) {
    const tx = (await db()).transaction("img", mode), req = action(tx.objectStore("img"));
    return new Promise((ok, fail) => {
      tx.oncomplete = () => ok(req?.result);
      tx.onerror = tx.onabort = () => fail(tx.error || new Error("zapis"));
    });
  }
  const usedImages = theme => [theme.wall, ...ICON_KEYS.map(k => theme[k]?.startsWith("p:") ? theme[k].slice(2) : "")].filter(Boolean);
  /** Obcina puste marginesy ikonki, bo inaczej rysunek jest na przycisku malutki. */
  async function trimIcon(blob) {
    try {
      const src = await createImageBitmap(blob), n = src.width, canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true });
      canvas.width = canvas.height = n;
      ctx.drawImage(src, 0, 0);
      const px = ctx.getImageData(0, 0, n, n).data;
      let x0 = n, y0 = n, x1 = -1, y1 = -1;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (px[(y * n + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const side = Math.max(x1 - x0, y1 - y0) + 1;
      if (x1 < 0 || side > n * 0.9) return blob;
      const k = n * 0.96 / side;
      ctx.clearRect(0, 0, n, n);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(src, n / 2 - (x0 + x1 + 1) / 2 * k, n / 2 - (y0 + y1 + 1) / 2 * k, n * k, n * k);
      return await new Promise(ok => canvas.toBlob(out => ok(out || blob), "image/png"));
    } catch (_) { return blob; }
  }
  async function remember(id, item) {
    if (item.w === 144 && item.h === 144) item = { ...item, blob: await trimIcon(item.blob) }; // 144x144 mają tylko ikonki
    let url = URL.createObjectURL(item.blob);
    const probe = new Image();
    probe.src = url;
    try { await probe.decode(); } catch (_) { // strona może nie dopuszczać adresów blob:
      URL.revokeObjectURL(url);
      url = await new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(item.blob); });
    }
    images.set(id, { url, w: item.w, h: item.h, film: item.film instanceof Blob ? URL.createObjectURL(item.film) : "" });
  }
  async function loadImages() {
    if (!hadState) { // pierwszy zapis zniknął, a drugi został
      try {
        const copy = await table("readonly", st => st.get(MIRROR));
        if (plain(copy) && !host) { Object.assign(state, parseState(copy)); hadState = true; savedWalls = wallsNow(); store(); readPageVars(); follow(); }
      } catch (_) {}
    }
    const ids = [...new Set(allThemes().flatMap(usedImages))];
    for (const id of ids) {
      try { const item = await table("readonly", st => st.get(id)); if (item?.blob) await remember(id, item); } catch (_) {}
    }
    apply(host ? draft : current());
    if (host) updateSample([]);
  }
  // Podmieniona tapeta nie znika od razu: czeka w "Poprzednich tapetach", bo oryginału może już nie być w galerii.
  const wallsNow = () => new Set(allThemes().map(t => t.wall).filter(Boolean));
  let savedWalls = wallsNow();
  function keepOldWalls() {
    const now = wallsNow(), gone = [...savedWalls].filter(id => !now.has(id)), before = state.old.join();
    savedWalls = now;
    let films = 0;
    state.old = [...new Set([...gone, ...state.old])].filter(id => !now.has(id) && !(images.get(id)?.film && ++films > 2)).slice(0, OLD_MAX); // filmy są duże, więc najwyżej dwa
    if (state.old.join() !== before) store();
  }
  /** Miniatury poprzednich tapet wczytują się dopiero w zakładce Tapeta, żeby nie spowalniać startu. */
  let loadingOld = false;
  const unread = new Set(); // błąd odczytu nie kasuje tapety, tylko czeka do następnego uruchomienia
  async function loadOldWalls() {
    const missing = state.old.filter(id => !images.has(id) && !unread.has(id));
    if (!missing.length || loadingOld) return;
    loadingOld = true;
    for (const id of missing) {
      try {
        const item = await table("readonly", st => st.get(id));
        if (item?.blob) await remember(id, item); else state.old = state.old.filter(x => x !== id);
      } catch (_) { unread.add(id); }
    }
    loadingOld = false;
    if (host && tab === "wall") render();
  }
  /** Tapeta jako zwykły plik w telefonie, w folderze Pobrane/WAk. */
  const FILM_SAVE_MAX = 30e6; // większy plik nie przejdzie przez most do aplikacji
  async function saveWall(id) {
    if (typeof window.WAk?.saveBase64File !== "function") { toast("Ta wersja WAka nie umie zapisywać plików"); return; }
    try {
      const item = await table("readonly", st => st.get(id));
      if (!item?.blob) { toast("Nie ma już tej tapety w pamięci"); return; }
      const d = new Date(), two = n => String(n).padStart(2, "0"), film = item.film instanceof Blob ? item.film : null;
      const name = `WAk-tapeta-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
      if (film && film.size <= FILM_SAVE_MAX) {
        const type = /^video\/[\w.+-]+$/.test(film.type) ? film.type : "video/mp4";
        const data = await toDataUrl(film.slice(0, film.size, type));
        window.WAk.saveBase64File(data, name + (type === "video/webm" ? ".webm" : type === "video/quicktime" ? ".mov" : ".mp4"), type);
        return;
      }
      if (film) toast("Film jest za duży, więc zapisuję z niego zdjęcie");
      const src = await createImageBitmap(item.blob), canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
      canvas.width = src.width; canvas.height = src.height;
      ctx.fillStyle = COLORS.chat.base; // JPG nie ma przezroczystości
      ctx.fillRect(0, 0, src.width, src.height);
      ctx.drawImage(src, 0, 0);
      const blob = await new Promise(ok => canvas.toBlob(ok, "image/jpeg", 0.95));
      if (!blob) throw new Error("obraz");
      window.WAk.saveBase64File(await toDataUrl(blob), name + ".jpg", "image/jpeg"); // o wyniku mówi aplikacja
    } catch (_) { toast("Nie udało się zapisać tapety"); }
  }
  /** Usuwa obrazy, których nie używa żaden zapisany motyw i których nie ma w poprzednich tapetach. */
  async function dropUnused() {
    keepOldWalls();
    if (!images.size) return;
    const used = new Set([...[...allThemes(), ...(host ? [draft] : [])].flatMap(usedImages), ...state.old]);
    for (const [id, item] of images) {
      if (used.has(id)) continue;
      images.delete(id);
      if (item.url.startsWith("blob:")) URL.revokeObjectURL(item.url);
      if (item.film) URL.revokeObjectURL(item.film);
      try { await table("readwrite", st => st.delete(id)); } catch (_) {}
    }
  }
  /** Zmniejsza zdjęcie do potrzebnego rozmiaru; przy okazji znikają z niego dane o miejscu. */
  async function importImage(file, icon) {
    if (!file || file.size > 40e6) throw new Error("plik");
    const src = URL.createObjectURL(file), img = new Image();
    try {
      img.src = src;
      await img.decode();
      const iw = img.naturalWidth || 256, ih = img.naturalHeight || 256;
      const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: icon });
      if (icon) {
        const n = canvas.width = canvas.height = 144;
        const fit = Math.min(n / iw, n / ih);
        ctx.drawImage(img, (n - iw * fit) / 2, (n - ih * fit) / 2, iw * fit, ih * fit);
        const data = ctx.getImageData(0, 0, n, n).data, x0 = Math.ceil((n - iw * fit) / 2) + 2, y0 = Math.ceil((n - ih * fit) / 2) + 2;
        const see = (x, y) => data[(y * n + x) * 4 + 3] < 200;
        if (![[x0, y0], [n - 1 - x0, y0], [x0, n - 1 - y0], [n - 1 - x0, n - 1 - y0]].some(([x, y]) => see(x, y))) {
          // zwykłe zdjęcie: wypełnia kwadrat i dostaje zaokrąglone rogi
          const fill = Math.max(n / iw, n / ih);
          ctx.clearRect(0, 0, n, n);
          ctx.beginPath();
          ctx.roundRect(0, 0, n, n, 34);
          ctx.clip();
          ctx.drawImage(img, (n - iw * fill) / 2, (n - ih * fill) / 2, iw * fill, ih * fill);
        }
      } else {
        const k = Math.min(1, Math.max(1200 / iw, 2400 / ih), 4096 / Math.max(iw, ih));
        canvas.width = Math.max(1, Math.round(iw * k));
        canvas.height = Math.max(1, Math.round(ih * k));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }
      const blob = await new Promise(ok => canvas.toBlob(ok, icon ? "image/png" : "image/webp", 0.86));
      if (!blob) throw new Error("obraz");
      return await keepImage({ blob, w: canvas.width, h: canvas.height });
    } finally { URL.revokeObjectURL(src); }
  }
  async function keepImage(item) {
    const known = new Set([MIRROR, ...images.keys(), ...allThemes().flatMap(usedImages), ...state.old]);
    for (const old of await table("readonly", st => st.getAllKeys())) if (!known.has(old)) await table("readwrite", st => st.delete(old)); // po przerwanej edycji
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8).padEnd(6, "0");
    await table("readwrite", st => st.put(item, id));
    await remember(id, item);
    return id;
  }
  /** Film zostaje taki, jaki jest. Do tego jedna klatka jako zwykłe zdjęcie: widać ją, gdy film nie gra. */
  const FILM_MAX = 150e6;
  const say = text => Object.assign(new Error(text), { say: text }); // błąd z gotowym zdaniem dla użytkownika
  async function importFilm(file) {
    if (!file || !/^video\//.test(file.type || "video/")) throw say("To nie jest film");
    if (file.size > FILM_MAX) throw say("Ten film jest za duży. Wybierz krótszy, do 150 MB");
    const src = URL.createObjectURL(file), film = document.createElement("video");
    film.muted = film.defaultMuted = film.playsInline = true; film.preload = "auto"; film.src = src;
    const until = (name, ms) => new Promise((ok, no) => { const stop = setTimeout(() => no(say("Telefon nie umie odtworzyć tego filmu. Spróbuj innego, najlepiej MP4")), ms); film.addEventListener(name, () => { clearTimeout(stop); ok(); }, { once: true }); film.addEventListener("error", () => { clearTimeout(stop); no(say("Telefon nie umie odtworzyć tego filmu. Spróbuj innego, najlepiej MP4")); }, { once: true }); });
    try {
      if (film.readyState < 2) await until("loadeddata", 20000);
      const w = film.videoWidth, h = film.videoHeight;
      if (!w || !h) throw say("W tym pliku nie ma obrazu");
      if (film.duration > 0.4) { const there = until("seeked", 8000); film.currentTime = 0.1; await there.catch(() => {}); } // pierwsza klatka bywa czarna
      const k = Math.min(1, Math.max(1200 / w, 2400 / h), 4096 / Math.max(w, h)), canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(w * k)); canvas.height = Math.max(1, Math.round(h * k));
      canvas.getContext("2d").drawImage(film, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(ok => canvas.toBlob(ok, "image/webp", 0.86));
      if (!blob) throw say("Nie udało się wczytać filmu");
      const id = await keepImage({ blob, w: canvas.width, h: canvas.height, film: file.slice(0, file.size, file.type || "video/mp4") });
      if (w * h > 1920 * 1440) toast("To film w wysokiej rozdzielczości. Zużyje więcej baterii");
      return id;
    } catch (e) { throw e?.name === "QuotaExceededError" ? say("Za mało miejsca w telefonie na ten film") : e; }
    finally { film.removeAttribute("src"); film.load(); URL.revokeObjectURL(src); }
  }
  // ------------------------------------------- kopia wyglądu w pliku
  const POSITIONS = [POS_KEY, "wak_ghost_mode_pos_v1", "wak_antidelete_fab_pos_v1"]; // miejsca ruchomych ikon
  const signature = () => digest(JSON.stringify([state.theme, state.saved, state.chats]));
  const toDataUrl = blob => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(blob); });
  async function makeBackup() {
    const pics = {};
    for (const id of new Set(allThemes().flatMap(usedImages))) {
      const item = await table("readonly", st => st.get(id));
      if (item?.blob) pics[id] = { w: item.w, h: item.h, data: await toDataUrl(item.blob) };
    }
    const places = {};
    for (const key of POSITIONS) { try { const v = JSON.parse(localStorage.getItem(key) || "null"); if (Number.isFinite(v?.x) && Number.isFinite(v?.y)) places[key] = { x: v.x, y: v.y }; } catch (_) {} }
    return JSON.stringify({ app: "WAk", type: "wyglad", v: 1, at: Date.now(), theme: state.theme, saved: state.saved, chats: state.chats, places, images: pics });
  }
  async function saveBackup() {
    if (typeof window.WAk?.saveBase64File !== "function") { toast("Ta wersja WAka nie umie zapisywać plików"); return; }
    try {
      const text = (await makeBackup()).replace(/[\u0080-\uffff]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
      const d = new Date(), two = n => String(n).padStart(2, "0");
      const name = `WAk-wyglad-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}.json`;
      window.WAk.saveBase64File("data:application/json;base64," + btoa(text), name, "application/json"); // o wyniku mówi aplikacja
      state.bak = { at: Date.now(), sig: signature() };
      store();
      render();
    } catch (_) { toast("Nie udało się zrobić kopii"); }
  }
  /** Plik kopii jest traktowany jak obcy: przechodzą tylko znane pola i zwykłe obrazy. */
  function readBackup(text) {
    const raw = JSON.parse(text);
    if (raw?.app !== "WAk" || raw.type !== "wyglad" || raw.v !== 1) throw new Error("typ");
    const next = parseState(raw), pics = new Map();
    for (const [id, item] of Object.entries(plain(raw.images) ? raw.images : {}).slice(0, 100)) {
      const m = /^data:(image\/(?:png|webp|jpeg));base64,([A-Za-z0-9+/=]+)$/.exec(typeof item?.data === "string" ? item.data : "");
      if (!IMAGE_ID.test(id) || !m || m[2].length > 16e6 || ![item.w, item.h].every(n => Number.isInteger(n) && n > 0 && n <= 8192)) continue;
      pics.set(id, { blob: new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] }), w: item.w, h: item.h });
    }
    const places = Object.fromEntries(POSITIONS.map(k => [k, raw.places?.[k]]).filter(([, v]) => Number.isFinite(v?.x) && Number.isFinite(v?.y)).map(([k, v]) => [k, { x: v.x, y: v.y }]));
    return { ...next, pics, places, at: Number.isFinite(raw.at) ? raw.at : 0 };
  }
  async function useBackup(copy) {
    for (const [id, item] of copy.pics) {
      const mine = await table("readonly", st => st.get(id)).catch(() => null);
      if (mine?.film instanceof Blob) item.film = mine.film; // kopia ma tylko klatkę; film z telefonu zostaje
      await table("readwrite", st => st.put(item, id));
      await remember(id, item);
    }
    Object.assign(state, { theme: copy.theme, saved: copy.saved, chats: copy.chats });
    activeKey = activeChat() || activeKey;
    state.bak = { at: copy.at || Date.now(), sig: signature() };
    for (const [key, v] of Object.entries(copy.places)) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (_) {} }
    return store();
  }

  const drawn = new Map(); // emoji -> obrazek
  function iconUrl(value) {
    if (!value) return "";
    if (value.startsWith("p:")) return images.get(value.slice(2))?.url || "";
    if (!drawn.has(value)) {
      const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
      canvas.width = canvas.height = 96;
      ctx.font = "76px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f1f5f7";
      const m = ctx.measureText(value.slice(2)), paint = () => ctx.fillText(value.slice(2), 48, 48 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, 90);
      paint();
      // Ciemne emoji (np. słuchawka) ginie na ciemnym pasku, więc dostaje jasną obwódkę.
      const px = ctx.getImageData(0, 0, 96, 96).data;
      let sum = 0, n = 0;
      for (let i = 0; i < px.length; i += 16) if (px[i + 3] > 128) { sum += 0.21 * px[i] + 0.72 * px[i + 1] + 0.07 * px[i + 2]; n++; }
      if (n && sum / n < 85) {
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 5;
        for (let i = 0; i < 3; i++) paint();
      }
      drawn.set(value, canvas.toDataURL());
    }
    return drawn.get(value);
  }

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
  /** Kolory dymków z prawdziwego czatu, żeby podgląd "bez zmian" wyglądał jak u użytkownika. */
  function learn() {
    for (const side of ["in", "out"]) {
      const el = document.querySelector(`#main [data-wak-th-b="${side}"]`), kind = el?.dataset.wakThK;
      const color = el && solid(getComputedStyle(el, kind === "before" || kind === "after" ? "::" + kind : null).backgroundColor);
      if (color) seen[side] = color;
    }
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
      learn();
    } catch (_) {} finally { style.disabled = false; }
    pageVars = Array.from(found.values()).slice(0, 1500);
  }

  // -------------------------------------------------------------------- CSS
  const hideLayer = (on, attr) => [`${on} [${attr}~="own"]{background-image:none !important}`, `${on} [${attr}~="hide"]{visibility:hidden !important}`,
    `${on} [${attr}~="before"]::before,${on} [${attr}~="after"]::after{background-image:none !important;-webkit-mask-image:none !important;mask-image:none !important;background-color:transparent !important}`];
  const screen0 = () => ({ w: Math.max(innerWidth, 1), h: Math.max(innerHeight, innerWidth < innerHeight || innerWidth < 600 ? window.screen?.height || 0 : 0, 1) });
  function buildCss(raw) {
    const t = effective(raw), wall = images.get(t.wall), live = moving(t);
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
    // Animacja leży pod wiadomościami, nad tłem rozmowy. Wszystko między nimi musi być przezroczyste.
    if (live) rules.push(`${on} #main{position:relative;isolation:isolate}`, `${on} #main [data-wak-th-chat]{background-color:transparent !important}`);
    if (t.chat || wall || live) rules.push(...hideLayer(on, "data-wak-th-photo")); // kolorowa tapeta z motywu WhatsAppa
    if (!t.pattern || wall) rules.push(...hideLayer(on, "data-wak-th-wall"));
    else if (locked(raw)) rules.push(`${on} [data-wak-th-wall~="hide"]{filter:grayscale(1) !important}`);
    if (wall) {
      // Rozmiar liczony od ekranu, nie od okna: klawiatura nie przeskalowuje wtedy zdjęcia.
      const k = Math.max(screen0().w / wall.w, screen0().h / wall.h), shade = `rgba(0,0,0,${t.dim / 100})`;
      rules.push(`${on} #main{background-image:linear-gradient(${shade},${shade}),url("${wall.url}") !important;background-size:auto,${Math.ceil(wall.w * k)}px ${Math.ceil(wall.h * k)}px !important;` +
        `background-position:center top !important;background-repeat:no-repeat !important}`, `${on} #main [data-wak-th-chat]{background-color:transparent !important}`);
      if (!t.bar && !t.app) rules.push(`${on} #main header{background-color:${COLORS.bar.base} !important}`);
    }
    if (t.icon) {
      // Kolor bywa ustawiony dopiero na samym rysunku ikony, więc obejmujemy też jej wnętrze.
      const b = `${on} :is(#main header,#main footer,#side header) :is(button,[role="button"]):not(.wak-send-fab,#wak-newchat-fab,[data-wak-th-i^="list"],:has(span[title],img))`;
      rules.push(`${b},${b} :is([data-icon],svg,svg *){color:${t.icon} !important}`, `${b} svg :is(path,circle,rect)[fill]:not([fill="none"]){fill:${t.icon} !important}`);
    }

    // Osobne kolory zielonych przycisków. Rysunek dostaje czytelny kolor na tym tle.
    const button = (color, at) => {
      const list = at.map(q => `${on} ${q}`), ink = textOn(color);
      rules.push(`${list.join()}{background-color:${color} !important;background-image:none;color:${ink} !important}`,
        `${list.map(q => `${q} :is(svg,span)`).join()}{color:${ink} !important}`, `${list.map(q => `${q} svg :is(path,circle,rect)[fill]:not([fill="none"])`).join()}{fill:${ink} !important}`);
    };
    const send = t.send || t.accent, fab = t.fab || t.accent, top = t.top || t.accent;
    if (send) {
      button(send, ["#main footer .wak-send-fab", '#main footer [data-wak-th-i="send"]']); // także wtedy, gdy WhatsApp na chwilę narysuje swój przycisk
      rules.push(`${on} #main footer .wak-send-fab svg path{fill:${textOn(send)} !important}`);
      // Strzałka rysowana przez WAka jest na stałe ciemna.
      if (textOn(send) === LIGHT_TEXT) rules.push(`${on} #main footer .wak-send-fab[data-wak-force-send="1"]::after{filter:brightness(0) invert(1) !important}`);
    }
    if (fab) button(fab, ["#wak-newchat-fab", "#wak-calls-fab"]);
    if (top) button(top, ["[data-wak-th-top]"]);
    // Nowszy WhatsApp rysuje te przyciski bez kółka, więc kolor dostaje sam rysunek.
    const circle = t.circle || t.accent;
    if (circle) button(circle, ["ngroup", "ncontact", "nplace"].map(k => `[data-wak-th-i="${k}"]`));
    for (const [slot, color] of [["listmore", t.icon], ["listnew", t.top || t.icon], ["dback", t.icon], ["dial", t.icon]]) {
      const q = `${on} [data-wak-th-i="${slot}"][data-wak-th-plain]`;
      if (color) rules.push(`${q},${q} :is([data-icon],span,svg,[data-wak-th-ink]){color:${color} !important}`, `${q} [data-wak-th-ink]{fill:${color} !important}`);
    }

    if (t.icon) {
      const q = `${on} [data-wak-th-calls][data-wak-th-plain]`;
      rules.push(`${q},${q} :is([data-icon],span,svg,[data-wak-th-ink]),${on} #wak-hub-top{color:${t.icon} !important}`, `${q} [data-wak-th-ink]{fill:${t.icon} !important}`);
    }

    for (const [name, info] of Object.entries(ICONS)) {
      const url = iconUrl(t["i_" + name] || (info.like && t["i_" + info.like]));
      if (!url) continue;
      if (info.float) {
        const q = `${on} ${info.at}`;
        rules.push(`${q}{background-image:url("${url}") !important;background-size:${info.size}px ${info.size}px !important;background-position:center !important;background-repeat:no-repeat !important;font-size:0 !important}`);
        if (name === "console") rules.push(`${q} > span:first-child{visibility:hidden !important;font-size:12px !important}`);
        continue;
      }
      // WAk pokazuje czasem Wyślij na przycisku mikrofonu, ten stan ma własny znacznik.
      const forced = '[data-wak-force-send="1"]', at = info.at || (name === "mic" ? `#main [data-wak-th-i="mic"]:not(${forced})` : `#main [data-wak-th-i="${name}"]`);
      const all = name === "send" ? [at, `#main [data-wak-th-i="mic"]${forced}`] : [at], size = info.size || 27;
      rules.push(`${all.map(q => `${on} ${q}`).join()}{background-image:url("${url}") !important;background-size:${size}px ${size}px !important;background-position:center !important;background-repeat:no-repeat !important}`,
        `${all.map(q => `${on} ${q} ${info.at?.includes(".wbn-pill") ? ":is(svg,.wbn-avatar)" : "> *"}`).join()}{opacity:0 !important}`);
      if (name === "send") rules.push(`${on} #main ${forced}::after{opacity:0 !important}`);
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
    for (const side of ["in", "out"]) if (t[side]) rules.push(`${on} [data-wak-th-pill="${side}"]{background-color:${t[side]} !important}`, `${on} :is([data-wak-th-pill="${side}"],[data-wak-th-pill="${side}"] :not(svg,svg *)){color:${textOn(t[side])} !important}`);
    if (t.quote) rules.push(`${on} [data-wak-th-q~="name"]{color:${t.quote} !important}`, `${on} [data-wak-th-q~="bar"]{background-color:${t.quote} !important}`, `${on} [data-wak-th-q~="edge"]{border-left-color:${t.quote} !important}`,
      `${on} [data-wak-th-q~="before"]::before,${on} [data-wak-th-q~="after"]::after{background-color:${t.quote} !important}`);
    if (t.in && textOn(t.in) === DARK_TEXT) rules.push(`${on} [data-wak-th-typing] > *{filter:brightness(.45) !important}`); // szare kropki na jasnym dymku
    if (t.radius !== null) {
      const r = t.radius + "px";
      rules.push(`${on} [data-wak-th-b],${on} [data-wak-th-k="before"]::before,${on} [data-wak-th-k="after"]::after{border-radius:${r} !important}`,
        `${on} [data-wak-th-b="in"][data-wak-th-corner]{border-top-left-radius:0 !important}`,
        `${on} [data-wak-th-b="out"][data-wak-th-corner]{border-top-right-radius:0 !important}`,
        `${on} [data-wak-th-b] .wak-media-el{border-radius:${Math.max(0, t.radius - 3)}px !important}`);
    }
    for (const side of ["in", "out"]) {
      const id = frameOf(t, side, host ? chatNow : activeKey);
      frameLook[side] = id ? { id, side, color: t[side] || seen[side] || COLORS[side].base, accent: t.accent } : null;
      if (!id) continue;
      const own = `[data-wak-th-b="${side}"]:not([data-wak-th-typing])`, f = FRAMES[id];
      rules.push(`${on} ${own}[data-wak-th-k="before"]::before,${on} ${own}[data-wak-th-k="after"]::after{${FRAME_PSEUDO}}`);
      const paint = (at, more = "") => [`${own}${more}:not([data-wak-th-k="before"],[data-wak-th-k="after"])`, `${own}${more}[data-wak-th-k="before"]::before`, `${own}${more}[data-wak-th-k="after"]::after`].map(q => `${at} ${q}`).join();
      rules.push(...frameCss(id, paint(on), n => paint(on, `[data-wak-th-flame="${n}"]`)),
        `${on} ${own}[data-wak-th-corner]{border-radius:${f.radius}px !important}`, `${on} [data-wak-th-tail="${side}"]{visibility:hidden !important}`,
        `${on} [data-wak-th-row="${side}"]:not([data-wak-th-typing-line]){padding-top:${f.gap[0]}px !important;padding-bottom:${f.gap[1]}px !important}`,
        ...(f.first ? [`${on} [data-wak-th-row="${side}"][data-wak-th-first]:not([data-wak-th-typing-line]){padding-bottom:${f.gap[1] + f.first}px !important}`] : []));
    }
    // WhatsApp przycina dymek pisania do jego wymiarów, więc z ramki zostawał ucięty kwadrat. Jest zwykłym, zaokrąglonym dymkiem.
    if (frameLook.in) {
      const dots = '[data-wak-th-b="in"][data-wak-th-typing]';
      rules.push(`${on} ${dots},${on} ${dots}[data-wak-th-k="before"]::before,${on} ${dots}[data-wak-th-k="after"]::after{border-radius:${Math.min(t.radius ?? 16, 16)}px !important}`);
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

  let hubSent = null;
  async function syncHub(theme) {
    const value = theme.i_hub || "";
    if (!hubReady() || value === hubSent) return;
    const url = iconUrl(value);
    if (value && !url) return; // obrazek jeszcze się wczytuje
    hubSent = value;
    let data = "";
    if (value) {
      try {
        const img = new Image(), canvas = document.createElement("canvas");
        img.src = url;
        await img.decode();
        canvas.width = canvas.height = 144;
        canvas.getContext("2d").drawImage(img, 0, 0, 144, 144);
        data = canvas.toDataURL("image/png");
      } catch (_) { hubSent = null; return; }
    }
    if (hubSent === value) window.WAk.setHubIcon(data);
  }

  // --------------------------------------------- żywa tapeta (rysuje ją osobny dodatek)
  const filmOf = t => window.__wakLive?.films ? images.get(t.wall)?.film || "" : "";
  const moving = t => !!window.__wakLive && (!!t.live || !!(t.liveTilt && images.has(t.wall)) || !!filmOf(t));
  function liveConfig(theme) {
    const t = effective(theme), wall = images.get(t.wall);
    if (!moving(t)) return null;
    const k = wall && Math.max(screen0().w / wall.w, screen0().h / wall.h), more = wall && Math.max((screen0().w + 96) / wall.w, (screen0().h + 96) / wall.h); // ruchome zdjęcie ma zapas z każdej strony
    return { kind: t.live, power: t.livePower, voice: t.liveVoice, tilt: t.liveTilt, move: filmOf(t) ? 0 : t.liveMove, save: t.liveSave, color: t.accent || "",
      photo: wall ? { url: wall.url, w: Math.ceil(wall.w * k), big: Math.ceil(wall.w * more), film: filmOf(t), shade: `rgba(0,0,0,${t.dim / 100})` } : null };
  }
  window.addEventListener("wak-live-ready", () => apply(host ? draft : current()));

  let ownWall = false;
  function apply(theme) {
    syncHub(theme);
    window.__wakLive?.set(liveConfig(theme));
    ownWall = images.has(theme.wall);
    const css = buildCss(theme);
    if (style.textContent !== css) keepBottom(() => { style.textContent = css; });
    root.classList.toggle("wak-th-on", !!css);
    if (css) mark();
    drawFrames();
  }
  /** Ramki zajmują trochę miejsca, więc rozmowa stojąca na końcu ma na nim zostać. */
  let scroller = null;
  function chatScroller() {
    const row = Array.from(document.querySelectorAll('#main [data-wak-th-row], #main .message-in, #main .message-out')).at(-1);
    if (row && scroller?.isConnected && scroller.contains(row)) return scroller;
    let box = row?.parentElement;
    while (box && box.id !== "main" && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    return scroller = box && box.id !== "main" ? box : null;
  }
  function keepBottom(change) {
    const box = chatScroller(), left = () => box.scrollHeight - box.scrollTop - box.clientHeight, was = box && box.scrollTop > 0 ? left() : 40;
    change();
    // Tylko o tyle, o ile rozmowa urosła. Odstęp, który był wcześniej, to przewijanie palcem: cofany co klatkę nie pozwalał ruszyć czatu.
    if (was < 40 && left() - was > 1) box.scrollTop += left() - was;
  }
  /** Ramki dodają odstępy. Gdy oznaczamy wiadomości nad ekranem, to, co właśnie czytasz, ma zostać na miejscu. */
  function keepPlace(change) {
    const box = chatScroller();
    if (!box || box.scrollHeight - box.scrollTop - box.clientHeight < 40) { keepBottom(change); return; }
    const top = box.getBoundingClientRect().top, seenRow = getComputedStyle(box).overflowAnchor === "none" && Array.from(box.querySelectorAll('[role="row"], [data-id]')).find(el => { const at = el.getBoundingClientRect(); return at.height && at.bottom > top + 1; });
    const was = seenRow ? seenRow.getBoundingClientRect().bottom : 0, from = box.scrollTop;
    change();
    if (!seenRow || box.scrollTop !== from) return; // przeglądarka sama pilnuje miejsca
    const off = seenRow.getBoundingClientRect().bottom - was;
    if (Math.abs(off) > 1) box.scrollTop = from + off;
  }
  /** Ogień rusza się tylko, gdy go widać, a przy słabej baterii stoi. */
  let flame = 0, flameAt = 0;
  function burn() {
    const want = burning.size > 0 && !document.hidden && !root.classList.contains("wak-saver");
    if (want === !!flame) return;
    clearInterval(flame);
    flame = want ? setInterval(() => {
      if (!burning.size) { burn(); return; }
      if (!host && !root.classList.contains("wak-mode-chat") || (host ? draft : current()).liveSave && window.__wakLive?.state?.().low) return;
      flameAt = (flameAt + 1) % FRAMES.fire.phases;
      for (const el of burning) if (seenNow(el)) el.setAttribute("data-wak-th-flame", flameAt);
    }, 115) : 0;
  }
  /** Dymki blisko ekranu mają rysunek, dalsze czekają. Zmiana wielkości (zdjęcie, tłumaczenie) rysuje ramkę od nowa. */
  const near = new Set();
  let frameKnown = new WeakSet(), frameNear = null, frameRoot = null;
  const frameSide = el => el.hasAttribute("data-wak-th-typing") ? null : frameLook[el.getAttribute("data-wak-th-b")] || null;
  const frameSeed = el => hash(el.closest("[data-id]")?.getAttribute("data-id") || "pisze");
  /** Najpierw wszystkie pomiary, potem malowanie. Na zmianę przeglądarka układała stronę od nowa dla każdego dymka (18 × 2 ms przy wejściu do czatu). */
  const drawAll = els => { const sized = Array.from(els, el => [el, el.offsetWidth, el.offsetHeight]); for (const [el, w, h] of sized) paintFrame(el, frameSide(el), frameSeed(el), false, w, h); };
  /** Margines liczy się tylko względem tego, co się przewija, dlatego obserwator pilnuje listy wiadomości, a nie okna. */
  function watchNear(box) {
    frameNear?.disconnect();
    frameSize.disconnect();
    frameKnown = new WeakSet();
    frameRoot = box;
    frameNear = new IntersectionObserver(list => {
      const fresh = [];
      for (const e of list) if (e.isIntersecting) { near.add(e.target); fresh.push(e.target); } else if (e.boundingClientRect.height || !e.target.isConnected) { near.delete(e.target); wipeFrame(e.target); } // cały czat schowany na chwilę: ramki zostają
      drawAll(fresh);
      burn();
    }, { root: box, rootMargin: "600px 0px" });
  }
  const frameSize = new ResizeObserver(list => { drawAll(list.map(e => e.target).filter(el => near.has(el))); burn(); });
  function drawFrames() {
    if (!frameLook.in && !frameLook.out) {
      if (frameNear) { near.forEach(wipeFrame); near.clear(); frameNear.disconnect(); frameSize.disconnect(); frameNear = null; burn(); }
      return;
    }
    const box = chatScroller();
    if (!frameNear || box !== frameRoot) watchNear(box);
    const view = box?.getBoundingClientRect() || { top: 0, bottom: innerHeight };
    for (const el of document.querySelectorAll("#main [data-wak-th-b]")) {
      if (frameKnown.has(el)) continue;
      frameKnown.add(el);
      const at = el.getBoundingClientRect();
      if (at.bottom > view.top - 600 && at.top < view.bottom + 600) near.add(el); // nowy dymek ma ramkę od pierwszej klatki
      frameNear.observe(el);
      frameSize.observe(el);
    }
    drawAll(near);
    burn();
  }
  const igniteSoon = () => { if (!waiting.size) return; clearTimeout(igniteWait); igniteWait = setTimeout(igniteNext, 220); };
  document.addEventListener("scroll", igniteSoon, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { burn(); igniteSoon(); });
  window.addEventListener("wak-saver", burn); // dodatek „Oszczędzanie baterii”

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
  /** Wiadomości. Nowszy WhatsApp nie daje już wszystkim nazw message-in/out, a plik czy film nie ma w środku tekstu,
   *  więc liczy się każdy wpis z godziną. Wpisy systemowe jej nie mają. */
  const timed = new WeakSet(), MESSAGE = ".message-in, .message-out";
  function messageRows(main) {
    return Array.from(main.querySelectorAll(MESSAGE + ", [data-id]")).filter(el => {
      if (el.matches(MESSAGE)) return true;
      if (timed.has(el)) return el.isConnected;
      if (el.parentElement.closest("#main [data-id], #main .message-in, #main .message-out") || el.querySelector(MESSAGE)) return false;
      if (!/\d{1,2}[:.]\d{2}/.test(el.textContent)) return false;
      timed.add(el);
      return true;
    });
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
  /** Czyja wiadomość: najpierw pewne znaki (nazwa, ptaszki, ogonek), a dopiero na końcu miejsce na ekranie. */
  const unsure = new WeakMap();
  function sideOf(row, rect, rowRect) {
    const sure = side => { unsure.delete(row); return side; };
    if (row.classList.contains("message-out")) return sure("out");
    if (row.classList.contains("message-in")) return sure("in");
    const id = row.getAttribute("data-id") || "";
    if (id.startsWith("true_")) return sure("out");
    if (id.startsWith("false_")) return sure("in");
    if (row.querySelector('[data-icon*="tail-out"], [data-icon*="dblcheck"], [data-icon="msg-check"], [data-icon="msg-time"], [data-icon*="status-check"]')) return sure("out");
    if (row.querySelector('[data-icon*="tail-in"]')) return sure("in");
    for (const el of row.querySelectorAll("[aria-label]")) if (el.getBoundingClientRect().width <= 28 && /^\s*(?:przeczytan|odczytan|dostarczon|wysłan|oczekuj|read|delivered|sent|pending)/i.test(el.getAttribute("aria-label"))) return sure("out");
    unsure.set(row, (unsure.get(row) || 0) + 1);
    return rect.left - rowRect.left > rowRect.right - rect.right ? "out" : "in";
  }
  /** Miejsce bywa mylące, dopóki wiadomość się układa, dlatego sprawdzamy je jeszcze kilka razy. */
  function checkSides(rows) {
    for (const row of rows) {
      if (!unsure.has(row) || unsure.get(row) > 12) continue;
      const el = row.querySelector("[data-wak-th-b]") || row.querySelector("[data-wak-th-pill]");
      if (!el || !el.offsetWidth) continue;
      const attr = el.hasAttribute("data-wak-th-b") ? "data-wak-th-b" : "data-wak-th-pill", side = sideOf(row, el.getBoundingClientRect(), row.getBoundingClientRect());
      if (el.getAttribute(attr) === side) continue;
      el.setAttribute(attr, side);
      if (row.hasAttribute("data-wak-th-row")) row.setAttribute("data-wak-th-row", side);
      row.querySelectorAll("[data-wak-th-tail]").forEach(t => t.setAttribute("data-wak-th-tail", side));
    }
  }
  /** Wiadomości bez rozpoznanego dymka. Podczas przewijania WhatsApp buduje je od nowa jeszcze poza ekranem i bez wymiarów,
   *  dlatego nie liczymy prób: czekają tu i są sprawdzane, gdy zbliżą się do ekranu. */
  const pending = new Set();
  let rowNear = null, rowRoot = null;
  function awaitBubble(row) {
    if (pending.has(row)) return;
    const box = chatScroller();
    if (!rowNear || box !== rowRoot) {
      rowNear?.disconnect();
      rowNear = new IntersectionObserver(list => { if (list.some(e => e.isIntersecting && pending.has(e.target))) catchUp(); }, { root: rowRoot = box, rootMargin: "700px 0px" });
      pending.forEach(other => rowNear.observe(other));
    }
    pending.add(row);
    rowNear.observe(row);
  }
  function settle(row) { pending.delete(row); rowNear?.unobserve(row); }
  /** Oznacza zaległe wiadomości przy ekranie, zanim klatka zostanie narysowana. */
  function catchUp() {
    if (!pending.size || !root.classList.contains("wak-th-on")) return;
    const view = chatScroller()?.getBoundingClientRect() || { top: 0, bottom: innerHeight }, due = [];
    for (const row of [...pending]) {
      if (!row.isConnected || row.querySelector("[data-wak-th-b]")) { settle(row); continue; }
      const at = row.getBoundingClientRect();
      if (at.height && at.bottom > view.top - 700 && at.top < view.bottom + 700) due.push(row);
    }
    if (!due.length) return;
    const quote = (host ? draft : current()).quote;
    let done = 0;
    keepPlace(() => { for (const row of due) { markBubble(row); if (row.querySelector("[data-wak-th-b]")) { done++; if (quote) markQuote(row, true); } } });
    if (!done) return;
    checkSides(due);
    if (frameLook.in || frameLook.out) drawFrames();
  }
  let catchFrame = 0;
  const catchSoon = () => { if (!pending.size || catchFrame) return; catchFrame = requestAnimationFrame(() => { catchFrame = 0; catchUp(); }); };
  document.addEventListener("scroll", e => { if (e.target === rowRoot) catchSoon(); }, { capture: true, passive: true });
  document.addEventListener("contentvisibilityautostatechange", catchSoon, true);
  function markBubble(row) {
    if (row.querySelector("[data-wak-th-b]")) return;
    awaitBubble(row);
    const rowRect = row.getBoundingClientRect();
    if (rowRect.width < 60 || rowRect.height < 20) return; // jeszcze nieułożony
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
    if (!found) { markPill(row); return; }
    const rect = found.getBoundingClientRect();
    found.setAttribute("data-wak-th-b", sideOf(row, rect, rowRect));
    found.setAttribute("data-wak-th-k", kind);
    row.setAttribute("data-wak-th-row", found.getAttribute("data-wak-th-b"));
    settle(row);
    markTails(row, found, rect);
  }
  /** Naklejka nie ma dymka, tylko godzinę na małym tle. Ono też ma mieć kolor wiadomości. */
  function markPill(row) {
    if (row.querySelector("[data-wak-th-pill]")) return;
    for (const el of row.querySelectorAll("div, span")) {
      if (el.offsetWidth < 30 || el.offsetWidth > 130 || el.offsetHeight < 14 || el.offsetHeight > 34 || !/\d{1,2}:\d{2}/.test(el.textContent) || paintKind(el) !== "own") continue;
      el.setAttribute("data-wak-th-pill", sideOf(row, el.getBoundingClientRect(), row.getBoundingClientRect()));
      return;
    }
  }
  function markTails(scope, found, rect) {
    for (const svg of scope.querySelectorAll("svg")) {
      const holder = svg.closest("[data-icon]"), r = svg.getBoundingClientRect();
      const named = /tail/i.test((holder?.getAttribute("data-icon") || "") + (svg.querySelector("title")?.textContent || ""));
      const beside = r.width > 0 && r.width <= 14 && r.height <= 20 && Math.abs(r.top - rect.top) <= 4 &&
        (Math.abs(r.left - rect.right) <= 4 || Math.abs(r.right - rect.left) <= 4);
      if (!named && !beside) continue;
      svg.setAttribute("data-wak-th-tail", found.getAttribute("data-wak-th-b"));
      found.setAttribute("data-wak-th-corner", "");
      scope.setAttribute("data-wak-th-first", "");
    }
  }
  /** Dymek z trzema kropkami. WhatsApp rysuje go za listą wiadomości, więc nie dostawał koloru, zaokrąglenia ani miejsca przy brzegu.
   *  Poznajemy go po położeniu za ostatnią wiadomością, małym rozmiarze i braku napisu. */
  const typingStyle = document.createElement("style");
  typingStyle.textContent = `html.wak-v62.wak-mode-chat #main [data-wak-th-typing-row="8"]{padding-left:8px !important;margin-left:0 !important}html.wak-v62.wak-mode-chat #main [data-wak-th-typing-row="0"]{padding-left:0 !important;margin-left:0 !important}`;
  (document.head || root).append(typingStyle);
  let typing = null, typingWrap = null, typingTimers = [], typingNote = "";
  const typingWords = /^(?:pisze|wpisuje|typing|nagrywa|recording|audio|[\s.·•…])*$/i;
  /** Mały zamalowany dymek z lewej, bez widocznego napisu, z kropkami, rysunkiem albo ogonkiem. */
  function typingLike(el, area) {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (w < 28 || w > 110 || h < 20 || h > 60) return "";
    const at = el.getBoundingClientRect(), text = el.textContent.trim();
    if (at.right > area.left + area.width * 0.48 || at.bottom < area.top || el.closest('button, [role="button"]')) return "";
    if (text && !typingWords.test(text) && Array.from(el.querySelectorAll("*")).concat(el).some(x => !x.childElementCount && x.textContent.trim() && x.offsetWidth > 2 && x.offsetHeight > 2)) return "";
    const inside = Array.from(el.querySelectorAll("*")).slice(0, 40), dots = inside.filter(x => { const r = x.getBoundingClientRect(); return r.width >= 2 && r.width <= 12 && r.height >= 2 && r.height <= 14; }).length;
    const tail = Array.from(el.parentElement?.querySelectorAll("svg") || []).some(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.width <= 14 && r.height <= 20 && Math.abs(r.right - at.left) <= 4; });
    if (!tail && dots < 2 && !inside.some(x => /^(svg|CANVAS|IMG)$/.test(x.tagName))) return "";
    return paintKind(el);
  }
  /** Nie wiemy, gdzie WhatsApp trzyma ten dymek, więc przeglądamy rozmowę z pominięciem zwykłych wiadomości. */
  function findTyping(main, area) {
    const known = Array.from(main.querySelectorAll('[data-wak-th-b="in"]')).at(-1), own = known && typingLike(known, area);
    if (own) return { el: known, kind: own }; // rozpoznany już jak zwykła wiadomość
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_ELEMENT, el =>
      el.matches('footer, header, script, style, svg, [data-wak-th-row], [id^="wak-"]') || el.matches(".message-in, .message-out, [data-id]") && el.querySelector(".selectable-text, [data-pre-plain-text], video, audio, blockquote") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
    const notes = [];
    let best = null, budget = 1500;
    for (let el = walker.nextNode(); el && budget-- > 0; el = walker.nextNode()) {
      const kind = typingLike(el, area);
      if (kind && (!best || el.offsetWidth * el.offsetHeight > best.el.offsetWidth * best.el.offsetHeight || !best.el.contains(el) && !el.contains(best.el))) best = { el, kind };
      else if (!kind && el.offsetWidth >= 24 && el.offsetWidth <= 160 && el.offsetHeight >= 16 && el.offsetHeight <= 70 && notes.length < 12) { // do raportu: same znaczniki i wymiary
        const at = el.getBoundingClientRect();
        if (at.left < area.left + area.width / 2 && at.top > area.top + area.height * 0.4) notes.push(`${el.tagName.toLowerCase()} ${el.offsetWidth}x${el.offsetHeight} x=${Math.round(at.left)} y=${Math.round(at.top)} ${getComputedStyle(el).backgroundColor}${el.textContent.trim() ? " napis" : ""}`);
      }
    }
    if (!best && notes.length) typingNote = notes.join(" > ");
    return best;
  }
  function clearTyping() {
    for (const el of [typing, ...document.querySelectorAll("[data-wak-th-typing-row]")]) for (const name of ["b", "k", "corner", "typing", "typing-row"]) el.removeAttribute("data-wak-th-" + name);
    document.querySelectorAll("[data-wak-th-typing-line]").forEach(el => { el.removeAttribute("data-wak-th-row"); el.removeAttribute("data-wak-th-typing-line"); });
    typingWrap?.style.removeProperty("translate");
    typing = typingWrap = null;
  }
  function markTyping(main, again) {
    if (!again) { typingTimers.forEach(clearTimeout); typingTimers = [120, 400, 900].map(ms => setTimeout(() => markTyping(document.getElementById("main"), true), ms)); } // dymek rośnie z animacją
    if (!main) return;
    const area = main.getBoundingClientRect();
    if (area.width < 100) return;
    if (typing) { if (typing.isConnected && main.contains(typing) && typingLike(typing, area)) return; clearTyping(); }
    const hit = findTyping(main, area);
    if (!hit) return;
    const found = typing = hit.el;
    let line = found; // cały wiersz z dymkiem, bez innych wiadomości
    while (line.parentElement && line.parentElement !== main && !line.parentElement.querySelector(".message-in, .message-out, [data-wak-th-row], footer") && !line.parentElement.matches('[role="application"]')) line = line.parentElement;
    found.setAttribute("data-wak-th-typing", "");
    found.setAttribute("data-wak-th-b", "in"); // dalej działa jak zwykły dymek rozmówcy
    found.setAttribute("data-wak-th-k", hit.kind);
    line.setAttribute("data-wak-th-row", "in");
    line.setAttribute("data-wak-th-typing-line", "");
    markTails(line, found, found.getBoundingClientRect());
    const wide = [];
    for (let el = found; el; el = el === line ? null : el.parentElement) {
      const cs = getComputedStyle(el);
      if (el !== found && parseFloat(cs.paddingLeft) > 14 || parseFloat(cs.marginLeft) > 14) wide.unshift(el);
    }
    wide.forEach((el, i) => el.setAttribute("data-wak-th-typing-row", i || el === found ? "0" : "8"));
    // Gdy odstęp bierze się z czegoś innego (pusta kolumna, środkowanie), przesuwamy sam dymek razem z ogonkiem.
    let wrap = found;
    while (wrap !== line && wrap.parentElement !== line && wrap.parentElement.offsetWidth <= found.offsetWidth + 70) wrap = wrap.parentElement;
    const face = Array.from(line.querySelectorAll("img")).find(x => x.offsetWidth > 14 && x.getBoundingClientRect().right <= found.getBoundingClientRect().left + 2); // w grupie przed dymkiem stoi awatar
    while (face && wrap !== line && !wrap.contains(face)) wrap = wrap.parentElement;
    const off = (face || found).getBoundingClientRect().left - area.left - 8;
    if (off > 5) { typingWrap = wrap; wrap.style.setProperty("translate", `${-Math.round(off)}px 0`); }
    if (frameLook.in) drawFrames();
  }
  /** Dymek pisania może się tylko pokazać bez zmiany w stronie, a wysyłany film dostaje swój dymek po chwili. */
  setInterval(() => {
    const main = document.hidden || !root.classList.contains("wak-mode-chat") ? null : document.getElementById("main");
    if (!main) return;
    const rows = root.classList.contains("wak-th-on") ? messageRows(main) : [];
    rows.forEach(row => { if (!row.querySelector("[data-wak-th-b]")) awaitBubble(row); }); // WhatsApp mógł wymienić samo wnętrze wiadomości
    catchUp();
    checkSides(rows);
    markTyping(main, true);
    if (rows.length && (frameLook.in || frameLook.out)) drawFrames();
  }, 1200);
  /** Własne imię i pasek w cytacie. Sprawdzamy tylko, czy podpis to dokładnie "Ty". */
  const quoteTries = new WeakMap();
  function markQuote(area, always) {
    const n = quoteTries.get(area) || 0;
    if (area.querySelector('[data-wak-th-q~="name"]') || n >= 4 && !always) return;
    quoteTries.set(area, n + 1);
    for (const name of Array.from(area.querySelectorAll("span, div")).slice(0, 160)) {
      if (name.childElementCount || !/^\s*(Ty|You)\s*$/.test(name.textContent) || name.closest('.selectable-text, .quoted-mention, [contenteditable="true"]')) continue;
      const left = name.getBoundingClientRect().left;
      for (let el = name.parentElement, i = 0; el && el !== area.parentElement && i < 7; el = el.parentElement, i++) {
        const cs = getComputedStyle(el), edge = parseFloat(cs.borderLeftWidth);
        let bar = null, kind = "";
        if (edge >= 2 && edge <= 8 && alpha(cs.borderLeftColor) > 0.5) { bar = el; kind = "edge"; }
        for (const pseudo of bar ? [] : ["before", "after"]) {
          const ps = getComputedStyle(el, "::" + pseudo), w = parseFloat(ps.width);
          if (ps.content !== "none" && ps.content !== "normal" && w >= 2 && w <= 8 && parseFloat(ps.height) >= 20 && alpha(ps.backgroundColor) > 0.5) { bar = el; kind = pseudo; break; }
        }
        bar ||= Array.from(el.querySelectorAll("div, span")).slice(0, 40).find(x => x.offsetWidth >= 2 && x.offsetWidth <= 8 && x.offsetHeight >= 20 && x.getBoundingClientRect().left < left && alpha(getComputedStyle(x).backgroundColor) > 0.5);
        if (bar) {
          name.setAttribute("data-wak-th-q", "name");
          bar.setAttribute("data-wak-th-q", kind || "bar");
          return;
        }
        if (el.hasAttribute("data-wak-th-b")) break;
      }
    }
  }
  /** Warstwy tła rozmowy. "wall" to delikatny wzorek, "photo" to kolorowa tapeta z motywu
   *  WhatsAppa, "chat" to jednolity kolor. Lista wiadomości nie jest przeglądana. */
  const ROW = '[role="row"], [data-id], .message-in, .message-out';
  const addKinds = (el, attr, kinds) => {
    const now = (el.getAttribute(attr) || "").split(" ").filter(Boolean), next = [...new Set([...now, ...kinds])].join(" ");
    if (kinds.length && next !== now.join(" ")) el.setAttribute(attr, next);
  };
  function markWall(main) {
    const mw = main.offsetWidth, mh = main.offsetHeight;
    if (mw < 100 || mh < 100) { wallDirty = true; return; } // rozmowa jest jeszcze schowana
    let budget = 250;
    const check = el => {
      const r = el.getBoundingClientRect();
      if (r.width < mw * 0.8 || r.height < mh * 0.5) return;
      const decor = !el.textContent.length && !el.querySelector("button, input, [role=button], [contenteditable]");
      const around = el === main || !!el.querySelector(ROW + ', [role="application"], [data-testid="conversation-panel-messages"]') || el.matches('[role="application"]');
      if (!decor && !around) return; // np. okno wysyłania zdjęcia
      const cs = getComputedStyle(el), image = el === main && ownWall ? "none" : cs.backgroundImage, wall = [], photo = [];
      const strong = Number(cs.opacity) > 0.6;
      if (image.includes("url(")) (strong && (cs.backgroundSize === "cover" || cs.backgroundRepeat === "no-repeat") ? photo : wall).push("own");
      else if (image.includes("gradient(")) photo.push("own");
      if (decor) {
        if (/url\(/.test(cs.maskImage || cs.webkitMaskImage || "")) wall.push("hide");
        else if (/^(IMG|CANVAS|svg)$/.test(el.tagName)) (strong ? photo : wall).push("hide");
      }
      for (const pseudo of ["before", "after"]) {
        const ps = getComputedStyle(el, "::" + pseudo);
        if (ps.content === "none" || ps.content === "normal" || parseFloat(ps.width) < mw * 0.8 || parseFloat(ps.height) < mh * 0.5) continue;
        if (/url\(/.test(ps.backgroundImage + (ps.maskImage || ps.webkitMaskImage || ""))) (ps.backgroundSize === "cover" && Number(ps.opacity) > 0.6 ? photo : wall).push(pseudo);
        else if (paints(ps)) photo.push(pseudo);
      }
      addKinds(el, "data-wak-th-wall", wall);
      addKinds(el, "data-wak-th-photo", photo);
      if (wall.length || photo.length) for (let q = el.parentElement; q && q !== main && main.contains(q); q = q.parentElement) if (alpha(getComputedStyle(q).backgroundColor) > 0.5) q.setAttribute("data-wak-th-chat", "");
      if (el !== main && main.contains(el) && !wall.includes("hide") && !el.hasAttribute("data-wak-th-chat") && alpha(cs.backgroundColor) > 0.5) el.setAttribute("data-wak-th-chat", "");
    };
    const walk = (el, depth) => {
      if (budget-- <= 0 || depth > 9 || el.matches(`${ROW}, header, footer, script, style`)) return;
      check(el);
      for (const child of el.children) {
        if (child.matches(ROW)) continue;
        if (child.firstElementChild?.matches(ROW)) { if (budget-- > 0) check(child); continue; }
        walk(child, depth + 1);
      }
    };
    walk(main, 0);
    for (const el of main.parentElement?.children || []) if (el !== main && !el.contains(main) && !el.textContent.length) walk(el, 0);
  }
  /** Rozpoznaje przycisk po jego nazwie i nazwie rysunku, a nie po miejscu na ekranie. */
  function iconSlot(btn, inHeader) {
    const drawing = Array.from(btn.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon")).join(" ") + " " + (btn.querySelector("svg title")?.textContent || "");
    const all = `${btn.getAttribute("aria-label") || ""} ${btn.title || ""} ${drawing}`.toLowerCase();
    if (!inHeader && /x-alt|close|zamknij|anuluj|cancel|usuń|remove|(?:^|\s)(?:x|ic-close|wds-ic-close)(?:\s|$)/.test(all)) return ""; // krzyżyk przy cytacie zostaje krzyżykiem
    if (inHeader) return /szukaj|search/.test(all) ? "" : /wideo|video/.test(all) ? "video" : /głosow|voice|call|phone|zadzwoń|połącz/.test(all) ? "call" : /menu|więcej|more/.test(all) ? "more" : "";
    if (/schedul|zaplanuj|clock|timer|zegar|później|later/.test(all)) return "clock";
    if (/send/i.test(drawing)) return "send";
    if (/ptt|\bmic|-mic|głosow|voice/.test(all)) return "mic";
    if (/wyślij|send/.test(all)) return "send";
    if (/emoji|emotik|mood|smiley|wyraż|express|naklej|sticker|gif/.test(all)) return "emoji";
    if (/załącz|attach|plus|clip/.test(all)) return "attach";
    // Nieznany przycisk między polem a Wyślij to zegar.
    const box = btn.closest("footer")?.querySelector('[contenteditable="true"], [role="textbox"]');
    if (!box || btn.classList.contains("wak-send-fab") || !(box.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING)) return "";
    const b = btn.getBoundingClientRect(), f = box.getBoundingClientRect(), y = b.top + b.height / 2;
    return b.height && y > f.top - 14 && y < f.bottom + 14 ? "clock" : ""; // tylko w tej samej linii co pole
  }
  function markIcons(main) {
    for (const btn of main.querySelectorAll(':is(header, footer) :is(button, [role="button"]), footer [tabindex]:not([contenteditable], [role="textbox"])')) {
      if (btn.id === "wak-back-btn" || btn.id === "wak-tpl-btn" || btn.id === "wak-stk-btn") continue;
      const slot = btn.querySelector("button, [role=button], [contenteditable], img, span[title]") || !btn.querySelector("svg, [data-icon]") ? "" : iconSlot(btn, !!btn.closest("header"));
      if ((btn.getAttribute("data-wak-th-i") || "") === slot) continue;
      if (slot) btn.setAttribute("data-wak-th-i", slot); else btn.removeAttribute("data-wak-th-i");
    }
  }
  /** Okrągły, zamalowany przycisk WhatsAppa u góry listy czatów. Szukamy po kształcie i miejscu,
   *  bo jego nazwa i położenie w stronie się zmieniają. */
  let topAt = -9999, topTimer = 0;
  // Powrót z rozmowy na listę to często tylko zmiana klasy, bez nowych elementów.
  let screenClasses = "";
  new MutationObserver(() => {
    if (!root.classList.contains("wak-th-on")) return;
    const now = ["wak-tab-calls", "wak-mode-list", "wak-mode-chat", "wak-drawer-open"].filter(c => root.classList.contains(c)).join();
    if (now !== screenClasses) { screenClasses = now; heat(); return; }
    markCalls();
    if (root.classList.contains("wak-mode-list")) markTop();
    markDrawer();
  }).observe(root, { attributes: true, attributeFilter: ["class"] });

  /** Zmiana ekranu: przez chwilę ikonki dostaje każda nowa część strony od razu, jeszcze przed narysowaniem klatki.
   *  Poza tym czasem szukamy rzadko, żeby telefon nie pracował na próżno. */
  const HOT = 1500;
  let hotUntil = 0, hotFrame = 0, hotDirty = false, hotCount = 0;
  const hot = () => performance.now() < hotUntil;
  function markScreens() {
    hotDirty = false;
    markCalls(true);
    markTop(true);
    markDrawer(true);
  }
  function heat() {
    hotUntil = performance.now() + HOT;
    hotDirty = true;
    hotCount = 0;
    hotFrame ||= requestAnimationFrame(hotLoop);
  }
  function hotLoop() {
    hotFrame = 0;
    if (!root.classList.contains("wak-th-on")) return;
    if (!hot()) { markScreens(); return; } // na koniec sprzątanie po poprzednim ekranie
    // Układ telefonu bywa gotowy klatkę lub dwie po treści, a tego obserwator strony nie zgłasza.
    if (hotDirty) { markScreens(); hotCount = 0; }
    else if ([1, 2, 4, 7, 12].includes(++hotCount) || hotCount % 6 === 0 && !settled()) markScreens();
    hotFrame = requestAnimationFrame(hotLoop);
  }
  const settled = () => root.classList.contains("wak-tab-calls") ? onScreen('[data-wak-th-calls][data-wak-th-i="callnew"]') : onScreen('[data-wak-th-i="listnew"]') && onScreen('[data-wak-th-i="listmore"]');
  document.addEventListener("click", e => { if (root.classList.contains("wak-th-on") && e.target.closest?.("#wak-bottom-nav, #app") && !e.target.closest("#main, #pane-side")) heat(); }, true);
  /** Wysuwane ekrany („Nowy czat”, ustawienia): strzałka, klawiatura numeryczna i kółka w wierszach. */
  const ROWS = [[/^(nowa grupa|new group)$/i, "ngroup"], [/^(nowy kontakt|new contact)$/i, "ncontact"], [/^(nowa społeczność|new community)$/i, "nplace"]];
  const TAP = 'button, [role="button"], a, [tabindex]';
  const wordsOf = el => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, n => n.parentElement?.closest("svg, title, style") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
    let text = "";
    while (walk.nextNode() && text.length < 60) text += " " + walk.currentNode.data;
    return text.replace(/[\u200b-\u200f\u202a-\u202e]/g, "").replace(/\s+/g, " ").trim();
  };
  let drawerAt = -9999, drawerTimer = 0;
  function markDrawer(now) {
    if (!now && performance.now() - drawerAt < 250) {
      drawerTimer ||= setTimeout(() => { drawerTimer = 0; if (root.classList.contains("wak-th-on")) markDrawer(true); }, 270);
      return;
    }
    drawerAt = performance.now();
    const app = document.getElementById("app");
    if (!app) return;
    const found = new Map(), inside = el => !el.closest('#main, #pane-side, .wak-rail-col, [data-wak-lrf-rail], [role="dialog"], [id^="wak-"]');
    let drawer = null;
    for (const el of app.querySelectorAll('[data-icon*="back"], [aria-label="Wstecz"], [aria-label="Back"]')) {
      const icon = el.getAttribute("data-icon");
      if (!inside(el) || !el.offsetWidth && !el.getBoundingClientRect().width || icon && !/(^|-)back(-|$)/.test(icon)) continue;
      const btn = el.closest(TAP) || el, r = btn.getBoundingClientRect();
      if (r.width > 72 || r.height > 72 || r.top < 0 || r.top > 90 || !btn.querySelector("svg") && btn.tagName !== "svg") continue;
      found.set(btn, "dback");
      drawer = btn;
    }
    if (drawer) {
      // Prawy przycisk w tym samym pasku co strzałka.
      let bar = drawer.parentElement, right = [];
      for (let i = 0; bar && bar !== app && i < 6 && !right.length; i++, bar = bar.parentElement) {
        right = Array.from(bar.querySelectorAll(TAP)).filter(b => {
          const r = b.getBoundingClientRect();
          return b !== drawer && !b.contains(drawer) && inside(b) && b.querySelector("svg") && !b.querySelector(TAP) && r.width >= 18 && r.width <= 72 && r.top >= 0 && r.top + r.height / 2 < 72 && r.left > innerWidth * 0.5;
        });
        if (right.length) {
          const name = b => [b.getAttribute("aria-label"), b.title, ...Array.from(b.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon")), b.querySelector("svg title")?.textContent].join(" ").toLowerCase();
          const dial = right.find(b => /dial|keypad|klawiatur|numer/.test(name(b))) || (right.length === 1 && /nowy czat|new chat/i.test(wordsOf(bar)) && !/menu|more|więcej|szukaj|search/.test(name(right[0])) ? right[0] : null);
          if (dial) found.set(dial, "dial");
        }
      }
      const column = drawer.closest(".wak-pane-full") || app;
      for (const pic of Array.from(column.querySelectorAll("svg")).slice(0, 60)) {
        if (!inside(pic)) continue;
        let row = pic.parentElement, slot = "";
        for (let i = 0; row && row !== column && i < 9; i++, row = row.parentElement) {
          const text = wordsOf(row);
          if (text) { slot = ROWS.find(([re]) => re.test(text))?.[1] || ""; break; }
        }
        if (!slot) continue;
        for (let el = pic.parentElement; el && el !== row; el = el.parentElement) {
          const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
          if (r.width < 28 || r.width > 72 || Math.abs(r.width - r.height) > 6 || !(alpha(cs.backgroundColor) > 0.5)) continue;
          found.set(el, slot);
          break;
        }
      }
    }
    for (const el of document.querySelectorAll('[data-wak-th-i^="d"], [data-wak-th-i^="n"]')) if (!found.has(el)) { el.removeAttribute("data-wak-th-i"); el.removeAttribute("data-wak-th-plain"); }
    markInk(...Array.from(found).filter(([, slot]) => slot[0] === "d").map(([el]) => el));
    for (const [el, slot] of found) {
      const plain = slot[0] === "d";
      if (el.getAttribute("data-wak-th-i") !== slot) el.setAttribute("data-wak-th-i", slot);
      if (el.hasAttribute("data-wak-th-plain") !== plain) el.toggleAttribute("data-wak-th-plain", plain);
    }
  }
  /** Ekran, na którym leży przycisk: najbliższy przodek wielkości telefonu. Wjeżdżający ekran jest jeszcze przesunięty. */
  function panelOf(btn) {
    for (let el = btn.parentElement; el && el.id !== "app"; el = el.parentElement) {
      const r = el.getBoundingClientRect();
      if (r.width >= innerWidth * 0.7 && r.height >= innerHeight * 0.55) return { el, left: Math.abs(r.left) <= innerWidth * 1.1 ? r.left : 0 };
    }
    return { el: null, left: 0 };
  }
  /** WhatsApp trzyma historię połączeń w tym samym pojemniku co listę czatów. Zdradzają ją nagłówki poza wierszami. */
  let historyAt = -9999, historyOf = null, history = false;
  function historyIn(pane) {
    if (pane === historyOf && performance.now() - historyAt < 60) return history;
    historyOf = pane;
    historyAt = performance.now();
    return history = Array.from(pane.querySelectorAll("h1, h2, h3, span, div")).slice(0, 400).some(el => !el.childElementCount && /^\s*(ulubione|ostatnie|favou?rites|recent)\s*$/i.test(el.textContent) && !el.querySelector("svg") && !el.closest("[title]") &&
      !(el.closest('[role="listitem"], [role="row"]')?.querySelector("img")));
  }
  /** "list": ekran z listą czatów, "calls": Połączenia, "": nie wiadomo. Po budowie strony, bo podczas wjeżdżania
   *  WhatsApp wyłącza dotyk i sprawdzanie punktem trafia w ekran pod spodem. */
  function screenOf(btn) {
    const pane = document.getElementById("pane-side"), own = btn.closest("[data-wak-ctf-host], [data-wak-ctf-header], [data-wak-ctf-body]");
    if (own && !own.contains(pane)) return "calls";
    if (!pane) return "";
    if (pane.contains(btn)) return historyIn(pane) ? "calls" : "list";
    let part = btn;
    while (part.parentElement && !part.parentElement.contains(pane)) part = part.parentElement;
    if (!part.parentElement || part.parentElement.id === "app") return "";
    return part.getBoundingClientRect().height >= innerHeight * 0.5 ? "calls" : own ? "" : "list";
  }
  const onScreen = q => Array.from(document.querySelectorAll(q)).some(el => el.offsetWidth);
  function topSlot(btn) {
    const drawing = Array.from(btn.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon")).join(" ") + " " + (btn.querySelector("svg title")?.textContent || "");
    const all = `${btn.getAttribute("aria-label") || ""} ${btn.title || ""} ${btn.getAttribute("data-icon") || ""} ${drawing}`.toLowerCase();
    if (/szukaj|search|filtr|filter/.test(all)) return "skip";
    if (/nowy|nowa|\bnew\b|new-|compose|chat-plus|chat-add/.test(all)) return "listnew";
    return /menu|więcej|more|opcje|options/.test(all) ? "listmore" : "";
  }
  /** Kolor dostają tylko jasne części rysunku. Ciemny plus na jasnym dymku ma zostać widoczny. */
  function markInk(...btns) {
    // Wszystkie naraz: każde wyłączenie arkusza to przeliczenie wyglądu całej strony.
    const fresh = btns.filter(btn => !btn.querySelector("[data-wak-th-ink]") && btn.querySelector("svg"));
    if (!fresh.length) return;
    const own = style.disabled;
    style.disabled = true;
    const light = fresh.flatMap(btn => Array.from(btn.querySelectorAll("svg :is(path,circle,rect,polygon)"))).filter(el => {
      const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(getComputedStyle(el).fill);
      return m && (Number(m[1]) + Number(m[2]) + Number(m[3])) / 3 > 95;
    });
    style.disabled = own;
    light.forEach(el => el.setAttribute("data-wak-th-ink", ""));
  }
  function markTop(now) {
    if (root.classList.contains("wak-tab-calls")) return; // tam rządzi markCalls
    if (!now && onScreen('[data-wak-th-i="listnew"]') && onScreen('[data-wak-th-i="listmore"]')) return;
    if (!now && performance.now() - topAt < 500) {
      topTimer ||= setTimeout(() => { topTimer = 0; if (root.classList.contains("wak-th-on")) markTop(true); }, 520);
      return;
    }
    topAt = performance.now();
    const app = document.getElementById("app");
    if (!app || (root.classList.contains("wak-v62") && !root.classList.contains("wak-mode-list"))) return;
    let circle = null;
    const found = { listnew: null, listmore: null }, rest = [];
    for (const btn of app.querySelectorAll('button, [role="button"], a, [tabindex]')) {
      if (btn.closest('#main, #pane-side, .wak-rail-col, [role="listitem"], [role="row"], [role="dialog"], .wak-hide-top-newchat, [id^="wak-"]')) continue;
      const b = btn.getBoundingClientRect();
      if (b.top < 0 || b.bottom > 140 || b.width < 20 || b.width > 72 || b.left < innerWidth * 0.5 || !btn.querySelector("svg, [data-icon]")) continue;
      if (screenOf(btn) === "calls") continue; // znikający ekran Połączeń
      if (b.top + b.height / 2 < 72 && !btn.querySelector('button, [role="button"], a, [tabindex]')) {
        const slot = topSlot(btn);
        if (slot in found) found[slot] ||= btn; else if (!slot) rest.push(btn);
      }
      if (circle || b.width < 28) continue;
      for (const el of [btn, ...btn.querySelectorAll("div, span"), btn.parentElement]) {
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        if (Math.abs(r.width - r.height) > 6 || r.width < 28 || r.width > 72 || !(alpha(cs.backgroundColor) > 0.5)) continue;
        if (parseFloat(cs.borderTopLeftRadius) < (cs.borderTopLeftRadius.endsWith("%") ? 40 : r.width * 0.4)) continue;
        circle = el;
        break;
      }
    }
    // Bez nazwy decyduje miejsce: lewy to menu, prawy to nowy czat.
    if (rest.length === 2 && !found.listnew && !found.listmore) {
      rest.sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left);
      [found.listmore, found.listnew] = rest;
      rest.length = 0;
    }
    if (rest.length === 1 && !found.listnew !== !found.listmore) found[found.listnew ? "listmore" : "listnew"] = rest[0];
    if (circle && !circle.hasAttribute("data-wak-th-top")) {
      document.querySelector("[data-wak-th-top]")?.removeAttribute("data-wak-th-top");
      circle.setAttribute("data-wak-th-top", "");
    }
    for (const [slot, btn] of Object.entries(found)) {
      if (!btn) continue;
      for (const el of document.querySelectorAll(`[data-wak-th-i="${slot}"]`)) if (el !== btn) { el.removeAttribute("data-wak-th-i"); el.removeAttribute("data-wak-th-plain"); }
      const plain = !(circle && (circle.contains(btn) || btn.contains(circle)));
      if (plain) markInk(btn);
      btn.removeAttribute("data-wak-th-calls");
      if (btn.getAttribute("data-wak-th-i") !== slot) btn.setAttribute("data-wak-th-i", slot);
      if (btn.hasAttribute("data-wak-th-plain") !== plain) btn.toggleAttribute("data-wak-th-plain", plain);
    }
  }
  /** Ekran Połączenia: trzy kropki, zielony przycisk i słuchawki z kamerkami przy osobach. */
  let callsAt = -9999, callsTimer = 0;
  const nameOf = btn => `${btn.getAttribute("aria-label") || ""} ${btn.title || ""} ${Array.from(btn.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon")).join(" ")} ${btn.querySelector("svg title")?.textContent || ""}`.toLowerCase();
  function markCalls(now) {
    const on = root.classList.contains("wak-tab-calls") && !root.classList.contains("wak-mode-chat"), app = document.getElementById("app");
    if (!on || !app) {
      // Znikający ekran Połączeń zachowuje swoje ikonki do końca, inaczej na moment wracają zwykłe.
      for (const el of document.querySelectorAll("[data-wak-th-calls]")) if (!hot() || !el.getClientRects().length) for (const a of ["data-wak-th-calls", "data-wak-th-i", "data-wak-th-plain"]) el.removeAttribute(a);
      return;
    }
    if (!now && performance.now() - callsAt < 300) {
      callsTimer ||= setTimeout(() => { callsTimer = 0; if (root.classList.contains("wak-th-on")) markCalls(true); }, 320);
      return;
    }
    callsAt = performance.now();
    const found = new Map(), tops = new Map(), rows = new Map(); // osobno dla każdego ekranu: przy wjeżdżaniu widać dwa
    for (const btn of app.querySelectorAll(TAP)) {
      if (!btn.querySelector("svg, [data-icon]") || btn.querySelector(`${TAP}, img, input`) || btn.closest('#main, .wak-rail-col, [data-wak-lrf-rail], [role="dialog"], [data-wak-call-root], [id^="wak-"]') || wordsOf(btn)) continue;
      const r = btn.getBoundingClientRect(), screen = screenOf(btn);
      if (screen === "list") continue;
      const panel = hot() ? panelOf(btn) : { el: null, left: 0 }, x = r.left + r.width / 2 - panel.left, y = r.top + r.height / 2;
      if (r.width < 18 || r.width > 72 || r.height < 18 || r.height > 72 || x < innerWidth * 0.5 || x > innerWidth || y < 0 || y > innerHeight) continue;
      // Lista czatów leży pod spodem i dalej ma wymiary: liczy się tylko to, co naprawdę widać.
      const hit = hot() && (screen === "calls" || !document.getElementById("pane-side")) ? null : document.elementFromPoint(x, y);
      if (hit && !btn.contains(hit) && !hit.contains(btn) && !hit.closest('[id^="wak-"]')) continue;
      if (y < 72) { tops.set(panel.el, [...(tops.get(panel.el) || []), [btn, x]]); continue; }
      if (panel.el && !rows.has(panel.el)) rows.set(panel.el, rows.size);
      const name = iconSlot(btn, true), key = (panel.el ? rows.get(panel.el) + "/" : "") + Math.round(y / 12);
      if (name === "video" || name === "call") found.set(btn, name);
      else if (!name && !/info|szczegół|detail|usuń|delete|x-alt|close|zamknij/i.test(btn.getAttribute("aria-label") || "")) rows.set(key, [...(rows.get(key) || []), [btn, x]]);
    }
    // Bez nazw decyduje miejsce: w wierszu osoby lewa jest kamera, prawa słuchawka.
    for (const pair of rows.values()) if (pair?.length === 2) { pair.sort((a, b) => a[1] - b[1]); found.set(pair[0][0], "video"); found.set(pair[1][0], "call"); }
    for (const top of tops.values()) {
      top.sort((a, b) => a[1] - b[1]);
      let menu = top.find(([b]) => /menu|więcej|more|opcje|options/.test(nameOf(b))), fresh = top.find(([b]) => /now[eya]|\bnew\b|new-|add|plus|start/.test(nameOf(b)) && !/menu/.test(nameOf(b)));
      if (top.length === 2) { menu ||= top.find(t => t !== fresh && t === top[0]); fresh ||= top.find(t => t !== menu && t === top[1]); }
      if (menu) found.set(menu[0], "more");
      if (fresh) found.set(fresh[0], "callnew");
    }
    for (const el of document.querySelectorAll("[data-wak-th-calls]")) if (!found.has(el)) for (const a of ["data-wak-th-calls", "data-wak-th-i", "data-wak-th-plain"]) el.removeAttribute(a);
    const drawn = new Map();
    for (const [el, slot] of found) {
      const round = [el, ...el.querySelectorAll("div, span"), el.parentElement].find(c => {
        const r = c.getBoundingClientRect(), cs = getComputedStyle(c);
        return Math.abs(r.width - r.height) <= 6 && r.width >= 28 && r.width <= 72 && alpha(cs.backgroundColor) > 0.5 && parseFloat(cs.borderTopLeftRadius) >= (cs.borderTopLeftRadius.endsWith("%") ? 40 : r.width * 0.4);
      });
      drawn.set(el, slot === "callnew" && round || null);
    }
    markInk(...Array.from(drawn).filter(([, round]) => !round).map(([el]) => el));
    for (const [el, slot] of found) {
      const round = drawn.get(el), plain = !round;
      if (round && !round.hasAttribute("data-wak-th-top")) round.setAttribute("data-wak-th-top", "");
      if (el.getAttribute("data-wak-th-i") !== slot) el.setAttribute("data-wak-th-i", slot);
      if (!el.hasAttribute("data-wak-th-calls")) el.setAttribute("data-wak-th-calls", "");
      if (el.hasAttribute("data-wak-th-plain") !== plain) el.toggleAttribute("data-wak-th-plain", plain);
    }
  }
  window.addEventListener("wak-screen", () => { if (root.classList.contains("wak-th-on")) { markCalls(true); markTop(true); mark(); } }); // ikonki od pierwszej klatki
  let wallAt = 0, wallTimer = 0, wallOf = null;
  function scanWall(main, now) {
    clearTimeout(wallTimer);
    wallTimer = 0;
    if (!main.isConnected) return;
    if (!now && main === wallOf && performance.now() - wallAt < 400) { wallTimer = setTimeout(() => scanWall(main), 420); return; }
    wallOf = main;
    wallAt = performance.now();
    markWall(main);
  }
  let wallDirty = true, watched = null;
  // Ukryta rozmowa nie ma wymiarów. Oznaczamy ją w chwili, gdy pojawia się na ekranie.
  const sizeWatch = new ResizeObserver(list => { follow(); if (list.some(e => e.contentRect.width >= 100) && (wallDirty || watched?.querySelector(ROW) && !watched.querySelector("[data-wak-th-b]"))) mark(); });
  function mark(force) {
    const main = document.getElementById("main");
    if (!(force === true || root.classList.contains("wak-th-on"))) return;
    window.__wakLive?.check();
    markCalls(force === true);
    markTop(force === true);
    markDrawer(force === true);
    if (!main) return;
    if (force === true || wallDirty || main !== wallOf) { wallDirty = false; scanWall(main, force === true); }
    if (watched !== main) {
      sizeWatch.disconnect();
      sizeWatch.observe(watched = main);
    }
    markIcons(main);
    const rows = messageRows(main);
    const { inFrame, outFrame } = host ? draft : current(), fresh = (inFrame || outFrame) && rows.some(row => !row.hasAttribute("data-wak-th-row"));
    const all = () => { rows.forEach(row => markBubble(row)); checkSides(rows); markTyping(main); };
    if (fresh || inFrame) keepPlace(all); else all();
    if (inFrame || outFrame) drawFrames();
    if ((host ? draft : current()).quote) {
      rows.forEach(row => markQuote(row));
      const foot = main.querySelector("footer"), above = foot?.previousElementSibling; // cytat nad polem pisania
      for (const el of [foot, above]) if (el && !el.querySelector(ROW)) markQuote(el, true);
    }
  }

  /** Budowa dymka do zgłoszenia błędu: znaczniki, wymiary i kolory. Nigdy treść ani numery. */
  function report() {
    const main = document.getElementById("main"), lines = ["== WYGLĄD =="];
    const rows = main ? messageRows(main) : [];
    lines.push("dymek pisania: " + (typing ? "rozpoznany" : "nie") + (typingNote ? " · " + typingNote : ""));
    lines.push("wiersze: " + rows.length + " · oznaczone: " + (main?.querySelectorAll("[data-wak-th-b]").length || 0));
    lines.push("wysuwany ekran: " + (Array.from(document.querySelectorAll('[data-wak-th-i^="d"],[data-wak-th-i^="n"]'), e => e.dataset.wakThI).join(",") || "brak"));
    for (const pic of Array.from(document.querySelectorAll("#app .wak-pane-full svg")).filter(el => { const r = el.getBoundingClientRect(); return !el.closest("#main") && r.width && r.top >= 0 && r.bottom < 260; }).slice(0, 8)) {
      const box = pic.closest('button, [role="button"], a, [tabindex]') || pic.parentElement, r = pic.getBoundingClientRect(), clean = v => (v || "").replace(/[^\w-]/g, "").slice(0, 30);
      lines.push(` ekran ${box.tagName.toLowerCase()}/${clean(box.getAttribute("role"))} x=${Math.round(r.left)} y=${Math.round(r.top)} ${box.dataset.wakThI || "?"} ikona=${clean(pic.closest("[data-icon]")?.getAttribute("data-icon"))}|${clean(pic.querySelector("title")?.textContent)}`);
    }
    if (main) {
      const kind = v => v === "none" ? "" : v.includes("url(") ? "obraz" : v.includes("gradient") ? "gradient" : "inne";
      lines.push("góra listy: " + (Array.from(document.querySelectorAll('[data-wak-th-i^="list"]'), e => e.dataset.wakThI + (e.hasAttribute("data-wak-th-plain") ? "" : "/kółko")).join(",") || "brak"));
      for (const pic of Array.from(document.querySelectorAll("#app svg")).filter(el => { const r = el.getBoundingClientRect(); return r.width && r.bottom < 72 && r.left > innerWidth * 0.5; }).slice(0, 5)) {
        const box = pic.closest('button, [role="button"], a, [tabindex]') || pic.parentElement, r = box.getBoundingClientRect(), clean = v => (v || "").replace(/[^\w-]/g, "").slice(0, 30);
        lines.push(` góra ${box.tagName.toLowerCase()}/${clean(box.getAttribute("role"))} ${Math.round(r.width)}x${Math.round(r.height)} x=${Math.round(r.left)} ${box.closest("header") ? "header" : "-"} ikona=${clean(pic.closest("[data-icon]")?.getAttribute("data-icon"))}|${clean(pic.querySelector("title")?.textContent)}`);
      }
      for (const pic of Array.from(main.querySelectorAll("footer svg")).filter(el => el.getBoundingClientRect().width).slice(0, 8)) {
        const box = pic.closest('button, [role="button"], [tabindex]') || pic.parentElement, clean = v => (v || "").replace(/[^\w-]/g, "").slice(0, 30);
        lines.push(` pole ${box.tagName.toLowerCase()}/${clean(box.getAttribute("role"))} ${box.dataset.wakThI || "?"} x=${Math.round(box.getBoundingClientRect().left)} ikona=${clean(pic.closest("[data-icon]")?.getAttribute("data-icon"))}|${clean(pic.querySelector("title")?.textContent)}`);
      }
      lines.push("ikony: " + Array.from(main.querySelectorAll("[data-wak-th-i]"), e => e.dataset.wakThI).join(","));
      for (const el of [main, ...document.querySelectorAll("[data-wak-th-wall],[data-wak-th-photo],[data-wak-th-chat]")].slice(0, 12)) {
        const cs = getComputedStyle(el), r = el.getBoundingClientRect();
        lines.push(`tło ${el.tagName.toLowerCase()} ${Math.round(r.width)}x${Math.round(r.height)} bg=${cs.backgroundColor} ${kind(cs.backgroundImage)} op=${cs.opacity} [${el.dataset.wakThWall || ""}|${el.dataset.wakThPhoto || ""}|${el.hasAttribute("data-wak-th-chat") ? "kolor" : ""}]`);
      }
    }
    for (const side of ["message-in", "message-out"]) {
      const row = rows.filter(r => r.classList.contains(side)).pop() || (side === "message-out" ? rows.at(-1) : null);
      if (!row) { lines.push(side + ": brak"); continue; }
      lines.push(side + ":");
      const walk = (el, depth) => {
        if (depth > 8 || lines.length > 85) return;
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
  // Błędy skryptów z ostatniego uruchomienia: rodzaj i miejsce, bez opisu, bo w opisie bywa treść strony.
  const faults = new Map();
  const fault = (kind, error, line) => {
    const place = (String(error?.stack || "").match(/at ([\w$.]{1,40}) [^\n]*?:(\d+):\d+\)?/) || []).slice(1).join(":") || (line ? "linia " + line : "?");
    const key = kind + " " + String(error?.name || "Error").replace(/\W/g, "").slice(0, 24) + " · " + place;
    if (faults.has(key) || faults.size < 15) faults.set(key, (faults.get(key) || 0) + 1);
  };
  window.addEventListener("error", e => { if (e.error && !/static\.whatsapp|\/rsrc|fbcdn/.test(e.filename || "")) fault("błąd", e.error, e.lineno); });
  window.addEventListener("unhandledrejection", e => { if (e.reason instanceof Error && !/static\.whatsapp|\/rsrc|fbcdn/.test(e.reason.stack || "")) fault("obietnica", e.reason); });
  /** Raport z całego WAka: telefon, dodatki, panel naklejek, rozmowy, błędy i wygląd. Bez treści, nazw i numerów. */
  function wholeReport() {
    const agent = navigator.userAgent, part = (title, make) => { try { return ["== " + title + " ==", ...[].concat(make())]; } catch (e) { return ["== " + title + " ==", "nie udało się: " + e.name]; } };
    const ask = (name, or) => { try { return typeof window.WAk?.[name] === "function" ? String(window.WAk[name]()).slice(0, 60) : or; } catch (_) { return or; } };
    return [
      "RAPORT WAk · " + new Date().toLocaleString("pl-PL"),
      ...part("TELEFON", () => [
        (agent.match(/Android [\d.]+/) || ["Android ?"])[0] + " · " + (agent.match(/Chrome\/\d+/) || ["?"])[0] + " · ekran " + innerWidth + "x" + innerHeight + " x" + devicePixelRatio,
        "aktualizacja czeka: " + ask("packNews", "?") + " · edytor 4.6",
        "stan strony: " + (Array.from(root.classList).filter(c => c.startsWith("wak-")).join(" ") || "brak")]),
      ...part("DODATKI", () => [
        "działają: " + (Array.from(document.querySelectorAll('style[id*="wak"]'), el => el.id.replace(/[^\w-]/g, "").slice(0, 40)).join(", ") || "brak"),
        "z własnym ekranem: " + (Object.keys(window.__wakHubTools || {}).map(n => n.replace(/[^\w.-]/g, "")).join(", ") || "brak")]),
      ...part("PANEL EMOTEK I NAKLEJEK", () => {
        const notes = JSON.parse(localStorage.getItem("wak_xp_notes") || "{}"), list = Object.entries(notes).map(([key, note]) => "[" + key.slice(0, 10) + "] " + String(note).slice(0, 7000));
        return list.length ? list : ["jeszcze nie otwierany: otwórz naklejki i emotki na 2 sekundy, potem skopiuj raport jeszcze raz"];
      }),
      ...part("POŁĄCZENIA", () => ["okno rozmowy: " + (Array.from(document.querySelectorAll("[data-wak-call-window]"), el => el.getAttribute("data-wak-call-window")).join(",") || "brak")]),
      ...part("MIKROFON I KAMERA", () => {
        let app = null;
        try { if (typeof window.WAk?.captureNotes === "function") app = JSON.parse(window.WAk.captureNotes()); } catch (_) { app = ["zapis nieczytelny"]; }
        const page = JSON.parse(localStorage.getItem("wak_capture_notes") || "[]"), line = t => " " + String(t).slice(0, 220);
        return ["odmowy w aplikacji: " + (app ? app.length || "brak" : "zapis dopiero w następnym APK"), ...(app || []).map(line), "odmowy na stronie: " + (page.length || "brak"), ...page.map(line)];
      }),
      ...part("ZACIĘCIA", () => { const list = JSON.parse(localStorage.getItem("wak_pulse_notes") || "[]"); return list.length ? list.map(String) : ["brak"]; }),
      ...part("PISANIE", () => {
        const box = document.querySelector('#main footer [contenteditable="true"], #main footer [role="textbox"]');
        return ["pole: " + (box ? "jest" + (box.getAttribute("inputmode") === "none" ? " · klawiatura zablokowana" : "") + (box === document.activeElement ? " · z kursorem" : "") + " · emotki: " + box.querySelectorAll("img").length + " obrazków, " + box.querySelectorAll(".emojik").length + " znaków" : "brak"),
          "ostatnie zdarzenia: " + (window.__wakTypingLog?.() || "brak"),
          "kasowanie emotek: " + (localStorage.getItem("wak_del_way") || "bez skutecznej drogi") + " · " + (localStorage.getItem("wak_typing_log") || "brak prób"),
          ...JSON.parse(localStorage.getItem("wak_field_notes") || "[]").map(n => "dotknięcie pola: " + String(n))];
      }),
      ...part("BŁĘDY SKRYPTÓW", () => faults.size ? Array.from(faults, ([key, n]) => key + (n > 1 ? " ×" + n : "")) : ["brak"]),
      report()
    ].join("\n");
  }
  async function copyReport() {
    let text;
    try { text = wholeReport(); } catch (e) { toast("Nie udało się zrobić raportu"); return; }
    try { await navigator.clipboard.writeText(text); toast("Skopiowano raport"); }
    catch (_) {
      const area = make("textarea", { value: text, readOnly: true, style: "position:fixed;left:-9999px;top:0" });
      shadow.append(area);
      area.select();
      toast(document.execCommand("copy") ? "Skopiowano raport" : "Nie udało się skopiować raportu");
      area.remove();
    }
  }

  let markFrame = 0, typingFrame = 0, lessons = 0, followTimer = 0;
  new MutationObserver(records => {
    if (host) lockInputs(); // WhatsApp mógł narysować pole pisania od nowa
    if (records.some(r => r.addedNodes.length && r.target.closest?.("#app"))) {
      follow(); // przed narysowaniem klatki, więc bez mignięcia poprzednim wyglądem
      clearTimeout(followTimer);
      followTimer = setTimeout(follow, 250);
    }
    const on = root.classList.contains("wak-th-on");
    if (on && hot() && records.some(r => r.addedNodes.length && r.target.closest?.("#app") && !r.target.closest("#main, #pane-side, [id^='wak-']"))) { markScreens(); hotCount = 0; } // przed klatką, nie po niej
    if (!on && !typingFrame && records.some(r => r.addedNodes.length && r.target.closest?.("#main"))) typingFrame = requestAnimationFrame(() => { typingFrame = 0; markTyping(document.getElementById("main")); });
    if (markFrame) return;
    if (!on && (seen.out || lessons >= 30)) return;
    const main = document.getElementById("main");
    if (!(main || on) || !records.some(r => r.addedNodes.length)) return;
    // Zmiana rozmowy może przynieść inną tapetę z motywu WhatsAppa.
    if (records.some(r => r.addedNodes.length && !r.target.closest?.(ROW + ", header, footer"))) wallDirty = true;
    markFrame = requestAnimationFrame(() => { // przed narysowaniem klatki
      markFrame = 0;
      if (on) { mark(); return; }
      lessons++;
      messageRows(main).slice(-12).forEach(row => markBubble(row));
      learn();
      if (seen.out) store();
    });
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
    .scope{flex:0 0 auto;margin:0 12px 8px}.scope button{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;min-height:36px;font-size:13.5px;padding:0 8px}
    .scope [aria-pressed=true]{background:#223048;color:#fff}.sheet.low .scope{display:none}
    button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;min-height:44px;touch-action:manipulation}
    button:focus-visible,input:focus-visible{outline:2px solid #7dd3fc;outline-offset:2px}
    .ghost{padding:0 14px;border-radius:12px;background:#223048;font-size:14px}
    .tabs{display:flex;gap:2px;padding:0 10px 8px}
    .tabs button{flex:1 1 auto;border-radius:12px;font-size:13.5px;color:#a9b8cc;padding:0 3px}
    @media (max-width:350px){.tabs{gap:0;padding:0 6px 8px}.tabs button{font-size:12.5px;padding:0 2px}}
    .tog{width:46px;height:27px;border-radius:14px;background:#33425c;flex:none;position:relative;transition:background .15s}
    .tog::after{content:"";position:absolute;left:3px;top:3px;width:21px;height:21px;border-radius:50%;background:#dbe5f1;transition:transform .15s}
    [aria-checked=true] .tog{background:#7dd3fc}[aria-checked=true] .tog::after{transform:translateX(19px);background:#08202e}
    .wide{width:100%;margin:8px 0;min-height:48px;background:#223048;border-radius:14px;font-size:15px;font-weight:600}
    .thumb{width:40px;height:40px;border-radius:11px;background:#223048 center/27px no-repeat;color:#c3cfde;display:grid;place-items:center;flex:none}
    .thumb svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    .emo{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:10px}
    .emo button{border-radius:12px;background:#3d4f6e;font-size:23px;min-height:48px;border:2px solid transparent}
    .emo [aria-pressed=true]{border-color:#7dd3fc}
    .pair{display:flex;gap:8px;margin-top:10px}.pair button{flex:1}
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
    .olds{display:flex;gap:8px;overflow-x:auto;margin:6px 0 4px;padding-bottom:4px}.olds>div{flex:none;width:76px;text-align:center}
    .oldwall{display:block;width:76px;height:112px;border-radius:12px;background:#1b2638 center/cover no-repeat;position:relative;padding:0}
    .oldwall span{position:absolute;left:6px;bottom:6px;font-size:11.5px;background:rgba(0,0,0,.65);color:#fff;border-radius:6px;padding:1px 6px}
    .note{color:#93a3b8;font-size:12.5px;margin:6px 4px}
    .chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}
    .chips button{padding:0 14px;border-radius:12px;background:#1b2638;font-size:15px;border:2px solid transparent}
    .chips [aria-pressed=true]{border-color:#7dd3fc}
    .chips.five{flex-wrap:nowrap;gap:6px}.chips.five button{flex:1 1 auto;min-width:0;padding:0 3px;font-size:14px}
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
    .sample[data-screen=chat] [data-screen=chat],.sample[data-screen=list] [data-screen=list],.sample[data-screen=calls] [data-screen=calls]{display:flex}
    .sample svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;display:block;flex:none}
    .bar{display:flex;align-items:center;gap:12px;padding:8px 14px;background:var(--bar);flex:none}
    .bar .who{flex:1;min-width:0}.bar b{font-size:16px;font-weight:600;display:block}.bar small{font-size:12.5px;opacity:.7}
    .who b,.who small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.who small{display:block}
    .ic{color:var(--icon)}
    .face{width:38px;height:38px;border-radius:50%;background:#64748b;color:#fff;display:grid;place-items:center;font-weight:600;flex:none}
    .sample [data-screen=chat]{position:relative;isolation:isolate;background:linear-gradient(var(--shade),var(--shade)),var(--wall) center top/cover no-repeat,var(--chat)}
    .own{background-position:center !important;background-size:25px !important;background-repeat:no-repeat !important}.own>*,svg.own *{visibility:hidden}
    .talk{flex:1;min-height:0;position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:flex-end;gap:5px;padding:8px 14px;overflow:hidden}
    .talk::before{content:"";position:absolute;inset:0;opacity:var(--pattern);
      background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' fill='none' stroke='white' stroke-width='1.5'%3E%3Ccircle cx='14' cy='16' r='6'/%3E%3Cpath d='M40 10l8 8m0-8l-8 8M10 46h12M44 40l7 12H37z'/%3E%3C/svg%3E")}
    .msg{position:relative;max-width:82%;padding:7px 10px;border-radius:var(--r);font-size:calc(14.2px*var(--k))}
    .msg.in{align-self:flex-start;background:var(--in);color:var(--in-t)}
    .msg.out{align-self:flex-end;background:var(--out);color:var(--out-t)}
    .msg.tail::before{content:"";position:absolute;top:0;width:9px;height:12px;background:inherit}
    .msg.in.tail{border-top-left-radius:0}.msg.in.tail::before{left:-8px;clip-path:polygon(0 0,100% 0,100% 100%)}
    .msg.out.tail{border-top-right-radius:0}.msg.out.tail::before{right:-8px;clip-path:polygon(0 0,100% 0,0 100%)}
    .msg time{font-size:11px;opacity:.7;margin-left:9px;float:right;margin-top:5px}
    .reply{display:none;min-width:150px}.sample[data-quote] .reply{display:block}.sample[data-quote] :is(.voice,.early){display:none}
    .cite{border-left:4px solid var(--quote);background:rgba(0,0,0,.2);border-radius:7px;padding:4px 9px;margin:-2px -5px 4px;font-size:13px}.cite b{display:block;color:var(--quote);font-weight:500}.cite span{opacity:.7}
    .frames{display:flex;gap:8px;overflow-x:auto;margin:4px 0 12px;padding-bottom:4px}
    .frames button{flex:none;width:94px;height:120px;border-radius:14px;background:#0d1520;border:2px solid transparent;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;font-size:13.5px}
    .frames [aria-pressed=true]{border-color:#7dd3fc}.frames i{font-style:normal;width:58px;height:30px;margin-top:36px;border-radius:9px;background:var(--b);color:var(--bt);display:grid;place-items:center;font-size:14px}.frames span{margin-bottom:6px}
    .people .row{min-height:52px}.people input{width:100%;box-sizing:border-box;margin:4px 0 8px}
    .voice{display:flex;align-items:center;gap:9px}
    .voice i{height:4px;width:96px;border-radius:2px;background:linear-gradient(90deg,var(--accent) 45%,rgba(140,150,160,.55) 45%)}
    .write{display:flex;align-items:center;gap:8px;padding:7px 12px 9px;flex:none;position:relative}
    .field{flex:1;display:flex;align-items:center;gap:10px;background:var(--surface);border-radius:24px;height:44px;padding:0 14px}
    .field span{opacity:.65;flex:1}
    .round{width:44px;height:44px;border-radius:50%;background:var(--send);color:var(--send-t);display:grid;place-items:center;flex:none}
    .find{margin:6px 14px 4px;flex:none}.find .field{height:40px}
    .rows{flex:1;min-height:0;overflow:hidden;position:relative}
    .line{display:flex;align-items:center;gap:12px;padding:8px 14px}.line .who{flex:1;min-width:0}
    .line b{display:block;font-size:15.5px;font-weight:500}.line small{font-size:13px;opacity:.65}
    .count{background:var(--accent);color:var(--accent-t);border-radius:10px;min-width:20px;height:20px;font-size:12px;font-weight:700;display:grid;place-items:center;padding:0 6px}
    .round.new{background:var(--fab);color:var(--fab-t)}
    .round.topnew{width:34px;height:34px;background:var(--top);color:var(--top-t)}.topnew svg{width:18px;height:18px}.round.topnew.plain{background-color:transparent;color:var(--plain)}.topnew.plain svg{width:22px;height:22px}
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
    "#facc15", "#84cc16", "#000000", "#141414", "#1f2c34", "#17457a", "#5b2a92", "#7f1d3a",
    "#dba686", "#a16b4c", "#5c3d2e", "#3b2a22", "#363533", "#8596a0", "#e9edef", "#ef4444"];
  const TABS = [["themes", "Motywy"], ["colors", "Kolory"], ["wall", "Tapeta"], ["bubbles", "Dymki"], ["icons", "Ikony"], ["text", "Tekst"]];
  let host = null, shadow = null, sample = null, sheet = null, tab = "themes", openColor = "", openIcon = "", busy = false, low = false, screen = "chat";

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

  /** Zmiany dotyczą wszystkich rozmów albo tylko otwartej; wtedy rusza się tylko tło i dymki. */
  let scope = "all", chatNow = "", chatName = "", incoming = null;
  const base = () => scope === "chat" ? lookOf(chatNow) : state.theme;
  const dirty = () => !same(draft, base());
  function setScope(next) {
    if (next === scope) return;
    if (dirty()) { toast("Najpierw zapisz albo anuluj zmiany"); return; }
    scope = next;
    if (scope === "chat" && !["themes", "wall", "bubbles"].includes(tab)) tab = "wall";
    openColor = openIcon = "";
    draft = { ...base() };
    apply(draft);
    if (scope === "chat") setScreen("chat");
    updateSample([]);
    render();
  }
  function setDraft(next) {
    const before = draft;
    draft = normalize(scope === "chat" ? { ...state.theme, ...pick(normalize(next), CHAT_KEYS) } : next);
    apply(draft);
    updateSample(Object.keys(DEFAULTS).filter(k => before[k] !== draft[k]));
  }
  const preview = change => setDraft({ ...draft, ...change });
  function close(commit) {
    if (!host) return;
    if (commit) {
      if (scope === "chat") {
        // Zapamiętujemy tylko różnice, więc reszta dalej idzie za wspólnym motywem.
        const own = pick(draft, CHAT_KEYS.filter(k => draft[k] !== state.theme[k]));
        if (Object.keys(own).length) state.chats[chatNow] = own; else delete state.chats[chatNow];
        activeKey = chatNow;
      } else state.theme = { ...draft };
      const done = scope === "chat" ? "Zapisano wygląd tej rozmowy" : state.bak ? "Zapisano wygląd" : "Zapisano wygląd. Kopię zrobisz w zakładce Motywy";
      toast(store() ? done : "Nie udało się zapisać wyglądu");
    } else if (dirty()) toast("Cofnięto niezapisane zmiany");
    scope = "all";
    incoming = person = null;
    adding = false;
    query = "";
    const page = host;
    host = null; follow(); host = page; // osoba mogła dostać ramkę w tym edytorze
    draft = { ...current() };
    apply(draft);
    window.__wakLive?.preview(null, null);
    sample.querySelectorAll(".msg").forEach(wipeFrame);
    host.remove();
    host = shadow = sample = sheet = null;
    unlockTimer = setTimeout(unlockInputs, 700); // dopiero po spóźnionym powrocie WhatsAppa do pola
    openColor = openIcon = "";
    low = false;
    screen = "chat";
    dropUnused();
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
    scope = "all";
    chatNow = chatOnScreen() ? activeChat() : "";
    chatName = chatNow ? cleanName(document.querySelector("#main header span[title]")?.getAttribute("title") || chatList()?.getActive?.()?.formattedTitle) || "ta rozmowa" : "";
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
    shadow.append(make("style", {}, UI_CSS), make("style", {}, Object.keys(FRAMES).flatMap(k => frameCss(k, `.frames .in-${k},.frames .out-${k}`)).join("\n")), make("style", { id: "frame-css" }), sample, sheet);
    updateSample([]);
    render();
    return true;
  }

  // ------------------------------------------------------ przykładowa rozmowa
  const GLYPHS = {
    back: "M19 12H5m6-6-6 6 6 6", video: "M3 7h11v10H3zM14 11l6-4v10l-6-4", phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z",
    more: "M12 5.5v.1M12 12v.1M12 18.5v.1", mic: "M12 4a2.5 2.5 0 0 0-2.5 2.5v5a2.5 2.5 0 0 0 5 0v-5A2.5 2.5 0 0 0 12 4zM6 11.5a6 6 0 0 0 12 0M12 17.5V21",
    play: "M8 5l11 7-11 7z", find: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm4.5 10.5L20 20", chat: "M4 5h16v11H9l-5 4z", user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5 20a7 7 0 0 1 14 0",
    sticker: "M5 4h14v9l-6 7H5zM19 13h-6v7M9 9h.01M14 9h.01", quick: "M4 5.500h16v10.500h-9l-4 3.500v-3.500H4zM13 7.500l-3 3.700h4l-3 3.300", note: "M6 3.5h12v12l-5 5H6zM13 20.5v-5h5M9 8h6M9 11.5h4", plus: "M12 5v14M5 12h14", newchat: "M4 5h16v12H8l-4 3zM12 8v6M9 11h6", ghost: "M5 20V11a7 7 0 0 1 14 0v9l-3-2-2 2-2-2-2 2-2-2zM9.5 10.5v.1M14.5 10.5v.1",
    clock: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2", penguin: "M12 3c-3 0-4.5 2.2-4.5 5 0 2-2.5 4-2.5 7.5C5 19 8 21 12 21s7-2 7-5.5c0-3.5-2.5-5.5-2.5-7.5 0-2.8-1.5-5-4.5-5zM10.3 7.5v.1M13.7 7.5v.1M10.8 10h2.4L12 11.8z",
    dial: "M6 5v.1M12 5v.1M18 5v.1M6 10v.1M12 10v.1M18 10v.1M6 15v.1M12 15v.1M18 15v.1M12 20v.1",
    trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13", console: "M5 7l5 5-5 5M12 17h7", smile: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM8.5 14.5a4.2 4.2 0 0 0 7 0M9 9.5v.1M15 9.5v.1", send: "M4 12l16-7-6 15-3-6.5zM11 13.5l4-4"
  };
  const GLYPH_OF = { back: "back", video: "video", call: "phone", more: "more", note: "note", tpl: "quick", stk: "sticker", attach: "plus", emoji: "smile", mic: "mic", send: "send", newchat: "plus", chats: "chat", calls: "phone", me: "user", listmore: "more", listnew: "newchat", callnew: "phone", ghost: "ghost", trash: "trash", console: "console", hub: "penguin", clock: "clock", dback: "back", dial: "dial", ngroup: "user", ncontact: "user", nplace: "user" };
  /** Ikona w podglądzie, którą można podmienić. */
  function iconPart(slot) {
    const svg = glyph(GLYPH_OF[slot], "ic", "i_" + slot + " icon");
    svg.setAttribute("data-i", slot);
    return svg;
  }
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
    const say = (cls, text, time) => box("msg " + cls, `${cls.split(" ")[0]} ${cls.split(" ")[0]}Frame radius font scale`, text, make("time", {}, time));
    const face = letter => make("span", { class: "face" }, letter);
    const line = (name, text, count) => box("line", "", face(name[0]), box("who", "font", make("b", {}, name), make("small", {}, text)), count ? make("span", { class: "count", "data-k": "accent" }, count) : null);
    const nav = (slot, text, on) => box(on ? "on" : "", "", make("span", { "data-i": slot, "data-k": "i_" + slot + (on ? " accent" : "") }, glyph(GLYPH_OF[slot])), text);
    return make("div", { class: "sample", role: "group", "aria-label": "Podgląd motywu na przykładowej rozmowie", onclick: e => {
      const keys = e.target.closest("[data-k]")?.getAttribute("data-k");
      if (!keys) return;
      // W zakładce Kolory dotknięcie przycisku otwiera jego kolor, a nie ikonkę.
      const list = keys.split(" ");
      goTo((tab === "colors" && list.find(k => COLORS[k])) || list[0]);
    } },
      make("div", { "data-screen": "chat" },
        box("bar", "bar", iconPart("back"), face("P"), box("who", "bar font", make("b", { class: "title" }, "Przykładowy czat"), make("small", {}, "Tylko podgląd, nic nie wysyła")),
          iconPart("note"), iconPart("video"), iconPart("call"), iconPart("more")),
        box("talk", "chat pattern wall dim live livePower", say("in tail early", "Hej, jak wygląda nowy motyw?", "19:52"), say("out tail early", "Zobacz sam 🙂", "19:53"),
          box("msg in voice", "in inFrame radius", glyph("play"), make("i", { "data-k": "accent" }), "0:14"),
          box("msg in reply tail", "in inFrame radius font scale", make("div", { class: "cite", "data-k": "quote" }, make("b", {}, "Ty"), make("span", {}, "Zobacz sam 🙂")), "Ładny!", make("time", {}, "19:53")), say("out", "Tak będą wyglądać Twoje wiadomości, także te dłuższe.", "19:54")),
        box("write", "chat", box("field", "surface", iconPart("attach"), iconPart("emoji"), make("span", {}, "Wpisz wiadomość"), iconPart("tpl")),
          make("div", { class: "round", "data-i": "mic", "data-k": "i_mic i_send send accent" }, glyph("mic")))),
      make("div", { "data-screen": "list" },
        box("bar", "bar", box("who", "bar font", make("b", {}, "Czaty")), hubReady() ? iconPart("hub") : null, iconPart("listmore"), make("div", { class: "round topnew", "data-i": "listnew", "data-k": "i_listnew top accent" }, glyph("newchat"))),
        box("find", "", box("field", "surface", glyph("find", "ic", "icon"), make("span", {}, "Wyszukaj"))),
        box("rows", "app", line("Ania", "Do zobaczenia jutro!", "2"), line("Bartek", "Wysłał zdjęcie"), line("Rodzina", "Mama: obiad o 14"), line("Celina", "Dzięki"), make("div", { class: "round new", "data-i": "newchat", "data-k": "i_newchat fab accent" }, glyph("plus"))),
        box("nav", "bar", nav("chats", "Czaty", true), nav("calls", "Połączenia"), nav("me", "Ty"))),
      make("div", { "data-screen": "calls" },
        box("bar", "bar", box("who", "bar font", make("b", {}, "Połączenia")), iconPart("more"), make("div", { class: "round topnew", "data-i": "callnew", "data-k": "i_callnew top accent" }, glyph("phone"))),
        box("rows", "app", ...["Ania", "Bartek", "Celina"].map(name => box("line", "", face(name[0]), box("who", "font", make("b", {}, name)), iconPart("video"), iconPart("call")))),
        box("nav", "bar", nav("chats", "Czaty"), nav("calls", "Połączenia", true), nav("me", "Ty"))),
      make("div", { class: "tip", role: "status" }));
  }
  const NAMES = { ...Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, v.label])), pattern: "Wzorek w tle", radius: "Zaokrąglenie dymków", outFrame: "Ramka Twoich wiadomości", inFrame: "Ramka rozmówcy", font: "Czcionka", scale: "Rozmiar tekstu", lock: "Motyw WhatsAppa", wall: "Tapeta", dim: "Przyciemnienie tapety",
    live: "Animacja w tle", livePower: "Moc animacji", liveVoice: "Reakcja na głosówki", liveTilt: "Ruch tapety", liveMove: "Siła ruchu tapety", liveSave: "Oszczędzanie baterii",
    ...Object.fromEntries(Object.entries(ICONS).map(([k, v]) => ["i_" + k, v.label])) };
  const partsOf = key => Array.from(sample.querySelectorAll(`:scope > [data-screen="${screen}"] [data-k~="${key}"]`));
  let tipTimer = 0;
  /** Pokazuje, której części ekranu dotyczy ustawienie, i w razie potrzeby zmienia ekran. */
  function point(keys) {
    if (!sample || screen === "page") return;
    const list = [].concat(keys);
    sample.querySelectorAll(".hit").forEach(el => el.classList.remove("hit"));
    if (!list.length || list.every(k => /Frame$/.test(k))) { sample.querySelector(".tip").classList.remove("show"); return; } // ramkę widać od razu, obwódka i napis by ją zasłoniły
    const whole = list.length > 3;
    const other = !whole && !partsOf(list[0]).length && ["chat", "list", "calls"].find(s => sample.querySelector(`:scope > [data-screen="${s}"] [data-k~="${list[0]}"]`));
    if (other) setScreen(other);
    if (!whole) list.flatMap(partsOf).filter((el, _, all) => !all.some(o => o !== el && o.contains(el))).forEach(el => el.classList.add("hit"));
    const tip = sample.querySelector(".tip");
    tip.textContent = whole ? "Cały motyw" : "Zmieniasz: " + list.map(k => NAMES[k]).join(", ");
    tip.classList.add("show");
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => { sample?.querySelectorAll(".hit").forEach(el => el.classList.remove("hit")); tip.classList.remove("show"); }, 1400);
  }
  function updateSample(changed) {
    if (!sample) return;
    const real = effective(draft), v = k => real[k] || seen[k] || (COLORS[k].from && draft[COLORS[k].from]) || (k === "bar" ? draft.app : "") || COLORS[k].base, wall = images.get(draft.wall);
    const soft = draft.accent ? mix(draft.accent, v("app"), 0.26) : "#103529";
    const vars = { app: v("app"), bar: v("bar"), chat: v("chat"), surface: v("surface"), icon: v("icon"), accent: v("accent"), "accent-t": textOn(v("accent")), plain: draft.top || draft.icon || "#f1f5f7",
      ...Object.fromEntries(["send", "fab", "top"].flatMap(k => [[k, v(k)], [k + "-t", textOn(v(k))]])),
      soft, "soft-t": draft.accent ? mix(draft.accent, "#ffffff", 0.35) : "#d9fdd3", in: v("in"), "in-t": textOn(v("in")), quote: v("quote"), out: v("out"), "out-t": textOn(v("out")),
      r: (draft.radius ?? 8) + "px", k: draft.scale / 100, pattern: draft.pattern && !wall ? 0.07 : 0,
      wall: wall ? `url("${wall.url}")` : "none", shade: `rgba(0,0,0,${wall ? draft.dim / 100 : 0})`, font: FONTS[draft.font][1] || "Roboto, system-ui, sans-serif" };
    for (const [name, value] of Object.entries(vars)) sample.style.setProperty("--" + name, value);
    for (const el of sample.querySelectorAll("[data-i]")) {
      if (el.matches(".round[data-i=mic],.round[data-i=send]")) { // mikrofon i Wyślij to na telefonie jeden przycisk
        el.dataset.i = openIcon === "send" ? "send" : "mic";
        el.replaceChildren(glyph(el.dataset.i));
      }
      if (el.matches('.topnew[data-i="listnew"]')) el.classList.toggle("plain", !!document.querySelector('[data-wak-th-i="listnew"][data-wak-th-plain]'));
      const url = iconUrl(draft["i_" + el.dataset.i]);
      el.classList.toggle("own", !!url);
      el.style.backgroundImage = url ? `url("${url}")` : "";
    }
    // Te same style wpisane drugi raz wczytywałyby rysunki od nowa i ramki by mignęły.
    const write = (id, css) => { const el = shadow.getElementById(id); if (el.textContent !== css) el.textContent = css; };
    write("frame-css", ["in", "out"].flatMap(side => {
      const id = sampleFrame(side);
      return id ? [...frameCss(id, `.msg.${side}`, n => `.msg.${side}[data-wak-th-flame="${n}"]`), `.msg.${side}{margin:${FRAMES[id].gap[0] - 3}px 0 ${FRAMES[id].gap[1] - 3}px}`, `.msg.${side}.tail::before{display:none}.msg.${side}.hit{outline:none}`] : [];
    }).join("\n"));
    sample.toggleAttribute("data-quote", tab === "bubbles");
    paintSample();
    sample.querySelector(".title").textContent = scope === "chat" ? chatName : "Przykładowy czat";
    peekLive();
    point(changed);
  }
  /** Animacja w podglądzie, tylko gdy widać w nim rozmowę. */
  const peekLive = () => {
    const cfg = sample && screen === "chat" ? liveConfig(draft) : null;
    window.__wakLive?.preview(cfg ? sample.querySelector(':scope > [data-screen="chat"]') : null, cfg); // cały ekran rozmowy, także za polem pisania
  };
  function setScreen(next) {
    screen = next;
    peekLive();
    sample.dataset.screen = next;
    sheet.querySelectorAll("[data-show]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.show === next)));
  }
  /** Dotknięcie elementu w podglądzie otwiera jego ustawienie. */
  function goTo(key) {
    if (scope === "chat" && !["chat", "in", "out", "wall", "dim", "pattern", "radius", "live", "livePower", "outFrame", "inFrame"].includes(key)) { toast("To ustawienie jest wspólne dla wszystkich rozmów"); return; }
    low = false;
    tab = scope === "chat" && key === "chat" ? "wall" : key.startsWith("i_") ? "icons" : ["in", "out", "quote", "radius", "outFrame", "inFrame"].includes(key) ? "bubbles" : ["font", "scale"].includes(key) ? "text" : "colors";
    openColor = COLORS[key] ? key : "";
    openIcon = key.startsWith("i_") ? key.slice(2) : "";
    updateSample([]);
    point(key);
    render();
    sheet.querySelector(`[data-color="${key}"],[data-slot="${openIcon}"]`)?.scrollIntoView({ block: "start" });
  }

  function miniature(theme) {
    const t = effective(normalize(theme)), v = k => t[k] || seen[k] || COLORS[k].base;
    return make("span", { class: "mini", style: `background:${v("chat")}`, "aria-hidden": "true" },
      make("i", { style: `left:8px;top:8px;width:46%;background:${v("in")}` }),
      make("i", { style: `right:8px;top:26px;width:42%;background:${v("out")}` }),
      make("i", { style: `right:8px;top:8px;width:12px;background:${v("accent")}` }));
  }
  function themeCard(name, theme, whole) {
    // Gotowy motyw zmienia kolory; własna tapeta i ikonki zostają. "Jak w WhatsAppie" cofa wszystko.
    const full = normalize(!whole && themed(normalize(theme)) ? { ...theme, ...extras(draft) } : theme);
    const chosen = scope === "chat" ? CHAT_KEYS.every(k => full[k] === draft[k]) : themed(full) ? same(full, draft) : !themed(draft);
    return make("button", { type: "button", class: "card", "aria-pressed": String(chosen),
      onclick: () => { setDraft(full); render(); } }, miniature(theme), name);
  }
  const toggle = (act, title, text, on, change) => make("button", { type: "button", class: "row", role: "switch", "aria-checked": String(on), "data-act": act,
    onclick: () => { change(); render(); } }, make("span", { class: "t" }, make("b", {}, title), make("small", {}, text)), make("span", { class: "tog" }));
  const day = at => new Date(at).toLocaleString("pl-PL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const count = (n, one, few, many) => `${n} ${n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many}`;
  function backupView() {
    if (incoming) return [make("div", { class: "pick", "data-act": "incoming" },
      make("p", { class: "note" }, `Kopia${incoming.at ? " z " + day(incoming.at) : ""}: ${count(incoming.saved.length, "mój motyw", "moje motywy", "moich motywów")}, ${count(incoming.pics.size, "obraz", "obrazy", "obrazów")}, ` +
        `${count(Object.keys(incoming.chats).length, "rozmowa", "rozmowy", "rozmów")} z własnym wyglądem. Zastąpi obecny wygląd.`),
      make("div", { class: "pair" }, make("button", { type: "button", class: "ghost", onclick: () => { incoming = null; render(); } }, "Nie teraz"),
        make("button", { type: "button", class: "ghost", style: "background:#7dd3fc;color:#08202e;font-weight:600", "data-act": "restore", onclick: async () => {
          const copy = incoming;
          incoming = null;
          try {
            if (!await useBackup(copy)) throw new Error("zapis");
            toast("Wczytano kopię wyglądu");
          } catch (_) { toast("Nie udało się wczytać całej kopii"); }
          if (!host) { apply(current()); return; }
          draft = { ...state.theme };
          apply(draft);
          updateSample([]);
          render();
        } }, "Wczytaj")))];
    const status = !state.bak ? "Nie masz jeszcze kopii." : state.bak.sig === signature() ? `Kopia z ${day(state.bak.at)} jest aktualna.` : `Od kopii z ${day(state.bak.at)} coś się zmieniło.`;
    return [
      make("p", { class: "note" }, status),
      make("div", { class: "pair" }, make("button", { type: "button", class: "ghost", "data-act": "backup", onclick: () => { if (dirty()) toast("Najpierw kliknij Zapisz, potem zrób kopię"); else saveBackup(); } }, "Zapisz kopię"),
        make("button", { type: "button", class: "ghost", "data-act": "restore-file", onclick: () => pickFile("", async file => {
          if (file.size > 120e6) throw new Error("plik");
          incoming = readBackup(await file.text());
        }, "To nie jest plik kopii wyglądu WAka") }, "Wczytaj kopię")),
      make("p", { class: "note" }, "Plik trafia do Pobrane/WAk. Aktualizacje nic nie kasują, ale po odinstalowaniu WAka tylko z niego odzyskasz wygląd.")
    ];
  }
  function chatsView() {
    const ids = Object.keys(state.chats);
    if (!ids.length) return [];
    const names = chatNames();
    return [make("h3", {}, "Rozmowy z własnym wyglądem"), ...ids.map(id => make("div", { class: "row" }, make("span", { class: "t" }, make("b", {}, names.get(id) || "Rozmowa")),
      make("button", { type: "button", class: "del", "aria-label": "Usuń wygląd rozmowy", onclick: () => { delete state.chats[id]; store(); dropUnused(); render(); } }, "✕")))];
  }
  const pickImage = (icon, done) => pickFile("image/*", async file => {
    const id = await importImage(file, icon);
    if (host) done(id); else dropUnused();
  }, "Nie udało się wczytać tego obrazu. Wybierz zdjęcie JPG lub PNG");
  const pickFilm = done => pickFile("video/*", async file => {
    toast("Wczytuję film…");
    const id = await importFilm(file);
    if (host) done(id); else dropUnused();
  }, "Nie udało się wczytać tego filmu");
  /** Systemowe okno wyboru; wybrany plik nie opuszcza telefonu. */
  function pickFile(accept, use, problem) {
    if (busy) return;
    const input = make("input", { type: "file", accept, style: "position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0" });
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file || !host) return;
      busy = true;
      try {
        await use(file);
        render();
      } catch (e) { toast(e?.say || problem); } finally { busy = false; }
    });
    input.addEventListener("cancel", () => input.remove());
    shadow.append(input);
    input.click();
  }
  function iconRow(slot) {
    const info = ICONS[slot], key = "i_" + slot, value = draft[key], same = !value && info.like && draft["i_" + info.like], url = iconUrl(value || same), open = openIcon === slot;
    const thumb = make("span", { class: "thumb", style: url ? `background-image:url("${url}")` : "" }, url ? null : glyph(GLYPH_OF[slot]));
    const row = make("button", { type: "button", class: "row", "aria-expanded": String(open), "data-slot": slot,
      onclick: () => { openIcon = open ? "" : slot; updateSample([]); if (openIcon) point(key); render(); } },
      make("span", { class: "t" }, make("b", {}, info.label), make("small", {}, value ? "Własna ikonka" : same ? "Jak „" + ICONS[info.like].label + "”" : "Bez zmian")), thumb);
    if (!open) return [row];
    const set = v => { preview({ [key]: v }); render(); };
    const other = make("input", { type: "text", placeholder: "Inna emoji", maxLength: 40, "aria-label": "Inna emoji", autocomplete: "off",
      onchange: e => { const sign = firstSign(e.target.value); if (sign) set("e:" + sign); } });
    return [row, make("div", { class: "pick" },
      make("div", { class: "emo" }, ...info.emoji.map(e => make("button", { type: "button", "aria-label": "Ikonka " + e, "aria-pressed": String(value === "e:" + firstSign(e)), onclick: () => set("e:" + e) }, e))),
      make("label", {}, other, make("button", { type: "button", class: "ghost", onclick: () => { const sign = firstSign(other.value); if (sign) set("e:" + sign); else toast("Wpisz jedną emoji"); } }, "Ustaw")),
      make("div", { class: "pair" }, make("button", { type: "button", class: "ghost", "data-act": "icon-file", onclick: () => pickImage(true, id => preview({ [key]: "p:" + id })) }, "Obrazek z galerii"),
        make("button", { type: "button", class: "ghost", onclick: () => set(null) }, "Bez zmian")))];
  }
  const reportButton = () => make("button", { type: "button", class: "ghost", style: "width:100%", "data-act": "report", onclick: copyReport }, "Kopiuj raport z całego WAka");
  /** Na dole każdej zakładki, żeby nie trzeba było go szukać. */
  const reportView = () => [make("h3", {}, "Coś nie działa?"), make("p", { class: "note" }, "Raport mówi, co widzi WAk: telefon, dodatki, panel naklejek, połączenia, błędy i wygląd. Nie ma w nim treści rozmów, nazw ani numerów."), reportButton()];
  function slider(text, value, min, max, step, unit, onInput) {
    const out = make("output", {}, value + unit);
    return make("label", {}, make("span", {}, text), make("input", { type: "range", min, max, step, value, "aria-label": text,
      oninput: e => { out.textContent = e.target.value + unit; onInput(Number(e.target.value)); } }), out);
  }

  function colorRow(key) {
    const info = COLORS[key], value = draft[key], dot = make("span", { class: value ? "dot" : "dot none", style: value ? `background:${value}` : "" });
    const row = make("button", { type: "button", class: "row", "aria-expanded": String(openColor === key), "data-color": key,
      onclick: () => { openColor = openColor === key ? "" : key; if (openColor) point(key); render(); } },
      make("span", { class: "t" }, make("b", {}, info.label), make("small", {}, value ? info.hint : info.hint + (info.from ? " · jak kolor główny" : " · bez zmian"))), dot);
    if (openColor !== key) return [row];
    const hsl = toHsl(value || (info.from && draft[info.from]) || info.base);
    const hexField = make("input", { type: "text", value: value || "", placeholder: "#rrggbb", maxLength: 7, "aria-label": "Kod koloru",
      autocapitalize: "off", autocomplete: "off", spellcheck: false,
      onchange: e => { const v = e.target.value.trim().toLowerCase(); if (HEX.test(v)) { preview({ [key]: v }); render(); } else toast("Wpisz kolor w formacie #rrggbb"); } });
    const refresh = () => {
      const now = draft[key];
      dot.className = now ? "dot" : "dot none";
      dot.style.background = now || "";
      hexField.value = now || "";
    };
    const bars = [];
    const slide = (i, v) => {
      hsl[i] = v;
      // Na czerni i szarości sam odcień nic by nie zmienił, więc od razu dodajemy koloru.
      if (i === 0 && hsl[1] < 8) hsl[1] = 60;
      if (i < 2 && hsl[2] < 8) hsl[2] = info.max ? 18 : 50;
      if (i < 2 && hsl[2] > 96) hsl[2] = 75;
      bars.forEach((bar, j) => { if (j === i) return; bar.querySelector("input").value = hsl[j]; bar.querySelector("output").textContent = hsl[j] + (j ? "%" : "°"); });
      preview({ [key]: fromHsl(...hsl) });
      refresh();
    };
    bars.push(slider("Odcień", hsl[0], 0, 359, 1, "°", v => slide(0, v)), slider("Nasycenie", hsl[1], 0, 100, 1, "%", v => slide(1, v)),
      slider("Jasność", hsl[2], 0, info.max ? 50 : 100, 1, "%", v => slide(2, v)));
    const pick = make("div", { class: "pick" },
      make("div", { class: "sw" }, ...SWATCHES.map(c => make("button", { type: "button", style: `background:${c}`, "aria-label": "Kolor " + c,
        "aria-pressed": String(c === value), onclick: () => { preview({ [key]: c }); render(); } }))),
      ...bars,
      make("label", {}, make("span", {}, "Kod"), hexField,
        make("button", { type: "button", class: "ghost", onclick: () => { preview({ [key]: null }); render(); } }, info.from ? "Jak główny" : "Bez zmian")),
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
      if (scope === "chat") return [
        make("div", { class: "grid" }, ...PRESETS.slice(1).map(([n, t]) => themeCard(n, t)), ...state.saved.map(it => themeCard(it.name, it.theme, true))),
        make("p", { class: "note" }, "W tej rozmowie zmieniają się dymki i tło. Paski, ikony i czcionka są wspólne."),
        make("button", { type: "button", class: "ghost", style: "width:100%", "data-act": "same", onclick: () => { setDraft(state.theme); render(); } }, "Taki sam wygląd jak wszędzie")
      ];
      return [
        make("div", { class: "grid" }, ...PRESETS.map(([n, t]) => themeCard(n, t))),
        toggle("lock", "Blokuj motyw WhatsAppa", !draft.lock ? "Wyłączone: motyw z WhatsAppa może się mieszać" : themed(draft) ? "Kolory i tapeta z WhatsAppa są pomijane" : "Zadziała, gdy wybierzesz motyw WAka",
          draft.lock, () => preview({ lock: !draft.lock })),
        make("h3", {}, "Kopia wyglądu"),
        ...backupView(),
        make("h3", {}, "Moje motywy"),
        ...state.saved.map(it => make("div", { class: "row" },
          make("button", { type: "button", class: "t", style: "text-align:left", onclick: () => { setDraft(it.theme); render(); } },
            make("b", {}, it.name), make("small", {}, same(it.theme, draft) ? "Wybrany" : "Dotknij, aby zobaczyć")),
          make("button", { type: "button", class: "del", "aria-label": "Usuń motyw " + it.name,
            onclick: () => { state.saved = state.saved.filter(x => x !== it); store(); dropUnused(); render(); } }, "✕"))),
        make("label", {}, name, make("button", { type: "button", class: "ghost", onclick: save }, "Dodaj")),
        make("button", { type: "button", class: "ghost", style: "width:100%;margin-top:10px", "data-act": "reset",
          onclick: () => { setDraft(null); render(); } }, "Przywróć domyślny wygląd"),
        ...chatsView()
      ];
    },
    colors: () => ["accent", "send", "fab", "top", "circle", "app", "bar", "surface", "chat", "icon"].flatMap(colorRow),
    wall: () => [
      make("div", { class: "pair" }, make("button", { type: "button", class: "wide", "data-act": "wall-file", onclick: () => pickImage(false, id => preview({ wall: id })) }, "Zdjęcie z galerii"),
        window.__wakLive?.films ? make("button", { type: "button", class: "wide", "data-act": "wall-film", onclick: () => pickFilm(id => preview({ wall: id })) }, "Film z galerii") : null),
      ...(draft.wall ? [
        filmOf(draft) ? make("p", { class: "note", "data-film": "" }, "Film gra bez dźwięku, w kółko i tylko w otwartej rozmowie. Krótki zużywa mniej baterii. W kopii wyglądu zapisze się z niego samo zdjęcie.") : null,
        images.has(draft.wall) ? null : make("p", { class: "note" }, "Nie ma już tego zdjęcia w pamięci. Wybierz je jeszcze raz."),
        slider("Ciemniej", draft.dim, 0, 80, 5, "%", v => preview({ dim: v })),
        make("button", { type: "button", class: "ghost", style: "width:100%;margin:4px 0 8px", "data-act": "wall-off", onclick: () => { preview({ wall: null }); render(); } }, "Usuń tapetę"),
        images.has(draft.wall) ? make("button", { type: "button", class: "ghost", style: "width:100%;margin:0 0 8px", "data-act": "wall-save", onclick: () => saveWall(draft.wall) }, "Zapisz tapetę w telefonie") : null
      ].filter(Boolean) : []),
      ...oldWallsView(),
      make("p", { class: "note" }, (scope === "chat" ? "Tapeta będzie tylko w tej rozmowie" : "Tapeta jest w tle każdej rozmowy") + " i zostaje w tym telefonie. Rozmówca go nie widzi."),
      ...(scope === "chat" ? colorRow("chat") : chatNow ? [] : [make("p", { class: "note" }, "Chcesz inne tło w jednej rozmowie? Wejdź w nią i otwórz edytor stamtąd.")]),
      ...liveView(),
      draft.wall ? null : toggle("pattern", "Wzorek w tle rozmowy", draft.pattern ? "Włączony" : "Wyłączony", draft.pattern, () => preview({ pattern: !draft.pattern }))
    ].filter(Boolean),
    icons: () => [make("p", { class: "note" }, "Dotknij przycisku, który chcesz zmienić. Kolor zwykłych ikon ustawisz w zakładce Kolory."),
      ...Object.keys(ICONS).filter(k => !ICONS[k].app || hubReady()).flatMap(iconRow),
      hubReady() ? null : make("p", { class: "note" }, "Pingwina zmienisz po zainstalowaniu WAk 1.1.18.")].filter(Boolean),
    bubbles: () => scope === "chat" ? [...["out", "in"].flatMap(colorRow), ...framesView()] : ["out", "in", "quote"].flatMap(colorRow).concat(framesView(),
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

  /** Osoba, której ramkę właśnie ustawiasz: { id, name }. Podgląd pokazuje wtedy jej ramkę. */
  let person = null, adding = false, query = "";
  const ownFrame = id => state.chats[id] && Object.hasOwn(state.chats[id], "inFrame");
  function sampleFrame(side) {
    if (side === "in" && person && scope === "all" && tab === "bubbles") return ownFrame(person.id) ? state.chats[person.id].inFrame : frameOf(draft, "in", person.id);
    return frameOf(draft, side, chatNow || "wzór");
  }
  /** Ramki podglądu i miniatur. Rysunek potrzebuje wymiarów, więc render() woła to jeszcze raz, gdy wszystko jest już na ekranie. */
  function paintSample() {
    const real = effective(draft);
    sample.querySelectorAll(".msg").forEach((el, i) => {
      const side = el.classList.contains("in") ? "in" : "out", id = sampleFrame(side);
      paintFrame(el, id && { id, side, color: real[side] || seen[side] || COLORS[side].base, accent: draft.accent, first: el.classList.contains("tail") }, 41 + i * 97);
    });
    paintThumbs();
    burn();
  }
  function frameRow(side, list, chosen, pick, label) {
    const real = effective(draft), color = real[side] || seen[side] || COLORS[side].base;
    const row = make("div", { class: "frames", role: "group", "aria-label": label, style: `--b:${color};--bt:${textOn(color)}` }, ...list.map(([id, name]) =>
      make("button", { type: "button", "data-frame": `${side}-${id || "none"}`, "aria-pressed": String(chosen() === id), onclick: () => {
        pick(id);
        // Bez rysowania zakładki od nowa: lista zostaje na miejscu i nic nie miga.
        row.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(chosen() === list[i][0])));
      } }, make("i", { class: `${side}-${id || "none"}` }, id === MIX ? "🎲" : "Aa"), make("span", {}, name))));
    return row;
  }
  /** Miniatury są nieruchome i przemalowują się tylko po zmianie koloru dymka. */
  function paintThumbs() {
    if (!sheet) return;
    const real = effective(draft);
    for (const el of sheet.querySelectorAll(".frames i")) {
      const [side, id] = el.className.split("-");
      if (FRAMES[id]) paintFrame(el, { id, side, color: real[side] || seen[side] || COLORS[side].base, accent: draft.accent, first: true }, 5, true);
    }
  }
  const ALL_FRAMES = Object.entries(FRAMES).map(([id, f]) => [id, f.name]);
  function framesView() {
    const one = (side, list) => frameRow(side, list, () => draft[side + "Frame"], id => preview({ [side + "Frame"]: id }), NAMES[side + "Frame"]);
    return [make("h3", {}, NAMES.outFrame), one("out", [[null, "Bez ramki"], ...ALL_FRAMES]),
      make("h3", {}, NAMES.inFrame), one("in", [[null, "Bez ramki"], ...(scope === "all" ? [[MIX, "Każdy inna"]] : []), ...ALL_FRAMES]),
      ...(scope === "all" ? peopleView() : []),
      make("p", { class: "note" }, "Ramki widzisz tylko Ty, na swoim telefonie. Chmura bierze kolor dymka, a neon kolor główny.")];
  }
  /** Rozmowy z listy WhatsAppa. Nazwy są tylko do pokazania; zapisuje się sam skrót identyfikatora i ramka. */
  function people() {
    try {
      const list = chatList(), models = list?.getModelsArray?.() || list?._models || [];
      return Array.from(models, chat => ({ id: chatId(chat), name: cleanName(chat.formattedTitle || chat.name || ""), t: Number(chat.t) || 0, kind: String(chat.id?.server || chat.id?._serialized || chat.id || "") }))
        .filter(p => p.id && p.name && !/broadcast|newsletter/.test(p.kind)).sort((a, b) => b.t - a.t);
    } catch (_) { return []; }
  }
  function setPersonFrame(id, frame) {
    const { inFrame, ...rest } = state.chats[id] || {};
    if (frame !== "same") rest.inFrame = frame;
    if (Object.keys(rest).length) state.chats[id] = rest; else delete state.chats[id];
    if (!store()) toast("Nie udało się zapisać ramki");
    updateSample([]);
  }
  function peopleView() {
    const all = people(), names = new Map(all.map(p => [p.id, p.name])), mine = Object.keys(state.chats).filter(ownFrame);
    const open = id => { const on = person?.id !== id; person = on ? { id, name: names.get(id) || "Rozmowa" } : null; adding = false; query = ""; updateSample([]); render(); };
    const rows = [...new Set([...mine, ...(person ? [person.id] : [])])].flatMap(id => {
      const frame = ownFrame(id) ? state.chats[id].inFrame : "same", title = f => f === "same" ? "Jak u wszystkich" : f ? FRAMES[f]?.name || "Każdy inna" : "Bez ramki", text = make("small", {}, title(frame));
      const row = make("button", { type: "button", class: "row", "data-person": id, "aria-expanded": String(person?.id === id), onclick: () => open(id) }, make("span", { class: "t" }, make("b", {}, names.get(id) || person?.id === id && person.name || "Rozmowa"), text), make("span", { "aria-hidden": "true" }, person?.id === id ? "▴" : "▾"));
      if (person?.id !== id) return [row];
      return [row, frameRow("in", [["same", "Jak wszyscy"], [null, "Bez ramki"], ...ALL_FRAMES], () => ownFrame(id) ? state.chats[id].inFrame : "same", f => { setPersonFrame(id, f); text.textContent = title(f); }, "Ramka: " + person.name)];
    });
    const found = make("div", {});
    const fill = () => {
      const q = query.trim().toLowerCase(), hits = all.filter(p => !mine.includes(p.id) && p.name.toLowerCase().includes(q)).slice(0, 25);
      found.replaceChildren(...hits.map(p => make("button", { type: "button", class: "row", "data-pick": p.id, onclick: () => open(p.id) }, make("span", { class: "t" }, make("b", {}, p.name)))),
        ...(hits.length ? [] : [make("p", { class: "note" }, "Nie ma takiej rozmowy.")]));
    };
    if (adding) fill();
    return [make("h3", {}, "Ramki dla osób"), make("div", { class: "people" },
      ...rows,
      all.length ? make("button", { type: "button", class: "ghost", style: "width:100%;margin:6px 0", "data-act": "add-person", onclick: () => { adding = !adding; person = null; query = ""; updateSample([]); render(); } }, adding ? "Zamknij listę" : "Wybierz osobę")
        : make("p", { class: "note" }, "Wejdź w rozmowę, otwórz edytor i wybierz u góry „Tylko: …”."),
      ...(adding ? [make("input", { type: "text", placeholder: "Szukaj po nazwie", "aria-label": "Szukaj osoby", autocomplete: "off", spellcheck: false, oninput: e => { query = e.target.value; fill(); } }), found] : []),
      rows.length || adding ? make("p", { class: "note" }, "Ramka osoby zapisuje się od razu i jest ważniejsza niż wspólna. Zmienia tylko jej wiadomości.") : null)];
  }
  function oldWallsView() {
    loadOldWalls();
    const list = state.old.filter(id => images.has(id) && id !== draft.wall);
    if (!list.length) return [];
    return [make("h3", {}, "Poprzednie tapety"), make("div", { class: "olds" }, ...list.map((id, i) => make("div", {},
      make("button", { type: "button", class: "oldwall", "data-old": id, "aria-label": `Poprzednia tapeta ${i + 1}`, style: `background-image:url("${images.get(id).url}")`,
        onclick: () => { preview({ wall: id }); render(); } }, images.get(id).film ? make("span", {}, "Film") : null),
      make("button", { type: "button", class: "del", "aria-label": `Usuń poprzednią tapetę ${i + 1}`, onclick: () => { state.old = state.old.filter(x => x !== id); store(); dropUnused(); render(); } }, "✕")))),
      make("p", { class: "note" }, "Dotknij, żeby wróciła. Zostaje 6 ostatnich, w tym najwyżej 2 filmy.")];
  }
  function liveView() {
    const title = make("h3", {}, "Animacja w tle");
    if (!window.__wakLive) return [title, make("p", { class: "note" }, "Zainstaluj i włącz w Hubie dodatek „Żywe tapety”.")];
    const all = scope === "all", film = !!filmOf(draft), canTilt = !!window.__wakLive.canTilt?.();
    return [title,
      make("div", { class: "chips five" }, ...[[null, "Brak"], ...Object.entries(LIVE)].map(([key, name]) => make("button", { type: "button", "data-live": key || "none", "aria-pressed": String(draft.live === key),
        onclick: () => { preview({ live: key }); render(); } }, name))),
      (draft.live || film) && window.__wakLive.calm() ? make("p", { class: "note", role: "status", "data-calm": "" }, "Telefon ma wyłączone animacje, więc obraz stoi. Włączysz je w ustawieniach Androida: Ułatwienia dostępu, „Usuń animacje”.") : null,
      draft.live ? slider("Moc", draft.livePower, 20, 100, 10, "%", v => preview({ livePower: v })) : null,
      all && draft.live ? toggle("live-voice", "Reaguje na głosówki", "Rusza się mocniej, gdy ktoś mówi. Działa z dodatkiem Voice+", draft.liveVoice, () => preview({ liveVoice: !draft.liveVoice })) : null,
      all && (draft.wall && !film || (draft.live || film) && canTilt) ? toggle("live-tilt", draft.wall && !film ? "Ruchome zdjęcie" : "Głębia przy przechylaniu",
        film ? "Film przesuwa się, gdy ruszasz telefonem" : !draft.wall ? "Animacja przesuwa się, gdy ruszasz telefonem" : canTilt ? "Tapeta lekko się rusza i przesuwa, gdy przechylasz telefon" : "Tapeta lekko się rusza. Reakcja na przechylanie wymaga nowszej wersji aplikacji WAk", draft.liveTilt, () => preview({ liveTilt: !draft.liveTilt })) : null,
      all && draft.wall && !film && draft.liveTilt ? slider("Siła ruchu", draft.liveMove, 0, 100, 10, "%", v => preview({ liveMove: v })) : null,
      all && (draft.live || film) ? toggle("live-save", "Oszczędzaj baterię", film ? "Poniżej 20% zamiast filmu widać zdjęcie, dopóki nie podłączysz ładowarki" : "Poniżej 20% animacja znika, dopóki nie podłączysz ładowarki", draft.liveSave, () => preview({ liveSave: !draft.liveSave })) : null,
      draft.live || draft.liveTilt && !film ? make("p", { class: "note" }, "Rusza się tylko w otwartej rozmowie. Zużywa trochę więcej baterii.") : null
    ].filter(Boolean);
  }

  function render() {
    if (!shadow) return;
    const top = sheet.querySelector(".body")?.scrollTop || 0;
    const keep = sheet.querySelector(".body")?.dataset.tab === tab;
    const body = make("div", { class: "body", "data-tab": tab }, ...views[tab](), ...reportView());
    sheet.className = low ? "sheet low" : "sheet";
    sample.dataset.screen = screen;
    sheet.replaceChildren(
      make("div", { class: "top" }, make("div", { class: "seg", role: "group", "aria-label": "Podgląd" },
        ...[["chat", "Czat"], ["list", "Lista"], ["calls", "Poł."], ["page", "Mój ekran"]].map(([key, title]) => make("button", { type: "button", "data-show": key,
          "aria-pressed": String(screen === key), onclick: () => setScreen(key) }, title))),
        make("button", { type: "button", class: "ghost", "data-act": "low", onclick: () => { low = !low; render(); } }, low ? "Edytuj" : "Powiększ")),
      ...(chatNow ? [make("div", { class: "seg scope", role: "group", "aria-label": "Dla kogo" }, ...[["all", "Wszystkie rozmowy"], ["chat", "Tylko: " + chatName]].map(([key, title]) =>
        make("button", { type: "button", "data-scope": key, "aria-pressed": String(scope === key), onclick: () => setScope(key) }, title)))] : []),
      make("div", { class: "tabs", role: "tablist" }, ...TABS.filter(([key]) => scope === "all" || ["themes", "wall", "bubbles"].includes(key)).map(([key, title]) => make("button", { type: "button", role: "tab", "data-tab": key,
        "aria-selected": String(tab === key), onclick: () => { tab = key; openColor = openIcon = ""; person = null; adding = false; updateSample([]); render(); } }, title))),
      body,
      make("footer", {}, make("button", { type: "button", "data-act": "cancel", onclick: () => close(false) }, "Anuluj"),
        make("button", { type: "button", class: "save", "data-act": "save", onclick: () => close(true) }, "Zapisz")));
    if (keep) body.scrollTop = top;
    paintSample();
  }

  // ------------------------------------------------- wejście, Wstecz, start
  // Hub od 1.1.11 ma własny przycisk; w starszym APK edytor otwiera ruchoma ikona.
  (window.__wakHubTools ||= {})[FILE] = open;
  Object.defineProperty(window, "__wakThemeWall", { configurable: true, value: () => { open(); if (!host) return; tab = "wall"; setScreen("chat"); render(); sheet.querySelector("[data-live]")?.scrollIntoView({ block: "center" }); } });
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
    let drag = null, dragged = -1000;
    btn.addEventListener("click", () => { if (performance.now() - dragged > 350) open(); });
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
      if (!moved) return; // otwiera dopiero "click", inaczej to samo dotknięcie trafia w podgląd
      dragged = performance.now();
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
    follow();
    if (!host && same(current(), DEFAULTS)) return;
    readPageVars();
    apply(host ? draft : current());
  }
  refresh();
  loadImages();
  let lastWidth = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; if (images.size) apply(host ? draft : current()); } });
  floatingButton();
  hookBack();
  [1500, 6000].forEach(ms => setTimeout(() => { refresh(); hookBack(); }, ms)); // style WhatsAppa dochodzą później
})();
