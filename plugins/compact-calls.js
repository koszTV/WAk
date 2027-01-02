/* Małe wpisy o rozmowach głosowych i wideo, jak w zwykłym WhatsAppie: ikona, tytuł, a pod nim czas trwania i godzina w jednej linii.
 * Budowa strony bywa różna, więc po zmianie skrypt mierzy efekt. Gdy coś się ucina albo nakłada, wraca oryginał. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakCompactCallsV1) return;
  window.__wakCompactCallsV1 = true;

  const TITLE = /^(?:(?:nieodebran[ae]|odrzucon[ae]|anulowan[ae]|missed|declined)\s+)?(?:(?:grupow[ae]|group)\s+)?(?:(?:rozmowa|połączenie)\s+(?:głosow[ae]|wideo|grupow[ae])|(?:voice|video|audio)\s+call)$/i;
  const MAYBE = /rozmowa|połączenie|call/i, TIME = /^\d{1,2}[:.]\d{2}(?:\s?[ap]\.?m\.?)?$/i;
  const ATTR = "data-wak-call"; // box, wrap, card, col, icon, title, sub, time, base

  const style = document.createElement("style");
  const is = part => `#main [${ATTR}~="${part}"]`;
  style.textContent = `
    ${is("box")}{width:fit-content !important;min-width:0 !important;max-width:calc(100vw - 56px) !important;height:auto !important;min-height:0 !important;padding:0 !important}
    ${is("out")}{margin-left:auto !important;margin-right:0 !important}
    ${is("wrap")}{width:auto !important;min-width:0 !important;max-width:none !important;height:auto !important;min-height:0 !important;margin:0 !important;padding:0 !important;border:0 !important}
    ${is("plain")}{background:none !important;box-shadow:none !important}
    ${is("card")}{padding:7px 10px 7px 8px !important;gap:0 !important;align-items:center !important}
    ${is("col")}{padding:0 !important;margin:0 !important;min-width:0 !important;min-height:0 !important;height:auto !important;gap:0 !important;line-height:17px !important}
    ${is("icon")}{width:36px !important;height:36px !important;min-width:36px !important;min-height:36px !important;flex:0 0 36px !important;margin:0 10px 0 0 !important;padding:0 !important;display:flex !important;align-items:center !important;justify-content:center !important}
    ${is("icon")} svg{width:20px !important;height:20px !important;display:block !important}
    ${is("icon")} [data-icon]{line-height:0 !important}
    ${is("title")}{font-size:15px !important;line-height:20px !important;margin:0 !important;padding:0 var(--wak-call-time,0px) 0 0 !important;white-space:nowrap !important}
    ${is("sub")}{font-size:13px !important;line-height:17px !important;margin:0 !important;padding:0 var(--wak-call-time,0px) 0 0 !important;white-space:nowrap !important}
    ${is("base")}{position:relative !important}
    ${is("time")}{position:absolute !important;inset:auto 10px 7px auto !important;width:auto !important;height:17px !important;min-height:0 !important;margin:0 !important;padding:0 !important;display:flex !important;align-items:center !important}`;
  (document.head || document.documentElement).append(style);

  const add = (el, part) => { const now = (el.getAttribute(ATTR) || "").split(" ").filter(Boolean); if (!now.includes(part)) el.setAttribute(ATTR, [...now, part].join(" ")); };
  const rectOfText = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
  const apart = (a, b) => a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
  const within = (a, b) => a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
  const paints = el => { const c = getComputedStyle(el); return c.backgroundImage !== "none" || !/^(?:transparent|rgba\(.*,\s*0\))$/.test(c.backgroundColor); };
  function texts(root) {
    const out = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode()) && out.length < 14;) { const text = n.data.trim(); if (text && n.parentElement.getClientRects().length) out.push({ text, el: n.parentElement }); }
    return out;
  }

  /** Części wpisu albo null, gdy to nie jest wpis o rozmowie w znanym układzie. */
  function parts(row) {
    const all = texts(row), head = all.find(t => TITLE.test(t.text.replace(/\s+/g, " ")));
    if (!head) return null;
    if (head.el.closest('.selectable-text, [contenteditable], [data-testid*="quoted" i], [aria-label*="cytowan" i]')) return null; // ktoś to tylko napisał
    const rowRect = row.getBoundingClientRect();
    let card = head.el;
    for (let i = 0; card && card !== row && !card.querySelector("svg, [data-icon]"); i++, card = card.parentElement) if (i > 7) return null;
    if (!card || card === row) return null;
    const glyph = card.querySelector("svg, [data-icon]");
    let icon = glyph;
    for (let el = glyph.parentElement; el && el !== card && !el.contains(head.el); el = el.parentElement) {
      const r = el.getBoundingClientRect();
      if (r.width > 64 || r.height > 64 || Math.abs(r.width - r.height) > 6) break;
      icon = el;
    }
    const stamp = all.filter(t => TIME.test(t.text)).pop();
    if (!stamp || stamp.el === head.el) return null;
    const sub = all.find(t => t !== head && t !== stamp && card.contains(t.el) && !icon.contains(t.el));
    let base = card;
    while (base && base !== row && !base.contains(stamp.el)) base = base.parentElement;
    if (!base || base === row) return null;
    let time = stamp.el;
    while (time.parentElement !== base && !time.parentElement.contains(head.el) && !(sub && time.parentElement.contains(sub.el))) time = time.parentElement;
    if (time.contains(head.el) || (sub && time.contains(sub.el))) return null;
    let box = base;
    for (let el = base.parentElement; el && el !== row; el = el.parentElement) { if (el.getBoundingClientRect().width >= rowRect.width * .965) break; box = el; }
    if (box.getBoundingClientRect().width >= rowRect.width * .965) return null;
    return { row, card, icon, title: head.el, sub: sub?.el, time, stamp: stamp.el, base, box };
  }

  const refused = new WeakSet();
  let told = false;
  /** Raz do konsoli: sama budowa wpisu (znaczniki i wymiary), bez tekstu i numerów. */
  function tell(row) {
    if (told) return;
    told = true;
    const out = [], walk = (el, depth) => {
      if (out.length >= 40) return;
      const r = el.getBoundingClientRect(), c = getComputedStyle(el);
      out.push(depth + el.tagName.toLowerCase() + Math.round(r.width) + "x" + Math.round(r.height) + (c.position === "static" ? "" : c.position[0]) + (c.display === "flex" ? "F" : c.display === "grid" ? "G" : ""));
      if (el.tagName !== "svg") for (const child of el.children) walk(child, depth + 1);
    };
    walk(row, 0);
    console.info("[WAk] Wpis o rozmowie ma nieznany układ, zostaje duży: " + out.join(" "));
  }
  function shrink(row) {
    const p = parts(row);
    if (!p) {
      if (row.offsetHeight > 70 && row.querySelector("svg") && texts(row).some(t => TITLE.test(t.text) && !t.el.closest(".selectable-text"))) { tell(row); refused.add(row); }
      return;
    }
    const before = p.box.getBoundingClientRect(), rowRect = row.getBoundingClientRect();
    if (before.width < 60 || before.height < 30) return; // jeszcze nieułożony
    const out = rowRect.right - before.right < before.left - rowRect.left;
    const touched = [];
    // Kolor dymka zostaje: tło traci tylko to, co leży wewnątrz zewnętrznego pomalowanego elementu.
    let painted = null;
    for (let el = p.card; el; el = el === p.box ? null : el.parentElement) if (paints(el)) painted = el;
    const inner = el => !!painted && el !== painted && painted.contains(el);
    const mark = (el, part) => { add(el, part); touched.push(el); };
    const timeWidth = Math.ceil(rectOfText(p.stamp).width);
    for (let el = p.card.parentElement; el && p.box.contains(el) && el !== p.box; el = el.parentElement) { mark(el, "wrap"); if (inner(el)) mark(el, "plain"); }
    for (const from of [p.title, p.sub]) for (let el = from?.parentElement; el && el !== p.card && p.card.contains(el); el = el.parentElement) { mark(el, "col"); if (inner(el)) mark(el, "plain"); }
    if (p.card !== p.box) { mark(p.card, "wrap"); if (inner(p.card)) mark(p.card, "plain"); }
    mark(p.card, "card"); mark(p.box, "box"); if (out) mark(p.box, "out");
    mark(p.icon, "icon"); mark(p.title, "title"); if (p.sub) mark(p.sub, "sub");
    mark(p.base, "base"); mark(p.time, "time");
    (p.sub || p.title).style.setProperty("--wak-call-time", timeWidth + 12 + "px");

    const now = p.box.getBoundingClientRect(), title = rectOfText(p.title), sub = p.sub && rectOfText(p.sub), time = rectOfText(p.stamp), icon = p.icon.getBoundingClientRect();
    const good = now.width >= 110 && now.width < before.width && now.height < before.height && now.height >= 36 &&
      [title, sub, time, icon].every(r => !r || (r.width > 0 && within(r, now))) &&
      apart(title, icon) && apart(title, time) && (!sub || (apart(sub, time) && apart(sub, title) && apart(sub, icon) && Math.abs(sub.bottom - time.bottom) <= 6)) && apart(time, icon) &&
      Math.abs(out ? now.right - before.right : now.left - before.left) <= 4;
    if (good) { row.setAttribute("data-wak-call-row", "1"); return; }
    touched.forEach(el => el.removeAttribute(ATTR));
    (p.sub || p.title).style.removeProperty("--wak-call-time");
    refused.add(row);
    tell(row);
  }
  function scan() {
    const main = document.getElementById("main");
    if (!main || !main.offsetWidth) return;
    for (const item of main.querySelectorAll("[data-id]")) {
      const row = item.closest('#main [role="row"]') || item;
      if (refused.has(row)) continue;
      const text = row.textContent;
      if (text.length > 160 || !MAYBE.test(text)) continue;
      // Strona mogła podmienić wnętrze już zmniejszonego wpisu.
      if (row.hasAttribute("data-wak-call-row") && row.querySelector(`[${ATTR}~="title"]`) && row.querySelector(`[${ATTR}~="time"]`)) continue;
      try { shrink(row); } catch (_) { refused.add(row); }
    }
  }
  let queued = 0, last = -999;
  // Pierwsza zmiana jest poprawiana jeszcze przed narysowaniem, inaczej duży wpis mignie po otwarciu czatu.
  const now = () => { last = performance.now(); scan(); };
  const later = () => { if (performance.now() - last > 120) now(); else queued ||= setTimeout(() => { queued = 0; now(); }, 60); };
  const CALL = /rozmowa (?:głosowa|wideo)|połączenie|\bcall\b/i;
  new MutationObserver(list => {
    if (list.some(m => Array.from(m.addedNodes).some(n => n.nodeType === 1 && (n.id === "main" || (m.target.closest?.("#main") && CALL.test(n.textContent)))))) later();
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("wak-screen", now);
  setInterval(() => { if (!document.hidden) scan(); }, 1500); // rozmowa bywa ułożona dopiero po pokazaniu
  scan();
})();
