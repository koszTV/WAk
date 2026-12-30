/* WAk zamiast WhatsApp: na ekranie ładowania Twój pingwin zamiast logo, a nazwa u góry i na ładowaniu to „WAk”.
 * Zmienia sam wygląd (style). Napisy i elementy strony zostają, więc WhatsApp i inne dodatki działają jak dotąd.
 * Pingwin to ikonka Huba z Theme Studio. Gdy jej nie ma, zwykły pingwin WAka. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakBrandV1) return;
  const ATTR = "data-wak-brand", CACHE = "wak_brand_logo_v1", root = document.documentElement;
  const NAME = /^WhatsApp$/, WORDMARK = /wordmark|whatsapp.*(?:logo|text)|^whatsapp$/i;
  const svgUrl = body => `url("data:image/svg+xml,${encodeURIComponent(body)}")`;
  const WORD = { w: 321, h: 100 };
  const word = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WORD.w} ${WORD.h}"><path d="M30.1 100H53.6L66.8 48.9C68.7 41.3 69.9 33.3 71.2 25C72.6 33.6 74 41.7 75.8 48.9L89.1 100H112.4L139.3 0H116.9L105.3 49.2C103.3 58.3 101.5 69.1 99.9 79.3C98.1 69.1 96.3 58.3 94.1 49.2L81.9 0H60.7L48.5 49.2C46.2 58.4 44.4 69.3 42.6 79.5C41 69.3 39.3 58.4 37.2 49.2L25.6 0H3.3ZM141.9 100H164.5L171.9 76.8H207.4L215.2 100H237.9L202.9 0H176ZM177 60.7 179.9 51.7C183 41.7 185.9 29.8 189.3 16C192.8 29.7 195.9 41.5 199.1 51.7L202.1 60.7ZM249.8 100H269.9V75.9L275.7 69.4L296.6 100H320.3L290.9 57.5L318.9 25H295.6L271.1 53.8H269.9V0H249.8Z"/></svg>`);
  const PENGUIN = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64"><path fill="#F1F5F9" d="M31,3 C39,3 42.5,8.5 43,16 C43.5,22 47,25 50.5,32 C53,37 54,42 53.5,47 C56.5,48.5 59,51.5 58.5,54.5 C58,57.2 54,58.6 50,59.6 C46,61 41,61 40,57.5 C35,58.6 29,58.6 24,57.5 C23,61 18,61 14,59.6 C10,58.6 6,57.2 5.5,54.5 C5,51.5 8,48.5 12.5,46 C14,39 16.5,31 20.5,24 C22,21 22.5,17 23,13 C23.5,7 26,3 31,3 Z"/><path fill="#0F172A" d="M24.2,26.5 Q31.5,30.2 38.8,26.2 C43,32 45.2,40.5 43.2,49.5 C41.2,54.8 36.8,56.2 31.8,56.2 C26.2,56.2 21.2,54.4 19.2,48.5 C17.4,41 19.5,32.5 24.2,26.5 Z"/><path fill="#38BDF8" d="M24.5,21.2 Q31.5,17.4 38.5,21.2 Q31.5,26.2 24.5,21.2 Z"/><path fill="#0F172A" d="M27.2,10.5 A2.6,3.6 0 1,0 27.2,17.7 A2.6,3.6 0 1,0 27.2,10.5 Z M36.2,10.5 A2.6,3.6 0 1,0 36.2,17.7 A2.6,3.6 0 1,0 36.2,10.5 Z"/></svg>');

  // Światło przechodzi po rysunku tak jak po logo WhatsAppa, a poświata delikatnie pulsuje.
  const css = document.createElement("style"), picture = document.createElement("style");
  css.textContent = `
    svg[${ATTR}="logo"]{width:132px !important;height:132px !important;min-width:0 !important;max-width:none !important;max-height:none !important;flex:none !important;margin:var(--wak-brand-room,-40px) !important;translate:var(--wak-brand-x,0px) 0 !important;padding:0 !important;overflow:visible !important;
      background:var(--wak-brand-logo) 50% 30%/84px 84px no-repeat !important;opacity:1 !important;pointer-events:none;
      -webkit-mask:linear-gradient(110deg,rgba(0,0,0,.5) 38%,#000 47%,#000 53%,rgba(0,0,0,.5) 62%) 0 0/240% 100%;mask:linear-gradient(110deg,rgba(0,0,0,.5) 38%,#000 47%,#000 53%,rgba(0,0,0,.5) 62%) 0 0/240% 100%;
      animation:wak-brand-shine 1.7s linear infinite,wak-brand-glow 2.4s ease-in-out infinite !important}
    svg[${ATTR}="logo"]>*,svg[${ATTR}="word"]>*{visibility:hidden !important}
    @keyframes wak-brand-shine{from{-webkit-mask-position:100% 0;mask-position:100% 0}to{-webkit-mask-position:0 0;mask-position:0 0}}
    @keyframes wak-brand-glow{0%,100%{filter:brightness(1.35) drop-shadow(0 0 3px rgba(34,197,94,.6)) drop-shadow(0 0 8px rgba(14,165,233,.5))}50%{filter:brightness(1.8) drop-shadow(0 0 5px rgba(34,197,94,.95)) drop-shadow(0 0 13px rgba(14,165,233,.9))}}
    @media (prefers-reduced-motion:reduce){svg[${ATTR}="logo"]{animation:none !important;-webkit-mask:none !important;mask:none !important;filter:brightness(1.2) drop-shadow(0 0 6px rgba(34,197,94,.7)) drop-shadow(0 0 14px rgba(14,165,233,.6))}}
    [${ATTR}="room"]{background:none !important;-webkit-mask:none !important;mask:none !important;filter:none !important;overflow:visible !important}
    [${ATTR}="room"]::before,[${ATTR}="room"]::after{content:none !important;display:none !important}
    svg[${ATTR}="word"]{background-color:var(--wak-brand-color,currentColor) !important;-webkit-mask:${word} var(--wak-brand-at,0 50%)/var(--wak-brand-size,auto 60%) no-repeat !important;mask:${word} var(--wak-brand-at,0 50%)/var(--wak-brand-size,auto 60%) no-repeat !important}
    [${ATTR}="text"]{font-size:0 !important}
    [${ATTR}="text"]::after{content:"WAk";font-size:var(--wak-brand-text,22px)}`;
  (document.head || root).append(css, picture);

  // ------------------------------------------------------------ rysunek pingwina
  const show = url => { picture.textContent = `:root{--wak-brand-logo:url("${url}")}`; };
  const chosen = () => { try { const v = JSON.parse(localStorage.getItem("wak_theme_studio_v1") || "null")?.theme?.i_hub; return typeof v === "string" ? v : ""; } catch (_) { return ""; } };
  function storedPicture(id) {
    return new Promise((ok, fail) => {
      const req = indexedDB.open("wak_theme_images", 1);
      req.onupgradeneeded = () => req.transaction.abort(); // bazę zakłada tylko Theme Studio
      req.onerror = () => fail(req.error);
      req.onsuccess = () => {
        try {
          const get = req.result.transaction("img", "readonly").objectStore("img").get(id);
          get.onsuccess = () => { req.result.close(); get.result?.blob ? ok(get.result.blob) : fail(Error("brak")); };
          get.onerror = () => fail(get.error);
        } catch (e) { req.result.close(); fail(e); }
      };
    });
  }
  /** Rysunek bez pustych brzegów, w wielkości na ekran ładowania. */
  async function sharp(source, emoji) {
    const n = 256, canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true });
    canvas.width = canvas.height = n;
    if (emoji) { ctx.font = "190px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#f1f5f7"; ctx.fillText(emoji, n / 2, n / 2 + 8, n); return canvas.toDataURL("image/png"); }
    const img = await createImageBitmap(source);
    ctx.drawImage(img, 0, 0, n, n);
    const px = ctx.getImageData(0, 0, n, n).data;
    let x0 = n, y0 = n, x1 = -1, y1 = -1;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (px[(y * n + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const side = Math.max(x1 - x0, y1 - y0) + 1;
    if (x1 >= 0) {
      const k = n * 0.96 / side, s = img.width / n;
      ctx.clearRect(0, 0, n, n);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, x0 * s, y0 * s, (x1 - x0 + 1) * s, (y1 - y0 + 1) * s, (n - (x1 - x0 + 1) * k) / 2, (n - (y1 - y0 + 1) * k) / 2, (x1 - x0 + 1) * k, (y1 - y0 + 1) * k);
    }
    return canvas.toDataURL("image/png");
  }
  let shown = null;
  async function loadPicture() {
    const key = chosen();
    if (key === shown) return;
    shown = key;
    if (!key) { show(PENGUIN); return; }
    try { const kept = JSON.parse(localStorage.getItem(CACHE) || "null"); if (kept?.key === key && /^data:image\/png;base64,[\w+/=]+$/.test(kept.url)) { show(kept.url); return; } } catch (_) {}
    if (!picture.textContent) show(PENGUIN);
    try {
      const url = key.startsWith("p:") ? await sharp(await storedPicture(key.slice(2))) : await sharp(null, key.slice(2));
      if (shown !== key) return;
      show(url);
      try { if (url.length < 200000) localStorage.setItem(CACHE, JSON.stringify({ key, url })); } catch (_) {} // następnym razem od razu
    } catch (_) {}
  }

  // ------------------------------------------------------------ gdzie jest logo i nazwa
  const rect = el => el.getBoundingClientRect();
  const seen = r => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  function nameTexts(area) {
    const out = [], walk = document.createTreeWalker(area, NodeFilter.SHOW_TEXT, { acceptNode: n => NAME.test(n.data.trim()) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP });
    for (let n; (n = walk.nextNode()) && out.length < 6;) { const el = n.parentElement; if (el.childNodes.length === 1 && !el.closest("svg, style, script, button, a, input")) out.push(el); }
    return out;
  }
  function text(el) {
    if (el.getAttribute(ATTR) === "text") return;
    el.style.setProperty("--wak-brand-text", getComputedStyle(el).fontSize);
    el.setAttribute(ATTR, "text");
  }
  /** Widoczny znaczek. Rysunek WhatsAppa ma 250x52, a samo logo zajmuje w nim lewe 52x52. */
  function mark(svg) {
    const r = rect(svg);
    if (Math.abs(r.width - r.height) < 24) return r;
    const ink = Array.from(svg.querySelectorAll("path, circle, use, image"), rect).filter(b => b.width > 8 && b.height > 8);
    if (!ink.length || ink.length > 12) return null;
    const left = Math.min(...ink.map(b => b.left)), top = Math.min(...ink.map(b => b.top)), right = Math.max(...ink.map(b => b.right)), bottom = Math.max(...ink.map(b => b.bottom));
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }
  /** Ekran ładowania: nazwa na środku, logo tuż nad nią, bez listy czatów i bez kodu QR. */
  function splash() {
    if (document.getElementById("side") || document.getElementById("main") || document.querySelector("#app canvas")) return;
    for (const el of nameTexts(document.body)) {
      if (el.closest("header")) continue;
      const t = rect(el);
      if (!seen(t)) continue;
      const range = document.createRange(); range.selectNodeContents(el);
      const middle = el.getAttribute(ATTR) ? t.left + t.width / 2 : rect(range).left + rect(range).width / 2;
      const logo = Array.from(document.querySelectorAll("svg")).find(svg => {
        if (svg.getAttribute(ATTR) === "logo") return true;
        const r = mark(svg);
        return !!r && seen(r) && r.width >= 32 && r.width <= 170 && Math.abs(r.width - r.height) < 24 && Math.abs(r.left + r.width / 2 - middle) < 24 && r.bottom <= t.top + 10 && t.top - r.bottom < 130;
      });
      if (!logo) continue;
      if (!logo.getAttribute(ATTR)) {
        const r = mark(logo); // miejsce, które zajmował znaczek, zostaje takie samo
        logo.style.setProperty("--wak-brand-room", ((r.height - 132) / 2).toFixed(1) + "px " + ((r.width - 132) / 2).toFixed(1) + "px");
        logo.setAttribute(ATTR, "logo");
      }
      // Połysk starego logo to osobna warstwa w jego pojemniku (pas wysoki na 52 px): zostawał na brzuchu pingwina.
      for (let up = logo.parentElement; up && up !== document.body && !up.contains(el); up = up.parentElement) if (!up.hasAttribute(ATTR)) up.setAttribute(ATTR, "room");
      // Środek wyznacza ekran, nie wyliczenia: strona sama przesuwa ten rysunek na kilka sposobów.
      const shift = parseFloat(logo.style.getPropertyValue("--wak-brand-x")) || 0, now = rect(logo), x = Math.round((innerWidth / 2 - (now.left + now.width / 2) + shift) * 2) / 2;
      if (Math.abs(x - shift) >= 1) logo.style.setProperty("--wak-brand-x", x + "px");
      text(el);
    }
  }
  /** Nazwa nad listą czatów: rysunek albo zwykły napis. Nigdy w rozmowie ani na liście. */
  function heading() {
    const outside = el => !el.closest('#main, #pane-side, [role="row"], [role="listitem"], [role="dialog"], button, [role="button"], a');
    for (const svg of document.querySelectorAll("#app header svg, #side svg")) {
      const known = svg.getAttribute(ATTR) === "word";
      if (!known) {
        const r = rect(svg);
        if (!seen(r) || r.top > 130 || r.height > 48 || r.width < 60 || r.width > 240 || r.width < r.height * 2.4 || !outside(svg)) continue;
        const names = (svg.closest("[data-icon]")?.getAttribute("data-icon") || "") + " " + (svg.querySelector("title")?.textContent || "").trim();
        if (!names.trim().split(/\s+/).some(n => WORDMARK.test(n))) continue;
        // Te same wielkie litery w tym samym miejscu: litera „p” schodzi pod linię, więc wysokość W to ok. 78% rysunku.
        const ink = Array.from(svg.querySelectorAll("path, g, text"), rect).filter(b => b.width > r.width * 0.05 && b.height > 0);
        const top = ink.length ? Math.min(...ink.map(b => b.top)) : r.top, bottom = ink.length ? Math.max(...ink.map(b => b.bottom)) : r.bottom, left = ink.length ? Math.min(...ink.map(b => b.left)) : r.left;
        const high = Math.min((bottom - top) * 0.78, r.height) * WORD.h / 100;
        svg.style.setProperty("--wak-brand-size", "auto " + high.toFixed(2) + "px");
        svg.style.setProperty("--wak-brand-at", Math.max(0, left - r.left).toFixed(2) + "px " + Math.max(0, top - r.top - (WORD.h - 100) / 100 * high).toFixed(2) + "px");
        svg.setAttribute(ATTR, "word");
      }
      const shape = svg.querySelector("path"), fill = shape && getComputedStyle(shape).fill, color = /^rgb/.test(fill || "") ? fill : getComputedStyle(svg).color;
      if (svg.style.getPropertyValue("--wak-brand-color") !== color) svg.style.setProperty("--wak-brand-color", color);
    }
    for (const head of document.querySelectorAll("#app header")) if (!head.closest("#main")) for (const el of nameTexts(head)) if (outside(el) && seen(rect(el)) && rect(el).top < 130) text(el);
  }
  function scan() {
    if (!document.body) return;
    if (document.getElementById("side")) heading(); else splash();
  }

  let queued = 0, last = 0;
  const later = () => { queued ||= setTimeout(() => { queued = 0; last = performance.now(); scan(); }, document.getElementById("side") ? Math.max(60, 500 - (performance.now() - last)) : 16); };
  new MutationObserver(list => { if (list.some(m => m.addedNodes.length && !m.target.closest?.('#main, #pane-side'))) later(); }).observe(root, { childList: true, subtree: true });
  window.addEventListener("wak-screen", scan);
  const early = setInterval(() => { if (document.getElementById("side")) clearInterval(early); else scan(); }, 200); // ekran ładowania bywa układany od nowa
  setInterval(() => { if (document.hidden) return; scan(); loadPicture(); }, 2500); // kolor nazwy i pingwin po zmianie motywu
  loadPicture();
  scan();
  Object.defineProperty(window, "__wakBrandV1", { value: { scan } });
})();
