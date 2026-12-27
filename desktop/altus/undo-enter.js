  // ------------------------------------------------------------- komputer: Enter (dokładane przez desktop/altus/build.mjs)
  // Na komputerze wysyła się Enterem, więc on też czeka. Gdy nie ma pewności, Enter działa jak zawsze.
  const CHOOSING = /(^|\s)[@:/][\p{L}\d_+-]*$/u; // otwarta lista wzmianek, emoji albo poleceń: tam Enter wybiera
  let typed = "", typing = 0;
  /** Zacząłeś następną wiadomość: poprzednia wychodzi od razu, a nowe litery wchodzą do pustego pola. */
  function putTyped(tries) {
    const box = field();
    if (box && hasContent(box) && tries > 0) { typing = setTimeout(putTyped, 15, tries - 1); return; }
    typing = 0;
    const text = typed; typed = "";
    if (!box || !text) return;
    box.focus({ preventScroll: true });
    try { document.execCommand("insertText", false, text); } catch (_) {}
  }
  /** Do raportu: co się stało z Enterem. Bez treści. */
  const why = text => { const log = window.__wakDesktop.log; log.push(new Date().toTimeString().slice(0, 8) + " " + text); if (log.length > 12) log.shift(); };
  window.__wakDesktop.keys.push(e => {
    if (e.key === "Enter" || e.key === "Escape" && wait) why(e.key + (wait ? " podczas czekania" : "") + (e.isTrusted ? "" : " sztuczny"));
    const box = field(), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (wait && e.key === "Escape") { eat(); stop(); return; }
    if (!box || !(box === e.target || box.contains(e.target)) || e.isComposing || e.keyCode === 229) return;
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey || e.getModifierState?.("AltGraph"); // ą, ę, ł
    if (typing) { if (plain && e.key.length === 1) { eat(); typed += e.key; } else if (e.key === "Enter") eat(); return; }
    if (wait && wait.box === box && plain && e.key.length === 1) { eat(); typed = e.key; sendNow(); typing = setTimeout(putTyped, 15, 40); return; }
    if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (window.__wakDesktop.cfg.enter === false) { why("wyłączone"); return; }
    if (wait && wait.box === box) { eat(); sendNow(); return; }
    if (!hasContent(box)) { why("puste pole"); return; }
    if (!sendButton()) { why("nie ma przycisku Wyślij"); return; }
    if (CHOOSING.test(String(box.innerText || "").replace(/\n+$/, ""))) { why("lista podpowiedzi"); return; }
    eat();
    begin(box);
    why("czeka");
  });

