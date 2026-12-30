/* Połączenia w widoku WAka. Szara słuchawka: dotknięcie mówi, dlaczego nie działa, i proponuje
 * włączenie połączeń. Okno rozmowy: mieści się na ekranie i nie zasłania pola pisania.
 * Gdy WhatsApp nie pokazuje okna rozmowy, WAk daje własny pasek z przyciskiem Rozłącz.
 * Dodatek sam nie dzwoni, nie odbiera i nie rozłącza; robi to tylko dotknięcie użytkownika. */
(() => {
  "use strict";
  if (window.__wakCallButtonsV1) return;
  window.__wakCallButtonsV1 = true;

  const HINT = "Połączenia wymagają nowszego WAka (1.1.16)";
  let down = null, last = -5000;

  /** Wyłączony przycisk rozmowy w nagłówku otwartego czatu, w miejscu dotknięcia. */
  function greyCallButton(x, y) {
    const header = document.querySelector("#main header");
    if (!header) return null;
    for (const btn of header.querySelectorAll('button, [role="button"]')) {
      const r = btn.getBoundingClientRect();
      if (!r.width || x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      if (!(btn.disabled || btn.getAttribute("aria-disabled") === "true")) continue;
      const names = [btn.getAttribute("aria-label"), btn.title, btn.querySelector("svg title")?.textContent,
        ...Array.from(btn.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon"))].join(" ");
      if (/call|phone|video|wideo|połącz|rozmow|zadzwoń|głosow/i.test(names)) return btn;
    }
    return null;
  }
  function explain() {
    if (performance.now() - last < 1200) return;
    last = performance.now();
    try {
      if (typeof window.WAk?.offerCalls === "function") window.WAk.offerCalls();
      else window.WAk?.toast?.(HINT);
    } catch (_) {}
  }
  // Wyłączony przycisk nie dostaje "click", dlatego patrzymy na samo dotknięcie.
  window.addEventListener("pointerdown", e => { down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; }, { capture: true, passive: true });
  window.addEventListener("pointerup", e => {
    const start = down;
    down = null;
    if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) return;
    const btn = greyCallButton(e.clientX, e.clientY);
    // Na wierzchu może być okno, wtedy dotknięcie nie dotyczy nagłówka.
    const top = btn && document.elementFromPoint(e.clientX, e.clientY);
    if (btn && (btn.contains(top) || top?.contains(btn))) explain();
  }, { capture: true, passive: true });

  // ------------------------------------------------------------ okno rozmowy
  const root = document.documentElement;
  const END = /call-end|end-call|hang-?up|rozłącz|zakończ (połączenie|rozmowę)|end call|leave call/i;
  const DECLINE = /odrzuć|decline|reject|ignoruj|ignore/i;
  const KEEP = "#side, #main, #pane-side, #wak-bottom-nav, #app";
  const style = document.createElement("style");
  style.textContent = `
    [data-wak-call-window],[data-wak-call-window] *{pointer-events:auto !important}
    [data-wak-call-window]{max-width:calc(100vw - 12px) !important;translate:var(--wak-call-x,0px) var(--wak-call-y,0px) !important;visibility:visible !important;pointer-events:auto !important}
    [data-wak-call-window="dock"]{position:fixed !important;left:8px !important;right:8px !important;top:auto !important;bottom:var(--wak-call-b,72px) !important;width:auto !important;height:auto !important;
      min-width:0 !important;min-height:0 !important;max-height:60vh !important;margin:0 !important;transform:none !important;translate:none !important;opacity:1 !important;z-index:9700 !important;overflow:auto !important}
    [data-wak-call-window="over"]{position:fixed !important;left:8px !important;right:8px !important;top:auto !important;bottom:var(--wak-call-b,72px) !important;width:auto !important;height:auto !important;
      min-width:0 !important;min-height:0 !important;max-height:84px !important;margin:0 !important;transform:none !important;translate:none !important;z-index:9700 !important;overflow:hidden !important}
    [data-wak-call-window="gone"]{display:none !important}
    html.wak-v62 .wak-pane-hide:has([data-wak-call-root]):not([data-wak-call-root]),html.wak-v62.wak-mode-chat #side:has([data-wak-call-root]),html.wak-v62.wak-mode-list #main:has([data-wak-call-root]){
      position:absolute !important;width:0 !important;height:0 !important;min-width:0 !important;overflow:visible !important;visibility:hidden !important;pointer-events:none !important}
    html.wak-v62 :is(.wak-rail-col,[data-wak-lrf-rail]):not(#wak-none):has([data-wak-call-root]){opacity:1 !important;overflow:visible !important;visibility:hidden !important;z-index:9700 !important}
    html.wak-call-open :is([data-wak-hub-shortcut="1"],#wak-fabs-wrap,#wak-calls-fab){opacity:0 !important;pointer-events:none !important}
    html.wak-call-open :is(#wak-fabs-wrap,#wak-calls-fab) *{pointer-events:none !important}
    #wak-call-bar{position:fixed;left:8px;right:8px;bottom:var(--wak-call-b,72px);z-index:9710;display:flex;align-items:center;gap:12px;padding:10px 12px 10px 16px;border-radius:18px;
      background:#172033;color:#f1f5f9;border:1.5px solid #7dd3fc;box-shadow:0 8px 26px rgba(0,0,0,.5);font:500 15px system-ui,Roboto,sans-serif}
    #wak-call-speaker{position:fixed;right:12px;z-index:9711;min-height:40px;padding:0 16px;border-radius:20px;border:1.5px solid #7dd3fc;background:#172033;color:#f1f5f9;box-shadow:0 4px 14px rgba(0,0,0,.45);font:600 14px system-ui,Roboto,sans-serif}
    #wak-call-speaker[aria-pressed="true"]{background:#7dd3fc;color:#0b1220}
    #wak-call-bar span{flex:1;min-width:0}
    #wak-call-bar button{min-height:46px;padding:0 20px;border:0;border-radius:23px;background:#e11d48;color:#fff;font:600 15px system-ui,Roboto,sans-serif}`;
  (document.head || root).appendChild(style);

  /** Czy trwa rozmowa (także dzwonienie). Wie to skrypt połączeń z APK. */
  function talking() {
    try { return window.__wakCallAudioTraceV1?.().inCall === true; } catch (_) { return false; }
  }
  const names = btn => [btn.getAttribute("aria-label"), btn.title, btn.querySelector("svg title")?.textContent,
    ...Array.from(btn.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon"))].join(" ");
  const shows = el => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.left >= -4 && r.right <= innerWidth + 4 && r.top >= -4 && r.bottom <= innerHeight + 4 &&
      (el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ?? true);
  };
  /** Przycisk rozłączania: po nazwie albo po czerwonym kolorze, bo nazwy się zmieniają. */
  function endScore(btn) {
    const r = btn.getBoundingClientRect(), hidden = !r.width;
    if (!hidden && (r.width < 28 || r.height < 24 || r.width > 160)) return 0;
    const text = names(btn);
    if (END.test(text)) return 3;
    if (/usu[nń]|skasuj|zablokuj|zgłoś|wyloguj|nagr|delete|remove|block|report|log ?out|record|trash/i.test(text + " " + btn.textContent)) return 0; // inne czerwone przyciski
    if (!btn.querySelector("svg, [data-icon]")) return 0;
    for (const el of [btn, btn.firstElementChild]) {
      const m = el && /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(getComputedStyle(el).backgroundColor);
      if (m && +m[1] >= 190 && +m[2] <= 70 && +m[3] <= 110 && (m[4] === undefined || +m[4] > 0.6)) return 2;
    }
    return DECLINE.test(text) && /połącz|rozmow|call|dzwoni/i.test(outer(btn)?.textContent || "") ? 1 : 0;
  }
  /** Najwyższy element okna: nigdy nie obejmuje czatu, listy ani paska WAka. */
  function outer(btn) {
    let top = null;
    for (let el = btn; el && el !== document.body && !el.matches(KEEP) && !el.querySelector(KEEP) && !el.classList.contains("wak-rail-col"); el = el.parentElement) top = el;
    return top === btn ? null : top;
  }
  function findEnd(inCall) {
    let best = null, score = 0;
    for (const btn of document.querySelectorAll('button, [role="button"]')) {
      if (btn.closest('#pane-side, [role="row"], [role="listitem"], #main header, #main footer, [id^="wak-"]')) continue;
      if (!inCall && !btn.getBoundingClientRect().width) continue; // ukryte okna liczą się tylko w trakcie rozmowy
      const s = endScore(btn);
      if (s > score) { best = btn; score = s; }
    }
    return best;
  }
  /** Ktoś dzwoni: okno z odrzuceniem i odebraniem. Rozmowa jeszcze nie trwa, a okno bywa w ukrytej kolumnie,
   *  więc szukamy go po obu przyciskach naraz, także niewidocznego. */
  const ACCEPT = /odbierz|akceptuj|przyjmij|accept|answer|^\s*(wideo|video|dołącz|join)\s*$/i, ABOUT = /połącz|rozmow|dzwoni|wideo|video|\bcall/i, RING = /przychodząc|dzwoni|incoming|calling/i;
  const labels = btn => (names(btn) + " " + btn.textContent.slice(0, 60)).replace(/\s+/g, " ");
  function rings(btn) {
    if (btn.closest('#pane-side, #main, [role="row"], [role="listitem"], [id^="wak-"]')) return false;
    const no = DECLINE.test(labels(btn)), red = !no && endScore(btn) === 2;
    if (!no && !red) return false;
    const top = outer(btn), text = top ? textOf(top) : "";
    if (!top || text.length > 400) return false;
    if (red) return RING.test(text);
    return ABOUT.test(text + " " + Array.from(top.querySelectorAll("[aria-label]"), e => e.getAttribute("aria-label")).join(" ")) &&
      Array.from(top.querySelectorAll('button, [role="button"]')).some(other => other !== btn && !other.contains(btn) && (ACCEPT.test(labels(other)) || ACCEPT.test(other.textContent)));
  }
  const findRing = () => Array.from(document.querySelectorAll('button, [role="button"]')).find(rings) || null;
  /** Sam napis, bez opisów rysunków. */
  function textOf(el) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, n => n.parentElement?.closest("svg, style, script") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
    let text = "";
    while (walk.nextNode() && text.length < 500) text += " " + walk.currentNode.data;
    return text.replace(/\s+/g, " ").trim();
  }
  const OVER = /zakończ|nieodebran|odrzucon|bez odpowiedzi|brak odpowiedzi|zajęt|ended|missed|declined|no answer|busy/i;
  let lostAt = 0;
  /** Po rozmowie WhatsApp zostawia na chwilę okno z samym napisem, a potem puste. Bez opieki zajęłoby cały ekran. */
  function afterwards(root) {
    const text = textOf(root);
    if (!text) return root.querySelector("[data-wak-call-window]") || root.hasAttribute("data-wak-call-window") && root.childElementCount ? "gone" : ""; // okno usunięte: nie ma czego pilnować
    if (OVER.test(text) && text.length < 160) return "over";
    return performance.now() - lostAt < 1500 ? "keep" : "";
  }
  /** Właściwe okienko wewnątrz (czasem przezroczystej, pełnoekranowej) warstwy. */
  function panelOf(btn, top) {
    let panel = null;
    for (let el = btn.parentElement; el; el = el === top ? null : el.parentElement) {
      const r = el.getBoundingClientRect();
      if (r.width >= 180 && r.height >= 56 && r.height <= innerHeight * 0.75) panel = el;
    }
    return panel;
  }
  function clear(...attributes) {
    for (const name of attributes) document.querySelectorAll(`[${name}]`).forEach(el => el.removeAttribute(name));
  }
  /** Dolna krawędź wolnego miejsca: pole pisania w czacie, dolny pasek na liście. */
  const floorTop = () => [document.querySelector("#main footer"), document.getElementById("wak-bottom-nav")].map(el => el?.getBoundingClientRect())
    .filter(b => b && b.width > 100 && b.height > 20 && b.top > innerHeight * 0.4 && b.top < innerHeight).reduce((min, b) => Math.min(min, b.top), innerHeight);

  function nudge(el, floor) {
    const x = parseFloat(el.style.getPropertyValue("--wak-call-x")) || 0, y = parseFloat(el.style.getPropertyValue("--wak-call-y")) || 0;
    const r = el.getBoundingClientRect(), left = r.left - x, top = r.top - y;
    const nextX = Math.round(Math.max(6 - left, Math.min(0, innerWidth - 6 - (left + r.width))));
    const nextY = Math.round(Math.max(6 - top, Math.min(0, floor - 6 - (top + r.height))));
    if (nextX !== x) el.style.setProperty("--wak-call-x", nextX + "px");
    if (nextY !== y) el.style.setProperty("--wak-call-y", nextY + "px");
  }
  /** Czy dotknięcie naprawdę trafi w przycisk. */
  function touchable(btn) {
    const r = btn.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && (btn.contains(hit) || hit.contains(btn) && hit !== document.body && hit !== root);
  }
  function floats(panel, top) {
    for (let el = panel; el; el = el === top ? null : el.parentElement) if (/fixed|absolute/.test(getComputedStyle(el).position)) return true;
    return false;
  }
  /** Głośnik: przełącza go aplikacja (od następnego APK), ona też mówi, co naprawdę jest włączone. Starsza nie ma tej funkcji, więc przycisku nie ma. */
  let speaker = null;
  const loud = () => { try { return typeof window.WAk?.callSpeaker === "function" ? String(window.WAk.callSpeaker() || "") : ""; } catch (_) { return ""; } };
  function showSpeaker(inCall) {
    const state = inCall ? loud() : "";
    if (!state) { speaker?.remove(); speaker = null; return; }
    if (!speaker) {
      speaker = document.createElement("button");
      speaker.id = "wak-call-speaker";
      speaker.type = "button";
      speaker.addEventListener("click", () => {
        try { window.WAk.setCallSpeaker(loud() !== "on"); } catch (_) {}
        showSpeaker(talking());
      });
      document.body.appendChild(speaker);
    }
    const on = state === "on", text = on ? "🔊 Głośnik włączony" : "🔈 Głośnik";
    if (speaker.textContent !== text) speaker.textContent = text;
    speaker.setAttribute("aria-pressed", String(on));
    // Tuż nad oknem rozmowy, a gdy nad nim nie ma miejsca (pełny ekran), pod górną krawędzią.
    const box = (bar || document.querySelector("[data-wak-call-window]") || end)?.getBoundingClientRect();
    const top = box && box.height && box.top > 60 ? box.top - 48 : 64;
    speaker.style.top = Math.round(Math.max(8, Math.min(innerHeight - 52, top))) + "px";
  }
  let end = null, bar = null, timer = 0, hiddenFor = 0, blocked = 0;
  function hangUp() {
    const btn = findEnd(true);
    if (btn) btn.click(); // przycisk WhatsAppa, tylko po dotknięciu użytkownika
    // Gdy WhatsApp nie zareaguje, przeładowanie strony zawsze kończy rozmowę.
    setTimeout(() => { if (talking()) location.reload(); }, btn ? 4000 : 0);
    if (bar) bar.firstChild.textContent = "Rozłączam…";
  }
  function showBar(on) {
    if (on && !bar) {
      bar = document.createElement("div");
      bar.id = "wak-call-bar";
      const text = document.createElement("span"), button = document.createElement("button");
      text.textContent = "📞 Trwa rozmowa";
      button.type = "button";
      button.textContent = "Rozłącz";
      button.addEventListener("click", hangUp);
      bar.append(text, button);
      document.body.appendChild(bar);
    } else if (!on && bar) { bar.remove(); bar = null; }
  }
  function place() {
    clearTimeout(timer);
    timer = 0;
    const inCall = talking();
    if (!end?.isConnected || !(endScore(end) || rings(end))) {
      end = findEnd(inCall) || findRing();
      if (end && rings(end)) console.log("[WAk Rozmowa] ktoś dzwoni; okno " + (shows(end) ? "widoczne" : "było ukryte")); // bez nazwisk
    }
    const top = end && outer(end), old = document.querySelector("[data-wak-call-root]");
    let after = "";
    if (old && !top && !inCall) {
      lostAt ||= performance.now();
      after = afterwards(old);
      const box = document.querySelector("[data-wak-call-window]");
      if (after === "over" || after === "gone") (box || old).setAttribute("data-wak-call-window", after);
    } else lostAt = 0;
    if (old && old !== top && !after && !(inCall && !top)) clear("data-wak-call-root", "data-wak-call-window");
    const floor = floorTop(), below = Math.round(innerHeight - floor + 8) + "px";
    if ((top || bar || inCall) && root.style.getPropertyValue("--wak-call-b") !== below) root.style.setProperty("--wak-call-b", below);
    if (top) {
      if (!top.hasAttribute("data-wak-call-root")) top.setAttribute("data-wak-call-root", ""); // od tej chwili ukryta kolumna go nie chowa
      let panel = document.querySelector("[data-wak-call-window]");
      if (!panel || !top.contains(panel)) {
        const full = shows(end) && end.closest('[role="dialog"]') === null && top.getBoundingClientRect().height > innerHeight * 0.75 && !panelOf(end, top);
        panel = full ? null : panelOf(end, top) || top;
        panel?.setAttribute("data-wak-call-window", "");
      }
      if (/^(over|gone)$/.test(panel?.getAttribute("data-wak-call-window") || "")) panel.setAttribute("data-wak-call-window", ""); // następna rozmowa w tym samym oknie
      if (panel) {
        if (panel.getAttribute("data-wak-call-window") === "") {
          nudge(panel, floor);
          // Okno ułożone w zwykłej kolumnie weszłoby na nagłówek; niedotykalne trzeba wyciągnąć na wierzch.
          if (!floats(panel, top) || !shows(end) || blocked >= 2) panel.setAttribute("data-wak-call-window", "dock");
        }
      }
    }
    blocked = end && shows(end) && !touchable(end) ? blocked + 1 : 0;
    const visible = !!end && shows(end) && blocked < 3;
    // Krótkie zniknięcie to zwykłe przerysowanie, dopiero dłuższe wymaga własnego paska.
    hiddenFor = inCall && !visible ? hiddenFor + 1 : 0;
    showBar(inCall && !visible && (hiddenFor >= 2 || !!bar));
    showSpeaker(inCall);
    const open = visible || !!bar;
    if (root.classList.contains("wak-call-open") !== open) root.classList.toggle("wak-call-open", open);
    if (open) try { window.WAk?.setOverlayOpen?.(true); } catch (_) {} // pingwin nie może zasłaniać rozłączania
    if (end || inCall || after) timer = setTimeout(place, end || inCall ? 900 : 300);
  }
  // Okno rozmowy WhatsAppa da się przeciągać. Po naciśnięciu przycisku palcem „puszczenie” trafia w inny element, więc przeglądarka
  // nie wysyła kliknięcia: Odrzuć, Odbierz i Rozłącz milczały. Gdy po dotknięciu przycisku kliknięcie nie doszło, dosyłamy je, raz.
  let press = null, sent = null;
  const real = e => e.isTrusted || e.__wakTest === true;
  const off = btn => btn.disabled || btn.getAttribute("aria-disabled") === "true";
  window.addEventListener("pointerdown", e => {
    const btn = real(e) && e.isPrimary && e.pointerType !== "mouse" && e.target.closest?.('button, [role="button"]');
    press = btn && btn.closest("[data-wak-call-root]") ? { btn, x: e.clientX, y: e.clientY, at: performance.now(), done: false } : null;
  }, { capture: true, passive: true });
  window.addEventListener("pointercancel", () => { press = null; }, { capture: true, passive: true });
  window.addEventListener("click", e => {
    if (!real(e)) return;
    if (press?.btn.contains(e.target)) press.done = true;
    // Spóźnione prawdziwe kliknięcie po naszym byłoby drugim naciśnięciem.
    if (sent && sent.btn.contains(e.target) && !(press && press !== sent) && performance.now() - sent.at < 1500) { e.preventDefault(); e.stopImmediatePropagation(); sent = null; }
  }, true);
  window.addEventListener("pointerup", e => {
    const mine = press;
    if (!mine || !real(e) || Math.hypot(e.clientX - mine.x, e.clientY - mine.y) > 12 || performance.now() - mine.at > 900) { press = null; return; }
    setTimeout(() => {
      if (mine.done || press !== mine || !mine.btn.isConnected || off(mine.btn)) return;
      mine.done = true;
      sent = mine;
      mine.btn.click();
    }, 160);
  }, { capture: true, passive: true });

  let queued = 0, looked = -9999;
  new MutationObserver(records => {
    if (queued || timer || !records.some(r => r.addedNodes.length && !r.target.closest?.('#pane-side, [role="row"]'))) return;
    queued = setTimeout(() => { queued = 0; looked = performance.now(); place(); }, performance.now() - looked < 400 ? 300 : 60);
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", () => { if (timer) place(); });
  // Rozmowa może się zacząć bez żadnej zmiany w widocznej części strony.
  setInterval(() => { if (!timer && talking()) place(); }, 1500);
  place();
})();
