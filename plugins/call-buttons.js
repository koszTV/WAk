/* Szara słuchawka i kamera: WhatsApp wyłącza je w zwykłym trybie WAka. Dotknięcie mówi
 * dlaczego i proponuje tryb połączeń. Dodatek nie włącza przycisków i nie dzwoni. */
(() => {
  "use strict";
  if (window.__wakCallButtonsV1) return;
  window.__wakCallButtonsV1 = true;

  const HINT = "Połączenia: pingwin → WAk Call Diagnostics → Włącz tryb zgodności";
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
})();
