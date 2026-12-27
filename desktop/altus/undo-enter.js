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
  window.addEventListener("keydown", e => {
    const box = field(), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (wait && e.key === "Escape") { eat(); stop(); return; }
    if (!box || !(box === e.target || box.contains(e.target)) || e.isComposing || e.keyCode === 229) return;
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey || e.getModifierState?.("AltGraph"); // ą, ę, ł
    if (typing) { if (plain && e.key.length === 1) { eat(); typed += e.key; } else if (e.key === "Enter") eat(); return; }
    if (wait && wait.box === box && plain && e.key.length === 1) { eat(); typed = e.key; sendNow(); typing = setTimeout(putTyped, 15, 40); return; }
    if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat || window.__wakDesktop?.enter === false) return;
    if (wait && wait.box === box) { eat(); sendNow(); return; }
    if (!hasContent(box) || !sendButton() || CHOOSING.test(String(box.innerText || "").replace(/\n+$/, ""))) return;
    eat();
    begin(box);
  }, true);

