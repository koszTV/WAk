(() => {
  if (window.__wakModalFixV13) return;

  if (typeof window.__wakModalFixCleanup === "function") {
    try { window.__wakModalFixCleanup(); } catch (_) {}
  } else if (window.__wakModalFixV1) {
    console.log("[WAk Modal Fix v13] Wykryto stara wersje w pamieci — zrestartuj WAk, zeby odpalic czyste v12.");
    return;
  }

  window.__wakModalFixV13 = true;
  window.__wakModalFixV12 = true;
  window.__wakModalFixV11 = true;
  window.__wakModalFixV10 = true;
  window.__wakModalFixV9 = true;
  window.__wakModalFixV8 = true;
  window.__wakModalFixV7 = true;
  window.__wakModalFixV6 = true;
  window.__wakModalFixV5 = true;
  window.__wakModalFixV4 = true;
  window.__wakModalFixV3 = true;
  window.__wakModalFixV2 = true;
  window.__wakModalFixV1 = true;

  const abortCtrl = typeof AbortController === "function" ? new AbortController() : null;
  const sig = abortCtrl ? abortCtrl.signal : undefined;
  let instanceDestroyed = false;

  const STYLE_ID = "wak-modal-fix-v13-style";
  const RESCUE_BAR_ID = "wak-mod-rescue-send";
  const SEL_RESCUE_BTN_ID = "wak-mod-sel-fwd";

  [
    "wak-modal-fix-v1-style",
    "wak-modal-fix-v2-style",
    "wak-modal-fix-v3-style",
    "wak-modal-fix-v4-style",
    "wak-modal-fix-v5-style",
    "wak-modal-fix-v6-style",
    "wak-modal-fix-v7-style",
    "wak-modal-fix-v8-style",
    "wak-modal-fix-v9-style",
    "wak-modal-fix-v10-style",
    "wak-modal-fix-v11-style",
    "wak-modal-fix-v12-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  [
    "data-wak-mod-popup", "data-wak-mod-type", "data-wak-mod-backdrop", "data-wak-mod-for",
    "data-wak-mod-anc", "data-wak-mod-flex", "data-wak-mod-scroll",
    "data-wak-mod-bar", "data-wak-mod-footer", "data-wak-mod-sendbtn", "data-wak-mod-wide",
    "data-wak-mod-edit-row", "data-wak-mod-edit-inwrap", "data-wak-mod-edit-act", "data-wak-mod-edit-pad",
    "data-wak-mod-selbar", "data-wak-mod-selwide", "data-wak-mod-selcnt", "data-wak-mod-selchk", "data-wak-mod-selrow"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  const PICKER_TITLE_RE = /(przekaż wiadomość|przekaż|forward message|forward to|wybierz czat|wybierz kontakt|wybierz odbiorc|dodaj członków|dodaj uczestników|nowa grupa|nowa społeczność|zaproś do grupy|select chat|select contact|add members|add participants|new group|share to|wyślij kontakty|send contacts)/i;
  const EDIT_DIALOG_RE = /(edytuj wiadomość|edit message)/i;
  const MEDIA_EDITOR_RE = /(dodaj opis|dodaj podpis|add a caption|brak dostępnego podglądu|no preview available)/i;
  const SEL_COUNT_RE = /^(wybrano\s+\d+|\d+\s+selected)$/i;
  const SEND_WORD_RE = /(wyślij|send)/gi;

  const FOREIGN_SELECTOR = [
    "[data-wak-emoji-panel]", "[data-wak-emoji-wrap]", "[data-wak-emoji-shell]",
    "[data-wak-emoji-stage]", "[data-wak-emoji-bottombar]", "[data-wak-emoji-body]",
    "[data-wak-emoji-bar]", "[data-wak-emoji-row]", "[data-wak-emoji-flex]",
    "[data-wak-emoji-gridrow]", "[data-wak-emoji-widefix]", "[data-wak-mef-prepin]",
    "[data-wak-mef-erow]", "[data-wak-mef-ewide]", "[data-wak-mef-noscroll]",
    "[data-wak-mef-editor]", "[data-wak-media-editor]", "[data-wak-vsf-editor]",
    "[data-wak-mef-anc]", "[data-wak-vsf-anc]", "[data-wak-mef-edcol]",
    "[data-wak-mef-edhide]", "[data-wak-mef-spacer]", "[data-wak-mef-passthrough]",
    "[data-wak-mef-close]", ".wak-emoji-panel", ".wak-modal-fit", ".wak-modal-backdrop", ".wak-pane-hide"
  ].join(", ");

  const FOREIGN_ATTRS = [
    "data-wak-emoji-panel", "data-wak-emoji-wrap", "data-wak-emoji-shell",
    "data-wak-emoji-stage", "data-wak-emoji-bottombar", "data-wak-emoji-body",
    "data-wak-emoji-bar", "data-wak-emoji-row", "data-wak-emoji-flex",
    "data-wak-emoji-gridrow", "data-wak-emoji-widefix",
    "data-wak-mef-prepin", "data-wak-mef-erow", "data-wak-mef-ewide", "data-wak-mef-noscroll",
    "data-wak-mef-editor", "data-wak-media-editor", "data-wak-vsf-editor",
    "data-wak-mef-anc", "data-wak-vsf-anc", "data-wak-mef-edcol", "data-wak-mef-edhide",
    "data-wak-mef-spacer", "data-wak-mef-passthrough", "data-wak-mef-close"
  ];

  const FOREIGN_INLINE_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height", "min-height",
    "margin", "padding", "border-radius", "overflow", "overflow-y", "overflow-x",
    "transform", "translate", "scale", "opacity", "visibility", "pointer-events", "z-index", "display"
  ];

  // =========================================================================
  // 0. NEUTRALIZACJA KONFLIKTOWYCH REGUL MODALOWYCH Z mobile-view-v68.js
  // =========================================================================
  function neutralizeV68ModalCss() {
    const v68Style = document.getElementById("wak-mobile-view-v62-style");
    if (!v68Style || v68Style.dataset.wakModV6Patched === "1") return;
    let css = v68Style.textContent || "";
    const beforeLen = css.length;
    css = css.replace(
      /[^{}]*(?:wak-modal-fit|wak-modal-backdrop|data-animate-modal-popup|data-animate-modal-backdrop)[^{}]*\{[^{}]*\}/gs,
      ""
    );
    if (css.length !== beforeLen) {
      v68Style.textContent = css;
      console.log("[WAk Modal Fix v13] Zneutralizowano konfliktowe reguly modali z v6.8 (-" + (beforeLen - css.length) + " B)");
    }
    v68Style.dataset.wakModV6Patched = "1";
  }

  // =========================================================================
  // 1. WSPOLNY STRAZNIK FOKUSA (blokuje auto-klawiature w Przekaz, odblokowuje w Edytuj)
  // =========================================================================
  if (!window.__wakNativeFocus) {
    window.__wakNativeFocus = HTMLElement.prototype.focus;
  }
  if (!window.__wakFocusBlockers) {
    window.__wakFocusBlockers = {};
  }
  if (!window.__wakFocusPatched) {
    window.__wakFocusPatched = true;
    HTMLElement.prototype.focus = function () {
      try {
        const blockers = window.__wakFocusBlockers;
        for (const key in blockers) {
          const fn = blockers[key];
          if (typeof fn === "function" && fn(this)) return;
        }
      } catch (_) {}
      return window.__wakNativeFocus.apply(this, arguments);
    };
  }

  let blockModalAutoFocusUntil = 0;
  let allowedModalFocusEl = null;
  let allowModalFocusUntil = 0;

  function isEditableInput(el) {
    if (!el || el.nodeType !== 1) return false;
    return (
      el.tagName === "INPUT" ||
      el.tagName === "TEXTAREA" ||
      el.isContentEditable ||
      el.getAttribute("role") === "textbox"
    );
  }

  function isUserAllowedModalInput(el) {
    if (!el || !allowedModalFocusEl) return false;
    const same = el === allowedModalFocusEl || allowedModalFocusEl.contains(el) || el.contains(allowedModalFocusEl);
    if (!same) return false;
    return Date.now() < allowModalFocusUntil || document.activeElement === el;
  }

  function isPickerFocusBlocked(el) {
    if (instanceDestroyed || !isEditableInput(el)) return false;
    const inModal = el.closest && el.closest('[data-animate-modal-popup="true"], [data-animate-modal-backdrop="true"], [data-wak-mod-popup="1"]');
    if (!inModal) return false;
    if (activePopup && activePopup.getAttribute("data-wak-mod-type") === "edit") return false;
    if (isUserAllowedModalInput(el)) return false;
    if (activePopup && activePopup.isConnected && activePopup.getAttribute("data-wak-mod-type") === "picker") {
      return true;
    }
    return Date.now() < blockModalAutoFocusUntil;
  }

  window.__wakFocusBlockers.modalFix = isPickerFocusBlocked;

  function lockUnwantedInputsInPicker(popup) {
    if (!popup || !popup.isConnected) return;
    const inputs = popup.querySelectorAll('input[type="text"], input[type="search"], textarea, [contenteditable="true"], [role="textbox"]');
    for (const inp of inputs) {
      if (isUserAllowedModalInput(inp)) {
        if (inp.dataset.wakModKbLock === "1") {
          inp.removeAttribute("inputmode");
          delete inp.dataset.wakModKbLock;
        }
      } else {
        if (inp.getAttribute("inputmode") !== "none") {
          inp.setAttribute("inputmode", "none");
          inp.dataset.wakModKbLock = "1";
        }
        if (document.activeElement === inp) {
          try { inp.blur(); } catch (_) {}
        }
      }
    }
  }

  function injectStyles() {
    const old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      html.wak-v62.wak-mod-open .wak-workspace,
      html.wak-v62.wak-mod-open #main,
      html.wak-v62.wak-mef-on.wak-mode-chat.wak-mod-open .wak-workspace,
      html.wak-v62.wak-mef-on.wak-mode-chat.wak-mod-open #main {
        height: 100% !important;
        max-height: 100% !important;
      }

      html.wak-v62.wak-mod-picker-open #wak-bottom-nav,
      html.wak-v62.wak-mod-picker-open #wak-fabs-wrap,
      html.wak-v62.wak-mod-picker-open #wak-calls-fab {
        display: none !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-anc="1"] {
        transform: none !important;
        translate: none !important;
        filter: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        contain: none !important;
        clip-path: none !important;
        overflow: visible !important;
        z-index: 9910 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-backdrop="1"] {
        position: fixed !important;
        inset: 0 !important;
        left: 0 !important;
        top: 0 !important;
        right: 0 !important;
        bottom: auto !important;
        width: 100vw !important;
        max-width: 100vw !important;
        height: var(--wak-mod-vh, 100dvh) !important;
        max-height: var(--wak-mod-vh, 100dvh) !important;
        margin: 0 !important;
        padding: 12px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        box-sizing: border-box !important;
        z-index: 9920 !important;
        overflow: hidden !important;
        transform: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-backdrop="1"][data-wak-mod-for="picker"] {
        padding: 0 !important;
        margin: 0 !important;
        background: #111b21 !important;
      }

      /* TYP 1: Pelnoekranowy picker kontaktow ("Przekaz wiadomosc do", "Dodaj czlonkow") */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] {
        position: fixed !important;
        inset: 0 !important;
        left: 0 !important;
        top: 0 !important;
        right: 0 !important;
        bottom: auto !important;
        width: 100vw !important;
        max-width: 100vw !important;
        min-width: 0 !important;
        height: var(--wak-mod-vh, 100dvh) !important;
        max-height: var(--wak-mod-vh, 100dvh) !important;
        min-height: 220px !important;
        margin: 0 !important;
        padding: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        border-radius: 0 !important;
        transform: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        z-index: 9925 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] * {
        max-width: 100% !important;
        box-sizing: border-box !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] div:not(:where(:has(> :is(input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"])) > div, :has(> :is(input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"])) > div > div:empty, :is(input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"]) div)), /* kółka wyboru mają tylko najmniejszą szerokość */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] section,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] header,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] footer,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] main,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] ul,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] li {
        min-width: 0 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] [data-wak-mod-wide="1"] {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        left: auto !important;
        right: auto !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-flex="1"] {
        display: flex !important;
        flex-direction: column !important;
        flex: 1 1 0% !important;
        min-height: 0 !important;
        max-height: 100% !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-scroll="1"] {
        flex: 1 1 0% !important;
        min-height: 0 !important;
        max-height: none !important;
        width: 100% !important;
        max-width: 100% !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch !important;
        overscroll-behavior: contain !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        box-sizing: border-box !important;
      }

      html.wak-v62.wak-mod-picker-has-rescue [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-scroll="1"] {
        padding-bottom: 76px !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-bar="1"] {
        flex: 0 0 auto !important;
        flex-shrink: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        overflow-x: hidden !important;
        box-sizing: border-box !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-footer="1"] {
        position: relative !important;
        inset: auto !important;
        left: auto !important;
        right: auto !important;
        top: auto !important;
        bottom: auto !important;
        flex: 0 0 auto !important;
        flex-shrink: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        min-height: 60px !important;
        height: auto !important;
        padding-left: 12px !important;
        padding-right: 12px !important;
        transform: none !important;
        translate: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        overflow: visible !important;
        box-sizing: border-box !important;
        z-index: 9935 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-sendbtn="1"] {
        flex-shrink: 0 !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        z-index: 9940 !important;
      }

      /* TYP 2 i TYP 3: Kompaktowe okna dialogowe ("Usunac wiadomosc?", "Edytuj wiadomosc") */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="dialog"],
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] {
        box-sizing: border-box !important;
        border-radius: 16px !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        z-index: 9925 !important;
      }

      /* FIX v12 DLA OKNA "EDYTUJ WIADOMOSC": pelny przycisk zatwierdzenia w ekranie! */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] [data-wak-mod-edit-pad="1"] {
        padding-left: 12px !important;
        padding-right: 12px !important;
        width: 100% !important;
        max-width: 100% !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] [data-wak-mod-edit-row="1"] {
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        gap: 8px !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        padding: 10px 12px !important;
        margin: 0 !important;
        overflow: visible !important;
        box-sizing: border-box !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] [data-wak-mod-edit-inwrap="1"] {
        flex: 1 1 0% !important;
        width: auto !important;
        min-width: 0 !important;
        max-width: 100% !important;
        margin: 0 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] [data-wak-mod-edit-inwrap="1"] div,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] [data-wak-mod-edit-inwrap="1"] [contenteditable="true"],
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] [data-wak-mod-edit-inwrap="1"] [role="textbox"] {
        min-width: 0 !important;
        max-width: 100% !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] [data-wak-mod-edit-inwrap="1"] [contenteditable="true"],
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] [data-wak-mod-edit-inwrap="1"] [role="textbox"] {
        width: 100% !important;
        word-break: break-word !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="edit"] [data-wak-mod-edit-act="1"] {
        flex: 0 0 auto !important;
        flex-shrink: 0 !important;
        position: relative !important;
        left: auto !important;
        right: auto !important;
        top: auto !important;
        bottom: auto !important;
        margin: 0 !important;
        transform: none !important;
        translate: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
      }

      /* FIX v12 DLA PASKA ZAZNACZANIA ("✕ Wybrano 1") — przyciski po prawej ZAWSZE mieszcza sie w ekranie! */
      html.wak-v62.wak-mod-on [data-wak-mod-selbar="1"] {
        width: 100% !important;
        max-width: 100vw !important;
        min-width: 0 !important;
        left: 0 !important;
        right: 0 !important;
        padding-left: 10px !important;
        padding-right: 12px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 6px !important;
        box-sizing: border-box !important;
        overflow: visible !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-selbar="1"] * {
        box-sizing: border-box !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-selbar="1"] [data-wak-mod-selwide="1"] {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        padding-left: 4px !important;
        padding-right: 4px !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-selbar="1"] [data-wak-mod-selcnt="1"] {
        line-height: 1.5 !important; /* przy 1 ucinało dół litery y */
        flex: 1 1 auto !important;
        min-width: 0 !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-selbar="1"] button,
      html.wak-v62.wak-mod-on [data-wak-mod-selbar="1"] [role="button"] {
        flex: 0 0 auto !important;
        flex-shrink: 0 !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
      }

      /* Reserve a gutter only for message rows with actual selection controls.
         Keep the original checkbox/handler and its vertical transform. */
      html.wak-v62.wak-mode-chat.wak-mod-sel-open #main [data-wak-mod-selrow="1"] {
        padding-left: 40px !important;
        box-sizing: border-box !important;
        min-width: 0 !important;
      }
      /* Przy usuwaniu WhatsApp sam przesuwa wiersz o 40 px w prawo i ucina prawą stronę. Wtedy zwężamy go z prawej. */
      html.wak-v62.wak-mode-chat.wak-mod-sel-open #main [data-wak-mod-selrow="2"] {
        padding-right: 40px !important;
        box-sizing: border-box !important;
        min-width: 0 !important;
      }
      html.wak-v62.wak-mod-sel-open #main [data-wak-mod-selchk="1"] {
        translate: var(--wak-selection-shift, 0px) 0 !important;
      }

      /* Zapasowy przycisk "↪ Przekaz" w pasku Wybrano — pokazuje sie TYLKO jesli natywna strzalka dalej wystaje poza ekran */
      #${SEL_RESCUE_BTN_ID} {
        position: fixed !important;
        right: 12px !important;
        z-index: 99985 !important;
        background: #00a884 !important;
        color: #111b21 !important;
        border: none !important;
        border-radius: 999px !important;
        padding: 9px 16px !important;
        font-family: system-ui, -apple-system, sans-serif !important;
        font-size: 13.5px !important;
        font-weight: 700 !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5) !important;
        cursor: pointer !important;
      }
      #${SEL_RESCUE_BTN_ID}:active {
        background: #06cf9c !important;
        transform: scale(0.96) !important;
      }

      /* Zapasowy pasek Wyslij w oknie "Przekaz wiadomosc do" */
      #${RESCUE_BAR_ID} {
        position: fixed !important;
        left: 10px !important;
        right: 10px !important;
        bottom: 10px !important;
        z-index: 99985 !important;
        background: #202c33 !important;
        border: 1px solid #2f3f48 !important;
        border-radius: 16px !important;
        padding: 10px 12px 10px 16px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 10px !important;
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.72) !important;
        font-family: system-ui, -apple-system, sans-serif !important;
        box-sizing: border-box !important;
      }
      #${RESCUE_BAR_ID} .wak-rs-names {
        color: #e9edef !important;
        font-size: 14px !important;
        font-weight: 500 !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        flex: 1 1 auto !important;
        min-width: 0 !important;
      }
      #${RESCUE_BAR_ID} .wak-rs-btn {
        background: #00a884 !important;
        color: #111b21 !important;
        border: none !important;
        border-radius: 999px !important;
        padding: 10px 18px !important;
        font-size: 14px !important;
        font-weight: 700 !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        flex: 0 0 auto !important;
        cursor: pointer !important;
      }
      #${RESCUE_BAR_ID} .wak-rs-btn:active {
        background: #06cf9c !important;
        transform: scale(0.97) !important;
      }
    `;
    document.head.appendChild(style);
    document.documentElement.classList.add("wak-mod-on");
  }

  function getVh() {
    const ih = window.innerHeight || document.documentElement.clientHeight || 720;
    const vvh = window.visualViewport ? Math.round(window.visualViewport.height) : ih;
    return Math.max(240, Math.min(ih, vvh));
  }

  let lastVh = 0;
  function syncVhVar() {
    const h = getVh();
    if (h !== lastVh) {
      lastVh = h;
      document.documentElement.style.setProperty("--wak-mod-vh", `${h}px`);
    }
    return h;
  }

  function stripZeroWidth(str) {
    return (str || "").replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
  }

  function isEditMessageDialog(el) {
    if (!el || !el.isConnected) return false;
    const txt = (el.textContent || "").slice(0, 400);
    if (!EDIT_DIALOG_RE.test(txt)) return false;
    return !el.querySelector('[role="checkbox"], input[type="checkbox"], [role="listbox"]');
  }

  function isRealMediaEditor(el) {
    if (!el || !el.isConnected) return false;
    if (isEditMessageDialog(el)) return false;
    if (el.querySelector('video, canvas, [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="redo"], [data-icon*="pencil"], [data-icon*="draw"]')) {
      return true;
    }
    const txt = (el.textContent || "").toLowerCase();
    return MEDIA_EDITOR_RE.test(txt);
  }

  function isPickerModal(popup) {
    if (!popup || !popup.isConnected) return false;
    if (isEditMessageDialog(popup)) return false;
    if (popup.getAttribute("data-wak-mod-type") === "picker") return true;
    const txt = (popup.textContent || "").slice(0, 600);
    if (PICKER_TITLE_RE.test(txt)) return true;
    if (popup.querySelector('[role="grid"], [role="listbox"], [role="list"], [role="checkbox"], input[type="checkbox"]')) {
      return true;
    }
    if (popup.querySelector('input[type="search"]')) {
      return true;
    }
    return false;
  }

  function hasAccentBg(el) {
    if (!el || !el.isConnected) return false;
    const bg = getComputedStyle(el).backgroundColor || "";
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return false;
    const r = Number(m[1]);
    const g = Number(m[2]);
    const b = Number(m[3]);
    // Zielony/turkusowy lub niebieski przycisk akcji WhatsAppa
    const isGreenTeal = g >= 115 && r <= 95 && g > r + 35;
    const isBlue = b >= 150 && r <= 90 && b > r + 50;
    return isGreenTeal || isBlue;
  }

  function isSendButtonEl(el) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (el.closest(`#${RESCUE_BAR_ID}, #${SEL_RESCUE_BTN_ID}, #main, #side, #wak-con-panel, #wak-msg-sheet-host`)) return false;
    if (el.closest('[role="listitem"], [role="row"], header')) return false;

    const aria = stripZeroWidth(el.getAttribute("aria-label")).toLowerCase();
    const title = stripZeroWidth(el.getAttribute("title")).toLowerCase();
    const lbl = aria || title;
    if (
      lbl === "wyślij" || lbl === "send" || lbl === "przekaż" || lbl === "forward" ||
      lbl.startsWith("wyślij ") || lbl.startsWith("send ")
    ) {
      return true;
    }
    if (el.querySelector('[data-icon*="send" i], [data-wak-mod-orig-icon*="send" i]')) {
      return true;
    }
    const svgTitle = el.querySelector("svg title");
    if (svgTitle) {
      const st = stripZeroWidth(svgTitle.textContent).toLowerCase();
      if (/send|wds-ic-send|przekaż|forward|paper-plane/.test(st)) return true;
    }
    if (el.querySelector("svg") && hasAccentBg(el)) {
      const r = el.getBoundingClientRect();
      if (r.width >= 30 && r.width <= 90 && r.height >= 30 && r.height <= 90) {
        return true;
      }
    }
    return false;
  }

  function findSendButtonInModal(popup, backdrop) {
    const scopes = [popup, backdrop].filter(Boolean);
    for (const scope of scopes) {
      const btns = scope.querySelectorAll('button, [role="button"], div[tabindex="0"]');
      for (const btn of btns) {
        if (isSendButtonEl(btn)) return btn;
      }
      const icons = scope.querySelectorAll('[data-icon*="send" i], [data-wak-mod-orig-icon*="send" i], svg title');
      for (const ic of icons) {
        if (ic.tagName.toLowerCase() === "title") {
          const st = stripZeroWidth(ic.textContent).toLowerCase();
          if (!/send|wds-ic-send/.test(st)) continue;
        }
        const btn = ic.closest('button, [role="button"], div[tabindex="0"]');
        if (btn && !btn.closest('[role="listitem"], [role="row"], header')) return btn;
      }
    }

    const globalBtns = document.querySelectorAll('button, [role="button"]');
    for (const btn of globalBtns) {
      if (isSendButtonEl(btn)) return btn;
    }
    return null;
  }

  function getCheckedCountAndNames(popup) {
    if (!popup || !popup.isConnected) return { count: 0, names: [] };
    const rowsSeen = new Set();
    const names = [];

    const addRow = row => {
      if (!row || rowsSeen.has(row)) return;
      rowsSeen.add(row);
      const titleEl = row.querySelector('span[title], span[dir="auto"]');
      const nm = titleEl ? stripZeroWidth(titleEl.getAttribute("title") || titleEl.textContent) : "";
      if (nm && !names.includes(nm)) names.push(nm);
    };

    popup.querySelectorAll('input[type="checkbox"]:checked, [aria-checked="true"], [aria-selected="true"]').forEach(el => {
      const row = el.closest('[role="listitem"], [role="row"]') || el.parentElement;
      addRow(row);
    });

    popup.querySelectorAll('[role="listitem"], [role="row"]').forEach(row => {
      if (rowsSeen.has(row)) return;
      if (row.querySelector('[data-icon*="check" i], [data-icon*="checkbox-round-checked" i]')) {
        addRow(row);
        return;
      }
      const leftEls = row.querySelectorAll("div, span");
      for (const el of leftEls) {
        const r = el.getBoundingClientRect();
        if (r.width >= 14 && r.width <= 30 && r.height >= 14 && r.height <= 30 && r.left < 80 && hasAccentBg(el)) {
          addRow(row);
          break;
        }
      }
    });

    return { count: rowsSeen.size, names };
  }

  function stripForeignOnSingleNode(node) {
    if (!node || node.nodeType !== 1) return false;
    let hadForeign = false;

    if (
      node.classList.contains("wak-emoji-panel") ||
      node.classList.contains("wak-modal-fit") ||
      node.classList.contains("wak-modal-backdrop") ||
      node.classList.contains("wak-pane-hide")
    ) {
      node.classList.remove("wak-emoji-panel", "wak-modal-fit", "wak-modal-backdrop", "wak-pane-hide");
      hadForeign = true;
    }

    for (const attr of FOREIGN_ATTRS) {
      if (node.hasAttribute(attr)) {
        node.removeAttribute(attr);
        hadForeign = true;
      }
    }

    if (hadForeign) {
      for (const prop of FOREIGN_INLINE_PROPS) {
        if (node.style.getPropertyValue(prop)) {
          node.style.removeProperty(prop);
        }
      }
    }

    return hadForeign;
  }

  function markImmune(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.getAttribute("data-wak-mef-notemoji") !== "1") node.setAttribute("data-wak-mef-notemoji", "1");
    if (node.getAttribute("data-wak-emoji-closing") !== "1") node.setAttribute("data-wak-emoji-closing", "1");
  }

  function setImp(el, prop, val) {
    if (el.style.getPropertyValue(prop) !== val || el.style.getPropertyPriority(prop) !== "important") {
      el.style.setProperty(prop, val, "important");
    }
  }

  function enforcePickerGeometry(backdrop, popup) {
    const vh = getVh();
    if (backdrop && backdrop.isConnected) {
      setImp(backdrop, "position", "fixed");
      setImp(backdrop, "left", "0px");
      setImp(backdrop, "top", "0px");
      setImp(backdrop, "right", "0px");
      setImp(backdrop, "width", "100vw");
      setImp(backdrop, "height", `${vh}px`);
      setImp(backdrop, "max-height", `${vh}px`);
      setImp(backdrop, "margin", "0px");
      setImp(backdrop, "padding", "0px");
      setImp(backdrop, "overflow", "hidden");
    }
    if (popup && popup.isConnected) {
      setImp(popup, "position", "fixed");
      setImp(popup, "left", "0px");
      setImp(popup, "top", "0px");
      setImp(popup, "right", "0px");
      setImp(popup, "width", "100vw");
      setImp(popup, "max-width", "100vw");
      setImp(popup, "height", `${vh}px`);
      setImp(popup, "max-height", `${vh}px`);
      setImp(popup, "margin", "0px");
      setImp(popup, "padding", "0px");
      setImp(popup, "border-radius", "0px");
      setImp(popup, "overflow", "hidden");
      setImp(popup, "display", "flex");
      setImp(popup, "flex-direction", "column");
    }
  }

  function enforceDialogGeometry(backdrop, popup, isEdit) {
    const vh = getVh();
    const vw = window.innerWidth || document.documentElement.clientWidth || 360;
    const padX = isEdit ? 8 : 12;
    const targetW = Math.min(vw - padX * 2, isEdit ? 400 : 380);
    const leftPx = Math.max(padX, Math.round((vw - targetW) / 2));

    if (backdrop && backdrop.isConnected) {
      setImp(backdrop, "position", "fixed");
      setImp(backdrop, "left", "0px");
      setImp(backdrop, "top", "0px");
      setImp(backdrop, "right", "0px");
      setImp(backdrop, "bottom", "auto");
      setImp(backdrop, "width", "100vw");
      setImp(backdrop, "max-width", "100vw");
      setImp(backdrop, "height", `${vh}px`);
      setImp(backdrop, "max-height", `${vh}px`);
      setImp(backdrop, "margin", "0px");
      setImp(backdrop, "padding", "0px");
      setImp(backdrop, "overflow", "hidden");
      setImp(backdrop, "transform", "none");
    }
    if (popup && popup.isConnected) {
      setImp(popup, "position", "fixed");
      setImp(popup, "left", `${leftPx}px`);
      setImp(popup, "right", "auto");
      setImp(popup, "bottom", "auto");
      setImp(popup, "margin", "0px");
      setImp(popup, "width", `${targetW}px`);
      setImp(popup, "max-width", `${targetW}px`);
      setImp(popup, "min-width", "0px");
      setImp(popup, "max-height", `${Math.max(180, vh - 16)}px`);
      setImp(popup, "overflow-x", "hidden");
      setImp(popup, "overflow-y", "auto");
      setImp(popup, "translate", "none");
      if (vh < 520) {
        setImp(popup, "top", "8px");
        setImp(popup, "transform", "none");
      } else {
        setImp(popup, "top", `${Math.round(vh / 2)}px`);
        setImp(popup, "transform", "translateY(-50%)");
      }
    }
  }

  // =========================================================================
  // 2. DEDYKOWANY LAYOUT DLA OKNA "EDYTUJ WIADOMOSC" (ZERO UCINANIA PRZYCISKU ✓)
  // =========================================================================
  function layoutEditDialogInternals(popup) {
    if (!popup || !popup.isConnected) return;

    const textbox = popup.querySelector('[contenteditable="true"], [role="textbox"], textarea, input[type="text"]');
    if (!textbox) return;

    // Upewnij sie, ze pole edycji nigdy nie ma zablokowanej klawiatury
    if (textbox.getAttribute("inputmode") === "none") {
      textbox.removeAttribute("inputmode");
      delete textbox.dataset.wakModKbLock;
    }

    // Zmniejsz nadmiarowe desktopowe marginesy wewnetrzne (np. 24-32px po bokach)
    const wrappers = popup.querySelectorAll("div, footer, section");
    for (const el of wrappers) {
      if (el.contains(textbox) || el === textbox) {
        const cs = getComputedStyle(el);
        const pl = parseFloat(cs.paddingLeft) || 0;
        const pr = parseFloat(cs.paddingRight) || 0;
        if (pl > 16 || pr > 16) {
          el.setAttribute("data-wak-mod-edit-pad", "1");
        }
      }
    }

    // Znajdz przycisk zatwierdzenia edycji (niebieskie/zielone kolko z ptaszkiem na dole po prawej)
    const btns = Array.from(popup.querySelectorAll('button, [role="button"]')).filter(b => {
      if (!b.isConnected) return false;
      if (b.closest("header")) return false;
      const aria = stripZeroWidth(b.getAttribute("aria-label")).toLowerCase();
      if (/zamknij|close|anuluj|cancel/.test(aria)) return false;
      return true;
    });

    const confirmBtn =
      btns.find(b => {
        const aria = stripZeroWidth(b.getAttribute("aria-label")).toLowerCase();
        if (/zatwierdź|zapisz|wyślij|potwierdź|confirm|save|send|check|done/.test(aria)) return true;
        if (b.querySelector('[data-icon*="check" i], [data-icon*="send" i], [data-wak-mod-orig-icon*="send" i]')) return true;
        return hasAccentBg(b);
      }) || btns[btns.length - 1] || null;

    if (!confirmBtn || !popup.contains(confirmBtn)) return;

    // Znajdz wspolny wiersz flex dla pola tekstowego i przycisku zatwierdzenia
    let row = textbox.parentElement;
    while (row && row !== popup && popup.contains(row)) {
      if (row.contains(confirmBtn)) break;
      row = row.parentElement;
    }
    if (!row || row === popup) return;

    row.setAttribute("data-wak-mod-edit-row", "1");

    // Oznacz bezposrednie dzieci wiersza: wrapper pola tekstowego (flex: 1 1 0%) vs przyciski (flex: 0 0 auto)
    for (const child of Array.from(row.children)) {
      if (child.nodeType !== 1) continue;
      if (child === textbox || child.contains(textbox)) {
        child.setAttribute("data-wak-mod-edit-inwrap", "1");
        // Jesli przycisk emotki siedzi wewnatrz tego samego dziecka obok pola, scisnij tez jego wewnetrzny wiersz
        const innerBtn = child.querySelector('button, [role="button"]');
        if (innerBtn && innerBtn.parentElement && innerBtn.parentElement.contains(textbox)) {
          const iRow = innerBtn.parentElement;
          if (iRow !== row) {
            iRow.setAttribute("data-wak-mod-edit-row", "1");
            for (const sub of Array.from(iRow.children)) {
              if (sub.nodeType !== 1) continue;
              if (sub === textbox || sub.contains(textbox)) {
                sub.setAttribute("data-wak-mod-edit-inwrap", "1");
              } else {
                sub.setAttribute("data-wak-mod-edit-act", "1");
              }
            }
          }
        }
      } else {
        child.setAttribute("data-wak-mod-edit-act", "1");
      }
    }
  }

  function shieldSendButtonsFromMediaEditor(root) {
    if (!root || !root.isConnected) return;
    const targets = root.querySelectorAll(
      '[data-icon*="send" i], [aria-label*="Wyślij" i], [aria-label*="Send" i], [title*="Wyślij" i], [title*="Send" i]'
    );
    for (const el of targets) {
      if (el.closest('[role="listitem"], [role="row"]')) continue;
      const icon = el.getAttribute("data-icon");
      if (icon && /send/i.test(icon)) {
        el.setAttribute("data-wak-mod-orig-icon", icon);
        el.setAttribute("data-icon", "wak-mod-send");
      }
      for (const attr of ["aria-label", "title"]) {
        const val = el.getAttribute(attr);
        if (val && SEND_WORD_RE.test(val)) {
          SEND_WORD_RE.lastIndex = 0;
          const safe = val.replace(SEND_WORD_RE, m => m.charAt(0) + "\u200B" + m.slice(1));
          if (safe !== val) el.setAttribute(attr, safe);
        }
        SEND_WORD_RE.lastIndex = 0;
      }
    }
  }

  function clampOverflowingChildren(popup) {
    if (!popup || !popup.isConnected) return;
    const pr = popup.getBoundingClientRect();
    const limitRight = Math.min(pr.right, window.innerWidth || 360) + 1;
    const limitW = Math.min(pr.width, window.innerWidth || 360) + 1;
    const divs = popup.querySelectorAll("div, header, footer, section");
    for (const el of divs) {
      if (el.closest('[role="listitem"], [role="row"], [data-wak-mod-edit-row="1"]')) continue;
      // Nie rozszerzaj dzieci poziomych wierszy flex do 100%, bo wypchna przyciski obok!
      if (el.parentElement) {
        const pcs = getComputedStyle(el.parentElement);
        if (pcs.display.includes("flex") && pcs.flexDirection === "row" && el.parentElement.children.length > 1) {
          continue;
        }
      }
      const r = el.getBoundingClientRect();
      if (r.width > limitW || r.right > limitRight) {
        if (el.getAttribute("data-wak-mod-wide") !== "1") {
          el.setAttribute("data-wak-mod-wide", "1");
        }
      }
    }
  }

  // =========================================================================
  // 3. FIX PASKA ZAZNACZANIA / PRZEKAZYWANIA ("✕ Wybrano 1 ... ↪") W #main
  // =========================================================================
  let lastSelBarLogged = false;

  function removeSelRescueBtn() {
    const b = document.getElementById(SEL_RESCUE_BTN_ID);
    if (b) b.remove();
  }

  function clearSelectionFixes() {
    removeSelRescueBtn();
    lastSelBarLogged = false;
    clearSelectionGutters();
    document.documentElement.classList.remove("wak-mod-sel-open");
    ["data-wak-mod-selbar", "data-wak-mod-selwide", "data-wak-mod-selcnt", "data-wak-mod-selchk", "data-wak-mod-selrow"].forEach(attr => {
      document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
    });
  }

  function findSelectionBarInMain() {
    const main = document.getElementById("main");
    if (!main) return null;
    const vh = getVh();

    // Szukaj dolnego paska z tekstem "Wybrano X" / "X selected" wewnatrz #main
    const scopes = Array.from(main.querySelectorAll("footer, div, span, [role=status]"));
    let textNodeEl = null;
    for (let i = scopes.length - 1; i >= 0; i--) {
      const el = scopes[i];
      if (!el.isConnected || el.closest('[role="row"], .message-in, .message-out')) continue;
      const r = el.getBoundingClientRect();
      if (r.height < 14 || r.height > 96 || r.top < vh * 0.62) continue;
      const txt = stripZeroWidth(el.textContent || "").replace(/\s+/g, " ").trim();
      if (txt.length > 40 || !SEL_COUNT_RE.test(txt)) continue;
      // Wybierz najbardziej wewnetrzny element z tekstem "Wybrano X"
      if (el.children.length === 0 || !Array.from(el.children).some(ch => SEL_COUNT_RE.test(stripZeroWidth(ch.textContent || "").replace(/\s+/g, " ").trim()))) {
        textNodeEl = el;
        break;
      }
    }
    if (!textNodeEl) return null;

    // Idz w gore az do pelnego kontenera paska zaznaczania (zawiera przyciski i ma wysokosc <= 130px)
    let bar = textNodeEl;
    let cur = textNodeEl.parentElement;
    while (cur && cur !== main && main.contains(cur)) {
      const r = cur.getBoundingClientRect();
      if (r.height > 130 || r.top < vh * 0.58) break;
      bar = cur;
      if (cur.tagName === "FOOTER") break;
      cur = cur.parentElement;
    }

    if (!bar.querySelector('button, [role="button"]')) return null;
    return { bar, countEl: textNodeEl };
  }

  function findForwardBtnInSelBar(bar) {
    if (!bar || !bar.isConnected) return null;
    const btns = Array.from(bar.querySelectorAll('button, [role="button"]')).filter(b => {
      const aria = stripZeroWidth(b.getAttribute("aria-label")).toLowerCase();
      if (/zamknij|close|anuluj|cancel/.test(aria)) return false;
      if (b.querySelector('[data-icon="x"], [data-icon="ic-close"]')) return false;
      return true;
    });

    const byLabelOrIcon = btns.find(b => {
      const aria = stripZeroWidth(b.getAttribute("aria-label")).toLowerCase();
      const title = stripZeroWidth(b.getAttribute("title")).toLowerCase();
      if (/przekaż|forward/.test(aria) || /przekaż|forward/.test(title)) return true;
      if (b.querySelector('[data-icon*="forward" i]')) return true;
      const st = b.querySelector("svg title");
      if (st && /forward|przekaż/i.test(st.textContent || "")) return true;
      return false;
    });

    return byLabelOrIcon || btns[btns.length - 1] || null;
  }

  const selectionOffsets = new Map();

  function clearSelectionGutters() {
    for (const [control] of selectionOffsets) {
      control.style.removeProperty("--wak-selection-shift");
      control.removeAttribute("data-wak-mod-selchk");
    }
    selectionOffsets.clear();
    document.querySelectorAll('[data-wak-mod-selrow]').forEach(row =>
      row.removeAttribute("data-wak-mod-selrow"));
  }

  function syncSelectionGutters(main, bar, vw) {
    if (!main) { clearSelectionGutters(); return; }
    const rows = new Set();
    const controls = new Set();
    const leftmost = new Map();
    const movedByPage = row => row.getBoundingClientRect().left - main.getBoundingClientRect().left > 20;
    const selectors = 'input[type="checkbox"], [role="checkbox"], [data-icon*="checkbox" i]';
    for (const candidate of main.querySelectorAll(selectors)) {
      if (bar.contains(candidate)) continue;
      const control = candidate.closest('input[type="checkbox"], [role="checkbox"], button, [role="button"]') || candidate;
      if (controls.has(control)) continue;
      const row = control.closest('[role="row"]') || control.closest('[data-id]');
      if (!row || !main.contains(row) || !(row.matches('[data-id], .message-in, .message-out') || row.querySelector('[data-id], .message-in, .message-out'))) continue; // telefon nie ma klas message-in/out
      // Poll choices and other interactive contents inside the message bubble
      // must not be changed. Only the left-hand selection control is eligible.
      if (control.closest('.copyable-text, [data-pre-plain-text], [data-testid*="poll" i]')) continue;
      if (control.closest('.message-in, .message-out') &&
          !candidate.matches('[data-icon*="checkbox-round" i]') &&
          !control.querySelector('[data-icon*="checkbox-round" i]')) continue;
      const r = control.getBoundingClientRect();
      const rr = row.getBoundingClientRect();
      const cs = getComputedStyle(control);
      const old = selectionOffsets.get(control) || 0;
      if (cs.display === "none" || cs.visibility === "hidden" ||
          r.width <= 0 || r.height <= 0 || r.width > 64 ||
          rr.width < vw * 0.65 || r.left - old > Math.max(0, rr.left) + 60) continue;
      // Zaznaczanie stoi najbardziej z lewej. Drugie pole w tym samym wierszu to np. odpowiedź w ankiecie.
      const other = leftmost.get(row);
      if (other && other.left <= r.left - old) continue;
      if (other) controls.delete(other.control);
      leftmost.set(row, { control, left: r.left - old });
      rows.add(row);
      controls.add(control);
    }

    for (const row of main.querySelectorAll('[data-wak-mod-selrow]')) {
      if (!rows.has(row)) row.removeAttribute("data-wak-mod-selrow");
    }
    for (const row of rows) {
      const kind = movedByPage(row) ? "2" : "1";
      if (row.getAttribute("data-wak-mod-selrow") !== kind) row.setAttribute("data-wak-mod-selrow", kind);
    }
    for (const [control] of selectionOffsets) {
      if (controls.has(control)) continue;
      control.style.removeProperty("--wak-selection-shift");
      control.removeAttribute("data-wak-mod-selchk");
      selectionOffsets.delete(control);
    }
    for (const control of controls) {
      // Measure after reserving the gutter. Re-evaluate the delta relative to
      // the unshifted location so repeated syncs never accumulate translation.
      const r = control.getBoundingClientRect();
      const old = selectionOffsets.get(control) || 0;
      const base = r.left - old;
      const row = control.closest('[role="row"]') || control.closest('[data-id]');
      const left = (movedByPage(row) ? 0 : Math.max(0, row.getBoundingClientRect().left)) + 8;
      const shift = Math.min(80, Math.max(0, Math.ceil(left - base)));
      if (old !== shift || !selectionOffsets.has(control)) {
        control.style.setProperty("--wak-selection-shift", shift + "px");
        control.setAttribute("data-wak-mod-selchk", "1");
        selectionOffsets.set(control, shift);
      }
    }
  }

  function syncSelectionMode() {
    if (instanceDestroyed || (activePopup && activePopup.isConnected)) {
      removeSelRescueBtn();
      return;
    }

    const found = findSelectionBarInMain();
    if (!found) {
      if (document.documentElement.classList.contains("wak-mod-sel-open") || document.getElementById(SEL_RESCUE_BTN_ID)) {
        clearSelectionFixes();
      }
      return;
    }

    const { bar, countEl } = found;
    const vw = window.innerWidth || document.documentElement.clientWidth || 360;
    const vh = getVh();

    document.documentElement.classList.add("wak-mod-sel-open");
    if (bar.getAttribute("data-wak-mod-selbar") !== "1") {
      bar.setAttribute("data-wak-mod-selbar", "1");
    }
    if (countEl && countEl.getAttribute("data-wak-mod-selcnt") !== "1") {
      countEl.setAttribute("data-wak-mod-selcnt", "1");
    }

    // Scisnij kazdy za szeroki kontener w pasku zaznaczania (zeby przyciski po prawej wrocily do ekranu!)
    const innerDivs = bar.querySelectorAll("div");
    for (const d of innerDivs) {
      const r = d.getBoundingClientRect();
      const cs = getComputedStyle(d);
      const pl = parseFloat(cs.paddingLeft) || 0;
      const pr = parseFloat(cs.paddingRight) || 0;
      if (r.width > vw + 1 || r.right > vw + 1 || pl > 20 || pr > 20) {
        if (d.getAttribute("data-wak-mod-selwide") !== "1") {
          d.setAttribute("data-wak-mod-selwide", "1");
        }
      }
    }

    syncSelectionGutters(document.getElementById("main"), bar, vw);

    // Sprawdz, czy natywna strzalka Przekaz miesci sie teraz w ekranie — jesli NIE, pokaz pewny przycisk "↪ Przekaż"
    const fwdBtn = findForwardBtnInSelBar(bar);
    const barRect = bar.getBoundingClientRect();
    const fwdVisible = !!(fwdBtn && (() => {
      const cs = getComputedStyle(fwdBtn);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.2) return false;
      const r = fwdBtn.getBoundingClientRect();
      return r.width >= 18 && r.height >= 18 && r.left >= 0 && r.right <= vw - 2 && r.bottom <= vh + 2;
    })());

    if (!lastSelBarLogged) {
      lastSelBarLogged = true;
      const allBtns = Array.from(bar.querySelectorAll('button, [role="button"]')).map(b => {
        const br = b.getBoundingClientRect();
        return `${stripZeroWidth(b.getAttribute("aria-label")) || "?"}@${Math.round(br.left)},${Math.round(br.top)} ${Math.round(br.width)}x${Math.round(br.height)}`;
      });
      console.log("[WAk Modal v13] SelBar:", JSON.stringify({
        vw,
        bar: `${Math.round(barRect.left)},${Math.round(barRect.top)} ${Math.round(barRect.width)}x${Math.round(barRect.height)}`,
        fwdVisible,
        btns: allBtns
      }));
    }

    if (fwdBtn && !fwdVisible) {
      let pill = document.getElementById(SEL_RESCUE_BTN_ID);
      if (!pill) {
        pill = document.createElement("button");
        pill.id = SEL_RESCUE_BTN_ID;
        pill.type = "button";
        pill.textContent = "↪ Przekaż";
        markImmune(pill);
        document.body.appendChild(pill);
      }
      const bottomOffset = Math.max(10, Math.round(vh - barRect.bottom + Math.max(0, (barRect.height - 38) / 2)));
      setImp(pill, "bottom", `${bottomOffset}px`);
      pill.onclick = ev => {
        ev.stopPropagation();
        const liveFwd = findForwardBtnInSelBar(bar) || fwdBtn;
        if (liveFwd && liveFwd.isConnected) {
          fireClickWithReactFallback(liveFwd);
          setTimeout(scheduleSync, 140);
        }
      };
    } else {
      removeSelRescueBtn();
    }
  }

  function containsHeaderOrSearch(el) {
    if (!el || !el.querySelector) return false;
    return !!el.querySelector('header, input[type="text"], input[type="search"], [contenteditable="true"], [role="textbox"]');
  }

  function isVirtualCanvas(el) {
    if (!el || el.nodeType !== 1) return false;
    const role = el.getAttribute("role");
    if (role === "list" || role === "grid" || role === "listbox") return true;
    const hInline = el.style && el.style.height ? parseFloat(el.style.height) : 0;
    if (hInline >= 900) return true;
    return false;
  }

  function findRealScroller(popup) {
    if (!popup || !popup.isConnected) return null;

    const listSeed =
      popup.querySelector('[role="grid"], [role="listbox"], [role="list"]') ||
      popup.querySelector('[role="listitem"], [role="checkbox"], input[type="checkbox"]');

    if (listSeed) {
      let cur = listSeed.parentElement;
      while (cur && cur !== popup && popup.contains(cur)) {
        if (containsHeaderOrSearch(cur)) break;
        if (!isVirtualCanvas(cur)) {
          const cs = getComputedStyle(cur);
          if (cs.overflowY === "auto" || cs.overflowY === "scroll") {
            return cur;
          }
        }
        cur = cur.parentElement;
      }
    }

    const divs = popup.querySelectorAll("div");
    let best = null;
    let bestScore = -1;
    for (const d of divs) {
      if (containsHeaderOrSearch(d) || isVirtualCanvas(d)) continue;
      if (d.hasAttribute("data-wak-mod-footer") || d.querySelector('[data-wak-mod-sendbtn="1"]')) continue;
      const cs = getComputedStyle(d);
      if (cs.overflowY !== "auto" && cs.overflowY !== "scroll") continue;
      const r = d.getBoundingClientRect();
      const score = r.width * Math.max(1, r.height) + (d.scrollHeight > 120 ? 100000 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = d;
      }
    }
    return best;
  }

  function findFooterContainerFromSendBtn(sendBtn, popup, scrollEl) {
    if (!sendBtn || !popup || !popup.contains(sendBtn)) return null;
    let cur = sendBtn;
    let best = sendBtn.parentElement && popup.contains(sendBtn.parentElement) ? sendBtn.parentElement : sendBtn;
    while (cur && cur !== popup && popup.contains(cur)) {
      if (containsHeaderOrSearch(cur)) break;
      if (scrollEl && (cur === scrollEl || cur.contains(scrollEl))) break;
      if (cur.querySelector('[role="checkbox"], input[type="checkbox"], [role="list"], [role="grid"], [role="listitem"]')) break;
      best = cur;
      cur = cur.parentElement;
    }
    return best;
  }

  function removeRescueBar() {
    const bar = document.getElementById(RESCUE_BAR_ID);
    if (bar) bar.remove();
    document.documentElement.classList.remove("wak-mod-picker-has-rescue");
  }

  function isElementVisiblyOnScreen(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.15) return false;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth || 360;
    const vh = getVh();
    return (
      r.width >= 22 &&
      r.height >= 22 &&
      r.left >= -2 &&
      r.right <= vw + 2 &&
      r.top >= 40 &&
      r.bottom <= vh + 2
    );
  }

  function fireClickWithReactFallback(btn) {
    if (!btn || !btn.isConnected) return;
    try { btn.click(); } catch (_) {}
    setTimeout(() => {
      if (!btn.isConnected) return;
      try {
        const key = Object.keys(btn).find(k => k.startsWith("__reactProps$"));
        const props = key ? btn[key] : null;
        if (props && typeof props.onClick === "function") {
          props.onClick({
            type: "click",
            target: btn,
            currentTarget: btn,
            bubbles: true,
            preventDefault() {},
            stopPropagation() {},
            nativeEvent: new MouseEvent("click", { bubbles: true, cancelable: true })
          });
        }
      } catch (_) {}
    }, 60);
  }

  function dispatchEnterToConfirm(popup) {
    const targets = [popup, document.activeElement, document].filter(Boolean);
    for (const t of targets) {
      try {
        t.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
        t.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
      } catch (_) {}
    }
  }

  let hiddenSendSince = 0;
  let rescueCheckTimer = 0;

  function resetRescueDelay() {
    hiddenSendSince = 0;
    if (rescueCheckTimer) {
      clearTimeout(rescueCheckTimer);
      rescueCheckTimer = 0;
    }
  }

  function syncRescueSendBar(sendBtn, checkedInfo) {
    const hasSelection = checkedInfo && checkedInfo.count > 0;
    if (!hasSelection && !sendBtn) {
      resetRescueDelay();
      removeRescueBar();
      return;
    }

    if (sendBtn && isElementVisiblyOnScreen(sendBtn)) {
      resetRescueDelay();
      removeRescueBar();
      return;
    }

    const now = Date.now();
    if (!hiddenSendSince) {
      hiddenSendSince = now;
      if (rescueCheckTimer) clearTimeout(rescueCheckTimer);
      rescueCheckTimer = setTimeout(() => {
        rescueCheckTimer = 0;
        scheduleSync();
      }, 470);
      return;
    }
    if (now - hiddenSendSince < 450) {
      return;
    }

    let bar = document.getElementById(RESCUE_BAR_ID);
    if (!bar) {
      bar = document.createElement("div");
      bar.id = RESCUE_BAR_ID;
      markImmune(bar);

      const namesEl = document.createElement("div");
      namesEl.className = "wak-rs-names";
      bar.appendChild(namesEl);

      const btnEl = document.createElement("button");
      btnEl.type = "button";
      btnEl.className = "wak-rs-btn";
      btnEl.textContent = "Wyślij ➤";
      bar.appendChild(btnEl);

      document.body.appendChild(bar);
    }

    document.documentElement.classList.add("wak-mod-picker-has-rescue");

    const namesEl = bar.querySelector(".wak-rs-names");
    const btnEl = bar.querySelector(".wak-rs-btn");
    if (namesEl) {
      if (checkedInfo && checkedInfo.names.length > 0) {
        namesEl.textContent = checkedInfo.names.join(", ");
      } else if (hasSelection) {
        namesEl.textContent = `Wybrano: ${checkedInfo.count}`;
      } else {
        namesEl.textContent = "Gotowe do wysłania";
      }
    }
    if (btnEl) {
      btnEl.onclick = ev => {
        ev.stopPropagation();
        const liveBtn = findSendButtonInModal(activePopup, activeBackdrop) || sendBtn;
        if (liveBtn && liveBtn.isConnected) {
          fireClickWithReactFallback(liveBtn);
          setTimeout(() => {
            if (activePopup && activePopup.isConnected) dispatchEnterToConfirm(activePopup);
          }, 140);
        } else {
          dispatchEnterToConfirm(activePopup);
        }
        removeRescueBar();
        setTimeout(scheduleSync, 200);
      };
    }
  }

  let activePopup = null;
  let activeBackdrop = null;
  let activeScroller = null;
  let activeModalObserver = null;
  let lastScrollAt = 0;
  let lastSendStateKey = "";
  let resizePingTimer = 0;

  function isScrollingNow() {
    return Date.now() - lastScrollAt < 220;
  }

  function layoutPickerInternals(popup, backdrop) {
    if (!popup || !popup.isConnected || isScrollingNow()) return;

    lockUnwantedInputsInPicker(popup);
    enforcePickerGeometry(backdrop, popup);
    clampOverflowingChildren(popup);

    let scrollEl = activeScroller && activeScroller.isConnected && popup.contains(activeScroller)
      ? activeScroller
      : findRealScroller(popup);

    if (scrollEl && (containsHeaderOrSearch(scrollEl) || isVirtualCanvas(scrollEl))) {
      scrollEl = findRealScroller(popup);
    }
    activeScroller = scrollEl || null;

    const sendBtn = findSendButtonInModal(popup, backdrop);
    let footerEl = null;
    if (sendBtn) {
      if (sendBtn.getAttribute("data-wak-mod-sendbtn") !== "1") {
        sendBtn.setAttribute("data-wak-mod-sendbtn", "1");
      }
      footerEl = findFooterContainerFromSendBtn(sendBtn, popup, scrollEl);
      if (footerEl) {
        if (footerEl.getAttribute("data-wak-mod-footer") !== "1") {
          footerEl.setAttribute("data-wak-mod-footer", "1");
        }
        footerEl.removeAttribute("data-wak-mod-scroll");
        footerEl.removeAttribute("data-wak-mod-flex");
      }
    }

    if (!scrollEl) {
      if (popup.children.length === 1) {
        const onlyChild = popup.firstElementChild;
        if (onlyChild && onlyChild.nodeType === 1 && onlyChild.getAttribute("data-wak-mod-flex") !== "1") {
          onlyChild.setAttribute("data-wak-mod-flex", "1");
        }
      }
    } else {
      if (scrollEl.getAttribute("data-wak-mod-scroll") !== "1") {
        scrollEl.setAttribute("data-wak-mod-scroll", "1");
      }
      scrollEl.removeAttribute("data-wak-mod-bar");
      scrollEl.removeAttribute("data-wak-mod-flex");

      let cur = scrollEl;
      while (cur && cur !== popup && popup.contains(cur)) {
        const parent = cur.parentElement;
        if (!parent || !popup.contains(parent)) break;
        if (parent !== popup) {
          if (parent.getAttribute("data-wak-mod-flex") !== "1") {
            parent.setAttribute("data-wak-mod-flex", "1");
          }
          parent.removeAttribute("data-wak-mod-scroll");
          parent.removeAttribute("data-wak-mod-bar");
        }
        for (const sib of Array.from(parent.children)) {
          if (sib === cur || sib.nodeType !== 1) continue;
          if (sib.getAttribute("data-wak-mod-footer") === "1") continue;
          if (footerEl && (sib === footerEl || sib.contains(footerEl))) {
            sib.setAttribute("data-wak-mod-footer", "1");
            continue;
          }
          if (sib.getAttribute("data-wak-mod-bar") !== "1") {
            sib.setAttribute("data-wak-mod-bar", "1");
          }
        }
        cur = parent;
      }
    }

    const checkedInfo = getCheckedCountAndNames(popup);
    syncRescueSendBar(sendBtn, checkedInfo);

    const stateKey = `${checkedInfo.count}|${!!sendBtn}|${!!document.getElementById(RESCUE_BAR_ID)}`;
    if ((checkedInfo.count > 0 || sendBtn) && stateKey !== lastSendStateKey) {
      lastSendStateKey = stateKey;
    } else if (checkedInfo.count === 0 && !sendBtn) {
      lastSendStateKey = "";
    }
  }

  function immunizeModalTargeted(backdrop, popup) {
    const root = backdrop || popup;
    if (!root || !root.isConnected) return;

    markImmune(root);
    stripForeignOnSingleNode(root);
    if (popup && popup !== root) {
      markImmune(popup);
      stripForeignOnSingleNode(popup);
    }

    const tainted = root.querySelectorAll(FOREIGN_SELECTOR);
    for (const el of tainted) {
      markImmune(el);
      stripForeignOnSingleNode(el);
    }

    let p = root.parentElement;
    while (p && p !== document.body && p !== document.documentElement && p.id !== "app") {
      if (p.classList.contains("wak-workspace") || p.querySelector("#main, #side, .wak-workspace")) break;
      markImmune(p);
      stripForeignOnSingleNode(p);
      if (p.getAttribute("data-wak-mod-anc") !== "1") {
        p.setAttribute("data-wak-mod-anc", "1");
      }
      p = p.parentElement;
    }

    const hasRealEmojiPanel = !!document.querySelector(
      '[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]):not([data-wak-emoji-closing="1"])'
    );
    if (!hasRealEmojiPanel) {
      document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");
    }
    document.documentElement.classList.remove("wak-mef-editor-open", "wak-vsf-open");
  }

  function findActiveModal() {
    const popups = Array.from(document.querySelectorAll('[data-animate-modal-popup="true"]')).filter(p => {
      if (!p.isConnected) return false;
      if (p.closest(`#wak-msg-sheet-host, #wak-con-panel, #${RESCUE_BAR_ID}, #${SEL_RESCUE_BTN_ID}`)) return false;
      if (isRealMediaEditor(p)) return false;
      return getComputedStyle(p).display !== "none";
    });

    let popup = popups[popups.length - 1] || null;

    if (!popup) {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter(d => {
        if (!d.isConnected) return false;
        if (d.closest(`#main, #side, #pane-side, #wak-con-panel, #wak-msg-sheet-host, #${RESCUE_BAR_ID}, #${SEL_RESCUE_BTN_ID}, [data-wak-react-bar="1"]`)) return false;
        if (isRealMediaEditor(d)) return false;
        if (getComputedStyle(d).display === "none") return false;
        const txt = (d.textContent || "").trim();
        if (txt.length < 4) return false;
        return PICKER_TITLE_RE.test(txt) || EDIT_DIALOG_RE.test(txt) || !!d.querySelector('[data-animate-modal-body="true"]');
      });
      popup = dialogs[dialogs.length - 1] || null;
    }

    if (!popup) {
      const portals = Array.from(document.querySelectorAll('#app > div > span > div'));
      for (let i = portals.length - 1; i >= 0; i--) {
        const root = portals[i];
        if (!root.isConnected || getComputedStyle(root).display === "none") continue;
        const txt = (root.textContent || "").slice(0, 400);
        if (!EDIT_DIALOG_RE.test(txt)) continue;
        const inner = root.querySelector('[data-animate-modal-popup="true"], [role="dialog"]') ||
          Array.from(root.querySelectorAll("div")).find(d => {
            const t = (d.textContent || "").slice(0, 200);
            const r = d.getBoundingClientRect();
            return EDIT_DIALOG_RE.test(t) && r.width >= 240 && r.height >= 140 && d.querySelector('[contenteditable="true"], [role="textbox"], input');
          }) || root;
        popup = inner;
        break;
      }
    }

    if (!popup) return null;

    let backdrop =
      popup.closest('[data-animate-modal-backdrop="true"]') ||
      (popup.parentElement && popup.parentElement !== document.body && popup.parentElement.id !== "app" ? popup.parentElement : null);

    if (backdrop && backdrop.parentElement && backdrop.parentElement !== document.body && backdrop.parentElement.id !== "app") {
      const pcs = getComputedStyle(backdrop.parentElement);
      const pr = backdrop.parentElement.getBoundingClientRect();
      if (
        !backdrop.parentElement.querySelector("#main, #side, .wak-workspace") &&
        (pcs.position === "fixed" || pcs.position === "absolute") &&
        pr.width >= (window.innerWidth || 360) - 20 &&
        pr.height >= 200
      ) {
        backdrop = backdrop.parentElement;
      }
    }

    return { popup, backdrop };
  }

  function clearActiveModal() {
    if (activeModalObserver) {
      activeModalObserver.disconnect();
      activeModalObserver = null;
    }
    if (resizePingTimer) {
      clearTimeout(resizePingTimer);
      resizePingTimer = 0;
    }
    resetRescueDelay();
    removeRescueBar();
    lastSendStateKey = "";
    activeScroller = null;

    document.documentElement.classList.remove("wak-mod-open", "wak-mod-picker-open");

    [
      "data-wak-mod-popup", "data-wak-mod-type", "data-wak-mod-backdrop", "data-wak-mod-for",
      "data-wak-mod-anc", "data-wak-mod-flex", "data-wak-mod-scroll",
      "data-wak-mod-bar", "data-wak-mod-footer", "data-wak-mod-sendbtn", "data-wak-mod-wide",
      "data-wak-mod-edit-row", "data-wak-mod-edit-inwrap", "data-wak-mod-edit-act", "data-wak-mod-edit-pad"
    ].forEach(attr => {
      document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
    });

    activePopup = null;
    activeBackdrop = null;
    allowedModalFocusEl = null;
    allowModalFocusUntil = 0;
  }

  function attachModalGuard(root) {
    if (activeModalObserver) {
      activeModalObserver.disconnect();
      activeModalObserver = null;
    }
    if (!root) return;

    activeModalObserver = new MutationObserver(() => {
      if (!activePopup || !activePopup.isConnected) return;
      if (isScrollingNow()) return;
      scheduleSync();
    });

    activeModalObserver.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "data-icon", "aria-checked", "aria-selected", "checked",
        "data-wak-emoji-panel", "data-wak-emoji-body", "data-wak-emoji-shell",
        "data-wak-emoji-stage", "data-wak-mef-prepin", "data-wak-mef-editor",
        "data-wak-media-editor", "data-wak-vsf-editor", "data-wak-mef-edhide", "data-wak-mef-spacer"
      ]
    });
  }

  function syncActiveModal() {
    neutralizeV68ModalCss();
    syncVhVar();

    const found = findActiveModal();
    if (!found) {
      if (activePopup || document.documentElement.classList.contains("wak-mod-open")) {
        clearActiveModal();
      }
      syncSelectionMode();
      return;
    }

    removeSelRescueBtn();

    const { popup, backdrop } = found;
    const isNew = popup !== activePopup;

    if (isNew) {
      if (activePopup) clearActiveModal();
      activePopup = popup;
      activeBackdrop = backdrop;
      activeScroller = null;

      if (isEditMessageDialog(popup)) {
        allowedModalFocusEl = popup;
        allowModalFocusUntil = Date.now() + 60000;
        blockModalAutoFocusUntil = 0;
      } else {
        allowedModalFocusEl = null;
        allowModalFocusUntil = 0;
        blockModalAutoFocusUntil = Date.now() + 950;
        const act = document.activeElement;
        if (act && act !== document.body && popup.contains(act)) {
          try { act.blur(); } catch (_) {}
        }
      }

      attachModalGuard(backdrop || popup);
    }

    const type = isEditMessageDialog(popup) ? "edit" : (isPickerModal(popup) ? "picker" : "dialog");

    document.documentElement.classList.add("wak-mod-open");
    document.documentElement.classList.toggle("wak-mod-picker-open", type === "picker");

    if (backdrop) {
      if (backdrop.getAttribute("data-wak-mod-backdrop") !== "1") {
        backdrop.setAttribute("data-wak-mod-backdrop", "1");
      }
      if (backdrop.getAttribute("data-wak-mod-for") !== type) {
        backdrop.setAttribute("data-wak-mod-for", type);
      }
    }
    if (popup.getAttribute("data-wak-mod-popup") !== "1") {
      popup.setAttribute("data-wak-mod-popup", "1");
    }
    if (popup.getAttribute("data-wak-mod-type") !== type) {
      popup.setAttribute("data-wak-mod-type", type);
    }

    immunizeModalTargeted(backdrop, popup);
    shieldSendButtonsFromMediaEditor(backdrop || popup);

    if (type === "picker") {
      layoutPickerInternals(popup, backdrop);
    } else if (type === "edit") {
      enforceDialogGeometry(backdrop, popup, true);
      layoutEditDialogInternals(popup);
      clampOverflowingChildren(popup);
    } else {
      enforceDialogGeometry(backdrop, popup, false);
      clampOverflowingChildren(popup);
    }

    if (isNew) {
      if (resizePingTimer) clearTimeout(resizePingTimer);
      resizePingTimer = setTimeout(() => {
        if (!activePopup || !activePopup.isConnected) return;
        immunizeModalTargeted(activeBackdrop, activePopup);
        shieldSendButtonsFromMediaEditor(activeBackdrop || activePopup);
        const t = activePopup.getAttribute("data-wak-mod-type");
        if (t === "picker") {
          layoutPickerInternals(activePopup, activeBackdrop);
          try { window.dispatchEvent(new Event("resize")); } catch (_) {}
        } else if (t === "edit") {
          enforceDialogGeometry(activeBackdrop, activePopup, true);
          layoutEditDialogInternals(activePopup);
          clampOverflowingChildren(activePopup);
        } else {
          enforceDialogGeometry(activeBackdrop, activePopup, false);
          clampOverflowingChildren(activePopup);
        }
      }, 150);
    }
  }

  let scanRaf = 0;
  function scheduleSync() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        syncActiveModal();
      } catch (e) {
        console.error("[WAk Modal Fix v13]", e);
      }
    });
  }

  document.addEventListener(
    "scroll",
    e => {
      if (instanceDestroyed) return;
      if (activePopup && e.target && activePopup.contains(e.target)) {
        lastScrollAt = Date.now();
      }
    },
    sig ? { capture: true, passive: true, signal: sig } : { capture: true, passive: true }
  );

  window.addEventListener(
    "touchstart",
    e => {
      if (instanceDestroyed || !activePopup || !e.target || !activePopup.contains(e.target)) return;
      const modalType = activePopup.getAttribute("data-wak-mod-type");

      // W oknie "Edytuj wiadomosc": tapniecie w pasek wpisywania zawsze wybudza klawiature Androida!
      if (modalType === "edit") {
        const editWrap = e.target.closest && e.target.closest('[data-wak-mod-edit-inwrap="1"], [contenteditable="true"], [role="textbox"]');
        if (editWrap && !e.target.closest('button, [role="button"]')) {
          const tb = activePopup.querySelector('[contenteditable="true"], [role="textbox"]');
          if (tb) {
            if (tb.getAttribute("inputmode") === "none") tb.removeAttribute("inputmode");
            const kbClosed = !window.visualViewport || window.visualViewport.height > (window.innerHeight || 720) - 90;
            if (document.activeElement === tb && kbClosed) {
              try { tb.blur(); } catch (_) {}
              setTimeout(() => {
                try { window.__wakNativeFocus.call(tb); } catch (_) {}
              }, 20);
            }
          }
        }
        return;
      }

      const inp = e.target.closest && e.target.closest('input[type="text"], input[type="search"], textarea, [contenteditable="true"], [role="textbox"]');
      if (inp) {
        blockModalAutoFocusUntil = 0;
        allowedModalFocusEl = inp;
        allowModalFocusUntil = Date.now() + 1400;
        if (inp.dataset.wakModKbLock === "1") {
          inp.removeAttribute("inputmode");
          delete inp.dataset.wakModKbLock;
        }
      } else {
        allowedModalFocusEl = null;
        allowModalFocusUntil = 0;
        if (modalType === "picker") {
          lockUnwantedInputsInPicker(activePopup);
        }
      }
    },
    sig ? { capture: true, passive: true, signal: sig } : { capture: true, passive: true }
  );

  document.addEventListener(
    "focusin",
    e => {
      if (instanceDestroyed || !e.target) return;
      if (isPickerFocusBlocked(e.target)) {
        try { e.target.blur(); } catch (_) {}
      }
    },
    sig ? { capture: true, signal: sig } : true
  );

  window.addEventListener(
    "click",
    e => {
      if (instanceDestroyed) return;
      if (activePopup && e.target && activePopup.contains(e.target)) {
        lastScrollAt = 0;
        const isInp = e.target.closest && e.target.closest('input[type="text"], input[type="search"], textarea, [contenteditable="true"], [role="textbox"]');
        if (!isInp && activePopup.getAttribute("data-wak-mod-type") === "picker") {
          allowedModalFocusEl = null;
          allowModalFocusUntil = 0;
          lockUnwantedInputsInPicker(activePopup);
        }
        [40, 180, 480].forEach(ms => setTimeout(scheduleSync, ms));
      } else if (document.documentElement.classList.contains("wak-mod-sel-open")) {
        [50, 220].forEach(ms => setTimeout(scheduleSync, ms));
      }
    },
    sig ? { capture: true, signal: sig } : true
  );

  window.addEventListener("resize", scheduleSync, sig ? { capture: true, signal: sig } : true);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleSync, sig ? { capture: true, signal: sig } : true);
  }

  let bodyObs = null;
  let pollInterval = 0;

  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__modalFixV12Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (!instanceDestroyed && activePopup && activePopup.isConnected) {
        const closeBtn = activePopup.querySelector(
          'button[aria-label*="Zamknij" i], button[aria-label*="Close" i], [role="button"][aria-label*="Zamknij" i], [role="button"][aria-label*="Close" i], [data-icon="x"], [data-icon="ic-close"]'
        );
        const btn = closeBtn ? (closeBtn.closest('button, [role="button"]') || closeBtn) : null;
        if (btn) {
          try { btn.click(); } catch (_) {}
        } else {
          try {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
          } catch (_) {}
        }
        setTimeout(scheduleSync, 120);
        return true;
      }
      // Zaznaczanie wiadomości: Wstecz kończy wybieranie, a nie zamyka czat.
      const picking = !instanceDestroyed && document.documentElement.classList.contains("wak-mod-sel-open") && findSelectionBarInMain();
      const cancel = picking && Array.from(picking.bar.querySelectorAll('button, [role="button"]')).find(b =>
        /anuluj|zamknij|cancel|close/i.test(stripZeroWidth(b.getAttribute("aria-label"))) || b.querySelector('[data-icon="x"], [data-icon="ic-close"]'));
      if (cancel) {
        cancel.click();
        setTimeout(scheduleSync, 120);
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__modalFixV12Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  window.__wakModalFixCleanup = () => {
    instanceDestroyed = true;
    if (window.__wakFocusBlockers) delete window.__wakFocusBlockers.modalFix;
    clearActiveModal();
    clearSelectionFixes();
    if (bodyObs) {
      bodyObs.disconnect();
      bodyObs = null;
    }
    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = 0;
    }
    if (abortCtrl) {
      try { abortCtrl.abort(); } catch (_) {}
    }
    const oldStyle = document.getElementById(STYLE_ID);
    if (oldStyle) oldStyle.remove();
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    neutralizeV68ModalCss();
    injectStyles();
    syncVhVar();
    hookBackButton();

    bodyObs = new MutationObserver(() => {
      if (instanceDestroyed) return;
      if (activePopup && isScrollingNow()) return;
      scheduleSync();
    });
    bodyObs.observe(document.body, { childList: true, subtree: true });

    pollInterval = setInterval(() => {
      if (!document.hidden && !instanceDestroyed && !isScrollingNow()) syncActiveModal();
    }, 650);
    syncActiveModal();
    console.log("[WAk Modal Fix v13] Aktywny! (Fix przycisku ✓ w Edytuj + pelny pasek Wybrano/Przekaz w ekranie)");
  }

  start();
})();
