(() => {
  if (window.__wakMsgActionsV10) return;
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

  const STYLE_ID = "wak-msg-actions-v10-style";
  const LONG_PRESS_ARM_MS = 300;
  const MOVE_CANCEL_PX = 14;
  const SWIPE_START_PX = 14;
  const SWIPE_TRIGGER_PX = 36;
  const SWIPE_MAX_PX = 64;
  const GHOST_BLOCK_MS = 240;

  const MENU_ITEM_RE = /^(informacje o wiadomości|odpowiedz|odpowiedz prywatnie|kopiuj|zareaguj|przekaż|przypnij|odepnij|zapytaj meta ai|oznacz gwiazdką|usuń gwiazdkę|usuń|edytuj|wybierz|pobierz|zgłoś|zapisz jako naklejkę|message info|reply|reply privately|copy|react|forward|pin|unpin|star|unstar|delete|edit|select|download|report)$/i;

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
        transition: transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1) !important;
      }
      .wak-lp-armed-bubble {
        outline: 2.5px solid #00e676 !important;
        outline-offset: -1px !important;
        box-shadow: 0 0 0 2px rgba(0, 230, 118, 0.45) !important;
        border-radius: 10px !important;
      }
      /* Gwarancja widocznosci i klikalnosci paska reakcji (emotki nad wiadomoscia) */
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
        max-width: calc(100vw - 16px) !important;
      }
      [data-wak-react-anc="1"] {
        z-index: 9945 !important;
        overflow: visible !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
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
      const r = el.getBoundingClientRect();
      if (r.width < 30 || r.height < 14) continue;
      const clickEl = getClickableInsideItem(el);
      if (seen.has(clickEl)) continue;
      seen.add(clickEl);
      out.push({ el: clickEl, row: el, txt: label.toLowerCase() });
    }
    if (out.length >= 2) return out;

    const nodes = document.querySelectorAll(
      'ul li, [role="menuitem"], [data-animate-dropdown-item="true"], [role="menu"] [role="button"], [role="application"] li'
    );
    for (const el of nodes) {
      if (el.closest("#pane-side, #main, #side, #wak-con-panel")) continue;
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
    const mfCard = document.querySelector('[data-wak-mf-card="1"]');
    if (mfCard) {
      const r = mfCard.getBoundingClientRect();
      if (r.width > 60 && r.height > 40 && mfCard.querySelectorAll('[data-wak-mf-item="1"]').length >= 2) {
        return true;
      }
    }
    const items = findVisibleMenuItems();
    const unique = new Set(items.map(i => i.txt));
    return unique.size >= 2;
  }

  // KRYTYCZNE: Prawdziwy plywajacy pasek reakcji ZAWSZE jest w portalu POZA #main i #side!
  // (Nigdy nie myli juz wiersza wiadomosci z paskiem reakcji!)
  function findReactionBarElement() {
    const seeds = document.querySelectorAll(
      'img[alt="👍"], img[alt="❤️"], img[alt="😂"], ' +
      'button[aria-label*="👍"], [role="button"][aria-label*="👍"], ' +
      'button[aria-label*="❤️"], [role="button"][aria-label*="❤️"], ' +
      'button[aria-label*="kciuk" i], [role="button"][aria-label*="kciuk" i]'
    );

    for (const seed of seeds) {
      if (
        seed.closest(
          '#main, #side, #pane-side, [data-wak-emoji-panel="1"], [data-wak-mf-card="1"], #wak-con-panel'
        )
      ) {
        continue;
      }
      let cur = seed.parentElement;
      for (let i = 0; i < 6 && cur && cur !== document.body && cur.id !== "app"; i++, cur = cur.parentElement) {
        if (cur.querySelector("#main, #side")) break;
        const r = cur.getBoundingClientRect();
        if (r.width >= 140 && r.width <= 440 && r.height >= 28 && r.height <= 96) {
          const btns = cur.querySelectorAll('button, [role="button"]');
          if (btns.length >= 4 && btns.length <= 12) {
            return cur;
          }
        }
      }
    }

    const popups = document.querySelectorAll('[role="dialog"], [role="toolbar"], [role="menu"]');
    for (const el of popups) {
      if (
        el.closest('#main, #side, #pane-side, [data-wak-emoji-panel="1"], [data-wak-mf-card="1"], #wak-con-panel')
      ) {
        continue;
      }
      if (el.querySelector("#main, #side")) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 140 || r.width > 440 || r.height < 28 || r.height > 96) continue;
      const hasThumb =
        !!el.querySelector('img[alt="👍"], [aria-label*="👍"]') ||
        ((el.textContent || "").includes("👍") && (el.textContent || "").includes("❤️"));
      if (hasThumb) return el;
    }

    return null;
  }

  // Pilnuj, zeby pasek reakcji (emotki) nigdy nie uciekal pod gorny naglowek ani poza ekran!
  let lastReactBar = null;
  function clearReactionBarMarks() {
    document.querySelectorAll('[data-wak-react-bar="1"]').forEach(el => {
      el.removeAttribute("data-wak-react-bar");
      el.removeAttribute("data-wak-react-fixed");
      el.style.removeProperty("--wak-rb-left");
      el.style.removeProperty("--wak-rb-top");
    });
    document.querySelectorAll('[data-wak-react-anc="1"]').forEach(el => {
      el.removeAttribute("data-wak-react-anc");
    });
    lastReactBar = null;
  }

  function keepReactionBarVisibleAndClickable() {
    const bar = findReactionBarElement();
    if (!bar) {
      if (lastReactBar) clearReactionBarMarks();
      return;
    }

    if (lastReactBar && lastReactBar !== bar) {
      clearReactionBarMarks();
    }
    lastReactBar = bar;

    if (bar.getAttribute("data-wak-react-bar") !== "1") {
      bar.setAttribute("data-wak-react-bar", "1");
    }

    // Podnies z-index przodkow portalu ponad menu-fix backdrop (9840) i naglowek
    let p = bar.parentElement;
    while (p && p !== document.body && p.id !== "app") {
      if (p.querySelector("#main, #side")) break;
      if (p.getAttribute("data-wak-react-anc") !== "1") {
        p.setAttribute("data-wak-react-anc", "1");
      }
      p = p.parentElement;
    }

    const r = bar.getBoundingClientRect();
    const vw = window.innerWidth || 384;
    const vh = window.visualViewport ? Math.round(window.visualViewport.height) : (window.innerHeight || 750);

    const outOfBounds = r.top < 64 || r.bottom > vh - 70 || r.left < 6 || r.right > vw - 6;
    if (outOfBounds) {
      const w = Math.min(vw - 16, Math.max(200, Math.round(r.width || 280)));
      const h = Math.max(44, Math.round(r.height || 52));
      const safeLeft = Math.max(8, Math.min(vw - w - 8, Math.round((vw - w) / 2)));
      const safeTop = Math.max(72, Math.min(vh - h - 76, r.top < 64 ? 76 : Math.round(r.top)));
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

  function dispatchHoverOn(el) {
    if (!el) return;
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

  function hoverMessage(msgEl, origTarget) {
    const bubble = getBubbleElement(msgEl);
    dispatchHoverOn(msgEl);
    if (bubble && bubble !== msgEl) dispatchHoverOn(bubble);
    if (origTarget && origTarget !== msgEl && origTarget !== bubble && msgEl.contains(origTarget)) {
      dispatchHoverOn(origTarget);
    }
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

  function getClickableCandidates(scope) {
    if (!scope) return [];
    const raw = Array.from(
      scope.querySelectorAll('button, [role="button"], span[data-icon], div[tabindex="0"], div[tabindex="-1"]')
    );
    const seen = new Set();
    const out = [];
    for (const node of raw) {
      const btn = node.closest('button, [role="button"]') || node;
      if (!scope.contains(btn) || seen.has(btn)) continue;
      seen.add(btn);
      const r = btn.getBoundingClientRect();
      if (r.width < 12 || r.height < 12 || r.width > 64 || r.height > 64) continue;
      if (!btn.querySelector("svg") && btn.tagName.toLowerCase() !== "svg") continue;
      out.push(btn);
    }
    return out;
  }

  function findContextMenuButton(msgEl, preHoverSet, allowFallbackGeom) {
    const scope = getSingleMessageScope(msgEl);
    if (!scope) return null;

    const bubble = getBubbleElement(msgEl) || msgEl;
    const bubbleRect = bubble.getBoundingClientRect();
    const isOutgoing =
      msgEl.classList.contains("message-out") || !!scope.querySelector(".message-out");

    const candidates = getClickableCandidates(scope).filter(
      btn => !isReactionButton(btn, bubbleRect, isOutgoing)
    );
    if (candidates.length === 0) return null;

    // 1. Zawsze szukaj jawnego przycisku opcji wiadomosci / strzalki v (nie myli z Play/Download!)
    const byMeta = candidates.find(btn => {
      const meta = getMetaText(btn);
      if (/play|odtwórz|pobierz|download|przekaż|forward|wycisz|mute|hd/.test(meta)) return false;
      return /down-context|chevron-down|arrow-down|ic-chevron|ic-expand-more|menu kontekstowe|context menu|opcje wiadomości|message menu|więcej opcji|more options|otwórz menu|open menu|^menu$|^opcje$|\bdown\b/.test(
        meta
      );
    });
    if (byMeta) return byMeta;

    if (!allowFallbackGeom) return null;

    // 2. Zapasowo (dopiero przy pozniejszych probach): gorny prawy rog dymka
    const inTopRight = candidates.filter(btn => {
      const meta = getMetaText(btn);
      if (/play|odtwórz|pobierz|download|przekaż|forward|wycisz|mute|hd/.test(meta)) return false;
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const nearTop = cy >= bubbleRect.top - 6 && cy <= bubbleRect.top + 48;
      const nearRight = cx >= bubbleRect.left + bubbleRect.width * 0.5 && cx <= bubbleRect.right + 6;
      return nearTop && nearRight;
    });

    if (inTopRight.length > 0) {
      if (preHoverSet) {
        const fresh = inTopRight.find(b => !preHoverSet.has(b));
        if (fresh) return fresh;
      }
      inTopRight.sort((a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const scoreA = Math.abs(bubbleRect.right - ra.right) + Math.abs(ra.top - bubbleRect.top);
        const scoreB = Math.abs(bubbleRect.right - rb.right) + Math.abs(rb.top - bubbleRect.top);
        return scoreA - scoreB;
      });
      return inTopRight[0];
    }

    return null;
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

  function fireMouseDownOnly(el) {
    if (!el) return false;
    try {
      const r = el.getBoundingClientRect();
      const opts = {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        clientX: Math.round(r.left + r.width / 2),
        clientY: Math.round(r.top + r.height / 2),
        view: window
      };
      el.dispatchEvent(new MouseEvent("mousedown", opts));
      el.dispatchEvent(new MouseEvent("mouseup", { ...opts, buttons: 0 }));
      return true;
    } catch (_) {
      return false;
    }
  }

  function fireEnterKey(el) {
    if (!el) return false;
    try {
      const opts = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
      el.dispatchEvent(new KeyboardEvent("keydown", opts));
      el.dispatchEvent(new KeyboardEvent("keyup", opts));
      return true;
    } catch (_) {
      return false;
    }
  }

  function openMessageMenu(msgEl, origTarget, onMenuOpened) {
    if (!msgEl) return;

    if (isContextMenuOpen()) {
      if (typeof onMenuOpened === "function") onMenuOpened();
      return;
    }

    try {
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount > 0) sel.removeAllRanges();
    } catch (_) {}

    const scope = getSingleMessageScope(msgEl);
    const preHoverSet = new Set(getClickableCandidates(scope));
    hoverMessage(msgEl, origTarget);

    let tries = 0;
    const poll = () => {
      tries++;
      if (isContextMenuOpen()) {
        if (typeof onMenuOpened === "function") onMenuOpened();
        return;
      }

      const btn = findContextMenuButton(msgEl, preHoverSet, tries >= 4);
      if (btn) {
        fireClickOnly(btn);

        setTimeout(() => {
          let items = findVisibleMenuItems();
          if (items.length >= 2) {
            console.log("[WAk Msg v10] Otwarte (click):", {
              items: items.length,
              sample: items.slice(0, 3).map(i => i.txt)
            });
            if (typeof onMenuOpened === "function") onMenuOpened();
            return;
          }

          fireMouseDownOnly(btn);

          setTimeout(() => {
            items = findVisibleMenuItems();
            if (items.length >= 2) {
              console.log("[WAk Msg v10] Otwarte (mousedown):", {
                items: items.length,
                sample: items.slice(0, 3).map(i => i.txt)
              });
              if (typeof onMenuOpened === "function") onMenuOpened();
              return;
            }

            fireEnterKey(btn);
            setTimeout(() => {
              items = findVisibleMenuItems();
              console.log("[WAk Msg v10] Po Enter:", {
                items: items.length,
                sample: items.slice(0, 3).map(i => i.txt),
                mfCard: !!document.querySelector('[data-wak-mf-card="1"]')
              });
              if (typeof onMenuOpened === "function") onMenuOpened();
            }, 130);
          }, 130);
        }, 130);
        return;
      }

      if (tries < 7) {
        hoverMessage(msgEl, origTarget);
        setTimeout(poll, 45);
      } else {
        console.log("[WAk Msg v10] Nie znaleziono strzalki v na tej wiadomosci");
      }
    };

    setTimeout(poll, 50);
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
            setTimeout(() => {
              if (isContextMenuOpen()) {
                fireMouseDownOnly(replyHit.el);
              }
              const input = document.querySelector('#main footer div[contenteditable="true"]');
              if (input) setTimeout(() => input.focus(), 60);
            }, 80);
          }, 80);
          return;
        }
        if (tries < 6) {
          setTimeout(pickReply, 60);
        } else {
          console.log("[WAk Msg v10] Swipe: brak Odpowiedz", {
            items: items.map(i => i.txt)
          });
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

    function resetSwipeVisual() {
      if (activeMsg) {
        activeMsg.classList.add("wak-swipe-anim");
        activeMsg.style.transform = "";
        const m = activeMsg;
        setTimeout(() => m.classList.remove("wak-swipe-anim"), 220);
      }
      const badge = getBadge();
      badge.classList.remove("wak-srb-show", "wak-srb-ready");
    }

    // Swiadomy NOWY dotyk (np. klik w Zareaguj / Kopiuj / emotke) natychmiast konczy blokade po puszczeniu palca
    window.addEventListener(
      "pointerdown",
      e => {
        if (e.isTrusted && !longPressArmed && Date.now() > lastLiftTime + 35) {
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
      // Zawsze blokuj natywne contextmenu na dymkach wiadomosci (bo inaczej samo otwiera i zamyka menu przy puszczeniu palca!)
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
        if (e.isTrusted && Date.now() > lastLiftTime + 35) {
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

        // Zostaw w spokoju TYLKO bezposrednie tapniecie w buzke reakcji ☺ POZA dymkiem!
        // (Nie blokuj juz przytrzymania na prawej krawedzi wiadomosci ani swipe na filmikach!)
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
          longPressArmed = true;
          blockGhostUntil = Date.now() + 2500;
          if (activeBubble) {
            activeBubble.classList.add("wak-lp-armed-bubble");
          }
          if (navigator.vibrate) {
            try {
              navigator.vibrate(20);
            } catch (_) {}
          }
        }, LONG_PRESS_ARM_MS);
      },
      { passive: true, capture: true }
    );

    window.addEventListener(
      "touchmove",
      e => {
        if (!activeMsg || e.touches.length !== 1) return;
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

          console.log("[WAk Msg v10] Przytrzymanie -> otwieram menu");
          if (msg && !isContextMenuOpen()) {
            setTimeout(() => {
              if (!isContextMenuOpen()) {
                openMessageMenu(msg, origTarget);
              }
            }, 85);
          }
          return;
        }

        if (!activeMsg) return;

        const msg = activeMsg;
        const origTarget = activeOrigTarget;
        const didTriggerReply = swiping && swipeDist >= SWIPE_TRIGGER_PX;

        resetSwipeVisual();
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
          triggerReplyOnMessage(msg, origTarget);
        }
      },
      { passive: false, capture: true }
    );

    window.addEventListener(
      "touchcancel",
      () => {
        clearArmTimer();
        clearArmedVisual();
        resetSwipeVisual();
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
    setInterval(keepReactionBarVisibleAndClickable, 350);
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    injectStyles();
    setupTouchHandlers();
    startReactionBarWatcher();
    console.log("[WAk Msg Actions v10] Aktywny! (Pewny long-press, swipe na filmach + ochrona paska reakcji)");
  }

  start();
})();
