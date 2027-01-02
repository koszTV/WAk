/* Płynne przejścia jak w zwykłym WhatsAppie: czat wjeżdża z prawej, a po wyjściu odjeżdża w prawo.
 * Ruch rysuje karta graficzna z obrazu ekranu, więc nie zacina się, gdy WhatsApp w tym czasie wczytuje rozmowę.
 * O zmianie ekranu decyduje mobile-view; ten skrypt tylko ją animuje. Gdy się nie da, ekran zmienia się od razu. */
(() => {
  "use strict";
  if (window.__wakSmooth) return;
  const root = document.documentElement, FLOAT = '[data-wak-hub-shortcut="1"]';
  const style = document.createElement("style");
  style.textContent = `
    html[data-wak-go]::view-transition-group(root){animation-duration:.27s}
    html[data-wak-go]::view-transition-image-pair(root){isolation:auto}
    html[data-wak-go]::view-transition-old(root),html[data-wak-go]::view-transition-new(root){mix-blend-mode:normal;opacity:1;animation-duration:.27s;animation-timing-function:cubic-bezier(.2,.75,.25,1);animation-fill-mode:both}
    html[data-wak-go="in"]::view-transition-new(root){animation-name:wak-go-from-right;z-index:2;box-shadow:-8px 0 24px rgba(0,0,0,.45)}
    html[data-wak-go="in"]::view-transition-old(root){animation-name:wak-go-back;z-index:1}
    html[data-wak-go="out"]::view-transition-old(root){animation-name:wak-go-to-right;z-index:2;box-shadow:-8px 0 24px rgba(0,0,0,.45)}
    html[data-wak-go="out"]::view-transition-new(root){animation-name:wak-go-front;z-index:1}
    html[data-wak-go]::view-transition{background:#000}
    @keyframes wak-go-from-right{from{transform:translateX(100%)}to{transform:none}}
    @keyframes wak-go-to-right{from{transform:none}to{transform:translateX(100%)}}
    @keyframes wak-go-back{from{transform:none;filter:none}to{transform:translateX(-26%);filter:brightness(.55)}}
    @keyframes wak-go-front{from{transform:translateX(-26%);filter:brightness(.55)}to{transform:none;filter:none}}
    #pane-side [data-wak-tapped]{background-color:rgba(148,163,184,.2) !important;border-radius:12px}
  `;
  (document.head || root).append(style);

  let busy = false, tapped = null;
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  /** Dodatki poprawiają nowy ekran, zanim będzie go widać. */
  const settle = () => window.dispatchEvent(new Event("wak-screen"));
  function release() { tapped?.removeAttribute("data-wak-tapped"); tapped = null; }

  /** kind: "in" (do rozmowy) albo "out" (na listę). change musi zmienić ekran od razu. Zwraca false, gdy ruchu nie będzie. */
  function run(kind, change) {
    if (busy || root.classList?.contains("wak-saver") || typeof document.startViewTransition !== "function" || document.visibilityState !== "visible" || calm?.matches) return false;
    let changed = false, over = false, transition = null;
    const floats = Array.from(document.querySelectorAll(FLOAT)).filter(el => el.offsetWidth);
    const apply = () => {
      if (changed) return;
      changed = true;
      release();
      try { change(); } finally { try { settle(); } catch (_) {} }
    };
    const end = () => {
      if (over) return;
      over = true;
      busy = false;
      clearTimeout(guard);
      if (!changed) apply();
      root.removeAttribute("data-wak-go");
      floats.forEach(el => el.style.removeProperty("view-transition-name"));
    };
    busy = true;
    root.setAttribute("data-wak-go", kind);
    // Ruchome ikonki stoją w miejscu, gdy ekran się przesuwa.
    floats.forEach((el, i) => el.style.setProperty("view-transition-name", "wak-float-" + i));
    // Przeglądarka nie oddała klatki na czas: zmień ekran bez ruchu, żeby nic nie czekało.
    const guard = setTimeout(() => { if (!changed) { apply(); try { transition?.skipTransition(); } catch (_) {} } }, 350);
    try {
      transition = document.startViewTransition(apply);
      transition.ready.catch(() => {});
      transition.updateCallbackDone.catch(() => {});
      transition.finished.then(end, end);
    } catch (_) { end(); }
    setTimeout(end, 1500);
    return true;
  }

  // Dotknięta rozmowa podświetla się od razu, zanim WhatsApp ją wczyta.
  document.addEventListener("click", e => {
    const row = e.target?.closest?.('#pane-side [role="listitem"], #pane-side [role="row"]');
    if (!row || e.target.closest("button")) return;
    release();
    tapped = row;
    row.setAttribute("data-wak-tapped", "");
    setTimeout(() => { if (tapped === row) release(); }, 1200);
  }, true);

  Object.defineProperty(window, "__wakSmooth", { value: { run } });
})();
