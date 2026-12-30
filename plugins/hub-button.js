/* Pingwin jako zwykły przycisk nad listą czatów, obok trzech kropek. Pływający pingwin wtedy znika.
 * Pływającego rysuje aplikacja i chowa go najwyżej na 3 sekundy, więc sygnał jest powtarzany. Gdy ten skrypt
 * nie działa albo przycisku nie udało się wstawić, pływający pingwin wraca sam: do Huba zawsze da się wejść. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakHubInList || typeof window.WAk?.openManager !== "function") return;
  const ID = "wak-hub-top", TAP = 'button, [role="button"], a, [tabindex]', NS = "http://www.w3.org/2000/svg", root = document.documentElement;
  const born = performance.now();
  let btn = null, missing = 0, good = false, judged = false;
  // Po powiadomieniu WAk otwiera się od razu w czacie i listy jeszcze nie widział. Wtedy liczy się to, co było ostatnio.
  const MEMORY = "wak_hub_in_list";
  let before = false;
  try { before = localStorage.getItem(MEMORY) === "1"; } catch (_) {}
  const judge = yes => { good = yes; if (judged && before === yes) return; judged = true; before = yes; try { localStorage.setItem(MEMORY, yes ? "1" : "0"); } catch (_) {} };

  const style = document.createElement("style");
  style.textContent = `#${ID}{box-sizing:border-box;flex:0 0 40px;width:40px;height:40px;min-width:0;margin:0;padding:8px;border:0;border-radius:50%;background-color:transparent;color:#fff;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;align-self:center}
    #${ID} svg{width:24px;height:24px;display:block;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
    #${ID}[data-place="over"]{position:fixed;z-index:3}
    html:not(.wak-mode-list) #${ID}[data-place="over"],html.wak-tab-calls #${ID}[data-place="over"],html.wak-overlay-open #${ID}[data-place="over"],html.wak-prof-on #${ID}[data-place="over"]{display:none}
    #${ID}[data-place="in"]{position:relative}
    #${ID}[data-news]::after{content:"";position:absolute;right:4px;top:4px;width:9px;height:9px;border-radius:50%;background:#38bdf8;box-shadow:0 0 0 2px #0b141a,0 0 7px rgba(56,189,248,.8);pointer-events:none}
    #${ID}:active{opacity:.55}#${ID}:focus-visible{outline:2px solid #7dd3fc}`;
  (document.head || root).append(style);

  function make() {
    const el = document.createElement("button"), svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    el.id = ID; el.type = "button"; el.setAttribute("aria-label", "Otwórz WAk Hub");
    svg.setAttribute("viewBox", "0 0 24 24");
    path.setAttribute("d", "M8 9.500C8 5.500 9.300 2.500 12 2.500s4 3 4 7c1 1.700 2.900 3.900 2.900 7.300l-2-1.300c.1 3.200-1.800 5-4.900 5s-5-1.800-4.900-5l-2 1.300C5.100 13.400 7 11.200 8 9.500zM10.300 9.800 12 11l1.700-1.200L12 8.900zM10.500 6.600v.1M13.500 6.600v.1M9.200 20.500l-1.700 1h3M14.800 20.500l1.700 1h-3");
    svg.append(path); el.append(svg);
    for (const n of ["touchstart", "pointerdown", "mousedown"]) el.addEventListener(n, e => e.stopPropagation(), { passive: true });
    el.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); window.WAk.openManager(); });
    return el;
  }
  const mid = r => r.top + r.height / 2;
  const names = el => [el.getAttribute("aria-label"), el.title, ...Array.from(el.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon")), el.querySelector("svg title")?.textContent].join(" ").toLowerCase();
  /** Przyciski w prawym górnym rogu listy czatów, od lewej. */
  function neighbours() {
    const app = document.getElementById("app");
    if (!app) return [];
    return Array.from(app.querySelectorAll(TAP)).filter(el => {
      if (el.id === ID || !el.querySelector("svg, [data-icon]") || el.querySelector(TAP) || el.closest('#main, #pane-side, .wak-rail-col, [data-wak-lrf-rail], [role="listitem"], [role="row"], [role="dialog"], .wak-hide-top-newchat, [id^="wak-"]')) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 18 || r.width > 72 || r.height < 18 || r.left < innerWidth * 0.5 || r.right > innerWidth + 2 || r.top < 0 || mid(r) > 72) return false;
      return !/szukaj|search|filtr|filter/.test(names(el));
    }).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
  }
  const inPlace = first => {
    const r = btn.getBoundingClientRect(), m = first.getBoundingClientRect();
    return r.width >= 30 && r.height >= 30 && Math.abs(mid(r) - mid(m)) <= 10 && r.right <= m.left + 6 && r.left > 60 && m.right <= innerWidth + 2;
  };
  function place(first, last) {
    btn ||= make();
    const color = getComputedStyle(first).color;
    if (btn.style.color !== color) btn.style.color = color;
    if (btn.isConnected && btn.dataset.place === "in" && btn.offsetWidth && inPlace(first)) return true;
    // Wspólny pojemnik obu przycisków: nowy staje w nim przed trzema kropkami.
    const before = last.getBoundingClientRect();
    let box = first.parentElement;
    while (box && last !== first && !box.contains(last)) box = box.parentElement;
    if (box && box.id !== "app") {
      let next = first;
      while (next.parentElement !== box) next = next.parentElement;
      btn.dataset.place = "in";
      btn.style.left = btn.style.top = "";
      box.insertBefore(btn, next);
      if (inPlace(first) && Math.abs(last.getBoundingClientRect().right - before.right) <= 4) return true;
    }
    // Nieznany układ: przycisk leży nad paskiem, w tym samym miejscu, a budowa strony zostaje nietknięta.
    btn.remove();
    btn.dataset.place = "over";
    document.body.append(btn);
    const m = first.getBoundingClientRect();
    btn.style.left = Math.round(m.left + m.width / 2 - 62) + "px";
    btn.style.top = Math.round(mid(m) - 20) + "px";
    return true;
  }
  const onList = () => !!document.getElementById("side") && !root.classList.contains("wak-mode-chat") && !["wak-tab-calls", "wak-prof-on", "wak-drawer-open", "wak-overlay-open"].some(c => root.classList.contains(c));
  function scan() {
    if (!onList()) return;
    const near = neighbours();
    if (near.length && near.length <= 3) { judge(place(near[0], near.at(-1))); missing = 0; }
    else if (!btn?.isConnected || !btn.offsetWidth) { if (++missing >= 6) judge(false); }
  }
  /** Czy pływający pingwin ma być schowany. Podczas ładowania najwyżej 20 sekund. */
  const active = () => good || !judged && before || (!document.getElementById("side") && performance.now() - born < 20000);
  const signal = () => { if (active() && document.visibilityState !== "hidden") try { window.WAk.setOverlayOpen(true); } catch (_) {} };

  let queued = 0;
  const later = () => { queued ||= setTimeout(() => { queued = 0; scan(); }, 120); };
  new MutationObserver(list => { if (list.some(m => m.addedNodes.length && !m.target.closest?.("#main, #pane-side"))) later(); }).observe(root, { childList: true, subtree: true });
  new MutationObserver(later).observe(root, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("wak-screen", scan);
  document.addEventListener("visibilitychange", signal);
  /** Niebieska kropka, gdy w Hubie czeka aktualizacja. Liczy ją aplikacja, od wersji 1.3.1. */
  let beat = 0;
  function news() {
    if (!btn || typeof window.WAk.packNews !== "function") return;
    let n = 0;
    try { n = Number(window.WAk.packNews()) || 0; } catch (_) {}
    if (btn.hasAttribute("data-news") === n > 0) return;
    btn.toggleAttribute("data-news", n > 0);
    btn.setAttribute("aria-label", n > 0 ? "Otwórz WAk Hub, są aktualizacje" : "Otwórz WAk Hub");
  }
  setInterval(() => { if (document.hidden) return; scan(); signal(); if (beat++ % 3 === 0) news(); }, 1000);
  Object.defineProperty(window, "__wakHubInList", { value: active });
  scan();
  signal();
})();
