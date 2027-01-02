(() => {
  if (window.__wakMsgActionsV25) return;

  // Jesli dziala nowsza wersja z cleanupem -> czysto ja rozmontuj przed startem v21
  if (typeof window.__wakMsgActionsCleanup === "function") {
    try { window.__wakMsgActionsCleanup(); } catch (_) {}
  } else if (window.__wakMsgActionsV1) {
    // Jesli w tej sesji juz dziala stara wersja (v1-v20 bez cleanupu), NIE dokladaj drugiej kopii naraz!
    console.log("[WAk Msg Actions v25] Wykryto stara wersje w pamieci — zrestartuj WAk, zeby odpalic czyste v25.");
    return;
  }

  window.__wakMsgActionsV25 = true;
  window.__wakMsgActionsV24 = true;
  window.__wakMsgActionsV23 = true;
  window.__wakMsgActionsV22 = true;
  window.__wakMsgActionsV21 = true;
  window.__wakMsgActionsV20 = true;
  window.__wakMsgActionsV19 = true;
  window.__wakMsgActionsV18 = true;
  window.__wakMsgActionsV17 = true;
  window.__wakMsgActionsV16 = true;
  window.__wakMsgActionsV15 = true;
  window.__wakMsgActionsV14 = true;
  window.__wakMsgActionsV13 = true;
  window.__wakMsgActionsV12 = true;
  window.__wakMsgActionsV11 = true;
  window.__wakMsgActionsV10 = true;
  window.__wakMsgActionsV9 = true;
  window.__wakMsgActionsV8 = true;
  window.__wakMsgActionsV7 = true;
  window.__wakMsgActionsV6 = true;
  window.__wakMsgActionsV5 = true;
  window.__wakMsgActionsV4 = true;
  window.__wakMsgActionsV3 = true;
  window.__wakMsgActionsV2 = true;
  window.__wakMsgActionsV1 = true;

  const abortCtrl = typeof AbortController === "function" ? new AbortController() : null;
  const sig = abortCtrl ? abortCtrl.signal : undefined;
  const addWinListener = (type, fn, opts) => {
    const o = typeof opts === "boolean" ? { capture: opts } : (opts || {});
    if (sig) o.signal = sig;
    window.addEventListener(type, fn, o);
  };

  const STYLE_ID = "wak-msg-actions-v25-style";
  const HOST_ID = "wak-msg-sheet-host";
  const TOAST_ID = "wak-msg-toast";
  const LONG_PRESS_MS = 300;
  const MOVE_CANCEL_PX = 14;
  const SWIPE_START_PX = 14;
  const SWIPE_TRIGGER_PX = 36;
  const SWIPE_MAX_PX = 64;
  const GHOST_BLOCK_MS = 280;

  const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
  const EXTRA_EMOJIS = [
    "🔥", "💀", "🤣", "😍", "😭", "👏",
    "💯", "👀", "🤔", "😎", "🥳", "🤯",
    "🤝", "🫡", "😤", "💩", "🤡", "🗿",
    "✅", "❌", "👌", "👎", "💔", "🎉"
  ];

  const MENU_ITEM_RE = /^(informacje o wiadomości|odpowiedz|odpowiedz prywatnie|kopiuj|zareaguj|przekaż|przypnij|odepnij|zapytaj meta ai|oznacz gwiazdką|usuń gwiazdkę|usuń|edytuj|wybierz|pobierz|zgłoś|zapisz jako naklejkę|message info|reply|reply privately|copy|react|forward|pin|unpin|star|unstar|delete|edit|select|download|report)$/i;
  const MENU_WORDS_RE = /(odpowiedz|kopiuj|przekaż|przypnij|usuń|edytuj|oznacz gwiazdką|reply|copy|forward|delete)/i;

  // =========================================================================
  // BLOKADA AUTO-FOKUSA KLAWIATURY PODCZAS OTWARTEGO PANELU AKCJI
  // (zapobiega wyskakiwaniu klawiatury na nasz panel przy przytrzymaniu dolnych wiadomosci)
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
  const prevFocusFn = window.__wakNativeFocus;
  let blockComposeFocusUntil = 0;
  let sheetOpen = false;
  let instanceDestroyed = false;

  // Podczas odpowiadania strona kilka razy przenosi kursor (menu, wiadomość, pole) i klawiatura skakała w górę i w dół.
  // Przez ten czas nikt nie rusza kursora, a na końcu stawiamy go w polu raz.
  let quietUntil = 0;
  const quiet = ms => { quietUntil = ms ? Date.now() + ms : 0; };
  for (const n of ["pointerdown", "touchstart"]) addWinListener(n, () => quiet(0), { capture: true, passive: true });
  window.__wakFocusBlockers.msgActions = el => {
    if (instanceDestroyed) return false;
    if (Date.now() < quietUntil) return true;
    return !!(
      (sheetOpen || Date.now() < blockComposeFocusUntil) &&
      el &&
      el.nodeType === 1 &&
      el.closest &&
      el.closest("#main footer")
    );
  };

  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Jednolite ikony menu (kreska 2 px, siatka 24 px), zamiast mieszanki strzałek i emoji.
  const MENU_ICONS = {
    reply: "M9 14 4 9l5-5M4 9h9a7 7 0 0 1 7 7v4",
    copy: "M9 9h11v11H9zM5 15H4V4h11v1",
    download: "M12 4v11m-5-5 5 5 5-5M5 20h14",
    forward: "m15 14 5-5-5-5M20 9h-9a7 7 0 0 0-7 7v4",
    star: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
    sticker: "M5 4h14v9l-6 7H5zM19 13h-6v7M9 9h.01M14 9h.01",
    pin: "M9 4h6l-1 6 3 3v2H7v-2l3-3zM12 15v6",
    edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
    info: "M12 11v6M12 7.5v.1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
    trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"
  };
  function makeMenuIcon(name) {
    const NS = "http://www.w3.org/2000/svg";
    const box = makeEl("span", "ico");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", MENU_ICONS[name] || "");
    svg.appendChild(path);
    box.appendChild(svg);
    return box;
  }

  function injectGlobalStyles() {
    const old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #main .message-in,
      #main .message-out,
      #main div[data-id],
      #main .copyable-text {
        -webkit-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
      }

      .wak-swipe-anim {
        transition: transform 0.16s cubic-bezier(0.2, 0.8, 0.2, 1) !important;
      }

      .wak-lp-armed-bubble {
        outline: 2.5px solid #00e676 !important;
        outline-offset: -1px !important;
        box-shadow: 0 0 0 2px rgba(0, 230, 118, 0.45) !important;
        border-radius: 10px !important;
      }

      /* Cichy tryb: czystym CSS od 0ms ukrywa WSZYSTKIE niemodalowe portale WA (menu + pasek emotek) */
      html.wak-v62.wak-mf-on.wak-ms-stealth [data-wak-mf-card="1"],
      html.wak-v62.wak-mf-on.wak-ms-stealth [data-wak-mf-backdrop="1"],
      html.wak-v62.wak-mf-on.wak-ms-stealth [data-wak-react-bar="1"],
      html.wak-ms-stealth [data-wak-ms-veil],
      html.wak-ms-stealth [data-wak-mf-card="1"],
      html.wak-ms-stealth [data-wak-mf-backdrop="1"],
      html.wak-ms-stealth [data-wak-react-bar="1"],
      html.wak-ms-stealth [data-animate-reaction-picker="true"],
      html.wak-ms-stealth #app > div > span > div:not([data-wak-mod-backdrop="1"]):not([data-animate-modal-backdrop="true"]):not(:has([data-animate-modal-popup="true"])),
      html.wak-v62.wak-mf-on.wak-ms-sheet-open [data-wak-mf-card="1"],
      html.wak-ms-sheet-open [data-wak-mf-card="1"],
      html.wak-ms-sheet-open [data-wak-react-bar="1"],
      html.wak-ms-sheet-open [data-animate-reaction-picker="true"],
      html.wak-ms-sheet-open #app > div > span > div:not([data-wak-mod-backdrop="1"]):not([data-animate-modal-backdrop="true"]):not(:has([data-animate-modal-popup="true"])) {
        opacity: 0.001 !important;
        transition: none !important;
        animation: none !important;
      }

      #${HOST_ID} {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100dvh !important;
        z-index: 99990 !important;
        pointer-events: auto !important;
        background: transparent !important;
        display: block !important;
        opacity: 1 !important;
        visibility: visible !important;
        transform: none !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
      }

      #wak-swipe-reply-badge {
        position: fixed;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: rgba(0, 168, 132, 0.92);
        color: #111b21;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 17px;
        font-weight: 700;
        z-index: 99980;
        pointer-events: none;
        opacity: 0;
        transform: scale(0.6);
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.4);
        transition: opacity 0.12s ease, transform 0.12s ease;
      }
      #wak-swipe-reply-badge.wak-srb-show {
        opacity: 1;
        transform: scale(1);
      }
      #wak-swipe-reply-badge.wak-srb-ready {
        background: #00e676;
        transform: scale(1.12);
      }

      #${TOAST_ID} {
        position: fixed;
        bottom: 84px;
        left: 50%;
        transform: translateX(-50%) translateY(10px);
        background: rgba(17, 27, 33, 0.96);
        color: #e9edef;
        border: 1px solid #2a3942;
        border-radius: 999px;
        padding: 7px 15px;
        font-size: 12.5px;
        font-family: system-ui, -apple-system, sans-serif;
        font-weight: 500;
        z-index: 99999;
        pointer-events: none;
        opacity: 0;
        white-space: nowrap;
        max-width: 88vw;
        overflow: hidden;
        text-overflow: ellipsis;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
        transition: opacity 0.16s ease, transform 0.16s ease;
      }
      #${TOAST_ID}.wak-mt-show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    `;
    document.head.appendChild(style);
  }

  const SHADOW_CSS = `
    :host {
      all: initial;
      display: block;
      width: 100%;
      height: 100%;
    }
    * {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
      -webkit-user-select: none;
    }
    .backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100dvh;
      background: rgba(0, 0, 0, 0.58);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      padding: 12px 12px 18px 12px;
      font-family: system-ui, -apple-system, Roboto, sans-serif;
      opacity: 0;
      transition: opacity 0.14s ease;
    }
    .backdrop.open {
      opacity: 1;
    }
    .wrap {
      width: 100%;
      max-width: 376px;
      max-height: calc(100dvh - 28px);
      display: flex;
      flex-direction: column;
      gap: 10px;
      transform: translateY(16px);
      transition: transform 0.16s cubic-bezier(0.2, 0.85, 0.25, 1);
    }
    .backdrop.open .wrap {
      transform: translateY(0);
    }
    .reacts-box {
      flex-shrink: 0;
      background: #233138;
      border: 1px solid #2f3f48;
      border-radius: 26px;
      padding: 6px 8px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .reacts-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
    }
    .extra-grid {
      display: none;
      grid-template-columns: repeat(6, 1fr);
      gap: 4px;
      padding-top: 6px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .extra-grid.show {
      display: grid;
    }
    .rbtn {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      border: none;
      background: transparent;
      color: #e9edef;
      font-size: 24px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      margin: 0 auto;
      cursor: pointer;
      transition: background 0.12s ease, transform 0.1s ease;
    }
    .rbtn:active {
      background: rgba(255, 255, 255, 0.16);
      transform: scale(1.18);
    }
    .rbtn.plus {
      background: #2f3f48;
      width: 36px;
      height: 36px;
      font-size: 21px;
      font-weight: 600;
      color: #d1d7db;
    }
    .card {
      background: #1f2c34;
      border: 1px solid #2f3f48;
      border-radius: 16px;
      overflow-y: auto;
      overflow-x: hidden;
      -webkit-overflow-scrolling: touch;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.6);
    }
    .preview {
      padding: 10px 14px;
      font-size: 12.5px;
      color: #8696a0;
      background: #182229;
      border-bottom: 1px solid #2a3942;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .preview-txt {
      min-width: 0;
      flex: 1 1 auto;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .grid {
      display: flex;
      flex-direction: column;
    }
    .btn {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 13px;
      padding: 12px 16px;
      background: transparent;
      border: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      color: #e9edef;
      font-size: 15px;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
    }
    .btn:last-child {
      border-bottom: none;
    }
    .btn:active {
      background: rgba(255, 255, 255, 0.1);
    }
    .btn.danger {
      color: #f15c6d;
    }
    .ico {
      width: 22px;
      height: 22px;
      flex: 0 0 22px;
      color: #aebac1;
    }
    .danger .ico {
      color: inherit;
    }
    .ico svg {
      display: block;
      width: 22px;
      height: 22px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `;

  let toastTimer = 0;
  function showToast(text) {
    let node = document.getElementById(TOAST_ID);
    if (!node) {
      node = makeEl("div");
      node.id = TOAST_ID;
      node.setAttribute("data-wak-mef-notemoji", "1");
      node.setAttribute("data-wak-emoji-closing", "1");
      document.body.appendChild(node);
    }
    node.textContent = text;
    node.classList.add("wak-mt-show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      node.classList.remove("wak-mt-show");
    }, 1800);
  }

  function getBadge() {
    let b = document.getElementById("wak-swipe-reply-badge");
    if (!b) {
      b = makeEl("div", "", "↩");
      b.id = "wak-swipe-reply-badge";
      b.setAttribute("data-wak-mef-notemoji", "1");
      b.setAttribute("data-wak-emoji-closing", "1");
      document.body.appendChild(b);
    }
    return b;
  }

  // --- STEALTH + NATYCHMIASTOWE CHOWANIE NATYWNEGO PASKA EMOTEK (MutationObserver) ---
  let stealthTimer = 0;
  let stealthPoll = 0;
  let stealthObs = null;
  const MENU_PARTS = '[role="menu"], [role="menuitem"], [role="application"] li, [role="application"] [role="button"], ul li, [data-animate-dropdown-item="true"], [data-animate-reaction-picker="true"]';

  function beginStealth(maxMs = 2000) {
    document.documentElement.classList.add("wak-ms-stealth");
    if (stealthTimer) clearTimeout(stealthTimer);
    if (stealthPoll) clearInterval(stealthPoll);
    if (stealthObs) {
      stealthObs.disconnect();
      stealthObs = null;
    }
    findReactionBarElement();
    if (document.body) {
      stealthObs = new MutationObserver(list => {
        // Menu dostaje zasłonę, zanim przeglądarka zdąży je narysować. Okna z pytaniem zostają widoczne.
        for (const m of list) for (const n of m.addedNodes) {
          if (n.nodeType !== 1 || n.id === HOST_ID || n.closest("#main, #side") || n.querySelector('#main, #side, [data-animate-modal-popup="true"]') || n.matches('[data-animate-modal-popup="true"]')) continue;
          if (n.matches(MENU_PARTS) || n.querySelector(MENU_PARTS)) n.setAttribute("data-wak-ms-veil", "");
        }
        findReactionBarElement();
      });
      stealthObs.observe(document.body, { childList: true, subtree: true });
    }
    stealthPoll = setInterval(() => {
      findReactionBarElement();
    }, 30);
    stealthTimer = setTimeout(endStealth, maxMs);
  }

  function endStealth() {
    if (stealthTimer) {
      clearTimeout(stealthTimer);
      stealthTimer = 0;
    }
    if (stealthPoll) {
      clearInterval(stealthPoll);
      stealthPoll = 0;
    }
    if (stealthObs) {
      stealthObs.disconnect();
      stealthObs = null;
    }
    document.documentElement.classList.remove("wak-ms-stealth");
    document.querySelectorAll("[data-wak-ms-veil]").forEach(el => el.removeAttribute("data-wak-ms-veil"));
  }

  // --- WEWNETRZNE API WHATSAPPA (REAKCJE, ODPOWIEDZ, GWIAZDKA) ---
  const waApi = {
    sendReactionFn: null,
    sendReactionSource: "",
    msgCollection: null,
    chatCollection: null,
    starFn: null,
    unstarFn: null,
    starSource: "",
    replyFn: null,
    replySource: "",
    loggedOnce: false
  };

  function safeExport(map, name) {
    let mod = map[name] && map[name].exports;
    if (!mod) {
      try { mod = window.require(name); } catch (_) { mod = null; }
    }
    return mod;
  }

  function resolveWaInternalApis() {
    if (typeof window.require !== "function") return waApi;

    let dbg;
    try {
      dbg = window.require("__debug");
    } catch (_) {
      return waApi;
    }
    const map = dbg && (dbg.modulesMap || dbg.modules);
    if (!map || typeof map !== "object") return waApi;

    const names = Object.keys(map);

    if (!waApi.sendReactionFn) {
      const cands = names.filter(n =>
        /sendreaction|reactionmsgaction|reactionaction/i.test(n) &&
        !/view|component|modal|icon|svg|style|css|test|mock|newsletter|channel/i.test(n)
      );
      for (const name of cands) {
        const mod = safeExport(map, name);
        if (!mod || (typeof mod !== "object" && typeof mod !== "function")) continue;
        const fnKey = Object.keys(mod).find(k => /^(sendReactionToMsg|sendReactionToParentMsg)$/i.test(k));
        if (fnKey && typeof mod[fnKey] === "function") {
          waApi.sendReactionFn = mod[fnKey].bind(mod);
          waApi.sendReactionSource = `${name}.${fnKey}`;
          break;
        }
      }
    }

    if (!waApi.msgCollection) {
      const cands = names.filter(n => /^WAWebMsgCollection$/i.test(n) || /msgcollection/i.test(n));
      for (const name of cands) {
        const mod = safeExport(map, name);
        if (!mod) continue;
        const col = mod.MsgCollection || mod.default || mod;
        if (col && typeof col.get === "function") {
          waApi.msgCollection = col;
          break;
        }
      }
    }

    if (!waApi.chatCollection) {
      const cands = names.filter(n => /^WAWebChatCollection$/i.test(n) || /chatcollection/i.test(n));
      for (const name of cands) {
        const mod = safeExport(map, name);
        if (!mod) continue;
        const col = mod.ChatCollection || mod.default || mod;
        if (col && (typeof col.getActive === "function" || typeof col.get === "function")) {
          waApi.chatCollection = col;
          break;
        }
      }
    }

    if (!waApi.starFn) {
      const cands = names.filter(n =>
        /starmsg|sendstar|msgstar/i.test(n) &&
        !/view|component|modal|icon|svg|style|css|test|mock|list|drawer/i.test(n)
      );
      for (const name of cands) {
        const mod = safeExport(map, name);
        if (!mod || typeof mod !== "object") continue;
        const keys = Object.keys(mod);
        const sKey = keys.find(k => /^(sendStarMsgs|starMsgs|starMessages)$/i.test(k));
        const uKey = keys.find(k => /^(sendUnstarMsgs|unstarMsgs|unstarMessages)$/i.test(k));
        if (sKey && typeof mod[sKey] === "function") {
          waApi.starFn = mod[sKey].bind(mod);
          waApi.unstarFn = uKey && typeof mod[uKey] === "function" ? mod[uKey].bind(mod) : null;
          waApi.starSource = `${name}.${sKey}`;
          break;
        }
      }
    }

    if (!waApi.replyFn) {
      const cands = names.filter(n =>
        /replymsg|quotedmsgaction|composequoted/i.test(n) &&
        !/view|component|modal|icon|svg|style|css|test|mock|preview|bubble/i.test(n)
      );
      for (const name of cands) {
        const mod = safeExport(map, name);
        if (!mod || typeof mod !== "object") continue;
        const keys = Object.keys(mod);
        const rKey = keys.find(k => /^(setQuotedMsg|replyToMsg|replyToMessage)$/i.test(k));
        if (rKey && typeof mod[rKey] === "function") {
          waApi.replyFn = mod[rKey].bind(mod);
          waApi.replySource = `${name}.${rKey}`;
          break;
        }
      }
    }

    if (!waApi.loggedOnce && (waApi.sendReactionFn || waApi.msgCollection)) {
      waApi.loggedOnce = true;
      console.log("[WAk Msg v25] API:", {
        react: waApi.sendReactionSource || "brak",
        msgCol: !!waApi.msgCollection,
        chatCol: !!waApi.chatCollection,
        star: waApi.starSource || "brak",
        reply: waApi.replySource || "DOM"
      });
    }

    return waApi;
  }

  function isLikelyMsgModel(obj) {
    if (!obj || typeof obj !== "object") return false;
    if (!obj.id || typeof obj.id !== "object") return false;
    if (typeof obj.id._serialized !== "string" && typeof obj.id.id !== "string") return false;
    return typeof obj.t === "number" || typeof obj.type === "string" || typeof obj.from !== "undefined";
  }

  function getMsgModelFromDom(msgEl) {
    if (!msgEl) return null;

    const idHolder = msgEl.hasAttribute("data-id")
      ? msgEl
      : (msgEl.closest("[data-id]") || msgEl.querySelector("[data-id]"));
    const dataId = idHolder ? idHolder.getAttribute("data-id") : "";

    resolveWaInternalApis();

    if (dataId && waApi.msgCollection) {
      try {
        const direct = waApi.msgCollection.get(dataId);
        if (isLikelyMsgModel(direct)) return direct;
      } catch (_) {}
      try {
        if (typeof waApi.msgCollection.getModelsArray === "function") {
          const arr = waApi.msgCollection.getModelsArray();
          const hit = arr.find(m => m && m.id && (m.id._serialized === dataId || String(m.id) === dataId));
          if (isLikelyMsgModel(hit)) return hit;
        }
      } catch (_) {}
    }

    const targets = [idHolder, msgEl, getBubbleElement(msgEl)].filter(Boolean);
    for (const node of targets) {
      let fKey;
      try {
        fKey = Object.keys(node).find(k => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"));
      } catch (_) {
        fKey = null;
      }
      if (!fKey) continue;
      let fiber = node[fKey];
      for (let depth = 0; depth < 28 && fiber; depth++, fiber = fiber.return) {
        const props = fiber.memoizedProps;
        if (!props || typeof props !== "object") continue;
        for (const key of ["msg", "message", "data", "item", "model"]) {
          const val = props[key];
          if (isLikelyMsgModel(val)) return val;
        }
      }
    }

    return null;
  }

  function getChatForMsg(msgModel) {
    if (!msgModel) return null;
    if (msgModel.chat) return msgModel.chat;
    if (typeof msgModel.getChat === "function") {
      try {
        const c = msgModel.getChat();
        if (c) return c;
      } catch (_) {}
    }
    if (waApi.chatCollection) {
      try {
        if (msgModel.id && msgModel.id.remote && typeof waApi.chatCollection.get === "function") {
          const c = waApi.chatCollection.get(msgModel.id.remote);
          if (c) return c;
        }
        if (typeof waApi.chatCollection.getActive === "function") {
          return waApi.chatCollection.getActive();
        }
      } catch (_) {}
    }
    return null;
  }

  async function trySendReactionInternal(msgEl, emoji) {
    resolveWaInternalApis();
    if (!waApi.sendReactionFn) {
      console.log("[WAk Msg v25] Reakcja: brak sendReactionFn");
      return false;
    }

    const msgModel = getMsgModelFromDom(msgEl);
    if (!msgModel) {
      console.log("[WAk Msg v25] Reakcja: brak msgModel dla elementu");
      return false;
    }

    try {
      await waApi.sendReactionFn(msgModel, emoji);
      console.log("[WAk Msg v25] Reakcja OK:", emoji);
      return true;
    } catch (err1) {
      try {
        await waApi.sendReactionFn(emoji, msgModel);
        console.log("[WAk Msg v25] Reakcja OK (alt):", emoji);
        return true;
      } catch (err2) {
        console.warn("[WAk Msg v25] Reakcja API blad:", err1);
        return false;
      }
    }
  }

  function hasFooterReplyBanner() {
    const footer = document.querySelector("#main footer");
    if (!footer) return false;
    const closeBtn = footer.querySelector(
      '[aria-label*="Anuluj" i], [aria-label*="Zamknij" i], [aria-label*="Close" i], [aria-label*="Cancel" i], [data-icon="x"], [data-icon="ic-close"]'
    );
    if (closeBtn) {
      const r = closeBtn.getBoundingClientRect();
      if (r.width > 8 && r.height > 8) return true;
    }
    return footer.getBoundingClientRect().height > 92;
  }

  /** Podpis paska z cytatem: pusty, gdy go nie ma. Zmienia się, gdy cytujesz inną wiadomość. */
  function quoteSign() {
    if (!hasFooterReplyBanner()) return "";
    const footer = document.querySelector("#main footer"), box = getComposeBox(), out = [];
    const walk = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) if (!box?.contains(n)) out.push(n.data);
    return "+" + out.join("|") + footer.querySelectorAll("img").length;
  }

  function getComposeBox() {
    return document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
  }

  function unlockComposeInput() {
    blockComposeFocusUntil = 0;
    const input = getComposeBox();
    if (input && input.dataset.wakMsgLock === "1") {
      input.removeAttribute("inputmode");
      delete input.dataset.wakMsgLock;
    }
  }

  function lockComposeInputForSheet() {
    blockComposeFocusUntil = Date.now() + 900;
    const input = getComposeBox();
    if (input) {
      input.setAttribute("inputmode", "none");
      input.dataset.wakMsgLock = "1";
      try { input.blur(); } catch (_) {}
    }
    try {
      if (document.activeElement && document.activeElement !== document.body) {
        document.activeElement.blur();
      }
    } catch (_) {}
  }

  /** Tuż po wybraniu odpowiedzi strona potrafi na chwilę zabrać kursor z pola pisania. Oddany od razu
   *  nie zdąży schować klawiatury. Kończy się po 1,4 s albo przy pierwszym dotknięciu ekranu. */
  let holdEnd = null;
  function holdCompose(onlyKeep) { // onlyKeep: pilnuje kursora, ale sam go nie stawia
    holdEnd?.();
    const until = performance.now() + 1400;
    let left = 12, timer = 0, over = false;
    const back = () => {
      const input = getComposeBox();
      if (over || sheetOpen || instanceDestroyed || !input || document.activeElement === input || left <= 0) return;
      left--;
      unlockComposeInput();
      try { prevFocusFn.call(input, { preventScroll: true }); } catch (_) {}
    };
    const out = e => { if (e.target?.closest?.("#main footer")) setTimeout(back, 0); };
    const end = () => { over = true; clearInterval(timer); document.removeEventListener("focusout", out, true); for (const n of ["pointerdown", "touchstart", "popstate"]) window.removeEventListener(n, end, true); holdEnd = null; };
    document.addEventListener("focusout", out, true);
    for (const n of ["pointerdown", "touchstart", "popstate"]) window.addEventListener(n, end, { capture: true, passive: true });
    timer = setInterval(() => { if (performance.now() > until) end(); else if (!onlyKeep) back(); }, 50);
    holdEnd = end;
    if (!onlyKeep) back();
  }

  let quoteWays = 2; // ile dróg bez menu jeszcze próbować: 2 = funkcja strony i pole rozmowy, 1 = samo pole, 0 = tylko menu
  let replyRun = 0, replyMenu = false; // numer ostatniego wyboru; czy trwa odpowiadanie przez menu
  let asked = []; // o cytowanie czego i kiedy WAk prosił ostatnio stronę
  /** Strona potrafi odpowiedzieć na starszy wybór po nowszym. Przez chwilę po szybkiej zmianie cytatu WAk prosi wtedy jeszcze raz o ten ostatni. */
  function keepLastQuote(run, chat, model, again) {
    const rivals = asked.filter(a => a.model !== model);
    if (!rivals.length) return;
    const until = Math.max(...rivals.map(a => a.at)) + 1500, inField = chat.composeQuotedMsg === model;
    let sign = quoteSign(), left = 3;
    const look = () => {
      if (run !== replyRun || instanceDestroyed || performance.now() > until) return;
      const now = quoteSign();
      if (!now) return; // cytat zamknięty albo wiadomość wysłana
      const other = inField ? chat.composeQuotedMsg && chat.composeQuotedMsg !== model : now !== sign;
      sign = now;
      if (other && left-- > 0) try { again(); } catch (_) { return; }
      setTimeout(look, 40);
    };
    look();
  }
  function tryReplyInternal(msgEl, onResult, run = replyRun) {
    resolveWaInternalApis();
    const msgModel = getMsgModelFromDom(msgEl), chat = getChatForMsg(msgModel);
    const byField = chat && "composeQuotedMsg" in chat, odd = /^(revoked|e2e_notification|notification|notification_template|gp2|call_log|protocol|debug)$/.test(msgModel?.type || "");
    if (!msgModel || !chat || odd || !quoteWays || !(waApi.replyFn && quoteWays === 2) && !byField) { onResult(false); return; }

    const footer = document.querySelector("#main footer");
    const beforeH = footer ? footer.getBoundingClientRect().height : 0, before = quoteSign(), old = byField ? chat.composeQuotedMsg : null;
    const same = byField && old === msgModel;
    const byFn = waApi.replyFn && quoteWays === 2;

    const ask = () => { if (byFn) waApi.replyFn(chat, msgModel); else chat.composeQuotedMsg = msgModel; };
    const now = performance.now();
    asked = asked.filter(a => now - a.at < 1500);

    quiet(1500);
    try {
      if (same) { quiet(0); holdCompose(); onResult(true); keepLastQuote(run, chat, msgModel, ask); return; }
      asked.push({ model: msgModel, at: now });
      ask();
    } catch (err) {
      quiet(0);
      quoteWays--;
      console.warn("[WAk Msg v25] Reply API blad:", err);
      tryReplyInternal(msgEl, onResult, run);
      return;
    }

    // Pasek z cytatem wjeżdża na telefonie nawet po pół sekundy. Zbyt wczesne uznanie tego za
    // porażkę uruchamiało drugą drogę (menu): klawiatura chowała się i wyskakiwała jeszcze raz.
    const started = performance.now();
    const look = () => {
      if (run !== replyRun) return; // wybrano już inną wiadomość
      const now = document.querySelector("#main footer"), sign = quoteSign();
      const waited = performance.now() - started;
      if (sign && sign !== before || !before && now && now.getBoundingClientRect().height >= beforeH + 6 || before && sign && waited >= 500 && old && old.body === msgModel.body && chat.composeQuotedMsg === msgModel) {
        console.log("[WAk Msg v25] Odpowiedz OK (" + (byFn ? "funkcja" : "pole rozmowy") + ")");
        finishReply();
        onResult(true);
        keepLastQuote(run, chat, msgModel, ask);
      } else if (waited < 900) {
        setTimeout(look, 40);
      } else {
        // Ta droga tu nie działa: sprzątamy po niej i więcej jej nie próbujemy.
        quoteWays--;
        if (!byFn) try { chat.composeQuotedMsg = old; } catch (_) {}
        tryReplyInternal(msgEl, onResult, run);
      }
    };
    setTimeout(look, 40);
  }
  /** Koniec odpowiadania: kursor w polu raz, a przez chwilę strona nie przenosi go z powrotem. */
  function finishReply() {
    quiet(500);
    holdCompose();
  }

  async function tryStarInternal(msgEl) {
    resolveWaInternalApis();
    const msgModel = getMsgModelFromDom(msgEl);
    const chat = getChatForMsg(msgModel);
    if (!msgModel || !chat || !waApi.starFn) return false;

    const isStarred = !!msgModel.star;
    const fn = isStarred ? waApi.unstarFn : waApi.starFn;
    if (!fn) return false;

    try {
      await fn(chat, [msgModel]);
      showToast(isStarred ? "Usunięto gwiazdkę" : "Oznaczono gwiazdką ⭐");
      console.log("[WAk Msg v25] Gwiazdka OK (internal):", !isStarred);
      return true;
    } catch (err) {
      console.warn("[WAk Msg v25] Gwiazdka API blad:", err);
      return false;
    }
  }

  // --- POMOCNICZE DOM ---
  function getCleanLabel(elNode) {
    if (!elNode) return "";
    let txt = "";
    try {
      const walker = document.createTreeWalker(elNode, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (node.parentElement && node.parentElement.closest("svg")) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      let n;
      while ((n = walker.nextNode())) {
        txt += " " + (n.nodeValue || "");
      }
    } catch (_) {
      txt = elNode.textContent || "";
    }
    txt = txt.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim();
    if (!txt && elNode.getAttribute) {
      txt = (elNode.getAttribute("aria-label") || elNode.getAttribute("title") || "")
        .replace(/[\u200B-\u200D\uFEFF]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }
    return txt;
  }

  function getClickableInsideItem(node) {
    if (!node) return node;
    const inner = node.querySelector && node.querySelector('button, [role="button"], [role="menuitem"], div[tabindex="0"]');
    return inner || node;
  }

  function findVisibleMenuItems() {
    const out = [];
    const seen = new Set();

    const mfItems = document.querySelectorAll('[data-wak-mf-card="1"] [data-wak-mf-item="1"]');
    for (const item of mfItems) {
      const label = getCleanLabel(item);
      if (!label || label.length > 48) continue;
      if (!MENU_ITEM_RE.test(label)) continue;
      const r = item.getBoundingClientRect();
      if (r.width < 30 || r.height < 14) continue;
      const clickEl = getClickableInsideItem(item);
      if (seen.has(clickEl)) continue;
      seen.add(clickEl);
      out.push({ el: clickEl, row: item, txt: label.toLowerCase() });
    }
    if (out.length >= 2) return out;

    const nodes = document.querySelectorAll(
      'ul li, [role="menuitem"], [data-animate-dropdown-item="true"], [role="menu"] [role="button"], [role="application"] li, [role="application"] [role="button"]'
    );
    for (const item of nodes) {
      if (
        item.closest(
          `#${HOST_ID}, #pane-side, #side, #main header, #main footer, .message-in, .message-out, #wak-con-panel`
        )
      ) {
        continue;
      }
      const label = getCleanLabel(item);
      if (!label || label.length > 48) continue;
      if (!MENU_ITEM_RE.test(label)) continue;
      const r = item.getBoundingClientRect();
      if (r.width < 35 || r.height < 16 || r.width > 380 || r.height > 92) continue;
      const clickEl = getClickableInsideItem(item);
      if (seen.has(clickEl)) continue;
      seen.add(clickEl);
      out.push({ el: clickEl, row: item, txt: label.toLowerCase() });
    }
    return out;
  }

  function isContextMenuOpen() {
    const items = findVisibleMenuItems();
    const unique = new Set(items.map(i => i.txt));
    return unique.size >= 2;
  }

  function isHorizontalReactionTray(container) {
    if (!container || !container.isConnected) return false;
    if (
      container.closest(
        `#${HOST_ID}, #side, #pane-side, #main header, #main footer, [data-wak-emoji-panel="1"], [data-wak-mf-card="1"], #wak-con-panel, .copyable-text`
      )
    ) {
      return false;
    }
    if (container.querySelector("#main, #side, .wak-workspace, .message-in, .message-out")) return false;

    const r = container.getBoundingClientRect();
    if (r.width < 150 || r.width > 430 || r.height < 30 || r.height > 92) return false;

    const btns = Array.from(container.querySelectorAll('button, [role="button"], [role="menuitem"]')).filter(b => {
      const br = b.getBoundingClientRect();
      return br.width >= 20 && br.width <= 64 && br.height >= 20 && br.height <= 64;
    });
    if (btns.length < 5 || btns.length > 10) return false;

    const baseTop = btns[0].getBoundingClientRect().top;
    const sameRow = btns.every(b => Math.abs(b.getBoundingClientRect().top - baseTop) <= 14);
    if (!sameRow) return false;

    const visibleTxt = getCleanLabel(container);
    if (MENU_WORDS_RE.test(visibleTxt)) return false;

    let emojiBtnCount = 0;
    for (const b of btns) {
      if (
        b.querySelector('img, span.emojik, [data-emoji]') ||
        /[\u{1F300}-\u{1FAFF}\u2764\u2600-\u27BF]/u.test((b.textContent || "") + (b.getAttribute("aria-label") || ""))
      ) {
        emojiBtnCount++;
      }
    }
    return emojiBtnCount >= 4;
  }

  // Przywrocone pelne wykrywanie natywnego paska emotek (zarowno po kontenerach, jak i po img/emojik)
  function findReactionBarElement() {
    const direct = document.querySelectorAll(
      '[data-testid*="reaction" i], [data-animate-reaction-picker="true"], [role="dialog"], [role="toolbar"], [role="menu"], ul'
    );
    for (const node of direct) {
      if (isHorizontalReactionTray(node)) {
        node.setAttribute("data-wak-react-bar", "1");
        node.setAttribute("data-wak-mef-notemoji", "1");
        return node;
      }
    }

    const seeds = document.querySelectorAll(
      'img[alt="👍"], img[alt="❤️"], img[alt="❤"], img[alt="😂"], ' +
      'span.emojik, span[data-emoji], ' +
      'button[aria-label*="👍"], [role="button"][aria-label*="👍"]'
    );
    const checked = new Set();
    for (const seed of seeds) {
      if (
        seed.closest(
          `#${HOST_ID}, #side, #pane-side, #main header, #main footer, .copyable-text, [data-pre-plain-text], [data-wak-emoji-panel="1"], [data-wak-mf-card="1"], #wak-con-panel`
        )
      ) {
        continue;
      }
      let cur = seed.parentElement;
      for (let i = 0; i < 6 && cur && cur !== document.body && cur.id !== "app"; i++, cur = cur.parentElement) {
        if (checked.has(cur)) continue;
        checked.add(cur);
        if (cur.id === "main" || cur.id === "side" || cur.classList.contains("wak-workspace")) break;
        if (isHorizontalReactionTray(cur)) {
          cur.setAttribute("data-wak-react-bar", "1");
          cur.setAttribute("data-wak-mef-notemoji", "1");
          return cur;
        }
      }
    }

    return null;
  }

  function findMessageContainer(target) {
    if (!target || !target.closest) return null;
    if (!target.closest("#main")) return null;
    if (
      target.closest(
        `#${HOST_ID}, footer, header, [data-wak-mf-card="1"], [data-wak-react-bar="1"], [role="menu"], [role="menuitem"], [role="dialog"], [role="listbox"], [data-animate-dropdown-item="true"]`
      )
    ) {
      return null;
    }
    return (
      target.closest(".message-in, .message-out") ||
      target.closest("div[data-id]") ||
      null
    );
  }

  function getSingleMessageScope(msgEl) {
    if (!msgEl) return null;
    const byDataId = msgEl.closest("div[data-id]");
    if (byDataId && byDataId.querySelectorAll(".message-in, .message-out").length <= 1) {
      return byDataId;
    }
    const byRow = msgEl.closest('[role="row"]');
    if (byRow && byRow.querySelectorAll(".message-in, .message-out").length <= 1) {
      return byRow;
    }
    return msgEl;
  }

  function getBubbleElement(msgEl) {
    if (!msgEl) return null;
    const msgRect = msgEl.getBoundingClientRect();
    const copyable = msgEl.querySelector("[data-pre-plain-text]") || msgEl.querySelector(".copyable-text");
    if (copyable) {
      let cur = copyable;
      let best = copyable;
      for (let i = 0; i < 5 && cur && cur !== msgEl; i++) {
        const r = cur.getBoundingClientRect();
        if (r.width > 30 && r.height > 20 && r.width < msgRect.width * 0.94) {
          best = cur;
        }
        cur = cur.parentElement;
      }
      return best;
    }
    const candidates = Array.from(msgEl.querySelectorAll("div"));
    let best = msgEl;
    let bestArea = 0;
    for (const d of candidates) {
      const r = d.getBoundingClientRect();
      if (r.width > 40 && r.height > 24 && r.width < msgRect.width * 0.94) {
        const area = r.width * r.height;
        if (area > bestArea) {
          bestArea = area;
          best = d;
        }
      }
    }
    return best;
  }

  function extractMessageText(msgEl) {
    if (!msgEl) return "";
    const pre = msgEl.querySelector("[data-pre-plain-text]");
    const scope = pre || msgEl;
    const spans = scope.querySelectorAll("span.selectable-text, span.copyable-text");
    const parts = [];
    for (const sp of spans) {
      if (sp.closest('[role="button"], [data-testid*="quoted"], [aria-label*="cytow" i], [aria-label*="quoted" i]')) {
        continue;
      }
      const chunks = [];
      const walk = node => {
        if (node.nodeType === 3) {
          chunks.push(node.nodeValue || "");
        } else if (node.nodeType === 1) {
          if (node.tagName === "IMG" && node.getAttribute("alt")) {
            chunks.push(node.getAttribute("alt"));
          } else if (node.tagName === "BR") {
            chunks.push("\n");
          } else if (node.tagName !== "SVG") {
            for (const ch of node.childNodes) walk(ch);
          }
        }
      };
      walk(sp);
      const t = chunks.join("").trim();
      if (t && !parts.includes(t)) parts.push(t);
    }
    return parts.join("\n").trim();
  }

  function getMessagePreviewLabel(msgEl) {
    const txt = extractMessageText(msgEl);
    if (txt) return txt.replace(/\s+/g, " ").slice(0, 64);
    if (msgEl.querySelector("video")) return "🎬 Film";
    if (msgEl.querySelector('img[src*="sticker"], [data-testid*="sticker"]')) return "🎨 Naklejka";
    if (msgEl.querySelector("img")) return "📷 Zdjęcie";
    if (msgEl.querySelector('audio, [data-icon*="audio"], [data-icon*="ptt"]')) return "🎤 Wiadomość głosowa";
    return "Wiadomość";
  }

  function getBubbleSide(msgEl) {
    if (!msgEl) return "unknown";
    const main = document.getElementById("main");
    const bubble = getBubbleElement(msgEl) || msgEl;
    if (!main || !bubble) return "unknown";
    const mr = main.getBoundingClientRect();
    const br = bubble.getBoundingClientRect();
    if (mr.width < 120 || br.width < 20 || br.width > mr.width * 0.94) return "unknown";
    const leftGap = br.left - mr.left;
    const rightGap = mr.right - br.right;
    if (rightGap < leftGap - 18) return "right";
    if (leftGap < rightGap - 18) return "left";
    return "unknown";
  }

  function hasOutgoingStatusIcon(scope) {
    if (!scope || !scope.querySelector) return false;
    if (scope.querySelector('[data-icon*="dblcheck" i], [data-icon*="msg-check" i], [data-icon*="status-check" i], [data-icon*="msg-time" i]')) {
      return true;
    }
    const titles = scope.querySelectorAll("svg title");
    for (const t of titles) {
      const txt = (t.textContent || "").toLowerCase();
      if (/dblcheck|msg-check|status-check|msg-time|ic-check|deliver|read/.test(txt)) {
        return true;
      }
    }
    return false;
  }

  function detectMessageDirection(msgEl) {
    if (!msgEl) return "unknown";
    if (msgEl.classList.contains("message-out")) return "out";
    if (msgEl.classList.contains("message-in")) return "in";

    const scope = getSingleMessageScope(msgEl);
    if (scope) {
      if (scope.classList && scope.classList.contains("message-out")) return "out";
      if (scope.classList && scope.classList.contains("message-in")) return "in";
      if (scope.querySelector(".message-out")) return "out";
      if (scope.querySelector(".message-in")) return "in";
    }

    // 1. data-id="true_..." (wyslane) vs "false_..." (odebrane)
    const idHolder = msgEl.hasAttribute("data-id")
      ? msgEl
      : (msgEl.closest("[data-id]") || (scope && scope.querySelector("[data-id]")) || msgEl.querySelector("[data-id]"));
    const dataId = idHolder ? (idHolder.getAttribute("data-id") || "") : "";
    if (dataId.startsWith("true_")) return "out";
    if (dataId.startsWith("false_")) return "in";

    // 2. Wewnetrzny model wiadomosci (id.fromMe)
    try {
      const model = getMsgModelFromDom(msgEl);
      if (model && model.id && typeof model.id.fromMe === "boolean") {
        return model.id.fromMe ? "out" : "in";
      }
    } catch (_) {}

    // 3. Ptaszki dostarczenia / odczytu (takze w <svg><title>)
    if (hasOutgoingStatusIcon(scope || msgEl)) return "out";

    // 4. Geometria dymka: prawa strona = Twoje (out), lewa strona = cudze (in)
    const side = getBubbleSide(msgEl);
    if (side === "right") return "out";
    if (side === "left") return "in";

    return "unknown";
  }

  function isOutgoingMessage(msgEl) {
    return detectMessageDirection(msgEl) === "out";
  }

  function isDefinitelyIncoming(msgEl) {
    return detectMessageDirection(msgEl) === "in";
  }

  function copyTextToClipboard(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      prevFocusFn.call(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  // --- HOVER I WYSZUKIWANIE PRZYCISKOW NA WIADOMOSCI ---
  let lastHoveredMsg = null;

  function dispatchLeaveOn(node) {
    if (!node || !node.isConnected) return;
    try {
      node.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, cancelable: true, view: window }));
      node.dispatchEvent(new PointerEvent("pointerleave", { bubbles: false, cancelable: true, view: window }));
      node.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, cancelable: true, view: window }));
      node.dispatchEvent(new MouseEvent("mouseleave", { bubbles: false, cancelable: true, view: window }));
    } catch (_) {}
  }

  function dispatchHoverOn(node) {
    if (!node || !node.isConnected) return;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = Math.round(rect.left + rect.width / 2);
    const cy = Math.round(rect.top + rect.height / 2);
    const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, view: window };
    try {
      node.dispatchEvent(new PointerEvent("pointerover", opts));
      node.dispatchEvent(new PointerEvent("pointerenter", { ...opts, bubbles: false }));
      node.dispatchEvent(new MouseEvent("mouseover", opts));
      node.dispatchEvent(new MouseEvent("mouseenter", { ...opts, bubbles: false }));
      node.dispatchEvent(new MouseEvent("mousemove", opts));
    } catch (_) {}
  }

  function clearHoverOnMessage(msgEl) {
    if (!msgEl || !msgEl.isConnected) return;
    const scope = getSingleMessageScope(msgEl);
    const bubble = getBubbleElement(msgEl);
    if (scope && scope !== msgEl) dispatchLeaveOn(scope);
    dispatchLeaveOn(msgEl);
    if (bubble && bubble !== msgEl) dispatchLeaveOn(bubble);
  }

  function cancelNativeTouchHold(target) {
    if (!target || !target.isConnected) return;
    try {
      target.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, cancelable: false, pointerType: "touch", view: window }));
    } catch (_) {}
    try {
      target.dispatchEvent(new Event("touchcancel", { bubbles: true, cancelable: false }));
    } catch (_) {}
  }

  function hoverMessageAsync(msgEl, origTarget, cb) {
    if (lastHoveredMsg && lastHoveredMsg !== msgEl) {
      clearHoverOnMessage(lastHoveredMsg);
    }
    clearHoverOnMessage(msgEl);
    lastHoveredMsg = msgEl;

    setTimeout(() => {
      if (!msgEl || !msgEl.isConnected) {
        cb();
        return;
      }
      const scope = getSingleMessageScope(msgEl);
      const bubble = getBubbleElement(msgEl);
      if (scope && scope !== msgEl) dispatchHoverOn(scope);
      dispatchHoverOn(msgEl);
      if (bubble && bubble !== msgEl) dispatchHoverOn(bubble);
      if (origTarget && origTarget !== msgEl && origTarget !== bubble && msgEl.contains(origTarget)) {
        dispatchHoverOn(origTarget);
      }
      setTimeout(cb, 55);
    }, 25);
  }

  function getMetaText(node) {
    if (!node) return "";
    const parts = [
      node.getAttribute("aria-label") || "",
      node.getAttribute("title") || "",
      node.getAttribute("data-icon") || ""
    ];
    const iconEl = node.querySelector && node.querySelector("[data-icon]");
    if (iconEl) parts.push(iconEl.getAttribute("data-icon") || "");
    const svgTitle = node.querySelector && node.querySelector("svg title");
    if (svgTitle && svgTitle.textContent) parts.push(svgTitle.textContent);
    return parts.join(" ").trim().toLowerCase();
  }

  function isReactionButton(node, bubbleRect, isOutgoing) {
    if (!node) return false;
    const meta = getMetaText(node);
    if (/reag|reakc|react|emoji|smile|smiley|mood|faces/.test(meta)) return true;
    if (bubbleRect) {
      const r = node.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      if (isOutgoing && cx < bubbleRect.left + 8) return true;
      if (!isOutgoing && cx > bubbleRect.right - 8) return true;
    }
    return false;
  }

  function getRealButtonsInScope(scope) {
    if (!scope) return [];
    const raw = Array.from(scope.querySelectorAll('button, [role="button"]'));
    const seen = new Set();
    const out = [];
    for (const btn of raw) {
      if (!scope.contains(btn) || seen.has(btn)) continue;
      seen.add(btn);
      const r = btn.getBoundingClientRect();
      if (r.width < 12 || r.height < 12 || r.width > 64 || r.height > 64) continue;
      if (!btn.querySelector("svg")) continue;
      out.push(btn);
    }
    return out;
  }

  function findContextMenuButton(msgEl, preHoverSet, allowFreshGeom) {
    const scope = getSingleMessageScope(msgEl);
    if (!scope) return null;

    const bubble = getBubbleElement(msgEl) || msgEl;
    const bubbleRect = bubble.getBoundingClientRect();
    const isOut = isOutgoingMessage(msgEl);

    const candidates = getRealButtonsInScope(scope).filter(
      btn => !isReactionButton(btn, bubbleRect, isOut)
    );
    if (candidates.length === 0) return null;

    const byMeta = candidates.find(btn => {
      const meta = getMetaText(btn);
      if (/play|odtwórz|pobierz|download|przekaż|forward|wycisz|mute|\bhd\b|dblcheck|check/.test(meta)) return false;
      return /down-context|chevron-down|arrow-down|ic-chevron|ic-expand-more|menu kontekstowe|context menu|opcje wiadomości|message menu|więcej opcji|more options|otwórz opcje|otwórz menu|open menu/.test(
        meta
      );
    });
    if (byMeta) return byMeta;

    if (!allowFreshGeom || !preHoverSet) return null;

    const freshTopRight = candidates.filter(btn => {
      if (preHoverSet.has(btn)) return false;
      const meta = getMetaText(btn);
      if (/play|odtwórz|pobierz|download|przekaż|forward|wycisz|mute|\bhd\b/.test(meta)) return false;
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      return (
        cy >= bubbleRect.top - 6 &&
        cy <= bubbleRect.top + 48 &&
        cx >= bubbleRect.left + bubbleRect.width * 0.45 &&
        cx <= bubbleRect.right + 8
      );
    });

    return freshTopRight[0] || null;
  }

  function fireClickOnly(node) {
    if (!node) return false;
    try {
      node.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  function fireReactClick(node) {
    if (!node) return false;
    try {
      const key = Object.keys(node).find(k => k.startsWith("__reactProps$"));
      const props = key ? node[key] : null;
      if (props && typeof props.onClick === "function") {
        const r = node.getBoundingClientRect();
        props.onClick({
          type: "click",
          target: node,
          currentTarget: node,
          clientX: Math.round(r.left + r.width / 2),
          clientY: Math.round(r.top + r.height / 2),
          bubbles: true,
          preventDefault() {},
          stopPropagation() {},
          nativeEvent: new MouseEvent("click", { bubbles: true, cancelable: true })
        });
        return true;
      }
    } catch (_) {}
    return false;
  }

  function fireFullPointerClick(node) {
    if (!node || !node.isConnected) return false;
    try {
      const r = node.getBoundingClientRect();
      const opts = {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        clientX: Math.round(r.left + r.width / 2),
        clientY: Math.round(r.top + r.height / 2),
        view: window
      };
      node.dispatchEvent(new PointerEvent("pointerdown", { ...opts, pointerType: "mouse" }));
      node.dispatchEvent(new MouseEvent("mousedown", opts));
      node.dispatchEvent(new PointerEvent("pointerup", { ...opts, buttons: 0, pointerType: "mouse" }));
      node.dispatchEvent(new MouseEvent("mouseup", { ...opts, buttons: 0 }));
      node.dispatchEvent(new MouseEvent("click", { ...opts, buttons: 0 }));
      return true;
    } catch (_) {
      return false;
    }
  }

  function dispatchSyntheticContextMenu(msgEl, origTarget) {
    const target =
      (origTarget && msgEl && msgEl.contains(origTarget) ? origTarget : null) ||
      (msgEl && msgEl.querySelector("[data-pre-plain-text]")) ||
      getBubbleElement(msgEl) ||
      msgEl;
    if (!target || !target.isConnected) return false;
    try {
      const r = target.getBoundingClientRect();
      target.dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          button: 2,
          buttons: 2,
          clientX: Math.round(r.left + r.width / 2),
          clientY: Math.round(r.top + r.height / 2),
          view: window
        })
      );
      return true;
    } catch (_) {
      return false;
    }
  }

  // BEZPIECZNE zamykanie popupow (menu / pasek reakcji) — NIGDY nie wysyla Escape, gdy nic nie jest otwarte,
  // i NIGDY nie wysyla 4x Escape (bo Escape w WhatsApp Web bez otwartego menu ZAMYKA CZAT!)
  function dismissNativePopups() {
    const hasMenu = isContextMenuOpen();
    const hasReact = !!findReactionBarElement();
    if (!hasMenu && !hasReact) return;

    const mfBackdrop = document.querySelector('[data-wak-mf-backdrop="1"]');
    if (mfBackdrop) {
      try {
        mfBackdrop.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, clientX: 2, clientY: 2 }));
        mfBackdrop.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, clientX: 2, clientY: 2 }));
        mfBackdrop.click();
      } catch (_) {}
      if (!isContextMenuOpen() && !findReactionBarElement()) return;
    }

    // Bezpieczny klik w tlo listy wiadomosci — zamyka dropdown/reakcje, NIGDY nie wyrzuca z czatu!
    const main = document.getElementById("main");
    if (main) {
      try {
        main.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: 4, clientY: 160, view: window }));
        main.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, clientX: 4, clientY: 160, view: window }));
        main.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, clientX: 4, clientY: 160, view: window }));
        main.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, clientX: 4, clientY: 160, view: window }));
      } catch (_) {}
    }

    // Ostatecznie JEDEN Escape wylacznie jesli popup dalej fizycznie wisi w DOM
    if (isContextMenuOpen() || findReactionBarElement()) {
      try {
        document.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true })
        );
      } catch (_) {}
    }
  }

  // Zaraz po starcie WAka menu WhatsAppa jest już na stronie, ale przez 300-400 ms ma rozmiar 0. Drugie otwarcie w tym czasie zamykało pierwsze.
  function menuOnItsWay() {
    for (const item of document.querySelectorAll('[role="menuitem"]')) {
      if (item.closest(`#${HOST_ID}, #side, #main header, #main footer`)) continue;
      if (!item.getBoundingClientRect().height && MENU_ITEM_RE.test(getCleanLabel(item))) return true;
    }
    return false;
  }

  function waitForCondition(checkFn, maxMs, onDone, coming) {
    const startT = Date.now();
    const tick = () => {
      const res = checkFn();
      if (res) {
        onDone(res);
        return;
      }
      const waited = Date.now() - startT;
      if (waited >= maxMs && !(waited < 1300 && coming?.())) {
        onDone(null);
        return;
      }
      setTimeout(tick, 25);
    };
    setTimeout(tick, 20);
  }

  // Zamyka natywny pasek emotek i czeka az naprawde zniknie przed kliknieciem ⌄
  function ensureCleanBeforeMenu(cb) {
    if (!isContextMenuOpen() && !findReactionBarElement()) {
      cb();
      return;
    }
    dismissNativePopups();
    waitForCondition(
      () => (!isContextMenuOpen() && !findReactionBarElement() ? true : null),
      220,
      () => {
        if (isContextMenuOpen() || findReactionBarElement()) {
          // Zapasowe klikniecie w neutralny punkt listy wiadomosci (zdejmie overlay reakcji)
          const main = document.getElementById("main");
          if (main) {
            try {
              main.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, clientX: 4, clientY: 160 }));
              main.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, clientX: 4, clientY: 160 }));
            } catch (_) {}
          }
          dismissNativePopups();
          setTimeout(cb, 95);
        } else {
          setTimeout(cb, 35);
        }
      }
    );
  }

  // --- WYKONYWANIE AKCJI MENU WHATSAPPA W CICHYM TRYBIE ---
  let waOpInFlight = false;
  let waOpSafetyTimer = 0;

  function lockWaOp() {
    waOpInFlight = true;
    if (waOpSafetyTimer) clearTimeout(waOpSafetyTimer);
    waOpSafetyTimer = setTimeout(() => {
      waOpInFlight = false;
      endStealth();
    }, 3000);
  }

  function unlockWaOp() {
    if (waOpSafetyTimer) {
      clearTimeout(waOpSafetyTimer);
      waOpSafetyTimer = 0;
    }
    waOpInFlight = false;
    endStealth();
  }

  function openWaMenuStealth(msgEl, origTarget, onOpened) {
    if (!msgEl || !msgEl.isConnected) {
      onOpened([]);
      return;
    }

    beginStealth(2400);

    const runAttempt = attemptNum => {
      ensureCleanBeforeMenu(() => {
        if (!msgEl.isConnected) {
          onOpened([]);
          return;
        }

        const scope = getSingleMessageScope(msgEl);
        const preHoverSet = new Set(getRealButtonsInScope(scope));

        hoverMessageAsync(msgEl, origTarget, () => {
          let tries = 0;
          const pollBtn = () => {
            tries++;
            const alreadyNow = findVisibleMenuItems();
            if (alreadyNow.length >= 2) {
              onOpened(alreadyNow);
              return;
            }

            const btn = findContextMenuButton(msgEl, preHoverSet, tries >= 2);
            if (btn) {
              const meta = getMetaText(btn);
              fireClickOnly(btn);
              waitForCondition(
                () => {
                  findReactionBarElement();
                  const it = findVisibleMenuItems();
                  return it.length >= 2 ? it : null;
                },
                220,
                items => {
                  if (items && items.length >= 2) {
                    onOpened(items);
                    return;
                  }

                  // Jesli click na v nie otworzyl menu: syntetyczny prawy klik (BEZ podwojnego klikania v!)
                  dispatchSyntheticContextMenu(msgEl, origTarget);
                  waitForCondition(
                    () => {
                      findReactionBarElement();
                      const it = findVisibleMenuItems();
                      return it.length >= 2 ? it : null;
                    },
                    240,
                    items2 => {
                      if (items2 && items2.length >= 2) {
                        onOpened(items2);
                      } else if (attemptNum < 2) {
                        dismissNativePopups();
                        setTimeout(() => runAttempt(attemptNum + 1), 100);
                      } else {
                        console.log("[WAk Msg v25] Menu fail:", {
                          btn: meta,
                          connected: msgEl.isConnected,
                          mfCard: !!document.querySelector('[data-wak-mf-card="1"]'),
                          reactBar: !!findReactionBarElement()
                        });
                        onOpened([]);
                      }
                    },
                    menuOnItsWay
                  );
                },
                menuOnItsWay
              );
              return;
            }

            if (tries < 6) {
              const b = getBubbleElement(msgEl) || msgEl;
              dispatchHoverOn(msgEl);
              if (b !== msgEl) dispatchHoverOn(b);
              setTimeout(pollBtn, 50);
            } else {
              // Nie znaleziono ⌄ -> od razu prawy klik (contextmenu) na dymku!
              dispatchSyntheticContextMenu(msgEl, origTarget);
              waitForCondition(
                () => {
                  findReactionBarElement();
                  const it = findVisibleMenuItems();
                  return it.length >= 2 ? it : null;
                },
                280,
                itemsCtx => {
                  if (itemsCtx && itemsCtx.length >= 2) {
                    onOpened(itemsCtx);
                  } else if (attemptNum < 2) {
                    dismissNativePopups();
                    setTimeout(() => runAttempt(attemptNum + 1), 120);
                  } else {
                    const foundBtns = getRealButtonsInScope(scope).map(b => getMetaText(b));
                    console.log("[WAk Msg v25] Nie znaleziono v + contextmenu fail:", { btns: foundBtns });
                    onOpened([]);
                  }
                },
                menuOnItsWay
              );
            }
          };
          pollBtn();
        });
      });
    };

    runAttempt(1);
  }

  function executeWaMenuAction(msgEl, origTarget, matchList, opts = {}) {
    if (!msgEl || !msgEl.isConnected || waOpInFlight) return;
    lockWaOp();
    if (opts.focusCompose) quiet(3200);

    const { focusCompose = false, notFoundToast = "Niedostępne dla tej wiadomości" } = opts;

    openWaMenuStealth(msgEl, origTarget, items => {
      // Cytat mógł się pojawić w trakcie otwierania menu: nie wybieraj go drugi raz.
      if (opts.already?.()) {
        dismissNativePopups();
        clearHoverOnMessage(msgEl);
        unlockWaOp();
        if (focusCompose) finishReply();
        return;
      }
      if (!items || items.length < 2) {
        quiet(0);
        dismissNativePopups();
        clearHoverOnMessage(msgEl);
        setTimeout(() => {
          unlockWaOp();
          showToast("Nie udało się otworzyć opcji — spróbuj ponownie");
        }, 80);
        return;
      }

      const hit = items.find(it =>
        matchList.some(m => it.txt === m || it.txt.startsWith(m + " "))
      );

      if (!hit) {
        quiet(0);
        dismissNativePopups();
        clearHoverOnMessage(msgEl);
        setTimeout(() => {
          unlockWaOp();
        }, 70);
        if (notFoundToast) showToast(notFoundToast);
        console.log("[WAk Msg v25] Brak akcji w menu:", matchList, "dostepne:", items.map(i => i.txt));
        return;
      }

      fireClickOnly(hit.el);
      setTimeout(() => {
        if (isContextMenuOpen()) {
          fireClickOnly(hit.row);
        }
        // Zwalniamy blokade operacji szybko, ale klase stealth trzymamy jeszcze 380ms,
        // zeby wygasajacy pasek emotek WhatsAppa nie mignal z powrotem po otwarciu "Wybrano 1"!
        // (Modale Usun/Przypnij maja wyjatek :not(:has([data-animate-modal-popup="true"])), wiec sa widoczne od razu.)
        setTimeout(() => {
          clearHoverOnMessage(msgEl);
          waOpInFlight = false;
          if (waOpSafetyTimer) {
            clearTimeout(waOpSafetyTimer);
            waOpSafetyTimer = 0;
          }
          if (focusCompose) whenQuoted(finishReply);
          setTimeout(() => {
            if (!waOpInFlight) endStealth();
          }, 360);
        }, 90);
      }, 65);
    });
  }

  let quoteBefore = "";
  /** Kursor wraca dopiero razem z cytatem, więc klawiatura wyjeżdża raz. */
  function whenQuoted(done) {
    const from = performance.now();
    (function look() {
      const sign = quoteSign();
      if (sign && sign !== quoteBefore || performance.now() - from > 700) done(); else setTimeout(look, 40);
    })();
  }
  function runReplyAction(msgEl, origTarget) {
    if (!msgEl || !msgEl.isConnected || waOpInFlight && !replyMenu) return;
    const run = ++replyRun;
    if (waOpInFlight) { // poprzednia odpowiedź idzie przez menu: ta rusza zaraz po niej
      const from = performance.now();
      let free = 0;
      (function next() {
        if (run !== replyRun || instanceDestroyed || performance.now() - from > 4000) return;
        if (waOpInFlight) { free = 0; setTimeout(next, 60); return; }
        free ||= performance.now(); // jej cytat ma się najpierw pokazać, inaczej wyglądałby jak nowy
        const sign = quoteSign();
        if ((!sign || sign === quoteBefore) && performance.now() - free < 700) { setTimeout(next, 60); return; }
        replyRun--;
        runReplyAction(msgEl, origTarget);
      })();
      return;
    }
    replyMenu = false;
    quoteBefore = quoteSign();
    tryReplyInternal(msgEl, ok => {
      if (!ok) {
        replyMenu = !waOpInFlight;
        executeWaMenuAction(msgEl, origTarget, ["odpowiedz", "reply"], {
          focusCompose: true,
          already: () => { const sign = quoteSign(); return !!sign && sign !== quoteBefore; },
          notFoundToast: "Nie można odpowiedzieć na tę wiadomość"
        });
      }
    });
  }

  async function runStarAction(msgEl, origTarget) {
    if (!msgEl || !msgEl.isConnected || waOpInFlight) return;
    const ok = await tryStarInternal(msgEl);
    if (!ok) {
      executeWaMenuAction(msgEl, origTarget, ["oznacz gwiazdką", "usuń gwiazdkę", "star", "unstar"]);
    }
  }

  async function runReactionAction(msgEl, emoji) {
    if (!msgEl || !msgEl.isConnected || waOpInFlight) return;
    lockWaOp();
    const ok = await trySendReactionInternal(msgEl, emoji);
    clearHoverOnMessage(msgEl);
    unlockWaOp();
    if (!ok) {
      showToast("Nie udało się wysłać reakcji");
    }
  }

  // --- PANEL AKCJI W ZAMKNIETYM SHADOW DOM ---
  let sheetOpenedAt = 0;
  let sheetAllowBackdropClose = false;
  let sheetHost = null;
  let sheetMsg = null;
  let sheetOrigTarget = null;
  let sheetBubble = null;
  let sheetGuardTimer = 0;

  function closeSheet(allowFocusSoon = false) {
    if (sheetGuardTimer) {
      clearInterval(sheetGuardTimer);
      sheetGuardTimer = 0;
    }
    document.documentElement.classList.remove("wak-ms-sheet-open");
    if (sheetHost && sheetHost.isConnected) {
      sheetHost.remove();
    }
    const stray = document.getElementById(HOST_ID);
    if (stray) stray.remove();
    sheetHost = null;

    if (sheetBubble) {
      sheetBubble.classList.remove("wak-lp-armed-bubble");
      sheetBubble = null;
    }
    sheetOpen = false;
    sheetAllowBackdropClose = false;
    sheetMsg = null;
    sheetOrigTarget = null;

    if (allowFocusSoon) {
      unlockComposeInput();
    } else {
      blockComposeFocusUntil = Date.now() + 320;
      setTimeout(() => {
        if (!sheetOpen) unlockComposeInput();
      }, 340);
    }
  }

  function openActionSheet(msgEl, origTarget) {
    if (!msgEl || !msgEl.isConnected) return;
    closeSheet(false);

    // Zablokuj i schowaj klawiature zanim panel sie pojawi (zero nakladania sie na panel!)
    sheetOpen = true;
    lockComposeInputForSheet();
    setTimeout(() => { if (sheetOpen) lockComposeInputForSheet(); }, 60);
    setTimeout(() => { if (sheetOpen) lockComposeInputForSheet(); }, 180);

    cancelNativeTouchHold(origTarget);
    if (isContextMenuOpen() || findReactionBarElement()) {
      dismissNativePopups();
    }

    sheetOpenedAt = Date.now();
    sheetAllowBackdropClose = false;
    sheetMsg = msgEl;
    sheetOrigTarget = origTarget;
    sheetBubble = getBubbleElement(msgEl) || msgEl;
    sheetBubble.classList.add("wak-lp-armed-bubble");
    document.documentElement.classList.add("wak-ms-sheet-open");

    let guardTicks = 0;
    sheetGuardTimer = setInterval(() => {
      guardTicks++;
      if (!sheetOpen || guardTicks > 12) {
        clearInterval(sheetGuardTimer);
        sheetGuardTimer = 0;
        return;
      }
      if (isContextMenuOpen() || findReactionBarElement()) {
        dismissNativePopups();
      }
    }, 65);

    const definitelyIncoming = isDefinitelyIncoming(msgEl);
    const msgText = extractMessageText(msgEl);
    const hasMedia = !!msgEl.querySelector('img:not(.emoji), video, audio');

    const host = makeEl("div");
    host.id = HOST_ID;
    host.setAttribute("data-wak-mef-notemoji", "1");
    host.setAttribute("data-wak-emoji-closing", "1");
    sheetHost = host;

    const shadow = host.attachShadow({ mode: "closed" });

    const styleEl = makeEl("style");
    styleEl.textContent = SHADOW_CSS;
    shadow.appendChild(styleEl);

    const backdrop = makeEl("div", "backdrop");
    const wrap = makeEl("div", "wrap");

    ["touchstart", "touchend", "pointerdown", "pointerup", "mousedown", "mouseup", "click"].forEach(evName => {
      backdrop.addEventListener(evName, ev => ev.stopPropagation());
    });

    const reactsBox = makeEl("div", "reacts-box");
    const reactsRow = makeEl("div", "reacts-row");
    const extraGrid = makeEl("div", "extra-grid");

    const addEmojiButton = (parent, emoji) => {
      const rBtn = makeEl("button", "rbtn", emoji);
      rBtn.type = "button";
      rBtn.addEventListener("click", ev => {
        ev.stopPropagation();
        const m = sheetMsg;
        closeSheet(false);
        runReactionAction(m, emoji);
      });
      parent.appendChild(rBtn);
    };

    QUICK_EMOJIS.forEach(emoji => addEmojiButton(reactsRow, emoji));

    const plusBtn = makeEl("button", "rbtn plus", "+");
    plusBtn.type = "button";
    plusBtn.setAttribute("aria-label", "Więcej reakcji");
    plusBtn.addEventListener("click", ev => {
      ev.stopPropagation();
      const showing = extraGrid.classList.toggle("show");
      plusBtn.textContent = showing ? "−" : "+";
    });
    reactsRow.appendChild(plusBtn);

    EXTRA_EMOJIS.forEach(emoji => addEmojiButton(extraGrid, emoji));

    reactsBox.appendChild(reactsRow);
    reactsBox.appendChild(extraGrid);
    wrap.appendChild(reactsBox);

    const card = makeEl("div", "card");
    const prevBar = makeEl("div", "preview");
    prevBar.appendChild(makeEl("span", "preview-txt", getMessagePreviewLabel(msgEl)));
    card.appendChild(prevBar);

    const grid = makeEl("div", "grid");

    const scheduleDomAction = (m, ot, fn) => {
      setTimeout(() => fn(m, ot), 95);
    };

    const actions = [
      {
        ico: "reply",
        label: "Odpowiedz",
        allowFocus: true,
        run: (m, ot) => scheduleDomAction(m, ot, runReplyAction)
      }
    ];

    if (msgText) {
      actions.push({
        ico: "copy",
        label: "Kopiuj tekst",
        run: () => {
          const ok = copyTextToClipboard(msgText);
          showToast(ok ? "Skopiowano tekst" : "Nie udało się skopiować");
        }
      });
    }

    if (hasMedia) {
      actions.push({
        ico: "download",
        label: "Pobierz",
        run: (m, ot) =>
          scheduleDomAction(m, ot, (msg, target) =>
            executeWaMenuAction(msg, target, ["pobierz", "download"], { notFoundToast: "Brak opcji pobierania" })
          )
      });
    }

    actions.push(
      {
        ico: "forward",
        label: "Przekaż",
        run: (m, ot) =>
          scheduleDomAction(m, ot, (msg, target) => executeWaMenuAction(msg, target, ["przekaż", "forward"]))
      },
      {
        ico: "star",
        label: "Oznacz gwiazdką",
        run: (m, ot) => scheduleDomAction(m, ot, runStarAction)
      },
      {
        ico: "pin",
        label: "Przypnij / Odepnij",
        run: (m, ot) =>
          scheduleDomAction(m, ot, (msg, target) =>
            executeWaMenuAction(msg, target, ["przypnij", "odepnij", "pin", "unpin"])
          )
      }
    );

    const isAudioOrSticker = !!msgEl.querySelector('audio, [data-icon*="audio"], [data-icon*="ptt"], img[src*="sticker"], [data-testid*="sticker"]');
    if (!definitelyIncoming && !isAudioOrSticker) {
      actions.push({
        ico: "edit",
        label: "Edytuj",
        allowFocus: true,
        run: (m, ot) =>
          scheduleDomAction(m, ot, (msg, target) =>
            executeWaMenuAction(msg, target, ["edytuj", "edit"], {
              notFoundToast: "Nie można edytować (minęło 15 min od wysłania)"
            })
          )
      });
    }

    if (!definitelyIncoming) {
      actions.push({
        ico: "info",
        label: "Informacje o wiadomości",
        run: (m, ot) =>
          scheduleDomAction(m, ot, (msg, target) =>
            executeWaMenuAction(msg, target, ["informacje o wiadomości", "message info"])
          )
      });
    }

    // Inne dodatki mogą dołożyć tu swoje pozycje: window.__wakMsgTools.nazwa = wiadomość => ({ label, ico, run }) albo null.
    for (const tool of Object.values(window.__wakMsgTools || {})) {
      try { const own = tool(msgEl); if (own?.label && typeof own.run === "function") actions.push(own); } catch (_) {}
    }

    actions.push({
      ico: "trash",
      label: "Usuń",
      danger: true,
      run: (m, ot) =>
        scheduleDomAction(m, ot, (msg, target) => executeWaMenuAction(msg, target, ["usuń", "delete"]))
    });

    for (const act of actions) {
      const btn = makeEl("button", act.danger ? "btn danger" : "btn");
      btn.type = "button";
      btn.appendChild(makeMenuIcon(act.ico));
      btn.appendChild(makeEl("span", "", act.label));
      btn.addEventListener("click", ev => {
        ev.stopPropagation();
        const m = sheetMsg;
        const ot = sheetOrigTarget;
        closeSheet(!!act.allowFocus);
        act.run(m, ot);
      });
      grid.appendChild(btn);
    }

    card.appendChild(grid);
    wrap.appendChild(card);
    backdrop.appendChild(wrap);

    backdrop.addEventListener("pointerdown", ev => {
      if (ev.target === backdrop && Date.now() - sheetOpenedAt > 240) {
        sheetAllowBackdropClose = true;
      }
    });
    backdrop.addEventListener("click", ev => {
      if (ev.target === backdrop && sheetAllowBackdropClose) {
        closeSheet(false);
      }
    });

    shadow.appendChild(backdrop);
    document.body.appendChild(host);

    const kbWasOpen = !!(window.visualViewport && window.visualViewport.height < (window.innerHeight || 720) - 120);
    if (kbWasOpen) {
      setTimeout(() => {
        if (sheetOpen && backdrop.isConnected) backdrop.classList.add("open");
      }, 115);
    } else {
      requestAnimationFrame(() => {
        backdrop.classList.add("open");
      });
    }
  }

  // --- OBSLUGA DOTYKU (SWIPE W PRAWO + PRZYTRZYMANIE) ---
  function setupTouchHandlers() {
    let activeMsg = null;
    let activeOrigTarget = null;
    let startX = 0;
    let startY = 0;
    let swiping = false;
    let swipeDist = 0;
    let armTimer = 0;
    let longPressFired = false;
    let blockGhostUntil = 0;
    let lastLiftTime = 0;

    function clearArmTimer() {
      if (armTimer) {
        clearTimeout(armTimer);
        armTimer = 0;
      }
    }

    function resetSwipeVisual(instant) {
      if (activeMsg) {
        if (instant) {
          activeMsg.classList.remove("wak-swipe-anim");
          activeMsg.style.transform = "";
        } else {
          activeMsg.classList.add("wak-swipe-anim");
          activeMsg.style.transform = "";
          const m = activeMsg;
          setTimeout(() => m.classList.remove("wak-swipe-anim"), 200);
        }
      }
      const badge = getBadge();
      badge.classList.remove("wak-srb-show", "wak-srb-ready");
    }

    addWinListener(
      "pointerdown",
      e => {
        if (e.isTrusted && !longPressFired && Date.now() > lastLiftTime + 45) {
          blockGhostUntil = 0;
        }
      },
      true
    );

    const swallowGhost = e => {
      if (!e.isTrusted) return;
      if (e.type === "contextmenu" && findMessageContainer(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return;
      }
      if (longPressFired || Date.now() < blockGhostUntil) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    // „✕” przy cytacie nie zabiera kursora z pola, więc klawiatura zostaje.
    addWinListener("mousedown", e => {
      const btn = e.target instanceof Element && e.target.closest('#main footer button, #main footer [role="button"]'), box = getComposeBox();
      if (!btn || !box || !box.contains(document.activeElement) || !hasFooterReplyBanner()) return;
      const name = ((btn.getAttribute("aria-label") || "") + " " + Array.from(btn.querySelectorAll("[data-icon]"), i => i.getAttribute("data-icon")).join(" ") + " " + (btn.querySelector("svg title")?.textContent || "")).toLowerCase();
      if (/anuluj|zamknij|cancel|close|(^|\s|-)x(\s|-|$)/.test(name) || btn.getBoundingClientRect().bottom <= box.getBoundingClientRect().top + 4) e.preventDefault();
    }, true);

    addWinListener("pointerup", swallowGhost, true);
    addWinListener("pointercancel", swallowGhost, true);
    addWinListener("contextmenu", swallowGhost, true);
    addWinListener("mousedown", swallowGhost, true);
    addWinListener("mouseup", swallowGhost, true);
    addWinListener("click", swallowGhost, true);

    addWinListener(
      "touchstart",
      e => {
        if (!e.isTrusted) return;
        if (Date.now() > lastLiftTime + 45) {
          blockGhostUntil = 0;
        }
        if (sheetOpen) return;

        // Swiadome tapniecie w pole pisania zawsze odblokowuje klawiature
        if (e.target && e.target.closest && e.target.closest("#main footer")) {
          unlockComposeInput();
          return;
        }

        if (e.touches.length !== 1) {
          clearArmTimer();
          return;
        }
        if (isContextMenuOpen() || findReactionBarElement()) {
          return;
        }

        const msg = findMessageContainer(e.target);
        if (!msg) return;

        const clickedBtn = e.target.closest && e.target.closest('button, [role="button"]');
        if (clickedBtn) {
          const scope = getSingleMessageScope(msg);
          const bubble = getBubbleElement(msg) || msg;
          const isOut = isOutgoingMessage(msg);
          if (isReactionButton(clickedBtn, bubble.getBoundingClientRect(), isOut)) {
            if (e.cancelable) e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            lastLiftTime = Date.now();
            blockGhostUntil = lastLiftTime + GHOST_BLOCK_MS;
            openActionSheet(msg, e.target);
            return;
          }
        }

        activeMsg = msg;
        activeOrigTarget = e.target;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        swiping = false;
        swipeDist = 0;
        longPressFired = false;

        clearArmTimer();
        armTimer = setTimeout(() => {
          if (!activeMsg || swiping) return;
          const heldMsg = activeMsg;
          const heldTarget = activeOrigTarget;
          longPressFired = true;
          blockGhostUntil = Date.now() + 10000;
          if (navigator.vibrate) {
            try {
              navigator.vibrate(20);
            } catch (_) {}
          }
          openActionSheet(heldMsg, heldTarget);
        }, LONG_PRESS_MS);
      },
      { passive: false, capture: true }
    );

    addWinListener(
      "touchmove",
      e => {
        if (!e.isTrusted || !activeMsg || e.touches.length !== 1) return;
        if (longPressFired) return;

        const dx = e.touches[0].clientX - startX;
        const dy = e.touches[0].clientY - startY;

        if (Math.abs(dx) > MOVE_CANCEL_PX || Math.abs(dy) > MOVE_CANCEL_PX) {
          clearArmTimer();
        }

        if (!swiping) {
          if (dx > SWIPE_START_PX && dx > Math.abs(dy) * 1.35) {
            swiping = true;
            activeMsg.classList.remove("wak-swipe-anim");
          } else if (Math.abs(dy) > MOVE_CANCEL_PX) {
            activeMsg = null;
            activeOrigTarget = null;
            return;
          }
        }

        if (swiping) {
          if (e.cancelable) e.preventDefault();
          swipeDist = Math.min(Math.max(0, dx - SWIPE_START_PX), SWIPE_MAX_PX);
          activeMsg.style.transform = `translate3d(${swipeDist}px, 0, 0)`;

          const rect = activeMsg.getBoundingClientRect();
          const badge = getBadge();
          badge.style.left = "14px";
          badge.style.top = Math.round(rect.top + rect.height / 2 - 17) + "px";
          badge.classList.add("wak-srb-show");
          badge.classList.toggle("wak-srb-ready", swipeDist >= SWIPE_TRIGGER_PX);
        }
      },
      { passive: false, capture: true }
    );

    addWinListener(
      "touchend",
      e => {
        if (!e.isTrusted) return;
        clearArmTimer();

        if (longPressFired) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();

          lastLiftTime = Date.now();
          blockGhostUntil = lastLiftTime + GHOST_BLOCK_MS;
          longPressFired = false;
          activeMsg = null;
          activeOrigTarget = null;
          swiping = false;
          swipeDist = 0;
          return;
        }

        if (!activeMsg) return;

        const msg = activeMsg;
        const origTarget = activeOrigTarget;
        const didTriggerReply = swiping && swipeDist >= SWIPE_TRIGGER_PX;

        resetSwipeVisual(didTriggerReply);
        activeMsg = null;
        activeOrigTarget = null;
        swiping = false;
        swipeDist = 0;

        if (didTriggerReply) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          cancelNativeTouchHold(origTarget);
          lastLiftTime = Date.now();
          blockGhostUntil = lastLiftTime + GHOST_BLOCK_MS;
          if (navigator.vibrate) {
            try {
              navigator.vibrate(14);
            } catch (_) {}
          }
          setTimeout(() => runReplyAction(msg, origTarget), 150);
        }
      },
      { passive: false, capture: true }
    );

    addWinListener(
      "touchcancel",
      e => {
        if (!e.isTrusted) return;
        clearArmTimer();
        resetSwipeVisual(false);
        if (longPressFired) {
          lastLiftTime = Date.now();
          blockGhostUntil = lastLiftTime + GHOST_BLOCK_MS;
        }
        longPressFired = false;
        activeMsg = null;
        activeOrigTarget = null;
        swiping = false;
        swipeDist = 0;
      },
      { passive: true, capture: true }
    );
  }

  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__msgV25Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (!instanceDestroyed && sheetOpen) {
        closeSheet(false);
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__msgV25Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  window.__wakMsgActionsCleanup = () => {
    instanceDestroyed = true;
    if (window.__wakFocusBlockers) delete window.__wakFocusBlockers.msgActions;
    try { closeSheet(true); } catch (_) {}
    try { endStealth(); } catch (_) {}
    if (abortCtrl) {
      try { abortCtrl.abort(); } catch (_) {}
    }
    const oldStyle = document.getElementById(STYLE_ID);
    if (oldStyle) oldStyle.remove();
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    injectGlobalStyles();
    setupTouchHandlers();
    hookBackButton();
    setTimeout(resolveWaInternalApis, 2000);
    setTimeout(resolveWaInternalApis, 6000);
    console.log("[WAk Msg Actions v25] Aktywny! (Pewne Edytuj/Info po geometrii i modelu + znacznik wersji v25 w panelu)");
  }

  start();
})();
