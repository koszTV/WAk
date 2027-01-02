  // ------------------------------------------------------------- żywe tapety: tło rozmowy musi przepuszczać rysunek
  const look = make("style");
  look.textContent = `#wak-ghost-btn{display:none !important}
    html.wak-altus-live #main{position:relative;isolation:isolate !important}
    html.wak-altus-live #main[data-wak-under~="before"]::before,html.wak-altus-live #main [data-wak-under~="before"]::before{background:none !important;backdrop-filter:none !important}
    html.wak-altus-live #main[data-wak-under~="after"]::after,html.wak-altus-live #main [data-wak-under~="after"]::after{background:none !important;backdrop-filter:none !important}`;
  (document.head || document.documentElement).append(look);
  const alpha = color => { const m = /[,/]\s*([\d.]+)(%?)\s*\)$/.exec(color); return !color || color === "transparent" ? 0 : /^rgba\(|\//.test(color) && m ? parseFloat(m[1]) / (m[2] ? 100 : 1) : 1; };
  const PAINT = ["background-color", "background-image", "background-position", "background-size", "background-repeat", "background-blend-mode", "backdrop-filter"];
  const paints = cs => alpha(cs.backgroundColor) > 0.01 || cs.backgroundImage !== "none" || (cs.backdropFilter || "none") !== "none";
  let under = null, moved = [];
  /** Tło, gradient, zdjęcie i rozmycie z wnętrza rozmowy przechodzą pod animację. Wyglądają tak samo, tylko nic już nie zasłaniają. */
  function clearWay() {
    const main = document.getElementById("main");
    if (!cfg.live && !film || !main) { putBack(); return; }
    if (under && under.parentElement !== main) putBack();
    const box = main.getBoundingClientRect(), ROW = '[role="row"], [data-id]';
    if (box.width < 100) return;
    let left = 250;
    const lift = (cs, r) => {
      if (!under) { under = make("div", { id: "wak-altus-under", "aria-hidden": "true", style: "all:initial;position:absolute !important;inset:0 !important;z-index:-1 !important;overflow:hidden !important;pointer-events:none !important;display:block !important" }); main.prepend(under); }
      const el = make("div");
      el.style.cssText = `position:absolute;left:${r.left - box.left}px;top:${r.top - box.top}px;right:${box.right - r.right}px;bottom:${box.bottom - r.bottom}px`;
      for (const k of PAINT) el.style.setProperty(k, cs.getPropertyValue(k));
      if (cs.opacity !== "1") el.style.opacity = cs.opacity;
      under.append(el);
    };
    const walk = (el, depth) => {
      if (left-- < 0 || depth > 10 || el === under || el.localName === "wak-live" || el.matches(ROW + ", header, footer, script, style")) return;
      const r = el.getBoundingClientRect();
      if (r.width > box.width * 0.8 && r.height > box.height * 0.5) {
        const cs = getComputedStyle(el), faint = !el.textContent && Number(cs.opacity) < 0.3; // delikatny wzorek WhatsAppa zostaje
        if (el !== main && !faint && paints(cs)) {
          const known = moved.find(m => m.el === el);
          if (!known) { lift(cs, r); moved.push({ el, was: ["transition", ...PAINT].map(k => [k, el.style.getPropertyValue(k), el.style.getPropertyPriority(k)]) }); }
          for (const [k, v] of [["transition", "none"], ["background-color", "transparent"], ["background-image", "none"], ["backdrop-filter", "none"]]) el.style.setProperty(k, v, "important");
        }
        const mine = (el.getAttribute("data-wak-under") || "").split(" ").filter(Boolean);
        for (const side of ["before", "after"]) {
          const ps = getComputedStyle(el, "::" + side);
          if (mine.includes(side) || ps.content === "none" || ps.content === "normal" || Number(ps.opacity) < 0.3 || !paints(ps) || parseFloat(ps.width) < box.width * 0.8 || parseFloat(ps.height) < box.height * 0.5) continue;
          lift(ps, r); mine.push(side); el.setAttribute("data-wak-under", mine.join(" "));
        }
      }
      for (const child of el.children) { if (child.matches(ROW)) break; walk(child, depth + 1); }
    };
    walk(main, 0);
    const live = document.getElementById("wak-live");
    if (under && live && live.parentElement === main && !(under.compareDocumentPosition(live) & 4)) main.append(live); // animacja nad przeniesionym tłem
  }
  function putBack() {
    for (const { el, was } of moved) for (const [k, v, how] of was) if (v) el.style.setProperty(k, v, how); else el.style.removeProperty(k);
    document.querySelectorAll("[data-wak-under]").forEach(el => el.removeAttribute("data-wak-under"));
    moved = []; under?.remove(); under = null;
  }
  function applyLive() {
    document.documentElement.classList.toggle("wak-altus-live", !!(cfg.live || film) && !!window.__wakLive);
    clearWay();
    window.__wakLive?.set(cfg.live || film ? { kind: cfg.live, power: cfg.power, voice: cfg.voice, save: true, photo: film && { film: film.url, shade: `rgba(0,0,0,${cfg.dim / 100})` } } : null);
  }
  /** Film zostaje na tym komputerze, w pamięci Altusa. */
  function pickFilm() {
    const input = make("input", { type: "file", accept: "video/*", style: "position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0" });
    input.addEventListener("cancel", () => input.remove());
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return;
      if (file.size > 300e6) { toast("Ten film jest za duży. Wybierz krótszy, do 300 MB"); return; }
      const blob = file.slice(0, file.size, file.type || "video/mp4"), url = URL.createObjectURL(blob), probe = make("video", { preload: "auto" });
      probe.muted = true; probe.src = url;
      try { await new Promise((ok, no) => { probe.onloadeddata = () => probe.videoWidth ? ok() : no(); probe.onerror = no; setTimeout(no, 20000); }); }
      catch (_) { URL.revokeObjectURL(url); toast("Altus nie umie odtworzyć tego filmu. Spróbuj MP4 albo WebM"); return; }
      finally { probe.removeAttribute("src"); probe.load(); }
      await keepFilm({ blob, url });
    });
    shadow.append(input); input.click();
  }
  async function keepFilm(next) {
    const old = film; film = next; applyLive(); draw();
    if (old) URL.revokeObjectURL(old.url);
    try { await new Promise((ok, no) => { const t = db.transaction("files", "readwrite"), s = t.objectStore("files"); if (next) s.put(next.blob, "film"); else s.delete("film"); t.oncomplete = ok; t.onerror = t.onabort = no; }); }
    catch (_) { if (next) toast("Film działa, ale nie zapisał się. Po odświeżeniu wybierz go ponownie"); }
  }
  if (window.__wakLive) { applyLive(); setInterval(clearWay, 1500); }

  // ------------------------------------------------------------- menu
  const TOOLS = [
    ["ghost", "👻", "Tryb ducha", "Ukrywa „pisze…” i niebieskie ptaszki. Status online włączysz w środku", () => window.__wakHubOpenGhost?.()],
    ["undo", "↩️", "Cofnij wysłanie", "Enter i „Wyślij” czekają kilka sekund. Esc cofa", () => window.__wakHubTools?.["undo-send.js"]?.()],
    ["templates", "⚡", "Szablony", "Gotowe teksty przy polu wiadomości", () => window.__wakHubTools?.["templates.js"]?.()],
    ["notes", "📝", "Notatki", "Ikonka kartki u góry rozmowy", () => window.__wakHubTools?.["chat-notes.js"]?.()],
    ["voice", "🎤", "Voice+", "Prędkość i przewijanie głosówek", () => window.__wakHubTools?.["voice-plus.js"]?.()],
    ["live", "🌌", "Żywe tapety", "Deszcz, śnieg, gwiazdy, zorza albo własny film", null]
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
    .wide{width:100%;min-height:40px;margin-top:10px;border:0;border-radius:12px;background:#7dd3fc;color:#08202e;font-size:14px;font-weight:700}.wide:hover{background:#bae6fd}.wide.quiet{background:#1f2b33;color:#7dd3fc;font-weight:600;font-size:13px}.wide.quiet:hover{background:#26333c}.foot{margin:10px 2px 0;font-size:12px;line-height:1.45;color:#b6c2ca}`;
  /** Techniczny opis strony do naprawiania. Bez nazw, numerów i treści wiadomości. */
  function report() {
    const main = document.getElementById("main"), live = document.getElementById("wak-live"), box = main?.getBoundingClientRect(), short = v => String(v || "").slice(0, 160);
    const about = el => { const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return [el.localName + (el.id ? "#" + short(el.id).slice(0, 30) : ""), Math.round(r.width) + "x" + Math.round(r.height), "z" + cs.zIndex, cs.position, cs.backgroundColor, cs.backgroundImage.replace(/url\([^)]*\)/g, "url").slice(0, 90), cs.backdropFilter, "o" + cs.opacity, cs.filter, cs.mixBlendMode].join(" "); };
    let ink = -1;
    try { const c = live.shadowRoot.querySelector("canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) ink++; } catch (_) {}
    return JSON.stringify({ v: VERSION, chrome: (/Chrome\/([\d.]+)/.exec(navigator.userAgent) || [])[1], altus: (/Altus\/([\d.]+)/i.exec(navigator.userAgent) || [])[1], start: desk.start, off: cfg.off, broken: [...broken], enter: cfg.enter, keys: desk.log,
      footer: Array.from(document.querySelectorAll('#main footer button, #main footer [role="button"]')).slice(0, 12).map(b => [b.id, short(b.getAttribute("aria-label")).slice(0, 30), Array.from(b.querySelectorAll("[data-icon]"), i => i.getAttribute("data-icon")).join(), b.offsetWidth].join("|")),
      live: { kind: cfg.live, film: !!film, calm: window.__wakLive?.calm(), state: window.__wakLive?.state(), hidden: document.visibilityState, ink, moved: moved.length, layer: live && about(live), chain: live && [main, ...Array.from(main.children).slice(0, 8)].map(about) },
      over: box && document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2).slice(0, 14).map(about) }, null, 1);
  }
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
        make("div", { class: "chips", style: "margin-top:8px" }, make("button", { type: "button", "data-act": "film", onclick: pickFilm }, film ? "Zmień film" : "Własny film…"), film ? make("button", { type: "button", "data-act": "film-off", onclick: () => keepFilm(null) }, "Usuń film") : null),
        film ? make("label", {}, make("span", {}, "Ciemniej"), make("input", { type: "range", min: 0, max: 80, step: 5, value: cfg.dim, oninput: e => { cfg.dim = Number(e.target.value); keep(); applyLive(); } })) : null,
        (cfg.live || film) && calm ? make("p", { class: "foot" }, "System ma wyłączone animacje, więc obraz stoi.") : null)];
    });
    const top = card.scrollTop;
    card.replaceChildren(make("header", {}, make("h2", {}, "Dodatki WAk"), make("button", { type: "button", class: "x", "aria-label": "Zamknij", onclick: close }, "✕")), ...rows,
      ...(changed ? [make("button", { type: "button", class: "wide", "data-act": "reload", onclick: () => location.reload() }, "Zastosuj (odśwież WhatsAppa)")] : []),
      make("button", { type: "button", class: "wide quiet", "data-act": "report", onclick: async e => { const b = e.currentTarget, text = report(); try { await navigator.clipboard.writeText(text); b.textContent = "Skopiowano. Wklej to do czatu z Claude"; } catch (_) { saveBase64File("data:application/json;base64," + btoa(unescape(encodeURIComponent(text))), "WAk-raport.json"); b.textContent = "Zapisano plik WAk-raport.json"; } } }, "Coś nie działa? Skopiuj raport"),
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
  desk.keys.push(e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === "KeyW" && !e.getModifierState?.("AltGraph")) { e.preventDefault(); e.stopImmediatePropagation(); show(); return; }
    if (e.key !== "Escape") return;
    let used = close();
    if (!used) try { used = window.__wakHandleBack?.() === true; } catch (_) {}
    if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
  });
  document.documentElement.append(host);
  place();
  setInterval(() => { if (!host.isConnected) document.documentElement.append(host); }, 3000);
