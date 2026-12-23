(() => {
  if (window.__wakMsgActionsV4) return;
  window.__wakMsgActionsV4 = true;
  window.__wakMsgActionsV3 = true;
  window.__wakMsgActionsV2 = true;
  window.__wakMsgActionsV1 = true;

  const STYLE_ID = "wak-msg-actions-v4-style";
  const LONG_PRESS_ARM_MS = 350;
  const MOVE_CANCEL_PX = 14;
  const SWIPE_START_PX = 18;
  const SWIPE_TRIGGER_PX = 48;
  const SWIPE_MAX_PX = 68;
  const GHOST_BLOCK_MS = 550;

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
        box-shadow: inset 0 0 0 2px #00e676, 0 0 0 2px rgba(0, 230, 118, 0.75) !important;
        transform: scale(0.975) !important;
        transition: transform 0.1s ease, box-shadow 0.1s ease !important;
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

  function isContextMenuOpen() {
    const items = document.querySelectorAll(
      '[role="menuitem"], [data-animate-dropdown-item="true"], [role="application"] li, ul[role="menu"] li'
    );
    for (const it of items) {
      const r = it.getBoundingClientRect();
      if (r.width > 40 && r.height > 16) {
        const txt = (it.textContent || "").trim().toLowerCase();
        if (
          /odpowiedz|kopiuj|usuń|przekaż|zareaguj|przypnij|gwiazdk|edytuj|dane wiadomości|reply|copy|delete|forward|react|pin|star|edit|message info/.test(
            txt
          )
        ) {
          return true;
        }
      }
    }
    return false;
  }

  function findMessageContainer(target) {
    if (!target || !target.closest) return null;
    if (!target.closest("#main")) return null;
    if (
      target.closest(
        'footer, header, [role="menu"], [role="menuitem"], [role="dialog"], [role="listbox"], [data-animate-dropdown-item="true"]'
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

  // Zawsze trzymaj zasieg w obrebie JEDNEJ wiadomosci (nigdy nie przeskakuj na inne!)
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

  // Znajdz widoczny dymek wewnatrz wiersza wiadomosci (do podswietlenia i geometrii strzalki v)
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
    if (/reag|react|emoji|smile|smiley|mood|faces/.test(meta)) return true;
    if (bubbleRect) {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      // Buzka reakcji stoi POZA dymkiem (na lewo od wyslanych, na prawo od odebranych)
      if (isOutgoing && cx < bubbleRect.left + 4) return true;
      if (!isOutgoing && cx > bubbleRect.right - 4) return true;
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

  function findContextMenuButton(msgEl, preHoverSet) {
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

    // 1. Dopasowanie po nazwie / etykiecie / tytule SVG (dziala rowniez bez data-icon!)
    const byMeta = candidates.find(btn => {
      const meta = getMetaText(btn);
      return /down-context|chevron-down|arrow-down|ic-chevron|menu kontekstowe|context menu|opcje wiadomości|message menu|więcej opcji|more options|otwórz menu|open menu|^menu$|^opcje$|\bdown\b/.test(
        meta
      );
    });
    if (byMeta) return byMeta;

    // 2. Nowo pojawiony po hoverze przycisk wewnatrz gornego prawego rogu dymka (dokladnie strzalka v!)
    const inTopRight = candidates.filter(btn => {
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const nearTop = cy >= bubbleRect.top - 12 && cy <= bubbleRect.top + 52;
      const nearRight = cx >= bubbleRect.left + bubbleRect.width * 0.45 && cx <= bubbleRect.right + 16;
      return nearTop && nearRight;
    });

    if (inTopRight.length > 0) {
      // Jesli ktorys pojawil sie dopiero po hoverze, wygrywa od razu
      if (preHoverSet) {
        const fresh = inTopRight.find(b => !preHoverSet.has(b));
        if (fresh) return fresh;
      }
      // Najblizej prawego gornego naroznika dymka
      inTopRight.sort((a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const scoreA = Math.abs(bubbleRect.right - ra.right) + Math.abs(ra.top - bubbleRect.top);
        const scoreB = Math.abs(bubbleRect.right - rb.right) + Math.abs(rb.top - bubbleRect.top);
        return scoreA - scoreB;
      });
      return inTopRight[0];
    }

    // 3. Ostatecznie: dowolny nowy przycisk (nie-reakcja) pojawiony po hoverze
    if (preHoverSet) {
      const freshAny = candidates.find(b => !preHoverSet.has(b));
      if (freshAny) return freshAny;
    }

    return null;
  }

  function clickElement(el) {
    if (!el) return false;
    try {
      const r = el.getBoundingClientRect();
      const opts = {
        bubbles: true,
        cancelable: true,
        clientX: Math.round(r.left + r.width / 2),
        clientY: Math.round(r.top + r.height / 2),
        view: window
      };
      try {
        el.dispatchEvent(new PointerEvent("pointerdown", opts));
      } catch (_) {}
      el.dispatchEvent(new MouseEvent("mousedown", opts));
      try {
        el.dispatchEvent(new PointerEvent("pointerup", opts));
      } catch (_) {}
      el.dispatchEvent(new MouseEvent("mouseup", opts));
      el.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  function openMessageMenu(msgEl, origTarget, onMenuOpened) {
    if (!msgEl) return;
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
      const btn = findContextMenuButton(msgEl, preHoverSet);
      if (btn) {
        const meta = getMetaText(btn);
        clickElement(btn);
        console.log("[WAk Msg v4] Kliknieto v:", {
          tag: btn.tagName,
          meta,
          tries
        });

        setTimeout(() => {
          const opened = isContextMenuOpen();
          console.log("[WAk Msg v4] Menu otwarte:", opened);
          if (!opened) {
            // Druga proba po krotkiej chwili (jesli pierwsze klikniecie np. zamknelo stary popup)
            hoverMessage(msgEl, origTarget);
            const btn2 = findContextMenuButton(msgEl, null);
            if (btn2) clickElement(btn2);
            setTimeout(() => {
              if (typeof onMenuOpened === "function") onMenuOpened();
            }, 90);
          } else if (typeof onMenuOpened === "function") {
            onMenuOpened();
          }
        }, 100);
        return;
      }

      if (tries < 6) {
        hoverMessage(msgEl, origTarget);
        setTimeout(poll, 45);
      } else {
        const allFound = getClickableCandidates(scope).map(b => ({
          tag: b.tagName,
          meta: getMetaText(b),
          r: Math.round(b.getBoundingClientRect().left) + "," + Math.round(b.getBoundingClientRect().top)
        }));
        console.log("[WAk Msg v4] Nie znaleziono strzalki v. Kandydaci:", JSON.stringify(allFound));
      }
    };

    setTimeout(poll, 55);
  }

  function triggerReplyOnMessage(msgEl, origTarget) {
    if (!msgEl) return;
    openMessageMenu(msgEl, origTarget, () => {
      let tries = 0;
      const pickReply = () => {
        tries++;
        const items = Array.from(
          document.querySelectorAll('[role="menuitem"], [role="application"] li, ul[role="menu"] li, div[role="button"]')
        );
        const replyItem = items.find(it => {
          const txt = (it.textContent || "").trim().toLowerCase();
          const aria = (it.getAttribute("aria-label") || "").trim().toLowerCase();
          return txt === "odpowiedz" || txt === "reply" || aria === "odpowiedz" || aria === "reply";
        });
        if (replyItem) {
          clickElement(replyItem);
          const input = document.querySelector('#main footer div[contenteditable="true"]');
          if (input) setTimeout(() => input.focus(), 60);
          return;
        }
        if (tries < 6) {
          setTimeout(pickReply, 50);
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

    // Swiadomy nowy dotyk (np. klikniecie w Kopiuj / Usun / Odpowiedz) konczy blokade
    window.addEventListener(
      "pointerdown",
      e => {
        if (e.isTrusted && !longPressArmed) {
          blockGhostUntil = 0;
        }
      },
      true
    );

    const swallowIfNeeded = e => {
      if (!e.isTrusted) return;
      if (longPressArmed || Date.now() < blockGhostUntil) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener("contextmenu", swallowIfNeeded, true);
    window.addEventListener(
      "pointerup",
      e => {
        if (!e.isTrusted) return;
        if (longPressArmed) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      },
      true
    );
    window.addEventListener("mousedown", swallowIfNeeded, true);
    window.addEventListener("mouseup", swallowIfNeeded, true);
    window.addEventListener("click", swallowIfNeeded, true);

    window.addEventListener(
      "touchstart",
      e => {
        if (e.isTrusted) {
          blockGhostUntil = 0;
        }
        if (e.touches.length !== 1) {
          clearArmTimer();
          clearArmedVisual();
          return;
        }
        if (isContextMenuOpen()) return;

        const msg = findMessageContainer(e.target);
        if (!msg) return;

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
          if (dx > SWIPE_START_PX && dx > Math.abs(dy) * 1.5) {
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
      { passive: true, capture: true }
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
          blockGhostUntil = Date.now() + GHOST_BLOCK_MS;
          longPressArmed = false;
          activeMsg = null;
          activeBubble = null;
          activeOrigTarget = null;
          swiping = false;
          swipeDist = 0;

          // Otwieramy menu 110ms PO oderwaniu palca — nic go wtedy nie zamknie!
          if (msg) {
            setTimeout(() => openMessageMenu(msg, origTarget), 110);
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
          blockGhostUntil = Date.now() + 450;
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
          blockGhostUntil = Date.now() + GHOST_BLOCK_MS;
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

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    injectStyles();
    setupTouchHandlers();
    console.log("[WAk Msg Actions v4] Aktywny! (Bez data-icon, geometria v + podswietlenie dymka)");
  }

  start();
})();
