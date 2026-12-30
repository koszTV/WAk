(() => {
  if (window.__wakProfileFixV20) return;
  if (typeof window.__wakProfileFixStop === "function") {
    try { window.__wakProfileFixStop(); } catch {}
  }
  window.__wakProfileFixV20 = true;

  ["wak-profile-fix-style", "wak-prof-sub-back", "wak-prof-backdrop"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });

  const style = document.createElement("style");
  style.id = "wak-profile-fix-style";
  style.textContent = `
    :root {
      --wak-prof-nav-h: 64px;
      --wak-prof-h: calc(100dvh - 64px);
    }

    /* Dolny pasek nawigacji zawsze widoczny ponad panelami Profilu */
    html.wak-v62.wak-prof-on #wak-bottom-nav {
      z-index: 9000 !important;
      background-color: var(--wak-bar-bg, #111b21) !important;
    }
    html.wak-v62.wak-mode-list.wak-prof-on.wak-prof-nokbd #wak-bottom-nav,
    html.wak-v62.wak-kbd-open.wak-prof-on.wak-prof-nokbd #wak-bottom-nav,
    html.wak-v62.wak-drawer-open.wak-prof-on.wak-prof-nokbd #wak-bottom-nav,
    html.wak-v62.wak-mode-list.wak-drawer-open.wak-prof-on.wak-prof-nokbd #wak-bottom-nav {
      display: flex !important;
      visibility: visible !important;
      opacity: 1 !important;
    }

    /* Chirurgiczne ukrycie WYŁĄCZNIE czystej karty "Pobierz WhatsApp" lub cofniętej prawej kolumny split-view */
    html.wak-v62.wak-prof-on .wak-prof-hide-splash,
    html.wak-v62.wak-prof-on .wak-prof-hide-splash.wak-pane-full,
    html.wak-v62.wak-prof-on .wak-prof-sub-hidden,
    html.wak-v62.wak-prof-on .wak-prof-sub-hidden.wak-pane-full {
      display: none !important;
      visibility: hidden !important;
      width: 0 !important;
      height: 0 !important;
      flex: 0 0 0px !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }

    /* Neutralizacja WYŁĄCZNIE przezroczystych nakładek (np. z=100), które przechwytują kliknięcia */
    html.wak-v62.wak-prof-on .wak-prof-cover-pass {
      pointer-events: none !important;
    }

    /* Przodkowie aktywnych paneli: pełna neutralizacja .wak-pane-hide i zdjęcie pułapek stacking-context */
    html.wak-v62.wak-prof-on .wak-prof-anc,
    html.wak-v62.wak-prof-on .wak-prof-anc.wak-pane-hide {
      display: flex !important;
      visibility: visible !important;
      opacity: 1 !important;
      isolation: auto !important;
      transform: none !important;
      translate: none !important;
      scale: none !important;
      rotate: none !important;
      filter: none !important;
      backdrop-filter: none !important;
      perspective: none !important;
      contain: none !important;
      container-type: normal !important;
      mix-blend-mode: normal !important;
      mask: none !important;
      -webkit-mask: none !important;
      clip-path: none !important;
      content-visibility: visible !important;
      will-change: auto !important;
      overflow: visible !important;
      pointer-events: auto !important;
    }
    html.wak-v62.wak-prof-on .wak-prof-anc.wak-pane-hide {
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100vw !important;
      height: 100% !important;
      max-height: none !important;
      flex: 1 1 auto !important;
    }

    html.wak-v62.wak-prof-on .wak-prof-branch-pos {
      position: relative !important;
    }

    /* === DWUWARSTWOWY UKŁAD PROFILU ===
       1) Menu Profilu (z-index: 8200)
       2) Podsekcja (Edycja profilu / Konto / Bezpieczeństwo / Prywatność / Czaty / Motyw czatu / Pomoc) (z-index: 8260) */
    html.wak-v62.wak-prof-on .wak-prof-stage,
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-pane-hide,
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-menu-fit,
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-hf-menu {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      bottom: auto !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 100vw !important;
      height: var(--wak-prof-h, calc(100dvh - 64px)) !important;
      max-height: var(--wak-prof-h, calc(100dvh - 64px)) !important;
      flex: 1 1 auto !important;
      z-index: 8200 !important;
      margin: 0 !important;
      padding: 0 !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      transform: none !important;
      box-sizing: border-box !important;
      background-color: var(--wak-app-bg, #111b21) !important;
      display: flex !important;
      flex-direction: column !important;
      visibility: visible !important;
      opacity: 1 !important;
      pointer-events: auto !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch !important;
      isolation: isolate !important;
    }

    html.wak-v62.wak-prof-on .wak-prof-stage.wak-prof-sub-stage,
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-prof-sub-stage.wak-pane-hide,
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-prof-sub-stage.wak-hf-menu {
      z-index: 8260 !important;
      background-color: var(--wak-app-bg, #111b21) !important;
    }

    /* Okno "Informacje" (About / Share a thought) wyśrodkowane równo z marginesami */
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-prof-info-stage {
      z-index: 8320 !important;
      padding: 16px 12px 16px 12px !important;
      align-items: center !important;
      justify-content: flex-start !important;
      background-color: rgba(11, 20, 26, 0.96) !important;
    }
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-prof-info-stage > div:not(.wak-prof-hide-splash) {
      width: 100% !important;
      max-width: calc(100vw - 24px) !important;
      min-width: 0 !important;
      margin: 0 auto !important;
      left: 0 !important;
      right: 0 !important;
      transform: none !important;
      position: relative !important;
      flex: 0 1 auto !important;
      min-height: 0 !important;
      border-radius: 16px !important;
      box-sizing: border-box !important;
    }

    /* Pełne nadpisanie .wak-pane-hide z v6.2 wewnątrz panelu Profilu */
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-pane-hide:not(.wak-prof-hide-splash):not(.wak-prof-sub-hidden) {
      display: flex !important;
      visibility: visible !important;
      opacity: 1 !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      height: auto !important;
      max-height: none !important;
      flex: 1 1 auto !important;
      overflow: visible !important;
      pointer-events: auto !important;
    }

    /* Neutralizacja omyłkowego .wak-hf-menu / .wak-menu-fit wewnątrz podsekcji (fix na pływającą kartę w Konto) */
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-hf-menu:not([role="menu"]):not([role="listbox"]):not([role="dialog"]),
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-menu-fit:not([role="menu"]):not([role="listbox"]):not([role="dialog"]) {
      position: revert !important;
      left: revert !important;
      top: revert !important;
      right: revert !important;
      bottom: revert !important;
      z-index: revert !important;
      box-shadow: revert !important;
      border-radius: revert !important;
      transform: revert !important;
      max-height: revert !important;
      width: 100% !important;
      max-width: 100% !important;
    }

    /* Chirurgiczne klasy naprawcze:
       - .wak-prof-fix-h TYLKO dla pełnego kontenera CAŁEJ strony (nagłówek + treść), NIGDY dla samego nagłówka
       - .wak-prof-fix-hdr-h dla zwiniętego do 0px nagłówka: kompaktowy, na samej górze (flex: 0 0 auto) */
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-prof-fix-w {
      width: 100% !important;
      min-width: 100% !important;
      max-width: 100% !important;
      overflow-x: visible !important;
    }
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-prof-fix-h {
      height: 100% !important;
      min-height: 100% !important;
      flex: 1 1 auto !important;
      overflow-y: auto !important;
    }
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-prof-fix-body-h {
      height: auto !important;
      min-height: 180px !important;
      flex: 1 1 auto !important;
      overflow-y: auto !important;
    }
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-prof-fix-hdr-h {
      height: auto !important;
      min-height: 48px !important;
      max-height: 84px !important;
      flex: 0 0 auto !important;
      overflow: visible !important;
    }
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-prof-fix-show {
      display: flex !important;
      flex-direction: column !important;
    }
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-prof-fix-vis {
      opacity: 1 !important;
      visibility: visible !important;
      transform: none !important;
      pointer-events: auto !important;
    }
    html.wak-v62.wak-prof-on .wak-prof-stage .wak-prof-fix-title {
      flex: 1 1 auto !important;
      width: auto !important;
      min-width: 120px !important;
      max-width: 100% !important;
      overflow: visible !important;
      visibility: visible !important;
      opacity: 1 !important;
    }

    /* Nagłówek <header> w podsekcjach ZAWSZE kompaktowy na samej górze (nigdy nie rozciąga się na pół ekranu) */
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-prof-sub-stage:not(.wak-prof-info-stage) header {
      flex: 0 0 auto !important;
      height: auto !important;
      min-height: 54px !important;
      max-height: 84px !important;
      margin-top: 0 !important;
      padding-top: 8px !important;
      padding-bottom: 8px !important;
    }

    /* Bezpośrednie kontenery panelu dostają pełną szerokość (nie ściskamy ikon w nagłówkach) */
    html.wak-v62.wak-prof-on .wak-prof-stage:not(.wak-prof-info-stage) > div:not(.wak-prof-hide-splash),
    html.wak-v62.wak-prof-on .wak-prof-stage:not(.wak-prof-info-stage) > section:not(.wak-prof-hide-splash),
    html.wak-v62.wak-prof-on .wak-prof-stage:not(.wak-prof-info-stage) > header {
      width: 100% !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
      box-sizing: border-box !important;
    }

    /* Jeśli podsekcja ma 1 główny wrapper -> nie pozwól mu zwinąć się do 0px wysokości */
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-prof-sub-stage:not(.wak-prof-info-stage) > div:only-child {
      flex: 1 1 auto !important;
      min-height: 100% !important;
      height: 100% !important;
    }

    html.wak-v62.wak-prof-on .wak-prof-stage div,
    html.wak-v62.wak-prof-on .wak-prof-stage section,
    html.wak-v62.wak-prof-on .wak-prof-stage header,
    html.wak-v62.wak-prof-on .wak-prof-stage ul,
    html.wak-v62.wak-prof-on .wak-prof-stage li,
    html.wak-v62.wak-prof-on .wak-prof-stage input,
    html.wak-v62.wak-prof-on .wak-prof-stage textarea {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-prof-on .wak-prof-stage.wak-prof-sub-stage:not(.wak-prof-info-stage) > div:first-child {
      margin-top: 0 !important;
      padding-top: 0 !important;
      border-radius: 0 !important;
    }

    /* Menu rozwijane wewnątrz Profilu (zmiana zdjęcia, motyw) zawsze nad panelami */
    html.wak-v62.wak-prof-on [role="menu"]:not(.wak-prof-stage),
    html.wak-v62.wak-prof-on [role="listbox"]:not(.wak-prof-stage),
    html.wak-v62.wak-prof-on body > .wak-menu-fit:not(.wak-prof-stage),
    html.wak-v62.wak-prof-on body > .wak-hf-menu:not(.wak-prof-stage) {
      z-index: 9500 !important;
    }

    /* === OKNA DIALOGOWE W PROFILU (np. [role="dialog"] / "Informacje" / "Motyw" / "Skróty klawiszowe") === */
    html.wak-v62.wak-prof-on [data-animate-modal-backdrop="true"],
    html.wak-v62.wak-prof-on .wak-prof-dialog-bg {
      position: fixed !important;
      inset: 0 !important;
      z-index: 2147483100 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      padding: 16px 12px !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-prof-on [data-animate-modal-popup="true"],
    html.wak-v62.wak-prof-on .wak-prof-dialog {
      position: relative !important;
      z-index: 2147483101 !important;
      width: calc(100vw - 24px) !important;
      max-width: calc(100vw - 24px) !important;
      min-width: 0 !important;
      height: auto !important;
      max-height: calc(100dvh - 36px) !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      transform: none !important;
      left: 0 !important;
      right: 0 !important;
      margin: 0 auto !important;
      top: auto !important;
      bottom: auto !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-prof-on [data-animate-modal-popup="true"] .wak-hf-edit-row,
    html.wak-v62.wak-prof-on .wak-prof-dialog .wak-hf-edit-row {
      display: revert !important;
      flex-direction: revert !important;
      align-items: revert !important;
      gap: revert !important;
      padding: revert !important;
      overflow: revert !important;
    }
    html.wak-v62.wak-prof-on [data-animate-modal-popup="true"] .wak-hf-edit-grow,
    html.wak-v62.wak-prof-on .wak-prof-dialog .wak-hf-edit-grow,
    html.wak-v62.wak-prof-on [data-animate-modal-popup="true"] .wak-hf-edit-action,
    html.wak-v62.wak-prof-on .wak-prof-dialog .wak-hf-edit-action,
    html.wak-v62.wak-prof-on [data-animate-modal-popup="true"] .wak-hf-edit-inner,
    html.wak-v62.wak-prof-on .wak-prof-dialog .wak-hf-edit-inner,
    html.wak-v62.wak-prof-on [data-animate-modal-popup="true"] .wak-hf-edit-textbox,
    html.wak-v62.wak-prof-on .wak-prof-dialog .wak-hf-edit-textbox,
    html.wak-v62.wak-prof-on [data-animate-modal-popup="true"] .wak-hf-edit-widefix,
    html.wak-v62.wak-prof-on .wak-prof-dialog .wak-hf-edit-widefix {
      flex: revert !important;
      width: revert !important;
      max-width: 100% !important;
      min-width: 0 !important;
      max-height: revert !important;
      margin: revert !important;
      overflow: revert !important;
    }

    /* Lista w podsekcji (np. Konto) na całą szerokość zamiast pływającej karty */
    html.wak-v62.wak-prof-on .wak-prof-stage [data-wak-prof-wide="1"] {
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
    }
    html.wak-v62.wak-prof-on .wak-prof-stage [data-wak-prof-card="1"] {
      max-height: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      background-color: transparent !important;
    }

    /* Okno "Informacje": jedno tło, bez szarego pasa i węższej kolumny w środku */
    html.wak-v62 [data-wak-prof-about="1"],
    html.wak-v62.wak-prof-on .wak-prof-stage.wak-prof-info-stage[data-wak-prof-about="1"] {
      background-color: var(--wak-surface, #1f2c34) !important;
    }
    html.wak-v62 [data-wak-prof-about="1"] [data-wak-prof-flat="1"] {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
      background-color: transparent !important;
    }

    /* Pływający przycisk powrotu (tylko gdy podsekcja nie ma własnej strzałki) */
    #wak-prof-sub-back {
      position: fixed;
      left: 10px;
      top: 10px;
      z-index: 9600;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: none;
      background: rgba(31, 44, 52, 0.94);
      color: #e9edef;
      display: none;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
      cursor: pointer;
      touch-action: manipulation;
    }
    #wak-prof-sub-back:active {
      transform: scale(0.92);
    }
  `;
  (document.head || document.documentElement).appendChild(style);

  const subBackBtn = document.createElement("button");
  subBackBtn.id = "wak-prof-sub-back";
  subBackBtn.type = "button";
  subBackBtn.setAttribute("aria-label", "Wróć do Profilu");
  subBackBtn.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>`;

  let subView = "menu"; // "menu" | "detail"
  let userBackToMenu = false;
  let backLockUntil = 0;
  let lastHadSplit = false;
  let allowKeyboardUntil = 0;
  let isApplying = false;
  let lastLoggedSig = "";
  let lastCoverSig = "";
  let lastFixSig = "";
  let lastBlankLogAt = 0;
  let enteredProfileAt = 0;
  let rafId = 0;
  let backFallbackTimer = 0;
  let checkTimer = 0;
  let runWindowStart = 0;
  let runCountInWindow = 0;
  let throttleTimer = 0;

  let stagedMenu = null;
  let stagedSub = null;
  let hiddenSplitSub = null;
  let observer = null;
  let stageAttrObserver = null;
  const managedAncestors = new Set();
  const managedAncInline = new Map();
  const managedLiftedBranches = new Set();
  const managedCovers = new Set();
  const managedSplash = new Set();
  const managedInnerFix = new Set();

  function drainOwnMutations() {
    if (observer && typeof observer.takeRecords === "function") {
      try { observer.takeRecords(); } catch {}
    }
    if (stageAttrObserver && typeof stageAttrObserver.takeRecords === "function") {
      try { stageAttrObserver.takeRecords(); } catch {}
    }
  }

  function lockStageGeometry(el) {
    if (!el || !el.classList.contains("wak-prof-stage")) return;
    if (el.classList.contains("wak-menu-fit")) el.classList.remove("wak-menu-fit");
    if (el.classList.contains("wak-hf-menu")) el.classList.remove("wak-hf-menu");
    if (el.classList.contains("wak-modal-fit")) el.classList.remove("wak-modal-fit");
    if (el.classList.contains("wak-pane-hide")) el.classList.remove("wak-pane-hide");

    const wantZ = el.classList.contains("wak-prof-info-stage")
      ? "8320"
      : (el.classList.contains("wak-prof-sub-stage") ? "8260" : "8200");

    const props = [
      ["position", "fixed"],
      ["left", "0px"],
      ["top", "0px"],
      ["right", "0px"],
      ["bottom", "auto"],
      ["width", "100vw"],
      ["max-width", "100vw"],
      ["min-width", "100vw"],
      ["height", "var(--wak-prof-h, calc(100dvh - 64px))"],
      ["max-height", "var(--wak-prof-h, calc(100dvh - 64px))"],
      ["flex", "1 1 auto"],
      ["transform", "none"],
      ["opacity", "1"],
      ["visibility", "visible"],
      ["pointer-events", "auto"],
      ["z-index", wantZ]
    ];
    for (const [k, v] of props) {
      if (el.style.getPropertyValue(k) !== v || el.style.getPropertyPriority(k) !== "important") {
        el.style.setProperty(k, v, "important");
      }
    }
  }

  function refreshStageAttrObserver() {
    if (!stageAttrObserver) {
      stageAttrObserver = new MutationObserver(mutations => {
        if (isApplying || !isProfileTabActive()) return;
        isApplying = true;
        try {
          for (const m of mutations) {
            const el = m.target;
            if (el && el.nodeType === 1 && el.classList.contains("wak-prof-stage")) {
              lockStageGeometry(el);
            }
          }
        } finally {
          drainOwnMutations();
          isApplying = false;
        }
      });
    }
    stageAttrObserver.disconnect();
    [stagedMenu, stagedSub].forEach(el => {
      if (el && el.isConnected) {
        stageAttrObserver.observe(el, { attributes: true, attributeFilter: ["style", "class"] });
      }
    });
  }

  function unstageEl(el) {
    if (!el) return;
    el.classList.remove("wak-prof-stage", "wak-prof-sub-stage", "wak-prof-info-stage");
    ["position", "left", "top", "right", "bottom", "width", "max-width", "min-width", "height", "max-height", "flex", "transform", "opacity", "visibility", "pointer-events", "z-index"].forEach(k => {
      el.style.removeProperty(k);
    });
  }

  function clearAncInline(el) {
    const props = managedAncInline.get(el);
    if (props) {
      props.forEach(p => el.style.removeProperty(p));
      managedAncInline.delete(el);
    }
  }

  function clearLiftedBranches() {
    managedLiftedBranches.forEach(el => {
      el.classList.remove("wak-prof-branch-pos");
      el.style.removeProperty("z-index");
    });
    managedLiftedBranches.clear();
  }

  function clearBlockedCovers() {
    managedCovers.forEach(el => {
      el.classList.remove("wak-prof-cover-pass");
    });
    managedCovers.clear();
  }

  function clearInnerFixes() {
    managedInnerFix.forEach(el => {
      el.classList.remove("wak-prof-fix-w", "wak-prof-fix-h", "wak-prof-fix-body-h", "wak-prof-fix-hdr-h", "wak-prof-fix-show", "wak-prof-fix-vis", "wak-prof-fix-title");
    });
    managedInnerFix.clear();
  }

  function clearHiddenSplitSub() {
    if (hiddenSplitSub) {
      hiddenSplitSub.classList.remove("wak-prof-sub-hidden");
      hiddenSplitSub = null;
    }
  }

  function clearStages() {
    if (stageAttrObserver) stageAttrObserver.disconnect();
    unstageEl(stagedMenu);
    unstageEl(stagedSub);
    stagedMenu = null;
    stagedSub = null;
    clearHiddenSplitSub();
    clearLiftedBranches();
    clearBlockedCovers();
    clearInnerFixes();
    managedAncestors.forEach(el => {
      el.classList.remove("wak-prof-anc");
      clearAncInline(el);
    });
    managedAncestors.clear();
  }

  function clearSplash() {
    managedSplash.forEach(el => el.classList.remove("wak-prof-hide-splash"));
    managedSplash.clear();
  }

  function releaseInputLocks() {
    document.querySelectorAll('[data-wak-prof-nolock="1"]').forEach(el => {
      if (el.getAttribute("inputmode") === "none") el.removeAttribute("inputmode");
      if (el.dataset.wakProfRo === "1") {
        el.readOnly = false;
        delete el.dataset.wakProfRo;
      }
      delete el.dataset.wakProfNolock;
    });
  }

  function clearAll() {
    isApplying = true;
    try {
      if (backFallbackTimer) { clearTimeout(backFallbackTimer); backFallbackTimer = 0; }
      if (checkTimer) { clearTimeout(checkTimer); checkTimer = 0; }
      if (throttleTimer) { clearTimeout(throttleTimer); throttleTimer = 0; }
      document.documentElement.classList.remove("wak-prof-on", "wak-prof-nokbd", "wak-prof-detail");
      clearStages();
      clearSplash();
      document.querySelectorAll(".wak-prof-dialog, .wak-prof-dialog-bg").forEach(el => {
        el.classList.remove("wak-prof-dialog", "wak-prof-dialog-bg");
      });
      releaseInputLocks();
      subBackBtn.style.display = "none";
      subView = "menu";
      userBackToMenu = false;
      backLockUntil = 0;
      lastHadSplit = false;
      enteredProfileAt = 0;
      lastLoggedSig = "";
      lastCoverSig = "";
      lastFixSig = "";
    } finally {
      drainOwnMutations();
      isApplying = false;
    }
  }

  function isProfileTabActive() {
    const cl = document.documentElement.classList;
    if (!cl.contains("wak-mode-list")) return false;
    const tab = document.querySelector('#wak-bottom-nav .wbn-tab[data-tab="profile"]');
    return !!(tab && tab.classList.contains("is-active"));
  }

  function isOwnChrome(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE" || el.tagName === "LINK") return true;
    if (
      el.id === "wak-bottom-nav" ||
      el.id === "wak-fabs-wrap" ||
      el.id === "wak-calls-fab" ||
      el.id === "wak-con-btn" ||
      el.id === "wak-con-panel" ||
      el.id === "wak-log-btn" ||
      el.id === "wak-log-modal" ||
      el.id === "wak-hf-send-btn" ||
      el.id === "wak-prof-sub-back" ||
      el.id === "wa-tux-hub-btn"
    ) {
      return true;
    }
    if (el.classList.contains("wak-rail-col") || el.dataset.wakRole === "rail" || el.classList.contains("wak-hf-shield")) {
      return true;
    }
    return false;
  }

  function isIgnoredChrome(el) {
    if (isOwnChrome(el)) return true;
    if (
      el.getAttribute("role") === "dialog" ||
      el.getAttribute("role") === "menu" ||
      el.getAttribute("role") === "listbox" ||
      el.hasAttribute("data-animate-modal-backdrop") ||
      el.hasAttribute("data-animate-modal-popup") ||
      el.classList.contains("wak-modal-backdrop")
    ) {
      return true;
    }
    return false;
  }

  function isInsideForbidden(el) {
    return !!(
      el &&
      el.closest &&
      el.closest(
        "#pane-side, #main, .wak-rail-col, [data-wak-role='rail'], #wak-bottom-nav, #wak-con-btn, #wak-con-panel, #wak-log-btn, #wak-log-modal, #wak-hf-send-btn, #wak-prof-sub-back, #wa-tux-hub-btn, [role='dialog'], [role='menu'], [role='listbox'], [data-animate-modal-backdrop='true'], [data-animate-modal-popup='true']"
      )
    );
  }

  function containsChatOrMain(el) {
    if (!el) return false;
    return el.id === "pane-side" || el.id === "main" || !!el.querySelector("#pane-side, #main");
  }

  function countSettingsMenuHits(text) {
    const t = (text || "").toLowerCase();
    const groups = [
      ["konto", "account"],
      ["prywatnoś", "privacy"],
      ["czaty", "chats"],
      ["powiadomienia", "notifications"],
      ["skróty klawiszowe", "keyboard shortcuts"],
      ["wyloguj", "log out"],
      ["pomoc", "help"],
      ["profil", "profile"]
    ];
    let hits = 0;
    for (const pair of groups) {
      if (pair.some(k => t.includes(k))) hits++;
    }
    return hits;
  }

  function hasSettingsSubtitleSignature(text) {
    const t = (text || "").toLowerCase();
    const subs = [
      "imię, zdjęcie profilowe",
      "powiadomienia zabezpieczeń, informacje o koncie",
      "zablokowane kontakty, znikające wiadomości",
      "motyw, tapeta, ustawienia czatu",
      "wiadomości, grupy, rozmowy, dźwięki",
      "szybkie działania"
    ];
    let n = 0;
    for (const s of subs) {
      if (t.includes(s)) n++;
    }
    return n >= 2;
  }

  function hasMainMenuExclusiveItem(text) {
    const t = (text || "").toLowerCase();
    return (
      hasSettingsSubtitleSignature(t) ||
      t.includes("wyloguj") ||
      t.includes("log out") ||
      t.includes("skróty klawiszowe") ||
      t.includes("keyboard shortcuts")
    );
  }

  function isChatListChrome(el) {
    if (!el) return false;
    if (el.id === "pane-side" || (el.closest && el.closest("#pane-side"))) return true;
    const t = (el.textContent || "").toLowerCase();
    if (hasMainMenuExclusiveItem(t)) return false;
    if (t.includes("wyszukaj lub rozpocznij nowy czat") || t.includes("search or start new chat")) return true;
    if (t.includes("wszystkie") && (t.includes("ulubione") || t.includes("nieprzeczytane"))) return true;
    if (t.includes("all") && t.includes("unread") && t.includes("favorites")) return true;
    return false;
  }

  function isEditableEl(el) {
    return !!(el && el.nodeType === 1 && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable));
  }

  function hasDownloadSplashText(text) {
    const t = (text || "").toLowerCase();
    return (
      t.includes("pobierz whatsapp") ||
      t.includes("download whatsapp") ||
      t.includes("pobierz aplikację") ||
      t.includes("używaj whatsapp na komputerze") ||
      t.includes("lepsza wydajność, powiadomienia") ||
      t.includes("send and receive messages without keeping your phone")
    );
  }

  function hasAnyProfileOrSubText(text) {
    const t = (text || "").toLowerCase();
    return (
      t.includes("edycja profilu") ||
      t.includes("twoje imię") ||
      t.includes("numer telefonu") ||
      t.includes("nazwa użytkownika") ||
      t.includes("powiadomienia zabezpieczeń") ||
      t.includes("ostatnio widziano") ||
      t.includes("domyślny motyw czatu") ||
      t.includes("motyw czatu") ||
      t.includes("centrum pomocy") ||
      t.includes("wyloguj") ||
      t.includes("current mood") ||
      t.includes("share a thought") ||
      t.includes("what's happening") ||
      t.includes("informacje") ||
      t.includes("moje kontakty")
    );
  }

  function isInfoDialogContent(el) {
    if (!el) return false;
    const t = (el.textContent || "").toLowerCase();
    if (
      t.includes("edycja profilu") ||
      t.includes("edit profile") ||
      t.includes("numer telefonu") ||
      t.includes("phone number") ||
      t.includes("nazwa użytkownika") ||
      t.includes("twoje imię") ||
      t.includes("moje kontakty") ||
      t.includes("ostatnio widziano")
    ) {
      return false;
    }
    return (
      (t.includes("informacje") || t.includes("about")) &&
      (t.includes("czas trwania") || t.includes("widoczność w czatach") || t.includes("mogę rozmawiać") || t.includes("duration") || t.includes("wybierz z listy"))
    );
  }

  function countControls(el) {
    if (!el) return 0;
    return el.querySelectorAll(
      'button, [role="button"], [role="listitem"], [role="switch"], [role="checkbox"], [role="radio"], [role="radiogroup"], [role="option"], [role="menuitem"], [role="tab"], input, textarea, select, [contenteditable="true"], a'
    ).length;
  }

  const BACK_SEL =
    '[data-icon*="back" i], [data-icon*="arrow-left" i], [data-icon*="chevron-left" i], [aria-label="Wstecz"], [aria-label="Back"], [aria-label*="Wstecz" i], [aria-label*="Powrót" i], [aria-label*="Cofnij" i], [aria-label*="Wróć" i]';

  function findBackIconIn(scope) {
    if (!scope) return null;
    const byAttr = scope.querySelector(BACK_SEL);
    if (byAttr) return byAttr;
    const titles = scope.querySelectorAll("svg title");
    for (const tt of titles) {
      const s = (tt.textContent || "").trim().toLowerCase();
      if (s.includes("arrow-back") || s.includes("arrow-left") || s === "back" || s.includes("ic-back")) {
        return tt.closest('button, [role="button"]') || tt.parentElement;
      }
    }
    return null;
  }

  function findAllBackAnchors(scopeRoot, menuPanel) {
    const out = [];
    const seen = new Set();
    const addIfOk = el => {
      if (!el || isInsideForbidden(el) || isChatListChrome(el)) return;
      const btn = (el.closest && el.closest('button, [role="button"]')) || el;
      if (seen.has(btn)) return;
      if (menuPanel && menuPanel.contains(btn)) return;
      seen.add(btn);
      out.push(btn);
    };

    scopeRoot.querySelectorAll(BACK_SEL).forEach(addIfOk);
    scopeRoot.querySelectorAll("svg title").forEach(tt => {
      const s = (tt.textContent || "").trim().toLowerCase();
      if (s.includes("arrow-back") || s.includes("arrow-left") || s === "back" || s.includes("ic-back")) {
        addIfOk(tt.closest('button, [role="button"]') || tt.parentElement);
      }
    });
    return out;
  }

  function hasNativeBackButton(scope) {
    return !!findBackIconIn(scope);
  }

  function isBackClickTarget(target) {
    if (!target || !target.closest) return false;
    if (target.closest(BACK_SEL)) return true;

    const btn = target.closest('button, [role="button"]');
    if (btn) {
      const titles = btn.querySelectorAll("svg title");
      for (const tt of titles) {
        const s = (tt.textContent || "").trim().toLowerCase();
        if (s.includes("arrow-back") || s.includes("arrow-left") || s === "back" || s.includes("ic-back")) {
          return true;
        }
      }
      if (stagedSub && !stagedSub.classList.contains("wak-prof-info-stage") && stagedSub.contains(btn)) {
        const r = btn.getBoundingClientRect();
        if (r.left < 68 && r.top < 105 && r.width <= 64 && r.height <= 64 && btn.querySelector("svg")) {
          const btnTxt = (btn.textContent || "").toLowerCase();
          if (!btnTxt.includes("close")) return true;
        }
      }
    }
    return false;
  }

  function isPureDownloadSplash(el) {
    if (!el || containsChatOrMain(el)) return false;
    const txt = (el.textContent || "").trim();
    if (!txt || txt.length > 480) return false;
    if (!hasDownloadSplashText(txt)) return false;
    if (hasMainMenuExclusiveItem(txt) || countSettingsMenuHits(txt) >= 3) return false;
    if (hasAnyProfileOrSubText(txt)) return false;
    if (findBackIconIn(el)) return false;
    if (el.querySelector('input, textarea, [contenteditable="true"], [role="listitem"], [role="switch"], [role="radio"]')) return false;
    return true;
  }

  function isDesktopPlaceholder(el) {
    if (isPureDownloadSplash(el)) return true;
    if (!el || containsChatOrMain(el) || isChatListChrome(el)) return false;
    const txt = (el.textContent || "").trim().toLowerCase();
    if (hasMainMenuExclusiveItem(txt) || countSettingsMenuHits(txt) >= 3 || hasAnyProfileOrSubText(txt)) return false;
    if (
      txt.includes("wyślij dokument") ||
      (txt.includes("dodaj kontakt") && txt.includes("zaproś znajomego")) ||
      txt.includes("zapytaj meta ai")
    ) {
      return txt.length < 480;
    }
    if (el.querySelector('input, textarea, [contenteditable="true"], [role="radio"]') || findBackIconIn(el)) return false;
    const btns = el.querySelectorAll('button, [role="button"]');
    if (!txt && btns.length === 0) return true;
    if (txt.length <= 24 && btns.length === 0 && !el.querySelector("img")) return true;
    return false;
  }

  function isValidStagePanel(el) {
    if (!el || isIgnoredChrome(el) || containsChatOrMain(el) || isChatListChrome(el) || isDesktopPlaceholder(el)) return false;
    const txt = (el.textContent || "").trim();
    const hasBack = hasNativeBackButton(el);
    const ctrls = countControls(el);
    const hasAvatar = !!el.querySelector('img[src^="blob:"], img[src^="https://"], img[src^="data:image"]');
    if (!(hasBack && txt.length >= 10) && ctrls < 2 && !(hasAvatar && ctrls >= 1)) return false;

    const r = el.getBoundingClientRect();
    const isHidden =
      el.offsetParent === null ||
      el.classList.contains("wak-pane-hide") ||
      el.classList.contains("wak-prof-sub-hidden") ||
      el.classList.contains("wak-prof-hide-splash") ||
      !!el.closest(".wak-pane-hide, .wak-prof-sub-hidden, .wak-prof-hide-splash") ||
      getComputedStyle(el).display === "none";

    if (!isHidden) {
      const h = Math.max(r.height, el.scrollHeight || 0);
      if (h > 0 && h < 120) return false;
    }
    return true;
  }

  function countDistinctBackButtonsIn(el, allBacks) {
    let n = 0;
    for (const b of allBacks) {
      if (el.contains(b)) n++;
    }
    return n;
  }

  function liftToFullPanel(el, rootLimit, forbidEl, allBacks) {
    let cur = el;
    const baseBackCount = allBacks ? countDistinctBackButtonsIn(cur, allBacks) : 0;

    for (let i = 0; i < 6 && cur && cur.parentElement && cur.parentElement !== rootLimit && cur.parentElement !== document.body; i++) {
      if (cur.classList.contains("wak-prof-stage") || cur.classList.contains("wak-prof-sub-hidden")) {
        break;
      }
      const p = cur.parentElement;
      if (
        p.id === "app" ||
        p.classList.contains("wak-workspace") ||
        p.classList.contains("wak-outer-row") ||
        containsChatOrMain(p) ||
        isChatListChrome(p) ||
        (forbidEl && (p === forbidEl || p.contains(forbidEl)))
      ) {
        break;
      }
      if (hasDownloadSplashText(p.textContent || "")) break;

      if (allBacks && baseBackCount >= 1 && countDistinctBackButtonsIn(p, allBacks) > baseBackCount) {
        break;
      }

      const kids = Array.from(p.children).filter(k => !isOwnChrome(k));
      if (kids.length === 1) {
        cur = p;
        continue;
      }

      const hasSplitOrPlaceholderSib = kids.some(
        k =>
          k !== cur &&
          (k.classList.contains("wak-prof-stage") ||
            k.classList.contains("wak-prof-sub-hidden") ||
            k.classList.contains("wak-prof-hide-splash") ||
            isDesktopPlaceholder(k))
      );
      if (hasSplitOrPlaceholderSib) break;

      const pcs = getComputedStyle(p);
      if (pcs.display.includes("grid")) break;
      if (pcs.display.includes("flex") && pcs.flexDirection !== "column" && pcs.flexDirection !== "column-reverse") {
        break;
      }

      const isCol = pcs.display.includes("flex") && (pcs.flexDirection === "column" || pcs.flexDirection === "column-reverse");
      if (isCol) {
        cur = p;
      } else {
        const cr = cur.getBoundingClientRect();
        const sideBySide = kids.some(k => {
          if (k === cur) return false;
          const kr = k.getBoundingClientRect();
          if (kr.width < 40 || kr.height < 120) return false;
          const vOv = Math.min(kr.bottom, cr.bottom) - Math.max(kr.top, cr.top);
          return vOv > 100 && (kr.right <= cr.left + 20 || kr.left >= cr.right - 20);
        });
        if (!sideBySide) cur = p;
        else break;
      }
    }
    return cur;
  }

  // 1. Główny panel menu Profilu
  function findProfileMenuPanel(scopeRoot) {
    const allCands = Array.from(scopeRoot.querySelectorAll("div, section, nav")).filter(el => {
      if (el.id === "app" || isIgnoredChrome(el) || isInsideForbidden(el) || containsChatOrMain(el) || isChatListChrome(el)) return false;
      if (el.classList.contains("wak-workspace") || el.classList.contains("wak-outer-row")) return false;
      if (findBackIconIn(el)) return false;
      const txt = el.textContent || "";
      if (txt.length < 30 || txt.length > 15000) return false;
      if (!hasMainMenuExclusiveItem(txt)) return false;
      const hits = countSettingsMenuHits(txt);
      const hasSubs = hasSettingsSubtitleSignature(txt);
      if (hits < 4 && !(hits >= 2 && hasSubs)) return false;
      return countControls(el) >= 3;
    });
    if (!allCands.length) return null;

    const cleanCands = allCands.filter(el => !hasDownloadSplashText(el.textContent || ""));
    const cands = cleanCands.length ? cleanCands : allCands;

    let best = cands[cands.length - 1];
    for (let i = cands.length - 1; i >= 0; i--) {
      const c = cands[i];
      if (!cands.some(o => o !== c && c.contains(o))) {
        best = c;
        break;
      }
    }
    const lifted = liftToFullPanel(best, scopeRoot, null, null);
    if (lifted && !findBackIconIn(lifted) && isValidStagePanel(lifted)) return lifted;
    return isValidStagePanel(best) ? best : null;
  }

  // 2. Pełny panel podsekcji (Edycja profilu, Informacje, Konto, Bezpieczeństwo, Prywatność, Ostatnio widziano, Czaty, Motyw czatu, Powiadomienia, Pomoc)
  function findProfileSubpagePanel(scopeRoot, menuPanel) {
    // 2A. Okno "Informacje" (About / Share a thought)
    const infoCands = Array.from(scopeRoot.querySelectorAll("div, section")).filter(el => {
      if (el.id === "app" || isIgnoredChrome(el) || isInsideForbidden(el) || containsChatOrMain(el) || isChatListChrome(el)) return false;
      if (el.classList.contains("wak-workspace") || el.classList.contains("wak-outer-row")) return false;
      if (menuPanel && (el === menuPanel || el.contains(menuPanel) || menuPanel.contains(el))) return false;
      const txt = el.textContent || "";
      if (txt.length < 25 || txt.length > 3500 || hasDownloadSplashText(txt)) return false;
      return isInfoDialogContent(el) && countControls(el) >= 3;
    });
    if (infoCands.length) {
      let best = infoCands[infoCands.length - 1];
      for (let i = infoCands.length - 1; i >= 0; i--) {
        const c = infoCands[i];
        if (!infoCands.some(o => o !== c && c.contains(o))) {
          best = c;
          break;
        }
      }
      return best;
    }

    // 2B. Po przycisku Wstecz (← / <title>ic-arrow-back</title>) — OD KOŃCA (najwyższa warstwa: Level 2 nad Level 1)
    const backAnchors = findAllBackAnchors(scopeRoot, menuPanel);
    for (let idx = backAnchors.length - 1; idx >= 0; idx--) {
      const anchor = backAnchors[idx];
      let cur = anchor.parentElement;
      let bestPanel = null;
      for (let i = 0; i < 16 && cur && cur !== scopeRoot && cur !== document.body; i++, cur = cur.parentElement) {
        if (
          cur.id === "app" ||
          cur.classList.contains("wak-workspace") ||
          cur.classList.contains("wak-outer-row") ||
          containsChatOrMain(cur) ||
          isChatListChrome(cur) ||
          (menuPanel && cur.contains(menuPanel))
        ) {
          break;
        }
        if (backAnchors.length > 1 && countDistinctBackButtonsIn(cur, backAnchors) > 1) {
          break;
        }
        const txt = (cur.textContent || "").trim();
        if (hasDownloadSplashText(txt)) break;
        if (txt.length >= 12) {
          bestPanel = cur;
        }
        if (cur.classList.contains("wak-prof-stage") || cur.classList.contains("wak-prof-sub-hidden")) {
          bestPanel = cur;
          break;
        }
      }
      if (bestPanel && !isDesktopPlaceholder(bestPanel)) {
        const lifted = liftToFullPanel(bestPanel, scopeRoot, menuPanel, backAnchors);
        if (isValidStagePanel(lifted)) return lifted;
        if (isValidStagePanel(bestPanel)) return bestPanel;
      }
    }

    // 2C. Jeśli menuPanel jest w DOM (split-screen): sprawdź kolumnę sąsiadującą obok menuPanel
    if (menuPanel) {
      let cur = menuPanel;
      for (let d = 0; d < 6 && cur && cur.parentElement && cur.parentElement !== document.body; d++, cur = cur.parentElement) {
        const p = cur.parentElement;
        if (p.classList.contains("wak-outer-row") || p.id === "app") break;
        const sibs = Array.from(p.children).filter(
          k => k !== cur && !isIgnoredChrome(k) && !containsChatOrMain(k) && !isChatListChrome(k) && !isDesktopPlaceholder(k)
        );
        for (const s of sibs) {
          const txt = (s.textContent || "").trim();
          if (hasDownloadSplashText(txt)) continue;
          if (txt.length >= 15 && isValidStagePanel(s)) {
            return s;
          }
        }
      }
    }

    // 2D. Po frazach wnętrza podsekcji
    const subGroups = [
      [
        "edycja profilu",
        "edit profile",
        "twoje imię",
        "your name",
        "imię",
        "about",
        "informacje",
        "o mnie",
        "numer telefonu",
        "phone number",
        "nazwa użytkownika",
        "username",
        "share a thought",
        "what's happening",
        "current mood",
        "until",
        "zdjęcie profilowe",
        "zmień zdjęcie",
        "dodaj zdjęcie",
        "to nie jest nazwa użytkownika",
        "linki",
        "links",
        "profil"
      ],
      ["powiadomienia zabezpieczeń", "poproś o informacje o koncie", "jak usunąć moje konto", "jak usunąć konto", "security notifications", "request account info"],
      ["kto może zobaczyć", "ostatnio widziano", "potwierdzenia odczytu", "zablokowane kontakty", "blokada aplikacji", "moje kontakty oprócz", "nikt", "wszyscy", "domyślny czas wiadomości", "who can see", "blocked contacts"],
      ["domyślny motyw czatu", "motyw czatu", "dymek czatu", "jakość przesyłanych multimediów", "sprawdzanie pisowni", "wysyłanie klawiszem enter", "zastępowanie tekstu emotikonem", "chat wallpaper", "spell check"],
      ["powiadomienia o wiadomościach", "pokaż powiadomienia", "dźwięki powiadomień", "message notifications"],
      ["centrum pomocy", "napisz do nas", "wyślij opinię", "regulamin i polityka prywatności", "dołącz do programu beta", "skróty klawiszowe", "help center", "keyboard shortcuts"]
    ];

    const multiCands = Array.from(scopeRoot.querySelectorAll("div, section")).filter(el => {
      if (el.id === "app" || isIgnoredChrome(el) || isInsideForbidden(el) || containsChatOrMain(el) || isChatListChrome(el)) return false;
      if (el.classList.contains("wak-workspace") || el.classList.contains("wak-outer-row")) return false;
      if (menuPanel && (el === menuPanel || el.contains(menuPanel) || menuPanel.contains(el))) return false;
      if (isDesktopPlaceholder(el)) return false;
      const t = (el.textContent || "").toLowerCase();
      if (t.length < 15 || t.length > 8000 || hasMainMenuExclusiveItem(t) || hasDownloadSplashText(t)) return false;
      return subGroups.some(grp => grp.filter(k => t.includes(k)).length >= 2);
    });

    if (multiCands.length) {
      let best = multiCands[multiCands.length - 1];
      for (let i = multiCands.length - 1; i >= 0; i--) {
        const c = multiCands[i];
        if (!multiCands.some(o => o !== c && c.contains(o))) {
          best = c;
          break;
        }
      }
      const lifted = liftToFullPanel(best, scopeRoot, menuPanel, backAnchors);
      if (isValidStagePanel(lifted)) return lifted;
      if (isValidStagePanel(best)) return best;
    }

    // 2E. Fallback strukturalny, gdy menuPanel zniknął z DOM
    if (!menuPanel) {
      const ws = document.querySelector(".wak-workspace") || scopeRoot;
      const structCands = Array.from(ws.querySelectorAll("div, section")).filter(el => {
        if (el.id === "app" || isIgnoredChrome(el) || isInsideForbidden(el) || containsChatOrMain(el) || isChatListChrome(el)) return false;
        if (el.classList.contains("wak-workspace") || el.classList.contains("wak-outer-row")) return false;
        if (isDesktopPlaceholder(el)) return false;
        const txt = (el.textContent || "").trim();
        if (txt.length < 12 || txt.length > 6000 || hasDownloadSplashText(txt)) return false;
        const hasBigImg = Array.from(el.querySelectorAll("img")).some(im => {
          const ir = im.getBoundingClientRect();
          return Math.max(ir.width, ir.height, im.naturalWidth || 0) >= 60;
        });
        const ctrls = countControls(el);
        return hasNativeBackButton(el) || (hasBigImg && ctrls >= 1) || ctrls >= 3;
      });
      if (structCands.length) {
        let best = structCands[structCands.length - 1];
        for (let i = structCands.length - 1; i >= 0; i--) {
          const c = structCands[i];
          if (!structCands.some(o => o !== c && c.contains(o))) {
            best = c;
            break;
          }
        }
        const lifted = liftToFullPanel(best, scopeRoot, null, backAnchors);
        if (isValidStagePanel(lifted)) return lifted;
      }
    }

    return null;
  }

  // 3. Chirurgiczne ukrycie karty "Pobierz WhatsApp na Androida" na dowolnej głębokości DOM
  function hideDownloadSplashes(app, keepPanels) {
    const keeps = keepPanels.filter(Boolean);
    if (!keeps.length) {
      clearSplash();
      return 0;
    }

    const nextSplash = new Set();
    const leaves = Array.from(app.querySelectorAll("h1, h2, h3, div, span, p, button, a")).filter(el => {
      if (isOwnChrome(el) || el.children.length > 2) return false;
      const t = (el.textContent || "").trim().toLowerCase();
      return (
        t.length > 6 &&
        t.length < 160 &&
        (t.includes("pobierz whatsapp") || t.includes("download whatsapp") || t.includes("lepsza wydajność, powiadomienia"))
      );
    });

    leaves.forEach(leaf => {
      let cur = leaf;
      let highestSplash = null;
      let g = 0;
      while (cur && cur !== app && cur !== document.body && g++ < 20) {
        if (isOwnChrome(cur) || containsChatOrMain(cur)) break;
        const overlapsKeep = keeps.some(kp => cur === kp || cur.contains(kp) || kp.contains(cur));
        if (overlapsKeep) break;
        if (isPureDownloadSplash(cur)) {
          highestSplash = cur;
        } else {
          break;
        }
        cur = cur.parentElement;
      }
      if (highestSplash) nextSplash.add(highestSplash);
    });

    managedSplash.forEach(el => {
      if (!nextSplash.has(el)) el.classList.remove("wak-prof-hide-splash");
    });
    nextSplash.forEach(el => {
      if (!el.classList.contains("wak-prof-hide-splash")) el.classList.add("wak-prof-hide-splash");
    });
    managedSplash.clear();
    nextSplash.forEach(el => managedSplash.add(el));
    return nextSplash.size;
  }

  function syncViewportDims() {
    const nav = document.getElementById("wak-bottom-nav");
    const navVisible = !!(nav && getComputedStyle(nav).display !== "none" && nav.getBoundingClientRect().height > 20);
    let navH = navVisible ? Math.round(nav.getBoundingClientRect().height) : 0;
    if (navH < 20 && document.documentElement.classList.contains("wak-prof-nokbd")) {
      navH = 64;
    }
    const vvH = window.visualViewport ? Math.round(window.visualViewport.height) : window.innerHeight;
    const stageH = Math.max(200, vvH - navH);

    const navVal = navH + "px";
    const hVal = stageH + "px";
    if (document.documentElement.style.getPropertyValue("--wak-prof-nav-h") !== navVal) {
      document.documentElement.style.setProperty("--wak-prof-nav-h", navVal);
    }
    if (document.documentElement.style.getPropertyValue("--wak-prof-h") !== hVal) {
      document.documentElement.style.setProperty("--wak-prof-h", hVal);
    }
  }

  function suppressAutoKeyboard(rootScope) {
    if (!isProfileTabActive()) return;
    if (Date.now() < allowKeyboardUntil) {
      document.documentElement.classList.remove("wak-prof-nokbd");
      return;
    }

    document.documentElement.classList.add("wak-prof-nokbd");

    const active = document.activeElement;
    const inDialog = !!(active && active.closest && active.closest('[role="dialog"], [data-animate-modal-popup="true"], .wak-prof-info-stage'));
    if (active && isEditableEl(active) && !inDialog && !active.closest("#wak-con-panel, #wak-log-modal")) {
      active.setAttribute("inputmode", "none");
      active.dataset.wakProfNolock = "1";
      if ((active.tagName === "INPUT" || active.tagName === "TEXTAREA") && !active.readOnly) {
        active.readOnly = true;
        active.dataset.wakProfRo = "1";
      }
      try { active.blur(); } catch {}
    }

    if (rootScope) {
      rootScope.querySelectorAll('input, textarea, [contenteditable="true"]').forEach(inp => {
        if (inp.closest('#wak-con-panel, #wak-log-modal, [role="dialog"], [data-animate-modal-popup="true"], .wak-prof-info-stage')) return;
        inp.setAttribute("inputmode", "none");
        inp.dataset.wakProfNolock = "1";
        if ((inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") && !inp.readOnly) {
          inp.readOnly = true;
          inp.dataset.wakProfRo = "1";
        }
      });
    }

    if (document.documentElement.classList.contains("wak-kbd-open")) {
      document.documentElement.classList.remove("wak-kbd-open");
    }
  }

  const HF_EDIT_CLASSES = [
    "wak-hf-edit-bg",
    "wak-hf-edit-modal",
    "wak-hf-edit-widefix",
    "wak-hf-edit-row",
    "wak-hf-edit-grow",
    "wak-hf-edit-inner",
    "wak-hf-edit-textbox",
    "wak-hf-edit-action"
  ];

  function fixOpenProfileDialogs() {
    const dialogs = Array.from(document.querySelectorAll('[role="dialog"], [data-animate-modal-popup="true"]')).filter(el => {
      if (el.closest("#wak-con-panel, #wak-log-modal")) return false;
      if (el.querySelector('[data-icon="x-viewer"], [data-testid*="media-viewer"]')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 30 && r.height > 30;
    });

    if (!dialogs.length) return false;

    dialogs.forEach(dlg => {
      HF_EDIT_CLASSES.forEach(cls => dlg.classList.remove(cls));
      dlg.querySelectorAll(HF_EDIT_CLASSES.map(c => "." + c).join(",")).forEach(el => {
        HF_EDIT_CLASSES.forEach(cls => el.classList.remove(cls));
      });

      dlg.querySelectorAll('input, textarea, [contenteditable="true"]').forEach(inp => {
        if (inp.getAttribute("inputmode") === "none") inp.removeAttribute("inputmode");
        if (inp.dataset.wakProfRo === "1") {
          inp.readOnly = false;
          delete inp.dataset.wakProfRo;
        }
        delete inp.dataset.wakProfNolock;
      });

      dlg.querySelectorAll(".wak-modal-btns").forEach(b => {
        const directBtns = Array.from(b.children).filter(ch => ch.matches('button, [role="button"]'));
        if (directBtns.length > 2) b.classList.remove("wak-modal-btns");
      });

      dlg.classList.add("wak-prof-dialog");

      let p = dlg.parentElement;
      for (let i = 0; i < 4 && p && p !== document.body; i++, p = p.parentElement) {
        p.classList.remove("wak-hf-edit-bg");
        if (
          p.hasAttribute("data-animate-modal-backdrop") ||
          p.classList.contains("wak-modal-backdrop") ||
          getComputedStyle(p).position === "fixed"
        ) {
          p.classList.add("wak-prof-dialog-bg");
          break;
        }
      }
    });

    return true;
  }

  function isAllowedOverlay(el) {
    if (!el || !el.closest) return false;
    return !!el.closest(
      '#wak-con-btn, #wak-con-panel, #wak-log-btn, #wak-log-modal, #wak-bottom-nav, #wak-prof-sub-back, #wa-tux-hub-btn, [role="dialog"], [role="menu"], [role="listbox"], [data-animate-modal-popup="true"], [data-animate-modal-backdrop="true"]'
    );
  }

  function isTransparentBg(bg) {
    if (!bg || bg === "transparent") return true;
    const m = bg.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*([\d.]+))?\s*\)/);
    return !!(m && m[1] !== undefined && parseFloat(m[1]) < 0.05);
  }

  // Czyści klasy z v6.2 / Hotfixa (.wak-pane-hide, .wak-hf-menu, .wak-menu-fit) wewnątrz aktywnego panelu
  function stripPollutingClassesInside(panel) {
    if (!panel) return;
    if (panel.classList.contains("wak-pane-hide")) panel.classList.remove("wak-pane-hide");
    panel.querySelectorAll(".wak-pane-hide").forEach(el => {
      if (!el.classList.contains("wak-prof-hide-splash") && !el.classList.contains("wak-prof-sub-hidden") && !isDesktopPlaceholder(el)) {
        el.classList.remove("wak-pane-hide");
      }
    });
    panel.querySelectorAll(".wak-hf-menu, .wak-menu-fit, .wak-modal-fit").forEach(el => {
      const role = el.getAttribute("role");
      if (role === "menu" || role === "listbox" || role === "dialog" || el.hasAttribute("data-animate-modal-popup")) return;
      el.classList.remove("wak-hf-menu", "wak-menu-fit", "wak-modal-fit");
      ["position", "left", "top", "right", "bottom", "z-index", "box-shadow", "max-height", "transform"].forEach(k => {
        if (el.style.getPropertyPriority(k) === "important") el.style.removeProperty(k);
      });
    });
  }

  // Poprawiona naprawa zwiniętych kontenerów:
  // - NIGDY nie daje height:100% / flex:1 nagłówkowi (w v19 to właśnie rozciągało nagłówek na 50% ekranu)
  // - .wak-prof-fix-h (height:100%) trafia WYŁĄCZNIE na kontener CAŁEJ strony (obejmujący ← oraz treść)
  // - Sam nagłówek (bez ciała) w razie zwinięcia do < 8px dostaje kompaktowe .wak-prof-fix-hdr-h (flex: 0 0 auto)
  function fixCollapsedSubpageWrappers(stageEl) {
    if (!stageEl || !stageEl.isConnected) return;

    managedInnerFix.forEach(el => {
      if (!el.isConnected || !stageEl.contains(el)) {
        el.classList.remove("wak-prof-fix-w", "wak-prof-fix-h", "wak-prof-fix-body-h", "wak-prof-fix-hdr-h", "wak-prof-fix-show", "wak-prof-fix-vis", "wak-prof-fix-title");
        managedInnerFix.delete(el);
      }
    });

    if (!stageEl.classList.contains("wak-prof-sub-stage") || stageEl.classList.contains("wak-prof-info-stage")) return;
    const vw = window.innerWidth || 360;
    const sr = stageEl.getBoundingClientRect();
    if (sr.width < 200) return;

    const backIcon = findBackIconIn(stageEl);
    const titleLeaf = Array.from(stageEl.querySelectorAll("h1, h2, header span, span, div")).find(el => {
      if (el.children.length > 0 || isOwnChrome(el)) return false;
      const t = (el.textContent || "").trim();
      return t.length >= 4 && !t.startsWith("ic-");
    });

    const bodyLeaf =
      Array.from(stageEl.querySelectorAll("img")).find(im => !isOwnChrome(im) && (im.naturalWidth >= 48 || im.width >= 48)) ||
      Array.from(stageEl.querySelectorAll("span, div, p")).find(el => {
        if (el === titleLeaf || el.children.length > 0 || isOwnChrome(el)) return false;
        if (backIcon && backIcon.contains(el)) return false;
        if (el.closest && el.closest("header")) return false;
        const t = (el.textContent || "").trim();
        return t.length >= 6 && !t.startsWith("ic-") && t !== (titleLeaf ? titleLeaf.textContent.trim() : "");
      });

    let fixedCount = 0;
    const reasons = [];

    const markFix = (el, cls, reason) => {
      if (!el.classList.contains(cls)) {
        el.classList.add(cls);
        managedInnerFix.add(el);
        fixedCount++;
        if (reasons.length < 3) reasons.push(reason);
      }
    };

    // A) Łańcuch od tytułu w górę
    if (backIcon && titleLeaf) {
      let cur = titleLeaf.parentElement;
      let g = 0;
      while (cur && cur !== stageEl && g++ < 25) {
        if (isOwnChrome(cur)) { cur = cur.parentElement; continue; }
        const cr = cur.getBoundingClientRect();
        const cs = getComputedStyle(cur);

        if (cur.contains(backIcon)) {
          const isFullPageContainer = !!(bodyLeaf && cur.contains(bodyLeaf) && cur.tagName !== "HEADER");
          if (cs.display === "none") markFix(cur, "wak-prof-fix-show", isFullPageContainer ? "page-none" : "hdr-none");
          if (cr.width < vw * 0.5) markFix(cur, "wak-prof-fix-w", `${isFullPageContainer ? "page" : "hdr"}-w=${Math.round(cr.width)}`);
          if (parseFloat(cs.opacity) < 0.2 || cs.visibility === "hidden") markFix(cur, "wak-prof-fix-vis", "hdr-vis");

          if (isFullPageContainer) {
            if (cr.height < 60) markFix(cur, "wak-prof-fix-h", `page-h=${Math.round(cr.height)}`);
          } else {
            if (cur.classList.contains("wak-prof-fix-h")) cur.classList.remove("wak-prof-fix-h");
            if (cr.height < 8) markFix(cur, "wak-prof-fix-hdr-h", `hdr-h=${Math.round(cr.height)}`);
          }
        } else {
          const tr = titleLeaf.getBoundingClientRect();
          if (tr.width < 4 && cr.width < 20) {
            markFix(cur, "wak-prof-fix-title", `title-w=${Math.round(cr.width)}`);
          }
        }
        cur = cur.parentElement;
      }
    }

    // B) Łańcuch od ciała podsekcji w górę
    if (bodyLeaf) {
      let cur = bodyLeaf.parentElement;
      let g = 0;
      while (cur && cur !== stageEl && g++ < 25) {
        if (isOwnChrome(cur) || cur.tagName === "BUTTON" || cur.tagName === "SVG" || cur.tagName === "HEADER") {
          cur = cur.parentElement;
          continue;
        }
        const isFullPageContainer = !!(backIcon && cur.contains(backIcon));
        const isStructural = isFullPageContainer || cur.parentElement === stageEl || cur.querySelectorAll("div").length >= 2;
        if (isStructural) {
          const cr = cur.getBoundingClientRect();
          const cs = getComputedStyle(cur);
          if (cs.display === "none") markFix(cur, "wak-prof-fix-show", "body-none");
          if (cr.width < vw * 0.45) markFix(cur, "wak-prof-fix-w", `body-w=${Math.round(cr.width)}`);
          if (cr.height < 20) {
            markFix(cur, isFullPageContainer ? "wak-prof-fix-h" : "wak-prof-fix-body-h", `body-h=${Math.round(cr.height)}`);
          }
          if (parseFloat(cs.opacity) < 0.2 || cs.visibility === "hidden") markFix(cur, "wak-prof-fix-vis", "body-vis");
        }
        cur = cur.parentElement;
      }
    }

    if (fixedCount > 0) {
      const sig = reasons.join(",") + "|" + fixedCount;
      if (sig !== lastFixSig) {
        lastFixSig = sig;
        console.log(`[WAk Profile Fix v20 FixWrap] Naprawiono zwinięte kontenery (${reasons.join(", ")}, n=${fixedCount})`);
      }
    }
  }

  // Bezpieczne odblokowanie kliknięć
  function uncoverActiveStage(stageEl) {
    if (!stageEl || !stageEl.isConnected) return;
    const vw = window.innerWidth || 360;
    const vh = window.innerHeight || 700;
    const pts = [
      [Math.round(vw * 0.5), 110],
      [Math.round(vw * 0.5), Math.round(vh * 0.38)],
      [Math.round(vw * 0.5), Math.round(vh * 0.56)]
    ];

    const isInfo = stageEl.classList.contains("wak-prof-info-stage");
    const isSub = stageEl.classList.contains("wak-prof-sub-stage");
    const wantBranchZ = isInfo ? "8320" : (isSub ? "8260" : "8200");

    for (let pass = 0; pass < 4; pass++) {
      let blocker = null;
      for (const [x, y] of pts) {
        let hit = null;
        try { hit = document.elementFromPoint(x, y); } catch {}
        if (!hit || hit === stageEl || stageEl.contains(hit)) continue;
        if (isAllowedOverlay(hit)) continue;
        if (hit === document.body || hit === document.documentElement) continue;
        blocker = hit;
        break;
      }
      if (!blocker) break;

      const stageAncs = [];
      let cur = stageEl;
      let g = 0;
      while (cur && cur !== document.documentElement && g++ < 60) {
        stageAncs.push(cur);
        cur = cur.parentElement;
      }

      let bCur = blocker;
      let lca = null;
      let branchBlocker = null;
      g = 0;
      while (bCur && bCur !== document.documentElement && g++ < 60) {
        if (bCur.parentElement && stageAncs.includes(bCur.parentElement)) {
          lca = bCur.parentElement;
          branchBlocker = bCur;
          break;
        }
        bCur = bCur.parentElement;
      }

      let liftedSomething = false;
      if (lca) {
        const idx = stageAncs.indexOf(lca);
        const branchStage = idx > 0 ? stageAncs[idx - 1] : null;
        if (branchStage && branchStage !== stageEl && branchStage !== document.body) {
          const bcs = getComputedStyle(branchStage);
          if (bcs.position === "static") branchStage.classList.add("wak-prof-branch-pos");
          if (branchStage.style.getPropertyValue("z-index") !== wantBranchZ) {
            branchStage.style.setProperty("z-index", wantBranchZ, "important");
            managedLiftedBranches.add(branchStage);
            liftedSomething = true;
          }
        }
      }

      let stillBlocked = false;
      for (const [x, y] of pts) {
        let h2 = null;
        try { h2 = document.elementFromPoint(x, y); } catch {}
        if (h2 && h2 !== stageEl && !stageEl.contains(h2) && !isAllowedOverlay(h2) && (h2 === blocker || blocker.contains(h2))) {
          stillBlocked = true;
          break;
        }
      }

      if (stillBlocked) {
        const targetCover =
          branchBlocker &&
          !branchBlocker.contains(stageEl) &&
          !isAllowedOverlay(branchBlocker) &&
          !branchBlocker.querySelector('[role="dialog"], [role="menu"], [role="listbox"], #wak-bottom-nav')
            ? branchBlocker
            : blocker;

        if (
          targetCover === stagedMenu ||
          targetCover === stagedSub ||
          (stagedMenu && targetCover.contains(stagedMenu)) ||
          (stagedSub && targetCover.contains(stagedSub)) ||
          findBackIconIn(targetCover)
        ) {
          break;
        }

        const hr = targetCover.getBoundingClientRect();
        const hcs = getComputedStyle(targetCover);
        const transparent = isTransparentBg(hcs.backgroundColor);

        if (transparent) {
          targetCover.classList.add("wak-prof-cover-pass");
          managedCovers.add(targetCover);
          const cSig = `${pass}|${targetCover.tagName}|${Math.round(hr.width)}x${Math.round(hr.height)}|z=${hcs.zIndex}`;
          if (cSig !== lastCoverSig) {
            lastCoverSig = cSig;
            console.log(
              `[WAk Profile Fix v20 Uncover] Odblokowano przezroczystą nakładkę (<${targetCover.tagName}> ${Math.round(hr.width)}x${Math.round(hr.height)} z=${hcs.zIndex})`
            );
          }
        } else {
          break;
        }
      } else if (liftedSomething) {
        const hr = blocker.getBoundingClientRect();
        const cSig = `lift|${blocker.tagName}|${Math.round(hr.width)}x${Math.round(hr.height)}`;
        if (cSig !== lastCoverSig) {
          lastCoverSig = cSig;
          console.log(
            `[WAk Profile Fix v20 Uncover] Podniesiono gałąź Profilu ponad <${blocker.tagName}> ${Math.round(hr.width)}x${Math.round(hr.height)}`
          );
        }
      } else {
        break;
      }
    }
  }

  function scheduleReadOnlyCheck(stageEl, label) {
    if (checkTimer) clearTimeout(checkTimer);
    if (!stageEl || !stageEl.classList.contains("wak-prof-sub-stage")) return;
    checkTimer = setTimeout(() => {
      checkTimer = 0;
      if (!isProfileTabActive() || !stageEl.isConnected || stageEl !== stagedSub) return;
      const vw = window.innerWidth || 360;
      const vh = window.innerHeight || 700;
      const leaf = Array.from(stageEl.querySelectorAll("h1, h2, header span, span, div")).find(el => {
        if (el.children.length > 0 || isOwnChrome(el)) return false;
        const t = (el.textContent || "").trim();
        return t.length >= 4 && !t.startsWith("ic-");
      });
      const lr = leaf ? leaf.getBoundingClientRect() : null;
      const badLeaf = !lr || lr.width < 4 || lr.height < 2 || lr.left > vw - 20 || lr.right < 10 || lr.top > vh - 40;
      if (badLeaf && leaf) {
        const chain = [];
        let c = leaf;
        for (let i = 0; i < 8 && c && c !== stageEl; i++, c = c.parentElement) {
          const r = c.getBoundingClientRect();
          const cs = getComputedStyle(c);
          chain.push(`${c.tagName}(${Math.round(r.left)},${Math.round(r.width)}x${Math.round(r.height)},d=${cs.display},op=${cs.opacity})`);
        }
        console.warn(`[WAk Profile Fix v20 Check] ${label}: ${chain.join(" -> ")}`);
      }
    }, 600);
  }

  function applyDualStage(menuPanel, activeSubPanel, inactiveSplitSub, app) {
    const prevTop = stagedSub || stagedMenu;

    const menuVisibleEnough = !!(menuPanel && menuPanel.isConnected);
    if (hiddenSplitSub && hiddenSplitSub !== inactiveSplitSub) {
      hiddenSplitSub.classList.remove("wak-prof-sub-hidden");
      hiddenSplitSub = null;
    }
    if (menuVisibleEnough && inactiveSplitSub && inactiveSplitSub !== menuPanel && inactiveSplitSub !== activeSubPanel) {
      unstageEl(inactiveSplitSub);
      inactiveSplitSub.classList.add("wak-prof-sub-hidden");
      hiddenSplitSub = inactiveSplitSub;
    }

    if (stagedMenu && stagedMenu !== menuPanel) {
      unstageEl(stagedMenu);
    }
    stagedMenu = menuPanel || null;
    if (stagedMenu) {
      stagedMenu.classList.remove("wak-prof-sub-hidden", "wak-prof-hide-splash", "wak-prof-cover-pass", "wak-menu-fit", "wak-hf-menu", "wak-pane-hide", "wak-prof-sub-stage", "wak-prof-info-stage");
      if (!stagedMenu.classList.contains("wak-prof-stage")) stagedMenu.classList.add("wak-prof-stage");
      stripPollutingClassesInside(stagedMenu);
      lockStageGeometry(stagedMenu);
    }

    if (stagedSub && stagedSub !== activeSubPanel) {
      unstageEl(stagedSub);
    }
    stagedSub = activeSubPanel || null;
    if (stagedSub) {
      const isInfo = isInfoDialogContent(stagedSub);
      stagedSub.classList.remove("wak-prof-sub-hidden", "wak-prof-hide-splash", "wak-prof-cover-pass", "wak-menu-fit", "wak-hf-menu", "wak-pane-hide");
      stagedSub.classList.add("wak-prof-stage", "wak-prof-sub-stage");
      stagedSub.classList.toggle("wak-prof-info-stage", isInfo);
      stripPollutingClassesInside(stagedSub);
      lockStageGeometry(stagedSub);

      if (isInfo) {
        stagedSub.querySelectorAll('input, textarea, [contenteditable="true"]').forEach(inp => {
          if (inp.getAttribute("inputmode") === "none") inp.removeAttribute("inputmode");
          if (inp.dataset.wakProfRo === "1") {
            inp.readOnly = false;
            delete inp.dataset.wakProfRo;
          }
          delete inp.dataset.wakProfNolock;
        });
      }
    }

    const nextAnc = new Set();
    [stagedMenu, stagedSub].filter(Boolean).forEach(panel => {
      let cur = panel.parentElement;
      let guard = 0;
      while (cur && cur !== document.body && cur !== document.documentElement && guard++ < 60) {
        cur.classList.remove("wak-prof-hide-splash", "wak-prof-cover-pass", "wak-pane-hide", "wak-prof-sub-hidden");
        managedCovers.delete(cur);
        nextAnc.add(cur);
        cur = cur.parentElement;
      }
    });

    managedAncestors.forEach(el => {
      if (!nextAnc.has(el)) {
        el.classList.remove("wak-prof-anc");
        clearAncInline(el);
      }
    });
    nextAnc.forEach(el => {
      if (!el.classList.contains("wak-prof-anc")) el.classList.add("wak-prof-anc");
      const cs = getComputedStyle(el);
      const added = managedAncInline.get(el) || [];
      const forceInline = (prop, val) => {
        el.style.setProperty(prop, val, "important");
        if (!added.includes(prop)) added.push(prop);
      };
      if (cs.display === "none") forceInline("display", "flex");
      if (cs.visibility === "hidden") forceInline("visibility", "visible");
      if (parseFloat(cs.opacity) < 0.9) forceInline("opacity", "1");
      if (cs.transform !== "none") forceInline("transform", "none");
      if (cs.filter && cs.filter !== "none") forceInline("filter", "none");
      if (cs.backdropFilter && cs.backdropFilter !== "none") forceInline("backdrop-filter", "none");
      if (cs.perspective && cs.perspective !== "none") forceInline("perspective", "none");
      if (cs.contain && cs.contain !== "none") forceInline("contain", "none");
      if (cs.willChange && cs.willChange !== "auto") forceInline("will-change", "auto");
      if (cs.clipPath && cs.clipPath !== "none") forceInline("clip-path", "none");
      if (added.length) managedAncInline.set(el, added);
    });
    managedAncestors.clear();
    nextAnc.forEach(el => managedAncestors.add(el));

    const topStage = stagedSub || stagedMenu;
    if (topStage !== prevTop) {
      clearBlockedCovers();
      lastCoverSig = "";
      lastFixSig = "";
    }
    managedLiftedBranches.forEach(el => {
      if (!el.isConnected || (topStage && !el.contains(topStage))) {
        el.classList.remove("wak-prof-branch-pos");
        el.style.removeProperty("z-index");
        managedLiftedBranches.delete(el);
      }
    });

    fixCollapsedSubpageWrappers(topStage);
    uncoverActiveStage(topStage);
    refreshStageAttrObserver();
  }

  // Role "menu" na zwykłej liście ustawień dawała jej wygląd wyskakującego menu.
  function widenSubpageLists(stageEl) {
    if (!stageEl || !stageEl.classList.contains("wak-prof-sub-stage") || stageEl.classList.contains("wak-prof-info-stage")) return;
    stageEl.querySelectorAll('[role="menu"], [role="listbox"], .wak-menu-fit').forEach(list => {
      // Widok mobilny mógł ją już ustawić jak wyskakujące menu, zanim panel został rozpoznany.
      if (list.classList.contains("wak-menu-fit")) {
        list.classList.remove("wak-menu-fit");
        ["position", "transform", "left", "top", "right", "bottom", "max-width", "max-height", "overflow-x", "overflow-y", "z-index"].forEach(k => {
          if (list.style.getPropertyPriority(k) === "important") list.style.removeProperty(k);
        });
      }
      const pos = getComputedStyle(list).position;
      if (pos === "fixed" || pos === "absolute" || countControls(list) < 2) return; // prawdziwe rozwijane menu
      if (list.dataset.wakProfCard !== "1") list.dataset.wakProfCard = "1";
      for (let el = list; el && el !== stageEl; el = el.parentElement) {
        if (el.dataset.wakProfWide !== "1") el.dataset.wakProfWide = "1";
      }
    });
  }

  // Ikony (ołówek, kopiowanie) w jednej kolumnie: odstającą dosuń do pozostałych.
  function alignTrailingIcons(stageEl) {
    if (!stageEl || !stageEl.classList.contains("wak-prof-sub-stage") || stageEl.classList.contains("wak-prof-info-stage")) return;
    const sr = stageEl.getBoundingClientRect();
    if (sr.width < 200) return;
    const icons = Array.from(stageEl.querySelectorAll('button, [role="button"]')).map(btn => {
      const icon = btn.querySelector("svg, [data-icon]");
      const r = icon && !(btn.textContent || "").replace(/ic-[\w-]+/g, "").trim() ? icon.getBoundingClientRect() : null;
      return r && r.width > 0 && r.width <= 48 ? { btn, center: r.left + r.width / 2 - (Number(btn.dataset.wakProfShift) || 0) } : null;
    }).filter(it => it && it.center > sr.left + sr.width * 0.7);
    if (icons.length < 3) return;
    const near = c => icons.filter(it => Math.abs(it.center - c) <= 3).length;
    const column = icons.map(it => it.center).sort((a, b) => near(b) - near(a))[0];
    if (near(column) < 2) return;
    icons.forEach(({ btn, center }) => {
      const gap = Math.round(column - center);
      const shift = Math.abs(gap) > 3 && Math.abs(gap) <= 60 ? gap : 0;
      if ((Number(btn.dataset.wakProfShift) || 0) === shift) return;
      if (shift) {
        btn.dataset.wakProfShift = String(shift);
        btn.style.setProperty("translate", shift + "px 0", "important");
      } else {
        delete btn.dataset.wakProfShift;
        btn.style.removeProperty("translate");
      }
    });
  }

  function flattenAboutWindow() {
    document.querySelectorAll('.wak-prof-info-stage, .wak-prof-dialog').forEach(win => {
      const t = (win.textContent || "").toLowerCase();
      const about = (t.includes("czas trwania") || t.includes("duration")) &&
        (t.includes("widoczność w czatach") || t.includes("mogę rozmawiać") || t.includes("visible in chats"));
      if (!about) {
        if (win.dataset.wakProfAbout) delete win.dataset.wakProfAbout;
        return;
      }
      if (win.dataset.wakProfAbout !== "1") win.dataset.wakProfAbout = "1";
      const wr = win.getBoundingClientRect();
      win.querySelectorAll("div, section, form").forEach(el => {
        if (el.dataset.wakProfFlat === "1" || el.closest('button, [role="button"], [role="listbox"], [role="menu"]')) return;
        const r = el.getBoundingClientRect();
        if (r.height < 90 || r.width < wr.width * 0.7 || isTransparentBg(getComputedStyle(el).backgroundColor)) return;
        el.dataset.wakProfFlat = "1";
      });
    });
  }

  function logBlankDiag(app) {
    const now = Date.now();
    if (!enteredProfileAt) enteredProfileAt = now;
    if (now - enteredProfileAt < 650 || now - lastBlankLogAt < 3500) return;
    lastBlankLogAt = now;

    const ws = app.querySelector(".wak-workspace") || app;
    const rawPreview = (ws.innerText || "").trim().replace(/\s+/g, " ").slice(0, 90);
    const backs = findAllBackAnchors(document.body, null).length;
    console.warn(`[WAk Profile Fix v20 Diag] Brak panelu (backs=${backs}) -> wsText="${rawPreview}"`);
  }

  function fixProfileLayout() {
    if (isApplying) return;

    const now = Date.now();
    if (now - runWindowStart > 1000) {
      runWindowStart = now;
      runCountInWindow = 0;
    }
    if (++runCountInWindow > 24) {
      if (!throttleTimer) {
        throttleTimer = setTimeout(() => {
          throttleTimer = 0;
          fixProfileLayout();
        }, 250);
      }
      return;
    }

    if (document.body && !subBackBtn.isConnected) {
      document.body.appendChild(subBackBtn);
    }

    if (!isProfileTabActive()) {
      if (document.documentElement.classList.contains("wak-prof-on") || stagedMenu || stagedSub || hiddenSplitSub || managedAncestors.size || managedSplash.size || managedCovers.size) {
        clearAll();
      }
      return;
    }

    const app = document.getElementById("app");
    if (!app) return;

    isApplying = true;
    try {
      document.documentElement.classList.add("wak-prof-on");

      suppressAutoKeyboard(document.body);
      syncViewportDims();
      const hasDialog = fixOpenProfileDialogs();

      const menuPanel = findProfileMenuPanel(document.body);
      const subPanel = findProfileSubpagePanel(document.body, menuPanel);

      const hasSplitBoth = !!(menuPanel && subPanel);
      const inBackCooldown = Date.now() < backLockUntil;

      if (hasSplitBoth && !lastHadSplit && !userBackToMenu && !inBackCooldown) {
        subView = "detail";
      }
      if (!hasSplitBoth) {
        if (!inBackCooldown) userBackToMenu = false;
        if (!subPanel) subView = "menu";
      }
      lastHadSplit = hasSplitBoth;

      let activeSub = null;
      let inactiveSplitSub = null;
      let showingSplitDetail = false;

      if (hasSplitBoth) {
        if (subView === "detail") {
          activeSub = subPanel;
          showingSplitDetail = true;
        } else {
          inactiveSplitSub = subPanel;
        }
      } else if (subPanel) {
        activeSub = subPanel;
      }

      if (!menuPanel && !activeSub) {
        document.documentElement.classList.remove("wak-prof-detail");
        clearStages();
        clearSplash();
        subBackBtn.style.display = "none";
        logBlankDiag(app);
        return;
      }

      const splashHiddenCount = hideDownloadSplashes(app, [menuPanel, activeSub]);
      applyDualStage(menuPanel, activeSub, inactiveSplitSub, app);

      const topPanel = activeSub || menuPanel;
      document.documentElement.classList.toggle("wak-prof-detail", !!activeSub);
      widenSubpageLists(activeSub);
      alignTrailingIcons(activeSub);
      flattenAboutWindow();
      const isInfoTop = !!(activeSub && activeSub.classList.contains("wak-prof-info-stage"));
      const hasNativeBack = hasNativeBackButton(topPanel);
      subBackBtn.style.display = !hasDialog && !isInfoTop && showingSplitDetail && !hasNativeBack ? "flex" : "none";

      const tr = topPanel.getBoundingClientRect();
      const labelKind = isInfoTop ? "informacje" : (activeSub ? "podsekcja" : "menu");
      const preview = (topPanel.innerText || topPanel.textContent || "").trim().replace(/\s+/g, " ").slice(0, 26);
      const sig = `${labelKind}|${Math.round(tr.left)}|${Math.round(tr.width)}|${splashHiddenCount}|${hasSplitBoth ? 1 : 0}|${preview}`;
      if (sig !== lastLoggedSig) {
        lastLoggedSig = sig;
        console.log(
          `[WAk Profile Fix v20] ${labelKind} ("${preview}"): left=${Math.round(tr.left)}px, w=${Math.round(tr.width)}/${window.innerWidth}px, splash=${splashHiddenCount}, split=${hasSplitBoth}`
        );
        if (activeSub) scheduleReadOnlyCheck(activeSub, preview);
      }
    } finally {
      drainOwnMutations();
      isApplying = false;
    }
  }

  function scheduleSync() {
    if (isApplying || rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      fixProfileLayout();
    });
  }

  function onScreenSignal() {
    if (!rafId && (stagedMenu || stagedSub)) return;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    fixProfileLayout();
  }

  function forceBackToMenu() {
    allowKeyboardUntil = 0;
    subView = "menu";
    userBackToMenu = true;
    backLockUntil = Date.now() + 900;
    fixProfileLayout();
  }

  function handleSubpageBack(snapshotEl, snapshotText, backCountBefore) {
    allowKeyboardUntil = 0;
    if (backFallbackTimer) clearTimeout(backFallbackTimer);
    if (backCountBefore > 1) return;

    backFallbackTimer = setTimeout(() => {
      backFallbackTimer = 0;
      if (!isProfileTabActive()) return;
      const menuNow = findProfileMenuPanel(document.body);
      const subNow = findProfileSubpagePanel(document.body, menuNow);
      if (menuNow && subNow && subNow === snapshotEl) {
        const nowTxt = (subNow.textContent || "").trim().slice(0, 80);
        if (!snapshotText || nowTxt === snapshotText) {
          forceBackToMenu();
        }
      }
    }, 360);
  }

  subBackBtn.addEventListener("click", e => {
    e.preventDefault();
    e.stopPropagation();
    forceBackToMenu();
  });

  function onTouchStart(e) {
    if (!isProfileTabActive()) return;
    const t = e.target;
    if (!t || !t.closest || t.closest("#wak-con-panel, #wak-log-modal")) return;

    const editable = t.closest('input, textarea, [contenteditable="true"]');
    if (editable) {
      allowKeyboardUntil = Date.now() + 15000;
      document.documentElement.classList.remove("wak-prof-nokbd");
      if (editable.getAttribute("inputmode") === "none") editable.removeAttribute("inputmode");
      if (editable.dataset.wakProfRo === "1") {
        editable.readOnly = false;
        delete editable.dataset.wakProfRo;
      }
      return;
    }

    const editBtn = t.closest('button, [role="button"]');
    if (editBtn) {
      const lbl = ((editBtn.getAttribute("aria-label") || "") + " " + (editBtn.title || "")).toLowerCase();
      const titleTxt = Array.from(editBtn.querySelectorAll("svg title")).map(x => x.textContent || "").join(" ").toLowerCase();
      if (
        lbl.includes("edytuj") ||
        lbl.includes("edit") ||
        titleTxt.includes("pencil") ||
        titleTxt.includes("edit") ||
        !!editBtn.querySelector('[data-icon*="pencil"], [data-icon*="edit"]')
      ) {
        allowKeyboardUntil = Date.now() + 5000;
        document.documentElement.classList.remove("wak-prof-nokbd");
      }
    }
  }

  function onFocusIn(e) {
    if (!isProfileTabActive()) return;
    const t = e.target;
    if (!t || !isEditableEl(t)) return;
    if (t.closest('#wak-con-panel, #wak-log-modal, [role="dialog"], [data-animate-modal-popup="true"], .wak-prof-info-stage')) return;

    if (Date.now() > allowKeyboardUntil) {
      t.setAttribute("inputmode", "none");
      t.dataset.wakProfNolock = "1";
      if ((t.tagName === "INPUT" || t.tagName === "TEXTAREA") && !t.readOnly) {
        t.readOnly = true;
        t.dataset.wakProfRo = "1";
      }
      try { t.blur(); } catch {}
      document.documentElement.classList.remove("wak-kbd-open");
      document.documentElement.classList.add("wak-prof-nokbd");
    }
  }

  function onDocClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;

    const navTab = t.closest('#wak-bottom-nav .wbn-tab');
    if (navTab) {
      const tabId = navTab.dataset.tab;
      if (tabId === "profile") {
        subView = "menu";
        userBackToMenu = false;
        backLockUntil = 0;
        allowKeyboardUntil = 0;
        enteredProfileAt = Date.now();
        lastLoggedSig = "";
        lastCoverSig = "";
        lastFixSig = "";
        setTimeout(fixProfileLayout, 30);
        setTimeout(fixProfileLayout, 140);
        setTimeout(fixProfileLayout, 360);
      } else {
        setTimeout(fixProfileLayout, 20);
      }
      return;
    }

    if (!isProfileTabActive()) return;

    if (isBackClickTarget(t)) {
      const menuNow = findProfileMenuPanel(document.body);
      const backCountBefore = findAllBackAnchors(document.body, menuNow).length;
      const snapEl = stagedSub;
      const snap = stagedSub ? (stagedSub.textContent || "").trim().slice(0, 80) : "";
      handleSubpageBack(snapEl, snap, backCountBefore);
      setTimeout(fixProfileLayout, 60);
      setTimeout(fixProfileLayout, 220);
      setTimeout(fixProfileLayout, 420);
      return;
    }

    const menuPanel = findProfileMenuPanel(document.body);
    if (menuPanel && menuPanel.contains(t)) {
      const btn = t.closest('button, [role="button"], [role="listitem"], li');
      if (btn && !t.closest('input, textarea, [contenteditable="true"]')) {
        allowKeyboardUntil = 0;
        userBackToMenu = false;
        backLockUntil = 0;
        subView = "detail";
        setTimeout(fixProfileLayout, 30);
        setTimeout(fixProfileLayout, 140);
        setTimeout(fixProfileLayout, 320);
        setTimeout(fixProfileLayout, 560);
      }
    }
  }

  const prevHandleBack = window.__wakHandleBack;
  window.__wakHandleBack = () => {
    if (isProfileTabActive()) {
      allowKeyboardUntil = 0;
      if (stagedSub) {
        if (stagedSub.classList.contains("wak-prof-info-stage")) {
          const closeTitle = Array.from(stagedSub.querySelectorAll("svg title")).find(tt =>
            (tt.textContent || "").toLowerCase().includes("close")
          );
          const closeBtn = closeTitle
            ? (closeTitle.closest('button, [role="button"]') || closeTitle.parentElement)
            : stagedSub.querySelector('[aria-label="Zamknij"], [aria-label="Close"]');
          if (closeBtn) {
            try { closeBtn.click(); } catch {}
            setTimeout(fixProfileLayout, 60);
            return true;
          }
        }
        const menuNow = findProfileMenuPanel(document.body);
        const backCountBefore = findAllBackAnchors(document.body, menuNow).length;
        const snapEl = stagedSub;
        const snap = (stagedSub.textContent || "").trim().slice(0, 80);
        const nativeBack = findBackIconIn(stagedSub);
        const backBtn = nativeBack ? (nativeBack.closest('button, [role="button"]') || nativeBack) : null;
        if (backBtn) {
          try { backBtn.click(); } catch {}
          handleSubpageBack(snapEl, snap, backCountBefore);
        } else {
          forceBackToMenu();
        }
        return true;
      }
    }
    return typeof prevHandleBack === "function" ? prevHandleBack() : false;
  };

  document.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
  document.addEventListener("focusin", onFocusIn, true);
  document.addEventListener("click", onDocClick, true);
  window.addEventListener("resize", scheduleSync);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", scheduleSync);

  observer = new MutationObserver(mutations => {
    if (isApplying) return;
    if (!isProfileTabActive()) {
      if (document.documentElement.classList.contains("wak-prof-on")) clearAll();
      return;
    }
    for (const m of mutations) {
      const t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement;
      if (t && t.closest && t.closest("#wak-con-btn, #wak-con-panel, #wak-log-btn, #wak-log-modal, #wak-prof-sub-back")) continue;
      scheduleSync();
      break;
    }
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // Mobile view trzyma obraz poprzedniego ekranu, aż ten będzie gotowy. Klatki wtedy stoją, więc układaj na sygnał.
  // Tylko gdy coś czeka na klatkę: puste przebiegi zużywałyby limit i następna podstrona pojawiałaby się z opóźnieniem.
  window.addEventListener("wak-screen", onScreenSignal);
  const iv = setInterval(() => { if (!document.hidden) fixProfileLayout(); }, 350);
  fixProfileLayout();

  console.log("[WAk Profile Fix v20] Aktywny (kompaktowy nagłówek u samej góry + brak pływającej karty w Konto)!");

  window.__wakProfileFixStop = () => {
    if (observer) observer.disconnect();
    if (stageAttrObserver) stageAttrObserver.disconnect();
    clearInterval(iv);
    if (rafId) cancelAnimationFrame(rafId);
    if (backFallbackTimer) clearTimeout(backFallbackTimer);
    if (checkTimer) clearTimeout(checkTimer);
    if (throttleTimer) clearTimeout(throttleTimer);
    document.removeEventListener("touchstart", onTouchStart, { capture: true });
    document.removeEventListener("focusin", onFocusIn, true);
    document.removeEventListener("click", onDocClick, true);
    window.removeEventListener("resize", scheduleSync);
    window.removeEventListener("wak-screen", onScreenSignal);
    if (window.visualViewport) window.visualViewport.removeEventListener("resize", scheduleSync);
    clearAll();
    subBackBtn.remove();
    style.remove();
    if (typeof prevHandleBack === "function") window.__wakHandleBack = prevHandleBack;
    window.__wakProfileFixV20 = false;
  };
})();
