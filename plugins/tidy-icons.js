/* Chowane ikonki: pływające ikonki WAka po kilku sekundach bez dotyku chowają się do połowy za najbliższą krawędź i bledną.
 * Dotknięcie wysuwa ikonkę i działa od razu, przesuwanie też. Zapisanego miejsca ikonki nie zmieniamy, przesuwa się tylko obraz. */
(() => {
  "use strict";
  if (window.__wakTidyIcons) return;
  window.__wakTidyIcons = true;

  const ICONS = '[data-wak-hub-shortcut="1"]', MARK = "data-wak-tidy", HELD = "data-wak-tidy-held", REST = 4000, NEAR = 48;
  const style = document.createElement("style");
  style.textContent = `
    ${ICONS}[${MARK}]{transition:translate .28s ease,opacity .28s ease !important}
    ${ICONS}[${MARK}="edge"]{translate:var(--wak-tidy,0) 0 !important;opacity:.5 !important}
    ${ICONS}[${MARK}="stay"]{opacity:.5 !important}
    ${ICONS}[${HELD}]::after{content:"" !important;display:block !important;position:absolute !important;inset:-48px !important;background:none !important}
    ${ICONS}[${MARK}].has-unread{opacity:.85 !important}`;
  (document.head || document.documentElement).append(style);

  const timers = new Map();
  let held = null, grip = 0;
  function wake(el) {
    clearTimeout(timers.get(el));
    // Od razu, bez ruchu: ikonka zapamiętuje swoje miejsce w chwili dotknięcia.
    el.removeAttribute(MARK);
    el.style.removeProperty("--wak-tidy");
  }
  function hide(el) {
    if (!el.isConnected) { timers.delete(el); return; }
    if (el === held || el.hasAttribute(MARK)) return;
    const r = el.getBoundingClientRect();
    if (!r.width) { later(el); return; } // schowana przez otwarte okno
    const left = r.left, right = innerWidth - r.right, half = r.width * 0.5;
    if (Math.min(left, right) > NEAR) { el.setAttribute(MARK, "stay"); return; } // ktoś postawił ją na środku: tylko blednie
    el.style.setProperty("--wak-tidy", Math.round(left <= right ? -left - half : right + half) + "px");
    el.setAttribute(MARK, "edge");
  }
  function later(el) { clearTimeout(timers.get(el)); timers.set(el, setTimeout(hide, REST, el)); }
  const icons = () => document.querySelectorAll(ICONS);
  const again = () => icons().forEach(el => { if (el !== held) { wake(el); later(el); } });

  const start = e => {
    const el = e.target?.closest?.(ICONS);
    if (!el || el === held) return;
    held = el;
    const r = el.getBoundingClientRect();
    wake(el);
    // Ikonka wysuwa się spod palca. Bez tego kliknięcie nie trafiałoby już w nią.
    if (Math.abs(el.getBoundingClientRect().left - r.left) > 1) { el.setAttribute(HELD, ""); clearTimeout(grip); grip = setTimeout(() => el.removeAttribute(HELD), 1200); }
  };
  const end = () => { if (!held) return; const el = held; held = null; later(el); };
  for (const n of ["pointerdown", "touchstart"]) window.addEventListener(n, start, { capture: true, passive: true });
  for (const n of ["pointerup", "pointercancel", "touchend", "touchcancel"]) window.addEventListener(n, end, { capture: true, passive: true });
  let width = innerWidth;
  window.addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; again(); } }); // obrót, nie klawiatura

  // Ikonki dokładają się po starcie wprost do strony i bywają tworzone od nowa.
  const look = () => icons().forEach(el => { if (!timers.has(el)) later(el); });
  const watch = () => { new MutationObserver(list => { if (list.some(m => m.addedNodes.length)) look(); }).observe(document.body, { childList: true }); look(); };
  if (document.body) watch(); else document.addEventListener("DOMContentLoaded", watch, { once: true });
})();
