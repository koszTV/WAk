(() => {
  if (window.__wakMsgActionsV3) return;
  window.__wakMsgActionsV3 = true;
  window.__wakMsgActionsV2 = true;
  window.__wakMsgActionsV1 = true;

  const STYLE_ID = "wak-msg-actions-v3-style";
  const LONG_PRESS_ARM_MS = 360;
  const LONG_PRESS_HOLD_OPEN_MS = 680;
  const MOVE_CANCEL_PX = 12;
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
      .wak-lp-armed {
        outline: 2px solid rgba(0, 230, 118, 0.85) !important;
        outline-offset: 2px !important;
        border-radius: 10px !important;
        transition: outline 0.1s ease !important;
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
    const items = document.querySelectorAll('[role="menuitem"], [data-animate-dropdown-item="true"], [role="application"] li');
    for (const it of items) {
      const r = it.getBoundingClientRect();
      if (r.width > 40 && r.height > 16) {
        const txt = (it.textContent || "").trim().toLowerCase();
        if (/odpowiedz|kopiuj|usuń|przekaż|zareaguj|przypnij|gwiazdk|edytuj|reply|copy|delete|forward|react|pin|star|edit/.test(txt)) {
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

  function dispatchHover(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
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

  function isReactionButton(el) {
    if (!el) return false;
    const label = ((el.getAttribute("aria-label") || "") + " " + (el.getAttribute("title") || "")).toLowerCase();
    if (/reag|react|emoji|smile/.test(label)) return true;
    const icon = el.querySelector && el.querySelector("[data-icon]");
    const iconName = (icon && icon.getAttribute("data-icon") || "").toLowerCase();
    if (/react|emoji|smile|smiley|faces/.test(iconName)) return true;
    return false;
  }

  function findContextMenuButton(msgEl) {
    if (!msgEl) return null;
    const scope = msgEl.closest('[role="row"]') || msgEl.parentElement || msgEl;

    // 1. Dokladne ikony strzalki menu kontekstowego (z wylaczeniem reakcji)
    const iconSelectors = [
      'span[data-icon="down-context"]',
      'span[data-icon="ic-chevron-down-menu"]',
      'span[data-icon="chevron-down"]',
      'span[data-icon="ic-keyboard-arrow-down"]',
      'span[data-icon="down"]'
    ];
    for (const sel of iconSelectors) {
      const icon = scope.querySelector(sel);
      if (icon) {
        const btn = icon.closest('button, [role="button"], div[tabindex]') || icon;
        if (!isReactionButton(btn)) return btn;
      }
    }

    // 2. Po etykiecie aria-label / title
    const btns = Array.from(scope.querySelectorAll('button, [role="button"]'));
    const byLabel = btns.find(b => {
      if (isReactionButton(b)) return false;
      const label = ((b.getAttribute("aria-label") || "") + " " + (b.getAttribute("title") || "")).toLowerCase();
      return /menu kontekstowe|context menu|opcje wiadomości|message menu|więcej opcji|more options/.test(label);
    });
    if (byLabel) return byLabel;

    // 3. Ostatecznie: przycisk z ikona strzalki w prawym gornym rogu samego dymka
    const msgRect = msgEl.getBoundingClientRect();
    const insideBubbleBtn = btns.find(b => {
      if (isReactionButton(b)) return false;
      const icon = b.querySelector("[data-icon]");
      const iconName = (icon && icon.getAttribute("data-icon") || "").toLowerCase();
      if (!/down|chevron|menu|arrow/.test(iconName)) return false;
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.left >= msgRect.left && r.right <= msgRect.right + 16;
    });
    return insideBubbleBtn || null;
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
      el.dispatchEvent(new MouseEvent("mousedown", opts));
      el.dispatchEvent(new MouseEvent("mouseup", opts));
      el.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  function dispatchSyntheticContextMenu(msgEl) {
    try {
      const target = msgEl.querySelector(".copyable-text") || msgEl;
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

  function openMessageMenu(msgEl, onMenuOpened, allowSecondAttempt = true) {
    if (!msgEl) return;
    try {
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount > 0) sel.removeAllRanges();
    } catch (_) {}

    const inner = msgEl.querySelector(".copyable-text") || msgEl;
    dispatchHover(msgEl);
    if (inner !== msgEl) dispatchHover(inner);

    let tries = 0;
    const poll = () => {
      tries++;
      const btn = findContextMenuButton(msgEl);
      if (btn) {
        const iconName = btn.querySelector("[data-icon]")?.getAttribute("data-icon") || "";
        const aria = btn.getAttribute("aria-label") || "";
        clickElement(btn);
        console.log("[WAk Msg v3] Kliknieto menu:", { icon: iconName, aria, tries });

        setTimeout(() => {
          if (isContextMenuOpen()) {
            if (typeof onMenuOpened === "function") onMenuOpened();
          } else if (allowSecondAttempt) {
            // Jesli pierwsze klikniecie tylko zamknelo np. pasek reakcji, kliknij raz jeszcze
            const btn2 = findContextMenuButton(msgEl);
            if (btn2) {
              clickElement(btn2);
            } else {
              dispatchSyntheticContextMenu(msgEl);
            }
            setTimeout(() => {
              console.log("[WAk Msg v3] Druga proba menu, otwarte:", isContextMenuOpen());
              if (typeof onMenuOpened === "function") onMenuOpened();
            }, 90);
          } else if (typeof onMenuOpened === "function") {
            onMenuOpened();
          }
        }, 110);
        return;
      }

      if (tries < 6) {
        dispatchHover(msgEl);
        setTimeout(poll, 45);
      } else {
        console.log("[WAk Msg v3] Brak przycisku v -> fallback contextmenu");
        dispatchSyntheticContextMenu(msgEl);
        setTimeout(() => {
          if (!isContextMenuOpen() && allowSecondAttempt) {
            dispatchSyntheticContextMenu(msgEl);
          }
          if (typeof onMenuOpened === "function") {
            setTimeout(onMenuOpened, 80);
          }
        }, 110);
      }
    };

    setTimeout(poll, 45);
  }

  function triggerReplyOnMessage(msgEl) {
    if (!msgEl) return;
    openMessageMenu(msgEl, () => {
      let tries = 0;
      const pickReply = () => {
        tries++;
        const items = Array.from(document.querySelectorAll('[role="menuitem"], [role="application"] li, div[role="button"]'));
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
    let startX = 0;
    let startY = 0;
    let swiping = false;
    let swipeDist = 0;
    let armTimer = 0;
    let holdOpenTimer = 0;
    let longPressArmed = false;
    let openedDuringHold = false;
    let blockGhostUntil = 0;

    function clearTimers() {
      if (armTimer) {
        clearTimeout(armTimer);
        armTimer = 0;
      }
      if (holdOpenTimer) {
        clearTimeout(holdOpenTimer);
        holdOpenTimer = 0;
      }
    }

    function clearArmedVisual(msg) {
      if (msg) msg.classList.remove("wak-lp-armed");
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

    // Nowy swiadomy dotyk po otwarciu menu konczy blokade zdarzen
    window.addEventListener("pointerdown", e => {
      if (e.isTrusted && !longPressArmed) {
        blockGhostUntil = 0;
      }
    }, true);

    const swallowIfNeeded = e => {
      if (!e.isTrusted) return;
      if (longPressArmed || Date.now() < blockGhostUntil) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener("contextmenu", swallowIfNeeded, true);
    window.addEventListener("pointerup", e => {
      if (!e.isTrusted) return;
      if (longPressArmed) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);
    window.addEventListener("mousedown", swallowIfNeeded, true);
    window.addEventListener("mouseup", swallowIfNeeded, true);
    window.addEventListener("click", swallowIfNeeded, true);

    window.addEventListener("touchstart", e => {
      if (e.isTrusted) {
        blockGhostUntil = 0;
      }
      if (e.touches.length !== 1) {
        clearTimers();
        clearArmedVisual(activeMsg);
        return;
      }
      if (isContextMenuOpen()) return;

      const msg = findMessageContainer(e.target);
      if (!msg) return;

      activeMsg = msg;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      swiping = false;
      swipeDist = 0;
      longPressArmed = false;
      openedDuringHold = false;

      clearTimers();

      // 1) Po 360ms uzbrajamy przytrzymanie (zielona ramka + lekka wibracja)
      armTimer = setTimeout(() => {
        if (!activeMsg || swiping) return;
        longPressArmed = true;
        blockGhostUntil = Date.now() + 2500;
        activeMsg.classList.add("wak-lp-armed");
        if (navigator.vibrate) {
          try { navigator.vibrate(18); } catch (_) {}
        }
      }, LONG_PRESS_ARM_MS);

      // 2) Jesli ktos trzyma dluzej i czeka na menu przed puszczeniem palca (680ms)
      holdOpenTimer = setTimeout(() => {
        if (!activeMsg || swiping || !longPressArmed) return;
        openedDuringHold = true;
        openMessageMenu(activeMsg);
      }, LONG_PRESS_HOLD_OPEN_MS);
    }, { passive: true, capture: true });

    window.addEventListener("touchmove", e => {
      if (!activeMsg || e.touches.length !== 1) return;
      if (longPressArmed) return;

      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (Math.abs(dx) > MOVE_CANCEL_PX || Math.abs(dy) > MOVE_CANCEL_PX) {
        clearTimers();
      }

      if (!swiping) {
        if (dx > SWIPE_START_PX && dx > Math.abs(dy) * 1.5) {
          swiping = true;
          activeMsg.classList.remove("wak-swipe-anim");
        } else if (Math.abs(dy) > MOVE_CANCEL_PX) {
          activeMsg = null;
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
    }, { passive: true, capture: true });

    window.addEventListener("touchend", e => {
      clearTimers();

      if (longPressArmed) {
        const msg = activeMsg;
        const wasOpenedDuringHold = openedDuringHold;

        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        clearArmedVisual(msg);
        blockGhostUntil = Date.now() + GHOST_BLOCK_MS;
        longPressArmed = false;
        openedDuringHold = false;
        activeMsg = null;
        swiping = false;
        swipeDist = 0;

        if (msg) {
          if (!wasOpenedDuringHold) {
            // Otwieramy 60ms PO oderwaniu palca (ta sama sciezka co swipe!)
            setTimeout(() => openMessageMenu(msg), 60);
          } else {
            // Jesli oderwanie palca zamknelo otwarte wczesniej menu, otworz je ponownie
            setTimeout(() => {
              if (!isContextMenuOpen()) {
                openMessageMenu(msg);
              }
            }, 140);
          }
        }
        return;
      }

      if (!activeMsg) return;

      const msg = activeMsg;
      const didTriggerReply = swiping && swipeDist >= SWIPE_TRIGGER_PX;

      resetSwipeVisual();
      activeMsg = null;
      swiping = false;
      swipeDist = 0;

      if (didTriggerReply) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        blockGhostUntil = Date.now() + 450;
        if (navigator.vibrate) {
          try { navigator.vibrate(14); } catch (_) {}
        }
        triggerReplyOnMessage(msg);
      }
    }, { passive: false, capture: true });

    window.addEventListener("touchcancel", () => {
      clearTimers();
      clearArmedVisual(activeMsg);
      resetSwipeVisual();
      if (longPressArmed) {
        blockGhostUntil = Date.now() + GHOST_BLOCK_MS;
      }
      longPressArmed = false;
      openedDuringHold = false;
      activeMsg = null;
      swiping = false;
      swipeDist = 0;
    }, { passive: true, capture: true });
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    injectStyles();
    setupTouchHandlers();
    console.log("[WAk Msg Actions v3] Aktywny! (Swipe = Odpowiedz, Przytrzymanie = Ramka + Menu)");
  }

  start();
})();
