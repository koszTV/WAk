(() => {
  if (window.__wakEnterNewlineFixV1) return;
  window.__wakEnterNewlineFixV1 = true;

  let isComposing = false;
  let composingEl = null;
  let inSynthNewline = false;
  let lastHandledAt = 0;
  let pendingNewlineEl = null;
  let pendingTimer = 0;

  // Statystyki i ostatnie zdarzenia do diagnostyki w Mini Konsoli (__wakEnterDiag())
  const stats = {
    ver: "ENF-v1",
    keydownBlocked: 0,
    beforeInputBlocked: 0,
    newlinesInserted: 0,
    lastMethod: "none",
    recent: []
  };

  function logEvt(tag, detail) {
    stats.recent.push(`${tag}${detail ? ":" + detail : ""}`);
    if (stats.recent.length > 24) stats.recent.shift();
  }

  // Wykryj WYŁĄCZNIE pole pisania wiadomości (#main footer) oraz pole opisu mediów ("Dodaj opis")
  // Nigdy nie ingeruje w wyszukiwarkę czatów, szukanie emotek ani Mini Konsolę!
  function getTargetComposeBox(node) {
    const el = node && node.nodeType === 3 ? node.parentElement : node;
    if (!el || !el.closest) return null;
    if (el.closest("#wak-con-panel, #side, #pane-side, [data-wak-emoji-panel='1']")) return null;

    // 1. Główne pole "Wpisz wiadomość" w stopce czatu
    const inFooter = el.closest("#main footer");
    if (inFooter) {
      const box = el.closest('[contenteditable="true"], [role="textbox"]') ||
        inFooter.querySelector('div[contenteditable="true"], [role="textbox"]');
      if (box && inFooter.contains(box)) return box;
    }

    // 2. Pole "Dodaj opis" w ekranie podglądu/wysyłania zdjęć, filmów i dokumentów
    const inMediaEditor = el.closest('[data-wak-vsf-editor="1"], [data-wak-media-editor="1"]');
    if (inMediaEditor) {
      const box = el.closest('[contenteditable="true"], [role="textbox"]');
      if (box && inMediaEditor.contains(box)) return box;
    }

    return null;
  }

  function ensureEnterKeyHint(el) {
    if (!el || !el.isConnected) return;
    if (el.getAttribute("enterkeyhint") !== "enter") {
      el.setAttribute("enterkeyhint", "enter");
    }
  }

  function isPlainEnterKeyEvent(e) {
    if (!e) return false;
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return false;
    return e.key === "Enter" || e.code === "Enter" || e.keyCode === 13 || e.which === 13;
  }

  function createShiftEnterEvent() {
    const ev = new KeyboardEvent("keydown", {
      key: "Enter",
      code: "Enter",
      keyCode: 13,
      which: 13,
      charCode: 13,
      shiftKey: true,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      bubbles: true,
      cancelable: true,
      composed: true
    });
    // Chromium/WebView potrafi wyzerować legacy keyCode/which w syntetycznym KeyboardEvent
    try {
      Object.defineProperty(ev, "keyCode", { get: () => 13 });
      Object.defineProperty(ev, "which", { get: () => 13 });
      Object.defineProperty(ev, "charCode", { get: () => 13 });
    } catch (_) {}
    ev.__wakEnterSynth = true;
    return ev;
  }

  function createLineBreakBeforeInput() {
    const ev = new InputEvent("beforeinput", {
      inputType: "insertLineBreak",
      data: null,
      bubbles: true,
      cancelable: true,
      composed: true
    });
    ev.__wakEnterSynth = true;
    return ev;
  }

  function scrollComposeToCaret(composeEl) {
    if (!composeEl || !composeEl.isConnected) return;
    requestAnimationFrame(() => {
      try {
        composeEl.scrollTop = composeEl.scrollHeight;
        const scroller = composeEl.parentElement;
        if (scroller && scroller.scrollHeight > scroller.clientHeight + 2) {
          scroller.scrollTop = scroller.scrollHeight;
        }
      } catch (_) {}
    });
  }

  function runInsertNewline(composeEl) {
    if (!composeEl || !composeEl.isConnected) return;

    const active = document.activeElement;
    const dispatchTarget = (active && composeEl.contains(active)) ? active : composeEl;
    if (document.activeElement !== dispatchTarget && !composeEl.contains(document.activeElement)) {
      try { composeEl.focus({ preventScroll: true }); } catch (_) {
        try { composeEl.focus(); } catch (__) {}
      }
    }

    const beforeHtml = composeEl.innerHTML;
    let method = "none";

    inSynthNewline = true;
    try {
      // Ścieżka 1 (natywna dla Lexical w WA Web): syntetyczny Shift+Enter -> INSERT_LINE_BREAK_COMMAND
      const shiftEv = createShiftEnterEvent();
      const notCanceled = dispatchTarget.dispatchEvent(shiftEv);
      if (!notCanceled || shiftEv.defaultPrevented || composeEl.innerHTML !== beforeHtml) {
        method = "shift-enter";
      } else {
        // Ścieżka 2 (zapasowa dla Lexical): beforeinput z insertLineBreak
        const biEv = createLineBreakBeforeInput();
        const biNotCanceled = dispatchTarget.dispatchEvent(biEv);
        if (!biNotCanceled || biEv.defaultPrevented || composeEl.innerHTML !== beforeHtml) {
          method = "beforeinput-linebreak";
        } else {
          // Ścieżka 3 (ostateczność): execCommand
          try {
            if (document.execCommand("insertLineBreak")) {
              method = "execCommand-linebreak";
            } else if (document.execCommand("insertText", false, "\n")) {
              method = "execCommand-text";
            }
          } catch (_) {}
        }
      }
    } finally {
      inSynthNewline = false;
    }

    stats.newlinesInserted++;
    stats.lastMethod = method;
    logEvt("NL", method);
    scrollComposeToCaret(composeEl);
  }

  function scheduleOrRunNewline(composeEl, eventComposing) {
    if (eventComposing || (isComposing && composingEl === composeEl)) {
      // Klawiatura Androida (np. Samsung Keyboard) właśnie kończy składanie podkreślonego słowa —
      // poczekaj na compositionend (max 60ms), żeby nie urwać słowa i żeby Lexical przyjął nową linię
      pendingNewlineEl = composeEl;
      if (pendingTimer) clearTimeout(pendingTimer);
      pendingTimer = setTimeout(() => {
        pendingTimer = 0;
        const el = pendingNewlineEl;
        pendingNewlineEl = null;
        isComposing = false;
        composingEl = null;
        if (el) runInsertNewline(el);
      }, 60);
      logEvt("DEFER", "composing");
      return;
    }

    runInsertNewline(composeEl);
  }

  // Śledzenie stanu składania słów (IME composition na Samsung Keyboard / Gboard)
  window.addEventListener("compositionstart", e => {
    const compose = getTargetComposeBox(e.target);
    if (!compose) return;
    isComposing = true;
    composingEl = compose;
  }, true);

  window.addEventListener("compositionend", e => {
    const compose = getTargetComposeBox(e.target) || composingEl;
    isComposing = false;
    composingEl = null;
    if (pendingNewlineEl && (!compose || pendingNewlineEl === compose)) {
      const el = pendingNewlineEl;
      pendingNewlineEl = null;
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        pendingTimer = 0;
      }
      setTimeout(() => runInsertNewline(el), 0);
    }
  }, true);

  // 1. Przechwyć zwykły Enter w fazie capture ZANIM zobaczy go Lexical / WhatsApp Web
  window.addEventListener("keydown", e => {
    if (inSynthNewline || e.__wakEnterSynth) return;
    if (!isPlainEnterKeyEvent(e)) return;

    const compose = getTargetComposeBox(e.target) || getTargetComposeBox(document.activeElement);
    if (!compose) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    stats.keydownBlocked++;
    logEvt("KD", `${e.key}/${e.keyCode}${e.isComposing ? "/C" : ""}`);

    const now = Date.now();
    if (now - lastHandledAt > 50) {
      lastHandledAt = now;
      scheduleOrRunNewline(compose, !!e.isComposing);
    }
  }, true);

  // Zablokuj też sparowane keypress / keyup dla zwykłego Entera, żeby nic nie wywołało wysyłki
  window.addEventListener("keypress", e => {
    if (inSynthNewline || e.__wakEnterSynth) return;
    if (!isPlainEnterKeyEvent(e)) return;
    const compose = getTargetComposeBox(e.target) || getTargetComposeBox(document.activeElement);
    if (!compose) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  window.addEventListener("keyup", e => {
    if (inSynthNewline || e.__wakEnterSynth) return;
    if (!isPlainEnterKeyEvent(e)) return;
    const compose = getTargetComposeBox(e.target) || getTargetComposeBox(document.activeElement);
    if (!compose) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  // 2. KRYTYCZNE DLA ANDROID WEBVIEW (Samsung Keyboard / Gboard z podpowiedziami):
  // Przy aktywnym IME Android często wysyła keydown(229) + beforeinput(insertParagraph / insertText "\n")!
  // Lexical zamienia insertParagraph na KEY_ENTER_COMMAND(null), a WA Web traktuje to jako "Wyślij"!
  window.addEventListener("beforeinput", e => {
    if (inSynthNewline || e.__wakEnterSynth) return;

    const compose = getTargetComposeBox(e.target) || getTargetComposeBox(document.activeElement);
    if (!compose) return;

    const it = e.inputType || "";
    const isPara = it === "insertParagraph";
    const isBreak = it === "insertLineBreak";
    const isPureNewlineText = (it === "insertText" || it === "insertCompositionText") &&
      typeof e.data === "string" && /^[\r\n]+$/.test(e.data);

    if (!isPara && !isBreak && !isPureNewlineText) return;

    const now = Date.now();
    // Jeśli keydown już obsłużył ten sam Enter przed chwilą -> wycisz duplikat
    if (now - lastHandledAt <= 55) {
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
      logEvt("BI-DUP", it);
      return;
    }

    // Jeśli to czysty insertLineBreak spoza naszego keydown -> pozwól mu przejść naturalnie,
    // ale insertParagraph i insertText("\n") zawsze przejmujemy, bo potrafią wysłać wiadomość!
    if (isBreak) {
      lastHandledAt = now;
      logEvt("BI-PASS", it);
      scrollComposeToCaret(compose);
      return;
    }

    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();

    stats.beforeInputBlocked++;
    lastHandledAt = now;
    logEvt("BI", `${it}${e.data ? "(" + JSON.stringify(e.data) + ")" : ""}`);
    scheduleOrRunNewline(compose, !!e.isComposing);
  }, true);

  // 3. KASOWANIE EMOTEK KLAWIATURĄ
  // Emotka w polu to obrazek. Klawiatura Androida go nie widzi: wysyła klawisz bez nazwy (229), a edytor WhatsAppa
  // wstawia usunięty obrazek z powrotem. Gdy po takim klawiszu nic się nie zmieniło, podajemy edytorowi zwykły Backspace.
  const EMOJI = "img, .emojik, [data-emoji]", SIGN_AT_END = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\uFE0F|\u20E3)$/u;
  const clean = text => (text || "").replace(/[\u200B\u2060\uFEFF]/g, "");
  function emojiBeforeCaret(box) {
    const sel = getSelection();
    if (!sel?.rangeCount || !sel.isCollapsed || !box.contains(sel.anchorNode)) return false;
    if (sel.anchorNode.parentElement?.closest(EMOJI) && box.contains(sel.anchorNode.parentElement.closest(EMOJI))) return sel.anchorOffset > 0;
    const range = document.createRange();
    range.selectNodeContents(box);
    range.setEnd(sel.anchorNode, sel.anchorOffset);
    let node = range.cloneContents();
    while (node) {
      const last = Array.from(node.childNodes).filter(n => n.nodeType === 3 ? clean(n.data) : n.nodeType === 1 && (n.tagName === "BR" || n.matches(EMOJI) || n.querySelector(EMOJI + ", br") || clean(n.textContent))).at(-1);
      if (!last || last.tagName === "BR") return false;
      if (last.nodeType === 3) return SIGN_AT_END.test(clean(last.data));
      if (last.matches(EMOJI)) return true;
      node = last;
    }
    return false;
  }
  const signOf = box => box.querySelectorAll(EMOJI).length + "|" + clean(box.textContent);
  const giveFocus = box => { try { (window.__wakMefOrigFocus || window.__wakNativeFocus || HTMLElement.prototype.focus).call(box, { preventScroll: true }); } catch (_) {} };
  function backspace(box) {
    const before = signOf(box);
    for (const type of ["keydown", "keyup"]) {
      const ev = new KeyboardEvent(type, { key: "Backspace", code: "Backspace", keyCode: 8, which: 8, bubbles: true, cancelable: true, composed: true });
      try { Object.defineProperty(ev, "keyCode", { get: () => 8 }); Object.defineProperty(ev, "which", { get: () => 8 }); } catch (_) {}
      ev.__wakEnterSynth = true;
      const active = document.activeElement;
      (active && box.contains(active) ? active : box).dispatchEvent(ev);
      if (type === "keydown" && ev.defaultPrevented) stats.emojiDeleted = (stats.emojiDeleted || 0) + 1;
      if (type === "keydown" && !ev.defaultPrevented && signOf(box) === before) {
        const bi = new InputEvent("beforeinput", { inputType: "deleteContentBackward", bubbles: true, cancelable: true, composed: true });
        bi.__wakEnterSynth = true;
        box.dispatchEvent(bi);
        if (!bi.defaultPrevented && signOf(box) === before) { logEvt("DEL", "bez skutku"); return false; }
      }
    }
    logEvt("DEL", "emotka");
    return true;
  }
  let press = null, holdFocusUntil = 0;
  function endPress() {
    const p = press;
    if (!p) return;
    press = null;
    clearTimeout(p.timer);
    if (!p.box.isConnected || signOf(p.box) !== p.sign) return; // skasowało się samo
    if (!p.box.contains(document.activeElement)) giveFocus(p.box);
    if (!emojiBeforeCaret(p.box)) { // kursor zginął razem z obrazkiem: był na końcu, więc tam wraca
      if (!p.end) return;
      const sel = getSelection();
      sel.selectAllChildren(p.box);
      sel.collapseToEnd();
    }
    backspace(p.box);
  }
  function startPress(box) {
    if (press && Date.now() - press.at < 25) return; // to samo naciśnięcie
    endPress();
    if (!emojiBeforeCaret(box)) return;
    const sel = getSelection(), rest = document.createRange();
    rest.selectNodeContents(box);
    rest.setStart(sel.anchorNode, sel.anchorOffset);
    const tail = rest.cloneContents();
    holdFocusUntil = Date.now() + 500;
    press = { box, at: Date.now(), sign: signOf(box), end: !clean(tail.textContent) && !tail.querySelector(EMOJI), timer: setTimeout(endPress, 80) };
  }
  window.addEventListener("keydown", e => {
    if (e.__wakEnterSynth || e.ctrlKey || e.metaKey || e.altKey || e.keyCode !== 229 && e.key !== "Unidentified") return;
    const box = getTargetComposeBox(e.target);
    if (box) startPress(box);
  }, true);
  window.addEventListener("beforeinput", e => {
    if (e.__wakEnterSynth) return;
    const type = e.inputType || "", box = getTargetComposeBox(e.target);
    if (!box) return;
    if (type.startsWith("delete")) { logEvt("BI", type); if (!press) startPress(box); }
    else if (press && !(type === "insertCompositionText" && !e.data)) { clearTimeout(press.timer); press = null; } // to była litera
  }, true);
  const forget = () => { if (press) { clearTimeout(press.timer); press = null; } holdFocusUntil = 0; };
  window.addEventListener("compositionstart", forget, true);
  window.addEventListener("touchstart", forget, { capture: true, passive: true });
  // Znikający obrazek potrafił zabrać kursor i klawiatura chowała się w trakcie kasowania.
  document.addEventListener("focusout", e => {
    const box = getTargetComposeBox(e.target);
    if (!box || e.relatedTarget || Date.now() > holdFocusUntil) return;
    queueMicrotask(() => { if (Date.now() <= holdFocusUntil && box.isConnected && (!document.activeElement || document.activeElement === document.body)) { logEvt("FOCUS", "oddany"); giveFocus(box); } });
  }, true);
  window.__wakBackspace = box => { const target = getTargetComposeBox(box); return !!target && backspace(target); };

  // Ustaw enterkeyhint="enter" na polu wiadomości, żeby klawiatura Androida wiedziała, że Enter to nowa linia
  document.addEventListener("focusin", e => {
    const compose = getTargetComposeBox(e.target);
    if (compose) ensureEnterKeyHint(compose);
  }, true);

  const hintObserver = new MutationObserver(() => {
    const footerBox = document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
    if (footerBox) ensureEnterKeyHint(footerBox);
  });

  window.__wakTypingLog = () => stats.recent.join(", "); // same rodzaje zdarzeń, bez treści
  window.__wakEnterDiag = () => {
    const footerBox = document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
    const info = {
      ...stats,
      isComposing,
      enterkeyhint: footerBox ? footerBox.getAttribute("enterkeyhint") : "no-box"
    };
    console.log("[WAk Enter Diag]", info);
    return info;
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    const footerBox = document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
    if (footerBox) ensureEnterKeyHint(footerBox);
    hintObserver.observe(document.body, { childList: true, subtree: true });
    console.log("[WAk Enter Newline Fix v1] Aktywny!");
  }

  start();
})();
