/* Połączenia w widoku WAka. Szara słuchawka: dotknięcie mówi, dlaczego nie działa, i proponuje
 * włączenie połączeń. Okno rozmowy: mieści się na ekranie i nie zasłania pola pisania.
 * Dodatek nie włącza przycisków, nie dzwoni, nie odbiera i nie rozłącza. */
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
  const END = /call-end|end-call|hang-?up|rozłącz|zakończ (połączenie|rozmowę)|end call|leave call|odrzuć|decline|reject call/i;
  const style = document.createElement("style");
  style.textContent = `
    [data-wak-call-window]{max-width:calc(100vw - 12px) !important;translate:var(--wak-call-x,0px) var(--wak-call-y,0px) !important}
    html.wak-call-open :is([data-wak-hub-shortcut="1"],#wak-fabs-wrap,#wak-calls-fab){opacity:0 !important;pointer-events:none !important}
    html.wak-call-open :is(#wak-fabs-wrap,#wak-calls-fab) *{pointer-events:none !important}`;
  (document.head || root).appendChild(style);

  const names = btn => [btn.getAttribute("aria-label"), btn.title, btn.querySelector("svg title")?.textContent,
    ...Array.from(btn.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon"))].join(" ");
  /** Czerwony przycisk ze słuchawką: po nazwie albo po kolorze, bo nazwy się zmieniają. */
  function isEndButton(btn) {
    const r = btn.getBoundingClientRect();
    if (r.width < 28 || r.height < 24 || r.width > 140) return false;
    if (END.test(names(btn))) return true;
    if (!btn.querySelector("svg, [data-icon]")) return false;
    for (const el of [btn, btn.firstElementChild]) {
      const m = el && /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(getComputedStyle(el).backgroundColor);
      if (m && +m[1] >= 190 && +m[2] <= 70 && +m[3] <= 110 && (m[4] === undefined || +m[4] > 0.6)) return true;
    }
    return false;
  }
  /** Największe pływające okno wokół przycisku. Nigdy część czatu ani listy. */
  function windowOf(btn) {
    let floating = null;
    for (let el = btn.parentElement; el && el !== document.body && el.id !== "app"; el = el.parentElement) {
      if (el.querySelector("#side, #main, #pane-side, #wak-bottom-nav")) break;
      const r = el.getBoundingClientRect(), position = getComputedStyle(el).position;
      if (r.height > innerHeight * 0.75) break; // rozmowa na całym ekranie układa się sama
      if ((position === "fixed" || position === "absolute") && r.width >= 180 && r.height >= 60) floating = el;
    }
    return floating;
  }
  function findWindow() {
    for (const btn of document.querySelectorAll('button, [role="button"]')) {
      if (btn.closest('#side, #main, #pane-side, #wak-bottom-nav, #wak-fabs-wrap, #wak-con-panel, [id^="wak-"]') || !isEndButton(btn)) continue;
      const found = windowOf(btn);
      if (found) return found;
    }
    return null;
  }
  let current = null, timer = 0, looked = -9999;
  function place() {
    const shown = current?.isConnected && current.getBoundingClientRect().width > 0 && Array.from(current.querySelectorAll('button, [role="button"]')).some(isEndButton);
    if (!shown) {
      if (current) { current.removeAttribute("data-wak-call-window"); current = null; }
      looked = performance.now();
      current = findWindow();
      current?.setAttribute("data-wak-call-window", "");
    }
    if (root.classList.contains("wak-call-open") !== !!current) root.classList.toggle("wak-call-open", !!current);
    clearTimeout(timer);
    timer = 0;
    if (!current) return;
    const x = parseFloat(current.style.getPropertyValue("--wak-call-x")) || 0, y = parseFloat(current.style.getPropertyValue("--wak-call-y")) || 0;
    const r = current.getBoundingClientRect(), left = r.left - x, top = r.top - y;
    // Nad polem pisania, a na liście nad dolnym paskiem.
    const floor = [document.querySelector("#main footer"), document.getElementById("wak-bottom-nav")].map(el => el?.getBoundingClientRect())
      .filter(b => b && b.width > 100 && b.height > 20 && b.top > innerHeight * 0.4 && b.top < innerHeight).reduce((min, b) => Math.min(min, b.top), innerHeight);
    const nextX = Math.round(Math.max(6 - left, Math.min(0, innerWidth - 6 - (left + r.width))));
    const nextY = Math.round(Math.max(6 - top, Math.min(0, floor - 6 - (top + r.height))));
    if (nextX !== x) current.style.setProperty("--wak-call-x", nextX + "px");
    if (nextY !== y) current.style.setProperty("--wak-call-y", nextY + "px");
    try { window.WAk?.setOverlayOpen?.(true); } catch (_) {} // pingwin nie może zasłaniać rozłączania
    timer = setTimeout(place, 1000);
  }
  let queued = 0;
  new MutationObserver(records => {
    if (queued || current || !records.some(r => r.addedNodes.length && !r.target.closest?.("#pane-side, [role=row]"))) return;
    queued = setTimeout(() => { queued = 0; place(); }, performance.now() - looked < 400 ? 300 : 60);
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", () => { if (current) place(); });
  place();
})();
