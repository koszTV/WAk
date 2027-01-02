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
    if (stats.recent.length > 40) stats.recent.shift();
    if (tag === "DEL") try { localStorage.setItem("wak_typing_log", new Date().toLocaleString("pl-PL") + " · " + stats.recent.join(", ") + (window.__wakFieldShape ? "\n  " + window.__wakFieldShape() : "")); } catch (_) {}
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
  // Kilka dróg do skasowania emotki, od najzwyklejszej. Po każdej patrzymy, czy coś ubyło. Skuteczna jest potem próbowana pierwsza.
  const pause = ms => new Promise(done => setTimeout(done, ms));
  const key = box => {
    for (const type of ["keydown", "keyup"]) {
      const ev = new KeyboardEvent(type, { key: "Backspace", code: "Backspace", keyCode: 8, which: 8, bubbles: true, cancelable: true, composed: true });
      try { Object.defineProperty(ev, "keyCode", { get: () => 8 }); Object.defineProperty(ev, "which", { get: () => 8 }); } catch (_) {}
      ev.__wakEnterSynth = true;
      const active = document.activeElement;
      (active && box.contains(active) ? active : box).dispatchEvent(ev);
    }
  };
  const wish = box => {
    const bi = new InputEvent("beforeinput", { inputType: "deleteContentBackward", bubbles: true, cancelable: true, composed: true });
    bi.__wakEnterSynth = true;
    box.dispatchEvent(bi);
  };
  const widen = async box => { getSelection().modify("extend", "backward", "character"); await pause(40); return !getSelection().isCollapsed; };
  /** Ostatnia droga: zdjąć ostatni znak wprost ze stanu edytora strony. Tylko gdy kursor stoi na końcu. */
  function byState(box) {
    const editor = box.__lexicalEditor;
    if (!editor?.getEditorState || !editor.parseEditorState || !editor.setEditorState || !caretAtEnd(box)) return;
    const json = editor.getEditorState().toJSON();
    const cut = node => {
      const kids = node.children;
      if (!kids?.length) return false;
      const last = kids.at(-1);
      if (last.children) return cut(last);
      const signs = typeof last.text === "string" ? Array.from(new Intl.Segmenter().segment(last.text), x => x.segment) : [];
      if (signs.length > 1) last.text = signs.slice(0, -1).join(""); else kids.pop();
      return true;
    };
    if (!cut(json.root)) return;
    editor.setEditorState(editor.parseEditorState(json));
    editor.focus?.(undefined, { defaultSelection: "rootEnd" });
  }
  const WAYS = {
    klawisz: key,
    prosba: wish,
    zaznaczenie: async box => { if (await widen(box)) { key(box); await pause(40); } },
    zaznaczenie2: async box => { if (await widen(box)) wish(box); },
    stan: byState,
    polecenie: () => { document.execCommand("delete"); }
  };
  let goodWay = "";
  try { goodWay = localStorage.getItem("wak_del_way") || ""; } catch (_) {}
  function caretAtEnd(box) {
    const sel = getSelection();
    if (!sel.rangeCount || !box.contains(sel.anchorNode)) return false;
    const rest = document.createRange();
    rest.selectNodeContents(box);
    rest.setStart(sel.focusNode, sel.focusOffset);
    const tail = rest.cloneContents();
    return !clean(tail.textContent) && !tail.querySelector(EMOJI);
  }
  function caretToEnd(box) { const sel = getSelection(); sel.selectAllChildren(box); sel.collapseToEnd(); }
  /** Kasuje jeden znak przed kursorem. atEnd: kursor był na końcu, więc gdy zginie, wraca na koniec. */
  async function backspace(box, atEnd) {
    await pause(20); // edytor strony najpierw oddaje obrazek, który wyjęła klawiatura
    const before = signOf(box);
    for (const name of [goodWay, ...Object.keys(WAYS).filter(n => n !== goodWay)]) {
      if (!WAYS[name] || !box.isConnected) continue;
      if (!box.contains(document.activeElement)) giveFocus(box);
      if (atEnd && (!getSelection().isCollapsed || !caretAtEnd(box))) { caretToEnd(box); await pause(30); }
      holdFocusUntil = Date.now() + 500;
      try { await WAYS[name](box); } catch (_) { logEvt("DEL", name + " błąd"); }
      await pause(45);
      if (signOf(box) !== before) {
        logEvt("DEL", name + " ok");
        if (goodWay !== name) { goodWay = name; try { localStorage.setItem("wak_del_way", name); } catch (_) {} }
        return true;
      }
      logEvt("DEL", name + " nic");
    }
    return false;
  }
  // Szybkie stukanie: kolejne kasowania czekają na swoją kolej.
  let queue = Promise.resolve(), queued = 0;
  function askBackspace(box, atEnd) {
    if (queued >= 6) return;
    queued++;
    queue = queue.then(() => backspace(box, atEnd)).catch(() => {}).then(() => { queued--; });
  }
  let press = null, holdFocusUntil = 0;
  function endPress() {
    const p = press;
    if (!p) return;
    press = null;
    clearTimeout(p.timer);
    if (!p.box.isConnected || signOf(p.box) !== p.sign) { logEvt("DEL", "samo"); return; } // skasowało się bez pomocy
    if (!p.end && !emojiBeforeCaret(p.box)) return;
    askBackspace(p.box, p.end);
  }
  function startPress(box) {
    if (press && Date.now() - press.at < 25) return; // to samo naciśnięcie
    endPress();
    if (queued) { askBackspace(box, true); press = null; return; } // poprzednie jeszcze trwa
    if (!emojiBeforeCaret(box)) { logEvt("K", "przed kursorem nie emotka"); return; }
    holdFocusUntil = Date.now() + 500;
    press = { box, at: Date.now(), sign: signOf(box), end: caretAtEnd(box), timer: setTimeout(endPress, 80) };
  }
  window.addEventListener("keydown", e => {
    if (e.__wakEnterSynth || e.ctrlKey || e.metaKey || e.altKey || e.keyCode !== 229 && e.key !== "Unidentified" && e.key !== "Backspace") return;
    const box = getTargetComposeBox(e.target);
    if (!box) return;
    logEvt("K", e.key === "Backspace" ? "Backspace" : "229");
    startPress(box);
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
  window.__wakBackspace = box => { const target = getTargetComposeBox(box); if (!target || !hasEmojiOrText(target)) return false; askBackspace(target, caretAtEnd(target)); return true; };
  const hasEmojiOrText = box => !!clean(box.textContent) || !!box.querySelector(EMOJI);
  /** Budowa pola do raportu: same znaczniki, klasa emotki i długości, bez treści. */
  window.__wakFieldShape = () => {
    const box = document.querySelector('#main footer [contenteditable="true"]'), out = [];
    const walk = (el, deep) => { for (const n of el.childNodes) { if (out.length > 24) return; if (n.nodeType === 3) out.push(">".repeat(deep) + "tekst " + n.data.length); else if (n.nodeType === 1) { out.push(">".repeat(deep) + n.tagName.toLowerCase() + (n.matches(EMOJI) ? " emotka" : "") + (n.getAttribute("contenteditable") ? " ce=" + n.getAttribute("contenteditable") : "") + " " + Array.from(n.attributes, a => a.name).slice(0, 6).join(",")); walk(n, deep + 1); } } };
    if (box) walk(box, 1);
    return box ? (box.__lexicalEditor ? "edytor dostępny; " : "edytor ukryty; ") + out.join(" ") : "";
  };

  // 4. DOTKNIĘCIE POLA = KURSOR I KLAWIATURA
  // Po wysłaniu pliku kilka skryptów pilnuje, żeby klawiatura nie wyskoczyła sama. Gdy dotykasz pola, Twój palec jest ważniejszy:
  // przez chwilę nikt nie zabiera kursora, a jeśli mimo to go nie ma, stawiamy go sami. Kto przeszkadzał, trafia do raportu.
  const nativeBlur = HTMLElement.prototype.blur;
  let want = null;
  const fieldNow = () => document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"], #main footer [contenteditable]');
  const describe = el => {
    if (!el || el.nodeType !== 1) return "nic";
    const r = el.getBoundingClientRect(), id = /^(wak|main|side|app|pane)/.test(el.id) ? "#" + el.id : "";
    return el.tagName.toLowerCase() + id + (el.getAttribute("role") ? "[" + el.getAttribute("role").slice(0, 16) + "]" : "") + " " + Array.from(el.attributes, a => a.name).filter(n => n.startsWith("data-wak") || n === "inert" || n === "aria-hidden").join(" ") + " " + [r.left, r.top, r.width, r.height].map(Math.round).join(",");
  };
  const caller = () => (new Error().stack || "").split("\n").slice(3, 7).map(l => (l.match(/at (?:async )?([\w$.<>]+)/) || [])[1]).filter(n => n && !/^(https?|HTML)/.test(n)).join("<") || "?";
  const note = text => { if (want && want.notes.length < 14 && want.notes.at(-1) !== text) want.notes.push(text); };
  const wanted = box => want && want.box === box && Date.now() < want.until;
  function shield(box) {
    if (box.__wakShield) return;
    box.__wakShield = true;
    box.blur = function () { if (wanted(box)) { note("zabranie kursora zatrzymane: " + caller()); return; } return nativeBlur.call(this); };
    box.setAttribute = function (name, value) { if (name === "inputmode" && value === "none" && wanted(box)) { note("blokada klawiatury zatrzymana: " + caller()); return; } return Element.prototype.setAttribute.call(this, name, value); };
  }
  /** Czy nad polem leży coś, co naprawdę widać. Niewidoczna resztka po podglądzie się nie liczy. */
  function covered(target, footer) {
    for (let el = target; el && !el.contains(footer); el = el.parentElement) {
      if (el.id.startsWith("wak-") || el.matches('[role="dialog"], [data-wak-emoji-panel], [data-animate-modal-popup="true"], img, video, canvas, svg, button, input')) return true;
      const cs = getComputedStyle(el), alpha = (cs.backgroundColor.match(/^rgba\([^)]*,\s*([\d.]+)\)$/) || [])[1];
      if (cs.opacity > 0.05 && (cs.backgroundImage !== "none" || !(alpha !== undefined && Number(alpha) < 0.05))) return true;
    }
    return !!target.textContent?.trim();
  }
  let tallest = 0;
  const highNow = () => { const h = Math.round(window.visualViewport?.height || innerHeight); tallest = Math.max(tallest, h); return h; };
  highNow();
  window.addEventListener("touchstart", e => {
    want = null;
    const t = e.touches?.length === 1 && e.touches[0], box = t && fieldNow(), footer = box?.closest("footer");
    if (!footer || !(e.target instanceof Element)) return;
    const r = box.getBoundingClientRect(), row = footer.getBoundingClientRect();
    if (r.width < 40 || t.clientX < r.left - 6 || t.clientX > r.right + 6 || t.clientY < Math.min(r.top, row.bottom - 62) - 4 || t.clientY > Math.max(r.bottom, row.bottom) + 2) return;
    if (footer.contains(e.target) ? e.target.closest('button, [role="button"], a') : !e.target.contains(footer) && covered(e.target, footer)) return;
    want = { box, x: t.clientX, y: t.clientY, until: Date.now() + 2500, notes: [], turns: 0, high: highNow(), again: false };
    shield(box);
    if (!footer.contains(e.target)) note("nad polem leży " + describe(e.target));
  }, { capture: true, passive: true });
  window.addEventListener("touchmove", e => { const t = e.touches?.[0]; if (want && t && Math.hypot(t.clientX - want.x, t.clientY - want.y) > 12) want = null; }, { capture: true, passive: true });
  window.addEventListener("touchend", () => {
    const mine = want;
    if (!mine) return;
    for (const ms of [70, 260, 600, 1000]) setTimeout(() => { if (want === mine) keepField(ms); }, ms);
  }, { capture: true, passive: true });
  function keepField(ms) {
    if (!want.box.isConnected) { const box = fieldNow(); if (!box) return; note("pole narysowane od nowa"); want.box = box; shield(box); }
    const box = want.box, stiff = box.closest("[inert]");
    if (stiff) { note("wyłączone: " + describe(stiff)); stiff.inert = false; }
    if (box.getAttribute("inputmode") === "none") { note("klawiatura była zablokowana"); box.removeAttribute("inputmode"); }
    if (!box.isContentEditable) note("pole nie przyjmuje tekstu: " + box.getAttribute("contenteditable"));
    if (!box.contains(document.activeElement)) {
      note("brak kursora po " + ms + " ms, jest w: " + describe(document.activeElement));
      giveFocus(box);
      if (box.contains(document.activeElement) && !box.contains(getSelection().anchorNode)) { const sel = getSelection(); sel.selectAllChildren(box); sel.collapseToEnd(); }
    } else if (ms >= 1000 && !want.again && highNow() > tallest - 90) {
      want.again = true;
      note("kursor jest, klawiatury brak");
      nativeBlur.call(box);
      giveFocus(box);
    }
    if (ms < 1000 || !want.notes.length) return;
    logEvt("POLE", box.contains(document.activeElement) ? "naprawione" : "bez kursora");
    const text = new Date().toLocaleString("pl-PL") + " · " + (box.contains(document.activeElement) ? "naprawione" : "NIE DZIAŁA") + " · okno " + want.high + "→" + highNow() + "\n " + want.notes.join("\n ") + "\n klasy: " + Array.from(document.documentElement.classList).filter(c => c.startsWith("wak-")).join(" ");
    try { const old = JSON.parse(localStorage.getItem("wak_field_notes") || "[]"); localStorage.setItem("wak_field_notes", JSON.stringify([text.slice(0, 2500), ...old].slice(0, 4))); } catch (_) {}
  }
  document.addEventListener("focusout", e => {
    if (!want || e.target !== want.box || Date.now() > want.until || want.turns >= 4 || want.again) return;
    const mine = want, to = e.relatedTarget;
    setTimeout(() => {
      if (want !== mine || mine.box.contains(document.activeElement)) return;
      mine.turns++;
      note("kursor przeszedł do: " + describe(to || document.activeElement));
      giveFocus(mine.box);
    }, 0);
  }, true);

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
