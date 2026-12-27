  // ------------------------------------------------------------- żywe tapety: tło rozmowy musi przepuszczać rysunek
  const look = make("style");
  look.textContent = `#wak-ghost-btn{display:none !important}
    html.wak-altus-live #main{position:relative;isolation:isolate}
    html.wak-altus-live #main [data-wak-clear]{background-color:transparent !important;background-image:none !important}
    html.wak-altus-live #main[data-wak-base~="color"]{background-color:var(--wak-altus-color) !important}
    html.wak-altus-live #main[data-wak-base~="image"]{background-image:var(--wak-altus-image) !important;background-position:var(--wak-altus-at) !important;background-size:var(--wak-altus-size) !important;background-repeat:var(--wak-altus-repeat) !important}`;
  (document.head || document.documentElement).append(look);
  const alpha = color => { const m = /[,/]\s*([\d.]+)(%?)\s*\)$/.exec(color); return !color || color === "transparent" ? 0 : /^rgba\(|\//.test(color) && m ? parseFloat(m[1]) / (m[2] ? 100 : 1) : 1; };
  /** Kolor albo zdjęcie, które leży wewnątrz rozmowy, przechodzi na jej spód. Pod animacją wygląda tak samo. */
  function clearWay() {
    const main = document.getElementById("main");
    if (!main || !cfg.live) return;
    const box = main.getBoundingClientRect(), ROW = '[role="row"], [data-id], header, footer';
    if (box.width < 100) return;
    let color = "", image = null, left = 200;
    const walk = (el, depth) => {
      if (left-- < 0 || depth > 9 || el.matches(ROW) || el.localName === "wak-live") return;
      const r = el.getBoundingClientRect();
      if (el !== main && r.width > box.width * 0.8 && r.height > box.height * 0.5 && !el.hasAttribute("data-wak-clear")) {
        const cs = getComputedStyle(el), photo = cs.backgroundImage.includes("url(") && Number(cs.opacity) > 0.6 ? cs : null, plain = alpha(cs.backgroundColor) > 0.5;
        if (plain) { color = cs.backgroundColor; image = null; }
        if (photo) image = { image: cs.backgroundImage, at: cs.backgroundPosition, size: cs.backgroundSize, repeat: cs.backgroundRepeat };
        if (plain || photo) el.setAttribute("data-wak-clear", "");
      }
      for (const child of el.children) { if (child.matches('[role="row"], [data-id]')) break; walk(child, depth + 1); }
    };
    walk(main, 0);
    if (!color && !image) return;
    if (color) main.style.setProperty("--wak-altus-color", color);
    for (const [k, v] of Object.entries(image || {})) main.style.setProperty("--wak-altus-" + k, v);
    main.setAttribute("data-wak-base", [color && "color", image && "image"].filter(Boolean).join(" "));
  }
  function applyLive() {
    document.documentElement.classList.toggle("wak-altus-live", !!cfg.live && !!window.__wakLive);
    clearWay();
    window.__wakLive?.set(cfg.live ? { kind: cfg.live, power: cfg.power, voice: cfg.voice, save: true } : null);
  }
  if (window.__wakLive) { applyLive(); setInterval(clearWay, 1500); }

  // ------------------------------------------------------------- menu
  const TOOLS = [
    ["ghost", "👻", "Tryb ducha", "Ukrywa „pisze…” i niebieskie ptaszki. Status online włączysz w środku", () => window.__wakHubOpenGhost?.()],
    ["undo", "↩️", "Cofnij wysłanie", "Enter i „Wyślij” czekają kilka sekund. Esc cofa", () => window.__wakHubTools?.["undo-send.js"]?.()],
    ["templates", "⚡", "Szablony", "Gotowe teksty przy polu wiadomości", () => window.__wakHubTools?.["templates.js"]?.()],
    ["notes", "📝", "Notatki", "Ikonka kartki u góry rozmowy", () => window.__wakHubTools?.["chat-notes.js"]?.()],
    ["voice", "🎤", "Voice+", "Prędkość i przewijanie głosówek", () => window.__wakHubTools?.["voice-plus.js"]?.()],
    ["live", "🌌", "Żywe tapety", "Deszcz, śnieg, gwiazdy albo zorza", null]
  ];
  const KINDS = [["", "Brak"], ["rain", "Deszcz"], ["snow", "Śnieg"], ["stars", "Gwiazdy"], ["aurora", "Zorza"]];
  const CSS = `*{box-sizing:border-box}:host{all:initial;font-family:system-ui,"Noto Sans",sans-serif}[hidden]{display:none !important}
    .pin{position:fixed;z-index:2147483000;width:42px;height:42px;padding:0;border-radius:50%;border:2px solid #0ea5e9;background:#0f172a;color:#e2e8f0;font:700 11px system-ui,"Noto Sans",sans-serif;cursor:pointer;box-shadow:0 4px 14px #0007;touch-action:none;user-select:none}.pin:hover{background:#16233d}
    .card{position:fixed;z-index:2147483001;width:380px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:auto;padding:8px 14px 14px;border-radius:18px;border:1px solid #2a3a4a;background:#10171c;color:#f1f5f7;box-shadow:0 14px 40px #000b}
    header{display:flex;align-items:center;min-height:44px}h2{flex:1;margin:0;font-size:17px}button{font:inherit;color:inherit;cursor:pointer}button:focus-visible,input:focus-visible{outline:2px solid #7dd3fc;outline-offset:2px}
    .x{width:36px;height:36px;border:0;border-radius:10px;background:none;font-size:16px}.x:hover,.go:hover,.chips button:hover,.wide:hover{background:#26333c}
    .tool{display:flex;align-items:center;gap:10px;min-height:54px;margin-top:6px;padding:6px 10px;border-radius:14px;background:#182127}.tool .text{flex:1;min-width:0}.tool b{display:block;font-size:14px}.tool small{display:block;font-size:12px;line-height:1.35;color:#b6c2ca}
    .go{min-height:34px;padding:0 10px;border:0;border-radius:10px;background:#1f2b33;color:#7dd3fc;font-size:13px;font-weight:600}
    .sw{position:relative;flex:0 0 40px;height:24px;padding:0;border:0;border-radius:12px;background:#3b4a54}.sw::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#f1f5f7;transition:transform .15s}.sw[aria-checked=true]{background:#0ea5e9}.sw[aria-checked=true]::after{transform:translateX(16px)}
    .more{padding:10px;margin-top:-4px;border-radius:0 0 14px 14px;background:#182127}.chips{display:flex;gap:6px}.chips button{flex:1;min-height:34px;padding:0 2px;border:2px solid transparent;border-radius:10px;background:#1f2b33;font-size:13px}.chips [aria-pressed=true]{border-color:#7dd3fc}
    label{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:13px}label span{flex:1}label input[type=range]{flex:2;accent-color:#7dd3fc}label input[type=checkbox]{width:18px;height:18px;accent-color:#7dd3fc}
    .wide{width:100%;min-height:40px;margin-top:10px;border:0;border-radius:12px;background:#7dd3fc;color:#08202e;font-size:14px;font-weight:700}.wide:hover{background:#bae6fd}.foot{margin:10px 2px 0;font-size:12px;line-height:1.45;color:#b6c2ca}`;
  const host = make("div", { id: "wak-altus" }), shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
  sheet.textContent = CSS;
  const pin = make("button", { type: "button", class: "pin", title: "Dodatki WAk (Alt+W)", "aria-label": "Dodatki WAk", "aria-expanded": "false" }, "WAk");
  shadow.append(sheet, pin);
  // Strona nie dostaje kliknięć ani klawiszy z tego okna.
  for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "keydown", "keyup", "keypress", "input", "focusin", "focusout", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
  let card = null, changed = false;
  function toggleOf(on, name, set) { const b = make("button", { type: "button", class: "sw", role: "switch", "aria-checked": String(on), "aria-label": name, onclick: () => { const next = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(next)); set(next); } }); return b; }
  function draw() {
    if (!card) return;
    const rows = TOOLS.flatMap(([id, icon, name, text, go]) => {
      const on = !cfg.off.includes(id), runs = !started.has(id) && !broken.has(id);
      const row = make("div", { class: "tool", "data-id": id }, make("span", { "aria-hidden": "true" }, icon), make("div", { class: "text" }, make("b", {}, name), make("small", {}, broken.has(id) ? "Nie uruchomił się" : text)),
        go && on && runs ? make("button", { type: "button", class: "go", "data-go": id, "aria-label": "Otwórz: " + name, onclick: () => { close(); go(); } }, "Otwórz") : null,
        toggleOf(on, name, next => { cfg.off = cfg.off.filter(v => v !== id); if (!next) cfg.off.push(id); keep(); changed = TOOLS.some(([t]) => cfg.off.includes(t) !== started.has(t)); draw(); }));
      if (id === "undo" && on && runs) return [row, make("div", { class: "more" }, make("label", { style: "margin:0" }, make("span", {}, "Enter też czeka"), make("input", { type: "checkbox", "data-set": "enter", ...(cfg.enter ? { checked: "" } : {}), onchange: e => { cfg.enter = e.target.checked; keep(); } })))];
      if (id !== "live" || !on || !runs) return [row];
      const calm = window.__wakLive?.calm();
      return [row, make("div", { class: "more" }, make("div", { class: "chips" }, ...KINDS.map(([kind, title]) => make("button", { type: "button", "data-live": kind || "none", "aria-pressed": String((cfg.live || "") === kind), onclick: () => { cfg.live = kind || null; keep(); applyLive(); draw(); } }, title))),
        cfg.live ? make("label", {}, make("span", {}, "Moc"), make("input", { type: "range", min: 20, max: 100, step: 10, value: cfg.power, oninput: e => { cfg.power = Number(e.target.value); keep(); applyLive(); } })) : null,
        cfg.live ? make("label", {}, make("span", {}, "Reaguje na głosówki"), make("input", { type: "checkbox", ...(cfg.voice ? { checked: "" } : {}), onchange: e => { cfg.voice = e.target.checked; keep(); applyLive(); } })) : null,
        cfg.live && calm ? make("p", { class: "foot" }, "System ma wyłączone animacje, więc obraz stoi.") : null)];
    });
    const top = card.scrollTop;
    card.replaceChildren(make("header", {}, make("h2", {}, "Dodatki WAk"), make("button", { type: "button", class: "x", "aria-label": "Zamknij", onclick: close }, "✕")), ...rows,
      ...(changed ? [make("button", { type: "button", class: "wide", "data-act": "reload", onclick: () => location.reload() }, "Zastosuj (odśwież WhatsAppa)")] : []),
      make("p", { class: "foot" }, "Alt+W otwiera to okno. Przycisk WAk możesz przeciągnąć. Wersja " + VERSION + "."));
    card.scrollTop = top;
    place();
  }
  function place() {
    const w = innerWidth, h = innerHeight, x = Math.min(Math.max(4, cfg.pos ? cfg.pos.x : 11), w - 46), y = Math.min(Math.max(4, cfg.pos ? cfg.pos.y : Math.round(h * 0.45)), h - 46);
    pin.style.left = x + "px"; pin.style.top = y + "px";
    if (!card) return;
    const cw = card.offsetWidth, ch = card.offsetHeight;
    card.style.left = Math.max(8, x + 50 + cw < w ? x + 50 : x - cw - 8) + "px"; card.style.top = Math.max(8, Math.min(y - 40, h - ch - 8)) + "px";
  }
  function close() { if (!card) return false; card.remove(); card = null; pin.setAttribute("aria-expanded", "false"); return true; }
  function show() { if (card) { close(); return; } card = make("div", { class: "card", role: "dialog", "aria-label": "Dodatki WAk" }); shadow.append(card); pin.setAttribute("aria-expanded", "true"); draw(); card.querySelector("button")?.focus({ preventScroll: true }); }
  let drag = null;
  pin.addEventListener("pointerdown", e => { if (e.button) return; const r = pin.getBoundingClientRect(); drag = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false }; try { pin.setPointerCapture(e.pointerId); } catch (_) {} });
  pin.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 5) drag.moved = true; if (drag.moved) { cfg.pos = { x: Math.round(drag.left + dx), y: Math.round(drag.top + dy) }; place(); } });
  pin.addEventListener("pointerup", () => { if (drag?.moved) { keep(); setTimeout(() => { drag = null; }, 0); } else drag = null; });
  pin.addEventListener("click", () => { if (!drag?.moved) show(); });
  window.addEventListener("resize", place);
  window.addEventListener("pointerdown", e => { if (card && !e.composedPath().includes(host)) close(); }, true);
  window.addEventListener("keydown", e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === "KeyW" && !e.getModifierState?.("AltGraph")) { e.preventDefault(); e.stopImmediatePropagation(); show(); return; }
    if (e.key !== "Escape") return;
    let used = close();
    if (!used) try { used = window.__wakHandleBack?.() === true; } catch (_) {}
    if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  document.documentElement.append(host);
  place();
  setInterval(() => { if (!host.isConnected) document.documentElement.append(host); }, 3000);
