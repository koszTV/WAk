(() => {
  if (window.__wakMsgActionsV14) return;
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

  const STYLE_ID = "wak-msg-actions-v14-style";
  const LONG_PRESS_ARM_MS = 320;
  const MOVE_CANCEL_PX = 14;
  const SWIPE_START_PX = 14;
  const SWIPE_TRIGGER_PX = 36;
  const SWIPE_MAX_PX = 64;
  const GHOST_BLOCK_MS = 280;

  const MENU_ITEM_RE = /^(informacje o wiadomości|odpowiedz|odpowiedz prywatnie|kopiuj|zareaguj|przekaż|przypnij|odepnij|zapytaj meta ai|oznacz gwiazdką|usuń gwiazdkę|usuń|edytuj|wybierz|pobierz|zgłoś|zapisz jako naklejkę|message info|reply|reply privately|copy|react|forward|pin|unpin|star|unstar|delete|edit|select|download|report)$/i;
  const MENU_WORDS_RE = /(odpowiedz|kopiuj|przekaż|przypnij|usuń|edytuj|oznacz gwiazdką|reply|copy|forward|delete)/i;

  function injectStyles() {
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
      [data-wak-react-bar="1"] {
        z-index: 9950 !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
      }
      [data-wak-react-bar="1"] * {
        pointer-events: auto !important;
      }
      [data-wak-react-fixed="1"] {
        position: fixed !important;
        left: var(--wak-rb-left, 12px) !important;
        top: var(--wak-rb-top, 74px) !important;
        right: auto !important;
        bottom: auto !important;
        transform: none !important;
        translate: none !important;
        max-width: calc(100vw - 16px) !important;
      }
      [data-wak-react-anc="1"] {
        z-index: 9945 !important;
        overflow: visible !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
      }
      [data-wak-react-anc-break="1"] {
        transform: none !important;
        translate: none !important;
        contain: none !important;
        will-change: auto !important;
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
    `;
    document.head.appendChild(style);
  }

  function getBadge() {
    let b = document.getElementById("wak-swipe-reply-badge");
    if (!b) {
      b = document.createElement("div");
      b.id = "wak-swipe-reply-badge";
      b.textContent = "↩";
      document.body.appendChild(b);
    }
    return b;
  }

  function getCleanLabel(el) {
    if (!el) return "";
    let txt = "";
    try {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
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
      txt = el.textContent || "";
    }
    txt = txt.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim();
    if (!txt && el.getAttribute) {
      txt = (el.getAttribute("aria-label") || el.getAttribute("title") || "")
        .replace(/[\u200B-\u200D\uFEFF]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }
    return txt;
  }

  function getClickableInsideItem(el) {
    if (!el) return el;
    const inner = el.querySelector && el.querySelector('button, [role="button"], [role="menuitem"], div[tabindex="0"]');
    return inner || el;
  }

  function findVisibleMenuItems() {
    const out = [];
    const seen = new Set();

    const mfItems = document.querySelectorAll('[data-wak-mf-card="1"] [data-wak-mf-item="1"]');
    for (const el of mfItems) {
      const label = getCleanLabel(el);
      if (!label || label.length > 48) continue;
      if (!MENU_ITEM_RE.test(label)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 30 || r.height < 14) continue;
      const clickEl = getClickableInsideItem(el);
      if (seen.has(clickEl)) continue;
      seen.add(clickEl);
      out.push({ el: clickEl, row: el, txt: label.toLowerCase() });
    }
    if (out.length >= 2) return out;

    const nodes = document.querySelectorAll(
      'ul li, [role="menuitem"], [data-animate-dropdown-item="true"], [role="menu"] [role="button"], [role="application"] li, [role="application"] [role="button"]'
    );
    for (const el of nodes) {
      if (
        el.closest(
          "#pane-side, #side, #main header, #main footer, .message-in, .message-out, #wak-con-panel"
        )
      ) {
        continue;
      }
      const label = getCleanLabel(el);
      if (!label || label.length > 48) continue;
      if (!MENU_ITEM_RE.test(label)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 35 || r.height < 16 || r.width > 380 || r.height > 92) continue;
      const clickEl = getClickableInsideItem(el);
      if (seen.has(clickEl)) continue;
      seen.add(clickEl);
      out.push({ el: clickEl, row: el, txt: label.toLowerCase() });
    }
    return out;
  }

  function isContextMenuOpen() {
    const items = findVisibleMenuItems();
    const unique = new Set(items.map(i => i.txt));
    return unique.size >= 2;
  }

  function countQuickReactionEmojis(el) {
    if (!el) return 0;
    const quickEmojis = ["👍", "❤️", "❤", "😂", "😮", "😢", "🙏"];
    let hits = 0;
    const rawTxt = el.textContent || "";
    const imgs = Array.from(el.querySelectorAll("img[alt]")).map(im => im.getAttribute("alt") || "");
    const arias = Array.from(el.querySelectorAll("button, [role='button'], span[data-emoji]")).map(
      b => (b.getAttribute("aria-label") || "") + " " + (b.getAttribute("data-emoji") || "")
    );
    const joinedMeta = imgs.join(" ") + " " + arias.join(" ") + " " + rawTxt;

    for (const em of quickEmojis) {
      if (joinedMeta.includes(em)) hits++;
    }
    return hits;
  }

  function findReactionBarElement() {
    const seeds = document.querySelectorAll(
      'img[alt="👍"], img[alt="❤️"], img[alt="❤"], img[alt="😂"], ' +
      'span[data-emoji="👍"], span[data-emoji="❤️"], span[data-emoji="😂"], ' +
      'button[aria-label*="👍"], [role="button"][aria-label*="👍"], ' +
      'button[aria-label*="❤️"], [role="button"][aria-label*="❤️"], ' +
      'button[aria-label*="❤"], [role="button"][aria-label*="❤"]'
    );

    for (const seed of seeds) {
      if (
        seed.closest(
          '#main, #side, #pane-side, .wak-workspace, [data-id], [role="row"], .message-in, .message-out, [data-wak-emoji-panel="1"], [data-wak-mf-card="1"], #wak-con-panel'
        )
      ) {
        continue;
      }

      let cur = seed.parentElement;
      for (let i = 0; i < 6 && cur && cur !== document.body && cur.id !== "app"; i++, cur = cur.parentElement) {
        if (
          cur.id === "main" ||
          cur.id === "side" ||
          cur.classList.contains("wak-workspace") ||
          cur.hasAttribute("data-id") ||
          cur.getAttribute("role") === "row" ||
          cur.hasAttribute("data-wak-mf-card") ||
          cur.querySelector("#main, #side, .wak-workspace, .message-in, .message-out, [data-id]")
        ) {
          break;
        }

        const r = cur.getBoundingClientRect();
        if (r.width >= 150 && r.width <= 440 && r.height >= 28 && r.height <= 96) {
          const btns = cur.querySelectorAll('button, [role="button"], [role="menuitem"]');
          if (btns.length >= 4 && btns.length <= 10) {
            const visibleTxt = getCleanLabel(cur);
            if (MENU_WORDS_RE.test(visibleTxt)) continue;
            if (countQuickReactionEmojis(cur) >= 3) {
              return cur;
            }
          }
        }
      }
    }

    return null;
  }

  let lastReactBar = null;
  let reactBarSeenAt = 0;
  let lastMsgRectForReact = null;
  let lastMsgRectAt = 0;
  let lastHoveredMsg = null;
  let menuOpInFlight = false;

  function recordMsgRect(msgEl) {
    if (!msgEl || !msgEl.isConnected) return;
    const bubble = getBubbleElement(msgEl) || msgEl;
    const r = bubble.getBoundingClientRect();
    if (r.width > 10 && r.height > 10) {
      lastMsgRectForReact = { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
      lastMsgRectAt = Date.now();
    }
  }

  function clearReactionBarMarks() {
    document.querySelectorAll('[data-wak-react-bar="1"]').forEach(el => {
      el.removeAttribute("data-wak-react-bar");
      el.removeAttribute("data-wak-react-fixed");
      el.style.removeProperty("--wak-rb-left");
      el.style.removeProperty("--wak-rb-top");
    });
    document.querySelectorAll('[data-wak-react-anc="1"], [data-wak-react-anc-break="1"]').forEach(el => {
      el.removeAttribute("data-wak-react-anc");
      el.removeAttribute("data-wak-react-anc-break");
    });
    lastReactBar = null;
    reactBarSeenAt = 0;
  }

  function keepReactionBarVisibleAndClickable() {
    const bar = findReactionBarElement();
    if (!bar) {
      if (lastReactBar) clearReactionBarMarks();
      return;
    }

    if (
      bar.closest("#main, #side, .wak-workspace, [data-wak-mf-card='1']") ||
      bar.querySelector("#main, #side, .message-in, .message-out")
    ) {
      if (lastReactBar) clearReactionBarMarks();
      return;
    }

    if (lastReactBar !== bar) {
      if (lastReactBar) clearReactionBarMarks();
      lastReactBar = bar;
      reactBarSeenAt = Date.now();
    }

    if (bar.getAttribute("data-wak-mef-notemoji") !== "1") bar.setAttribute("data-wak-mef-notemoji", "1");
    if (bar.getAttribute("data-wak-react-bar") !== "1") bar.setAttribute("data-wak-react-bar", "1");

    const ancs = [];
    let p = bar.parentElement;
    while (p && p !== document.body && p.id !== "app") {
      if (
        p.id === "main" ||
        p.id === "side" ||
        p.classList.contains("wak-workspace") ||
        p.querySelector("#main, #side, .wak-workspace")
      ) {
        break;
      }
      if (p.getAttribute("data-wak-mef-notemoji") !== "1") p.setAttribute("data-wak-mef-notemoji", "1");
      if (p.getAttribute("data-wak-react-anc") !== "1") p.setAttribute("data-wak-react-anc", "1");
      ancs.push(p);
      p = p.parentElement;
    }

    // Daj Floating-UI 130ms na dokonczenie animacji wejscia zanim ocenimy, czy pasek uciekl poza ekran!
    if (Date.now() - reactBarSeenAt < 130) return;

    const r = bar.getBoundingClientRect();
    const vw = window.innerWidth || 384;
    const vh = window.visualViewport ? Math.round(window.visualViewport.height) : (window.innerHeight || 750);

    if (r.top < 54 || r.bottom > vh - 60 || r.left < 4 || r.right > vw - 4) {
      for (const a of ancs) {
        if (a.getAttribute("data-wak-react-anc-break") !== "1") {
          a.setAttribute("data-wak-react-anc-break", "1");
        }
      }
      const w = Math.min(vw - 16, Math.max(200, Math.round(r.width || 290)));
      const h = Math.max(44, Math.round(r.height || 52));
      const safeLeft = Math.max(8, Math.min(vw - w - 8, Math.round((vw - w) / 2)));

      // Uzyj TYLKO swiezej pozycji dotknietej wiadomosci (< 4s), nigdy starego Pepe sprzed 15s!
      let targetTop = 76;
      const freshRect = lastMsgRectForReact && Date.now() - lastMsgRectAt < 4000 ? lastMsgRectForReact : null;
      if (freshRect) {
        if (freshRect.top > 125) {
          targetTop = Math.round(freshRect.top - h - 10);
        } else {
          targetTop = Math.round(freshRect.bottom + 10);
        }
      }
      const safeTop = Math.max(66, Math.min(vh - h - 76, targetTop));
      bar.style.setProperty("--wak-rb-left", `${safeLeft}px`);
      bar.style.setProperty("--wak-rb-top", `${safeTop}px`);
      if (bar.getAttribute("data-wak-react-fixed") !== "1") {
        bar.setAttribute("data-wak-react-fixed", "1");
      }
    }
  }

  function isInsideMenuOrReaction(target) {
    if (!target || !target.closest) return false;
    if (
      target.closest(
        '[data-wak-mf-card="1"], [data-wak-react-bar="1"], [role="menu"], [role="menuitem"], [role="listbox"], [role="dialog"], [role="toolbar"], [data-animate-dropdown-item="true"]'
      )
    ) {
      return true;
    }
    const rBar = findReactionBarElement();
    if (rBar && (rBar === target || rBar.contains(target))) return true;
    const items = findVisibleMenuItems();
    for (const it of items) {
      if (it.row === target || it.row.contains(target)) return true;
    }
    return false;
  }

  function findMessageContainer(target) {
    if (!target || !target.closest) return null;
    if (!target.closest("#main")) return null;
    if (
      target.closest(
        'footer, header, [data-wak-mf-card="1"], [data-wak-react-bar="1"], [role="menu"], [role="menuitem"], [role="dialog"], [role="listbox"], [data-animate-dropdown-item="true"]'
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
    const copyable = msgEl.querySelector(".copyable-text");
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

  function dispatchLeaveOn(el) {
    if (!el || !el.isConnected) return;
    try {
      el.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, cancelable: true, view: window }));
      el.dispatchEvent(new PointerEvent("pointerleave", { bubbles: false, cancelable: true, view: window }));
      el.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, cancelable: true, view: window }));
      el.dispatchEvent(new MouseEvent("mouseleave", { bubbles: false, cancelable: true, view: window }));
    } catch (_) {}
  }

  function dispatchHoverOn(el) {
    if (!el || !el.isConnected) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = Math.round(rect.left + rect.width / 2);
    const cy = Math.round(rect.top + rect.height / 2);
    const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, view: window };
    try {
      el.dispatchEvent(new PointerEvent("pointerover", opts));
      el.dispatchEvent(new PointerEvent("pointerenter", { ...opts, bubbles: false }));
      el.dispatchEvent(new MouseEvent("mouseover", opts));
      el.dispatchEvent(new MouseEvent("mouseenter", { ...opts, bubbles: false }));
      el.dispatchEvent(new MouseEvent("mousemove", opts));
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

  function hoverMessage(msgEl, origTarget, resetFirst) {
    if (lastHoveredMsg && lastHoveredMsg !== msgEl) {
      clearHoverOnMessage(lastHoveredMsg);
    }
    if (resetFirst) {
      clearHoverOnMessage(msgEl);
    }
    lastHoveredMsg = msgEl;
    const scope = getSingleMessageScope(msgEl);
    const bubble = getBubbleElement(msgEl);
    if (scope && scope !== msgEl) dispatchHoverOn(scope);
    dispatchHoverOn(msgEl);
    if (bubble && bubble !== msgEl) dispatchHoverOn(bubble);
    if (origTarget && origTarget !== msgEl && origTarget !== bubble && msgEl.contains(origTarget)) {
      dispatchHoverOn(origTarget);
    }
  }

  // Anuluje natywny timer przytrzymania WhatsApp Web (zeby przy trzymaniu palca NIE wyskakiwal sam pasek emotek!)
  function cancelNativeTouchHold(target) {
    if (!target || !target.isConnected) return;
    try {
      target.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, cancelable: false, pointerType: "touch", view: window }));
    } catch (_) {}
    try {
      target.dispatchEvent(new Event("touchcancel", { bubbles: true, cancelable: false }));
    } catch (_) {}
  }

  function getMetaText(el) {
    if (!el) return "";
    const parts = [
      el.getAttribute("aria-label") || "",
      el.getAttribute("title") || "",
      el.getAttribute("data-icon") || ""
    ];
    const iconEl = el.querySelector && el.querySelector("[data-icon]");
    if (iconEl) parts.push(iconEl.getAttribute("data-icon") || "");
    const svgTitle = el.querySelector && el.querySelector("svg title");
    if (svgTitle && svgTitle.textContent) parts.push(svgTitle.textContent);
    return parts.join(" ").trim().toLowerCase();
  }

  function isReactionButton(el, bubbleRect, isOutgoing) {
    if (!el) return false;
    const meta = getMetaText(el);
    if (/reag|reakc|react|emoji|smile|smiley|mood|faces/.test(meta)) return true;
    if (bubbleRect) {
      const r = el.getBoundingClientRect();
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
    const isOutgoing =
      msgEl.classList.contains("message-out") || !!scope.querySelector(".message-out");

    const candidates = getRealButtonsInScope(scope).filter(
      btn => !isReactionButton(btn, bubbleRect, isOutgoing)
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

  function fireClickOnly(el) {
    if (!el) return false;
    try {
      el.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  function dispatchSyntheticContextMenu(msgEl, origTarget) {
    const target =
      (origTarget && msgEl.contains(origTarget) ? origTarget : null) ||
      msgEl.querySelector(".copyable-text") ||
      getBubbleElement(msgEl) ||
      msgEl;
    if (!target) return false;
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

  function waitForMenu(maxMs, onResult) {
    const startT = Date.now();
    const check = () => {
      const items = findVisibleMenuItems();
      if (items.length >= 2) {
        onResult(items);
        return;
      }
      if (Date.now() - startT >= maxMs) {
        onResult([]);
        return;
      }
      setTimeout(check, 35);
    };
    setTimeout(check, 40);
  }

  function openMessageMenu(msgEl, origTarget, onMenuOpened) {
    if (!msgEl || menuOpInFlight) return;

    recordMsgRect(msgEl);

    if (isContextMenuOpen()) {
      if (typeof onMenuOpened === "function") onMenuOpened();
      return;
    }

    menuOpInFlight = true;
    const done = () => {
      menuOpInFlight = false;
      if (typeof onMenuOpened === "function") onMenuOpened();
    };

    const runOpenSequence = () => {
      try {
        const sel = window.getSelection && window.getSelection();
        if (sel && sel.rangeCount > 0) sel.removeAllRanges();
      } catch (_) {}

      const scope = getSingleMessageScope(msgEl);
      const preHoverSet = new Set(getRealButtonsInScope(scope));

      // KLUCZOWA NAPRAWA v14: ZAWSZE resetuj hover i najedz na swiezo (nigdy nie pomijaj hovera przy existingBtn!)
      hoverMessage(msgEl, origTarget, true);

      let tries = 0;
      const poll = () => {
        tries++;
        if (isContextMenuOpen()) {
          done();
          return;
        }

        const btn = findContextMenuButton(msgEl, preHoverSet, tries >= 3);
        if (btn) {
          const meta = getMetaText(btn);
          fireClickOnly(btn);

          waitForMenu(260, items => {
            if (items.length >= 2) {
              console.log("[WAk Msg v14] Menu OK (click):", {
                btn: meta,
                items: items.length,
                sample: items.slice(0, 3).map(i => i.txt)
              });
              done();
              return;
            }

            // Fallback: syntetyczny prawy klik (contextmenu) zamiast nieskutecznego mousedown!
            dispatchSyntheticContextMenu(msgEl, origTarget);
            waitForMenu(240, items2 => {
              console.log("[WAk Msg v14] Fallback contextmenu:", {
                btn: meta,
                items: items2.length,
                sample: items2.slice(0, 3).map(i => i.txt)
              });
              done();
            });
          });
          return;
        }

        if (tries < 6) {
          hoverMessage(msgEl, origTarget, false);
          setTimeout(poll, 45);
        } else {
          dispatchSyntheticContextMenu(msgEl, origTarget);
          waitForMenu(240, items => {
            console.log("[WAk Msg v14] Brak v -> contextmenu:", {
              items: items.length,
              sample: items.slice(0, 3).map(i => i.txt)
            });
            done();
          });
        }
      };

      setTimeout(poll, 55);
    };

    // Jesli wisi stary pasek reakcji, najpierw zamknij go Escape i dopiero otworz menu!
    if (findReactionBarElement()) {
      try {
        document.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true })
        );
      } catch (_) {}
      setTimeout(runOpenSequence, 90);
    } else {
      runOpenSequence();
    }
  }

  function triggerReplyOnMessage(msgEl, origTarget) {
    if (!msgEl) return;
    openMessageMenu(msgEl, origTarget, () => {
      let tries = 0;
      const pickReply = () => {
        tries++;
        const items = findVisibleMenuItems();
        const replyHit = items.find(
          i => i.txt === "odpowiedz" || i.txt === "reply" || i.txt.startsWith("odpowiedz ")
        );
        if (replyHit) {
          fireClickOnly(replyHit.el);
          setTimeout(() => {
            if (isContextMenuOpen()) {
              fireClickOnly(replyHit.row);
            }
            // ZERO wysylania Escape po kliknieciu Odpowiedz (Escape kasowal cytowanie przy otwieraniu klawiatury!)
            const input = document.querySelector('#main footer div[contenteditable="true"]');
            if (input && document.activeElement !== input) {
              setTimeout(() => {
                if (document.activeElement !== input) input.focus();
              }, 80);
            }
          }, 85);
          return;
        }
        if (tries < 6) {
          setTimeout(pickReply, 50);
        } else {
          console.log("[WAk Msg v14] Swipe: brak Odpowiedz", { items: items.map(i => i.txt) });
        }
      };
      pickReply();
    });
  }

  function setupTouchHandlers() {
    let activeMsg = null;
    let activeBubble = null;
    let activeOrigTarget = null;
    let startX = 0;
    let startY = 0;
    let swiping = false;
    let swipeDist = 0;
    let armTimer = 0;
    let longPressArmed = false;
    let blockGhostUntil = 0;
    let lastLiftTime = 0;

    function clearArmTimer() {
      if (armTimer) {
        clearTimeout(armTimer);
        armTimer = 0;
      }
    }

    function clearArmedVisual() {
      if (activeBubble) {
        activeBubble.classList.remove("wak-lp-armed-bubble");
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

    window.addEventListener(
      "pointerdown",
      e => {
        if (e.isTrusted && !longPressArmed && Date.now() > lastLiftTime + 40) {
          blockGhostUntil = 0;
        }
      },
      true
    );

    const swallowLiftEvents = e => {
      if (!e.isTrusted) return;
      if (!longPressArmed && isInsideMenuOrReaction(e.target)) {
        blockGhostUntil = 0;
        return;
      }
      if (e.type === "contextmenu" && findMessageContainer(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return;
      }
      if (longPressArmed || Date.now() < blockGhostUntil) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener("pointerup", swallowLiftEvents, true);
    window.addEventListener("pointercancel", swallowLiftEvents, true);
    window.addEventListener("contextmenu", swallowLiftEvents, true);
    window.addEventListener("mousedown", swallowLiftEvents, true);
    window.addEventListener("mouseup", swallowLiftEvents, true);
    window.addEventListener("click", swallowLiftEvents, true);

    window.addEventListener(
      "touchstart",
      e => {
        if (!e.isTrusted) return;
        if (Date.now() > lastLiftTime + 40) {
          blockGhostUntil = 0;
        }
        if (e.touches.length !== 1) {
          clearArmTimer();
          clearArmedVisual();
          return;
        }
        if (isContextMenuOpen() || findReactionBarElement() || isInsideMenuOrReaction(e.target)) {
          return;
        }

        const msg = findMessageContainer(e.target);
        if (!msg) return;

        // Zawsze zapisuj swieza pozycje dotknietej wiadomosci (zeby pasek emotek nigdy nie latal na starego Pepe!)
        recordMsgRect(msg);

        // Zostaw w spokoju bezposrednie tapniecie w buzke reakcji ☺ poza dymkiem
        const clickedBtn = e.target.closest && e.target.closest('button, [role="button"]');
        if (clickedBtn) {
          const scope = getSingleMessageScope(msg);
          const bubble = getBubbleElement(msg) || msg;
          const isOut = msg.classList.contains("message-out") || !!(scope && scope.querySelector(".message-out"));
          if (isReactionButton(clickedBtn, bubble.getBoundingClientRect(), isOut)) {
            return;
          }
        }

        activeMsg = msg;
        activeBubble = getBubbleElement(msg) || msg;
        activeOrigTarget = e.target;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        swiping = false;
        swipeDist = 0;
        longPressArmed = false;

        clearArmTimer();
        armTimer = setTimeout(() => {
          if (!activeMsg || swiping) return;
          const heldMsg = activeMsg;
          const heldTarget = activeOrigTarget;
          longPressArmed = true;
          blockGhostUntil = Date.now() + 10000;
          if (activeBubble) {
            activeBubble.classList.add("wak-lp-armed-bubble");
          }
          if (navigator.vibrate) {
            try {
              navigator.vibrate(20);
            } catch (_) {}
          }
          // 1) Natychmiast ubij natywny timer przytrzymania WhatsAppa (zero wyskakujacych emotek podczas trzymania!)
          cancelNativeTouchHold(heldTarget);
          // 2) Otworz pelne menu OD RAZU (po 35ms), zeby uzytkownik widzial menu zanim pusci palec!
          setTimeout(() => {
            if (!longPressArmed) return;
            console.log("[WAk Msg v14] Przytrzymanie -> otwieram menu od razu");
            openMessageMenu(heldMsg, heldTarget);
          }, 35);
        }, LONG_PRESS_ARM_MS);
      },
      { passive: true, capture: true }
    );

    window.addEventListener(
      "touchmove",
      e => {
        if (!e.isTrusted || !activeMsg || e.touches.length !== 1) return;
        if (longPressArmed) return;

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
            activeBubble = null;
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

    window.addEventListener(
      "touchend",
      e => {
        if (!e.isTrusted) return;
        clearArmTimer();

        if (longPressArmed) {
          const msg = activeMsg;
          const origTarget = activeOrigTarget;

          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();

          clearArmedVisual();
          lastLiftTime = Date.now();
          blockGhostUntil = lastLiftTime + GHOST_BLOCK_MS;
          longPressArmed = false;
          activeMsg = null;
          activeBubble = null;
          activeOrigTarget = null;
          swiping = false;
          swipeDist = 0;

          // Zapasowo: jesli uzytkownik puscil blyskawicznie zanim menu zdazylo wystartowac, otworz raz po 120ms
          if (msg) {
            setTimeout(() => {
              if (!menuOpInFlight && !isContextMenuOpen() && !findReactionBarElement()) {
                console.log("[WAk Msg v14] Zapasowe otwarcie po szybkim puszczeniu");
                openMessageMenu(msg, origTarget);
              }
            }, 130);
          }
          return;
        }

        if (!activeMsg) return;

        const msg = activeMsg;
        const origTarget = activeOrigTarget;
        const didTriggerReply = swiping && swipeDist >= SWIPE_TRIGGER_PX;

        resetSwipeVisual(didTriggerReply);
        activeMsg = null;
        activeBubble = null;
        activeOrigTarget = null;
        swiping = false;
        swipeDist = 0;

        if (didTriggerReply) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          lastLiftTime = Date.now();
          blockGhostUntil = lastLiftTime + GHOST_BLOCK_MS;
          if (navigator.vibrate) {
            try {
              navigator.vibrate(14);
            } catch (_) {}
          }
          setTimeout(() => triggerReplyOnMessage(msg, origTarget), 60);
        }
      },
      { passive: false, capture: true }
    );

    window.addEventListener(
      "touchcancel",
      e => {
        // Ignoruj nasz wlasny syntetyczny touchcancel, ktory anuluje tylko natywny timer WhatsAppa!
        if (!e.isTrusted) return;
        clearArmTimer();
        clearArmedVisual();
        resetSwipeVisual(false);
        if (longPressArmed) {
          lastLiftTime = Date.now();
          blockGhostUntil = lastLiftTime + GHOST_BLOCK_MS;
        }
        longPressArmed = false;
        activeMsg = null;
        activeBubble = null;
        activeOrigTarget = null;
        swiping = false;
        swipeDist = 0;
      },
      { passive: true, capture: true }
    );
  }

  function startReactionBarWatcher() {
    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        keepReactionBarVisibleAndClickable();
      });
    };
    const obs = new MutationObserver(schedule);
    obs.observe(document.body, { childList: true, subtree: true });
    setInterval(keepReactionBarVisibleAndClickable, 250);
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    injectStyles();
    setupTouchHandlers();
    startReactionBarWatcher();
    console.log("[WAk Msg Actions v14] Aktywny! (Reset hover + cancel native hold + bez Escape po Odpowiedz)");
  }

  start();
})();
