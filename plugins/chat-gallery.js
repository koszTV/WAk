/* Galeria czatu: zdjęcia, filmy, głosówki, linki i pliki z jednej rozmowy, poukładane miesiącami.
 * Czyta to, co WhatsApp ma już w telefonie. Niczego nie wysyła i nie zapisuje. Wiadomości jednorazowych nie pokazuje. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakChatGallery) return;
  window.__wakChatGallery = true;

  const FILE = "chat-gallery.js", ITEM = "wak-gal-item", root = document.documentElement;
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };
  const load = name => { try { return window.require?.(name) || null; } catch (_) { return null; } };
  const strId = id => String(id?._serialized || id?.toString?.() || "");
  const activeChat = () => { const c = load("WAWebCollections")?.Chat?.getActive?.(); return c?.id ? c : null; };
  const pause = ms => new Promise(ok => setTimeout(ok, ms));

  // ------------------------------------------------------------- skąd brać
  const plain = m => !!m?.id && !m.isViewOnce && !m.isCarouselCard && m.type !== "revoked";
  const wrap = (all, load1, before, fits) => ({ list: () => all.toArray().filter(m => plain(m) && fits(m)), more: () => load1(all), left: () => all[before] !== false });
  const oldest = all => all.toArray().reduce((a, m) => !a || m.t < a.t ? m : a, null);
  const SOURCES = {
    media: chat => wrap(chat.getMediaMsgs(), a => a.queryMedia({ chat, msg: oldest(a) || undefined }), "hasMediaBefore", m => m.type === "image" || m.type === "video"),
    links: chat => wrap(chat.getLinkMsgs(), a => a.queryLinks(chat, oldest(a) || undefined), "hasLinkBefore", m => urlOf(m)),
    docs: chat => wrap(chat.getDocMsgs(), a => a.queryDocs(chat, oldest(a) || undefined), "hasDocBefore", () => true),
    voice
  };
  /** Głosówek WhatsApp nie zbiera osobno. Przeglądamy starsze wiadomości z pamięci strony, tak jak on przegląda linki, bez dokładania ich do otwartej rozmowy. */
  function voice(chat) {
    const found = new Map(), is = m => m.type === "ptt" || m.type === "audio", keep = list => list.forEach(m => { if (m?.id && is(m)) found.set(strId(m.id), m); });
    const first = chat.msgs?.getModelsArray?.() || chat.msgs?.toArray?.() || [];
    keep(first);
    let anchor = first[0]?.id, left = !!anchor;
    return {
      list: () => [...found.values()].filter(plain), left: () => left,
      async more() {
        const find = load("WAWebDBMessageFindLocal")?.msgFindByDirection, all = load("WAWebMsgCollection")?.MsgCollection, key = load("WAWebMsgKey");
        if (!anchor || typeof find !== "function" || !all?.processMultipleMessages) { left = false; return; }
        const PAGE = 200, got = await find({ direction: "before", anchor, count: PAGE }), raw = Array.isArray(got) ? got : got?.messages || [];
        if (raw.length < PAGE) left = false;
        if (!raw.length) return;
        const last = raw.reduce((a, m) => m.t < a.t ? m : a).id, next = typeof last === "string" ? (key?.default || key)?.fromString?.(last) : last;
        if (!next || strId(next) === strId(anchor)) left = false; else anchor = next;
        const mine = raw.filter(is);
        if (mine.length) keep(await all.processMultipleMessages(undefined, mine, { add: "search" }, "msgCollectionQueryMedia") || []);
      }
    };
  }
  const urlOf = m => {
    const text = [m.matchedText, m.body, m.caption].find(s => typeof s === "string" && /https?:\/\/|www\./i.test(s)) || "";
    let url = /(?:https?:\/\/|www\.)[^\s<>"]+/i.exec(text)?.[0].replace(/[.,;:!?)\]}'"]+$/, "") || "";
    if (/^www\./i.test(url)) url = "https://" + url;
    try { return /^https?:$/.test(new URL(url).protocol) ? url : ""; } catch (_) { return ""; }
  };
  const cached = m => { try { const c = load("WAWebMediaInMemoryBlobCache")?.InMemoryMediaBlobCache; return m.filehash && c?.has(m.filehash) && c.get(m.filehash) || m.mediaData?.mediaBlob?.forceToBlob?.() || null; } catch (_) { return null; } };
  async function file(m, asked) {
    const now = cached(m);
    if (now) return now;
    await m.downloadMedia?.({ downloadEvenIfExpensive: asked, isUserInitiated: asked, rmrReason: asked ? 3 : 15 });
    for (let i = 0; i < (asked ? 20 : 4); i++) { const got = cached(m); if (got) return got; await pause(150); }
    return null;
  }
  const small = m => {
    const p = m.mediaData?.preview;
    try { const b = p?.getBase64?.(); if (b) return "data:image/jpeg;base64," + b; const u = p?.url?.(); if (u) return u; } catch (_) {}
    return typeof m.body === "string" && m.body.length > 60 && /^[\w+/=]+$/.test(m.body) ? "data:image/jpeg;base64," + m.body : "";
  };
  const monthOf = m => { const d = new Date(m.t * 1000); return d.getFullYear() * 12 + d.getMonth(); };
  const monthName = n => new Date(Math.floor(n / 12), n % 12, 1).toLocaleDateString("pl-PL", { month: "long", year: "numeric" });
  const clock = s => { s = Math.max(0, Math.round(Number(s) || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const when = m => new Date(m.t * 1000).toLocaleString("pl-PL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const size = n => n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : n > 0 ? Math.max(1, Math.round(n / 1024)) + " kB" : "";
  function author(m) {
    if (m.id?.fromMe) return "Ty";
    const c = m.senderObj; // w grupie warto wiedzieć, kto wysłał
    return c?.name || c?.shortName || c?.pushname || "";
  }

  // ------------------------------------------------------------- okno
  const TABS = [["media", "Zdjęcia i filmy"], ["voice", "Głosówki"], ["links", "Linki"], ["docs", "Pliki"]];
  const NONE = { media: "Nie ma tu zdjęć ani filmów.", voice: "Nie ma tu głosówek.", links: "Nie ma tu linków.", docs: "Nie ma tu plików." };
  let g = null;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids.filter(k => k != null));
    return el;
  };
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}[hidden]{display:none !important}
    .all{position:fixed;inset:0;z-index:2147483646;background:#0b1114;color:#f1f5f7;display:flex;flex-direction:column;touch-action:pan-y}
    header{display:flex;align-items:center;min-height:56px;padding:0 6px 0 16px}h2{flex:1;min-width:0;margin:0;font-size:18px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    button{border:0;background:none;color:#f1f5f7;min-height:44px;min-width:44px;font-size:14px;border-radius:12px;padding:0 12px}button:active{background:#26333c}button:focus-visible{outline:2px solid #7dd3fc;outline-offset:-2px}
    .strip{display:flex;gap:6px;overflow-x:auto;flex:0 0 auto;padding:0 12px 8px;scrollbar-width:none;touch-action:pan-x}.strip::-webkit-scrollbar{display:none}
    .strip button{flex:0 0 auto;background:#182127;white-space:nowrap}.strip button[aria-pressed=true]{background:#7dd3fc;color:#08202e;font-weight:600}.months button{min-height:36px;font-size:13px}
    .body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 2px 24px}
    h3{margin:14px 12px 8px;font-size:14px;font-weight:600;color:#aebac1}h3::first-letter{text-transform:uppercase}
    .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}.pic{position:relative;aspect-ratio:1;padding:0;border-radius:0;background:#182127;overflow:hidden}
    .pic img{width:100%;height:100%;object-fit:cover;display:block}.pic span{position:absolute;left:6px;bottom:5px;font-size:12px;text-shadow:0 1px 3px #000,0 0 2px #000}
    .line{display:flex;align-items:center;gap:8px;margin:0 10px 8px;padding:6px 6px 6px 12px;background:#182127;border-radius:14px}
    .line>div{flex:1;min-width:0}.line b{display:block;font-size:15px;font-weight:500;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}.line small{font-size:12.5px;color:#aebac1}
    .line audio{width:100%;height:40px;margin-top:6px}.go{color:#7dd3fc;font-weight:600}
    .note{text-align:center;padding:26px 20px;font-size:14px;color:#aebac1;margin:0}.note button{color:#7dd3fc;font-weight:600}
    .view{position:absolute;inset:0;background:#000;display:flex;flex-direction:column}.view .stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;touch-action:none}
    .view img,.view video{max-width:100%;max-height:100%;object-fit:contain}.view .low{display:flex;align-items:center;gap:4px;padding:6px 8px 12px}.view .low span{flex:1;font-size:13px;color:#c3ced5;padding-left:8px}`;
  function open() {
    const chat = activeChat();
    if (!chat || typeof chat.getMediaMsgs !== "function") { toast(chat ? "WhatsApp zmienił budowę i galeria na razie nie działa" : "Otwórz rozmowę, dotknij ⋮ i wybierz „Galeria czatu”"); return; }
    close();
    const host = make("div", { id: "wak-chat-gallery" }), shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
    sheet.textContent = CSS;
    const title = document.querySelector("#main header span[title]")?.getAttribute("title") || "Galeria czatu";
    g = { host, chat, tab: "media", month: null, sources: {}, urls: new Map(), busy: false, view: null, wait: [], going: 0 };
    g.tabs = make("div", { class: "strip" }, ...TABS.map(([id, name]) => make("button", { type: "button", "data-tab": id, onclick: () => { stopVoice(); g.tab = id; g.month = null; g.body.scrollTop = 0; start(); } }, name)));
    g.months = make("div", { class: "strip months" });
    g.body = make("div", { class: "body" });
    g.all = make("div", { class: "all", role: "dialog", "aria-modal": "true", "aria-label": "Galeria czatu" },
      make("header", {}, make("h2", {}, title), make("button", { type: "button", "data-act": "close", "aria-label": "Zamknij galerię", onclick: close }, "✕")), g.tabs, g.months, g.body);
    g.body.addEventListener("scroll", () => { if (g.body.scrollTop + g.body.clientHeight > g.body.scrollHeight - 500) more(); }, { passive: true });
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "pointermove", "touchstart", "touchmove", "touchend", "wheel", "keydown", "keyup", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
    g.eye = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { g?.eye.unobserve(e.target); sharpen(e.target); } }, { root: g.body, rootMargin: "200px" });
    shadow.append(sheet, g.all);
    root.append(host);
    try { window.WAk?.setOverlayOpen?.(true); } catch (_) {}
    hookBack();
    start();
  }
  function close() {
    if (!g) return;
    const was = g; g = null;
    was.eye.disconnect(); was.host.remove();
    was.urls.forEach(u => URL.revokeObjectURL(u));
    try { window.WAk?.setOverlayOpen?.(window.__wakHubInList?.() === true); } catch (_) {}
  }
  const stopVoice = () => g?.body.querySelectorAll("audio").forEach(a => a.pause());
  const link = (m, blob) => { const id = strId(m.id); if (!g.urls.has(id)) g.urls.set(id, URL.createObjectURL(blob)); return g.urls.get(id); };
  function source() { return g.sources[g.tab] ||= SOURCES[g.tab](g.chat); }
  function start() {
    for (const b of g.tabs.children) b.setAttribute("aria-pressed", String(b.dataset.tab === g.tab));
    draw();
    more();
  }
  /** Dokłada starsze, aż ekran jest pełny. Wybrany miesiąc wczytuje do końca. */
  async function more() {
    if (!g || g.busy) return;
    const mine = g, tab = g.tab;
    let src;
    try { src = source(); } catch (_) { note("WhatsApp zmienił budowę i ta część galerii na razie nie działa."); return; }
    if (!src.left()) { draw(); return; }
    mine.busy = true;
    try {
      for (let i = 0; i < 12 && src.left(); i++) {
        const before = src.list().length;
        await src.more();
        if (g !== mine || mine.tab !== tab) return;
        const list = src.list();
        if (list.length !== before || !src.left()) draw();
        const last = list.length ? Math.min(...list.map(monthOf)) : null;
        const full = mine.month != null ? last != null && last < mine.month : list.length > before && mine.body.scrollHeight > mine.body.clientHeight + 600;
        if (full) break;
      }
    } catch (_) { if (g === mine) mine.failed = true; }
    finally {
      mine.busy = false;
      if (g === mine) { if (mine.tab !== tab) more(); else draw(); }
    }
  }
  const note = text => g.body.replaceChildren(make("p", { class: "note" }, text));
  function draw() {
    if (!g) return;
    let src; try { src = source(); } catch (_) { return; }
    const every = [...src.list()].sort((a, b) => b.t - a.t), months = [...new Set(every.map(monthOf))];
    if (g.month != null && !months.includes(g.month)) months.push(g.month);
    const key = g.tab + "|" + g.month + "|" + every.map(m => strId(m.id)).join() + "|" + src.left() + g.busy + !!g.failed;
    if (key === g.drawn) return;
    g.drawn = key;
    const chips = [make("button", { type: "button", "aria-pressed": String(g.month == null), onclick: () => pick(null) }, "Wszystkie"), ...months.map(n => make("button", { type: "button", "data-month": n, "aria-pressed": String(g.month === n), onclick: () => pick(n) }, monthName(n)))];
    if (src.left() && months.length) chips.push(make("button", { type: "button", "data-act": "older", onclick: () => { g.month = null; g.drawn = ""; more(); } }, "Starsze…"));
    const left = g.months.scrollLeft;
    g.months.hidden = !months.length;
    g.months.replaceChildren(...chips); g.months.scrollLeft = left;
    const list = g.month == null ? every : every.filter(m => monthOf(m) === g.month);
    g.list = list;
    // Kafelki zostają te same, więc dokładanie starszych nie miga i nie przerywa odtwarzania.
    const old = new Map(Array.from(g.body.querySelectorAll("[data-gid]"), el => [el.dataset.tab + el.dataset.gid, el])), out = [];
    let month = null, grid = null;
    for (const m of list) {
      const n = monthOf(m), id = strId(m.id);
      if (n !== month) { month = n; out.push(make("h3", {}, monthName(n))); grid = g.tab === "media" ? make("div", { class: "grid" }) : null; if (grid) out.push(grid); }
      const el = old.get(g.tab + id) || tile(m, id);
      if (grid) grid.append(el); else out.push(el);
    }
    out.push(g.failed ? make("p", { class: "note" }, "Nie udało się wczytać starszych. ", make("button", { type: "button", onclick: () => { g.failed = false; more(); } }, "Spróbuj ponownie"))
      : src.left() || g.busy ? make("p", { class: "note" }, "Wczytuję starsze…") : make("p", { class: "note" }, list.length ? "To wszystko, co jest w tym telefonie." : NONE[g.tab]));
    const top = g.body.scrollTop;
    g.body.replaceChildren(...out);
    g.body.scrollTop = top;
  }
  function pick(n) { stopVoice(); g.month = n; g.body.scrollTop = 0; draw(); more(); }
  const jump = m => make("button", { type: "button", class: "go", "data-act": "jump", onclick: () => show(m) }, "Pokaż");
  function tile(m, id) {
    const mark = { "data-gid": id, "data-tab": g.tab };
    if (g.tab === "media") {
      const el = make("button", { type: "button", class: "pic", ...mark, "aria-label": (m.type === "video" ? "Film, " : "Zdjęcie, ") + when(m), onclick: () => view(m) }, m.type === "video" ? make("span", {}, "▶ " + clock(m.duration)) : null);
      const src = small(m);
      if (src) el.prepend(make("img", { src, alt: "" }));
      el.msg = m;
      if (m.type === "image") g.eye.observe(el);
      return el;
    }
    const who = [author(m), when(m)].filter(Boolean).join(" · ");
    if (g.tab === "voice") {
      const box = make("div", {}, make("b", {}, "Głosówka " + clock(m.duration)), make("small", {}, who)), play = make("button", { type: "button", class: "go", "data-act": "play", "aria-label": "Odtwórz", onclick: async () => {
        play.disabled = true; play.textContent = "…";
        const mine = g, blob = await file(m, true).catch(() => null);
        if (g !== mine) return;
        play.disabled = false; play.textContent = "▶";
        if (!blob) { toast("Nie udało się wczytać tej głosówki"); return; }
        stopVoice();
        const audio = make("audio", { controls: "", src: link(m, blob) });
        play.remove(); box.append(audio); audio.play().catch(() => {});
      } }, "▶");
      return make("div", { class: "line", ...mark }, play, box, jump(m));
    }
    if (g.tab === "links") {
      const url = urlOf(m);
      return make("div", { class: "line", ...mark }, make("div", {}, make("b", {}, m.title || url), make("small", {}, new URL(url).hostname.replace(/^www\./, "") + " · " + who)), make("button", { type: "button", class: "go", "data-act": "open", onclick: () => window.open(url, "_blank", "noopener") }, "Otwórz"), jump(m));
    }
    return make("div", { class: "line", ...mark }, make("div", {}, make("b", {}, m.filename || m.title || "Plik"), make("small", {}, [size(m.size), who].filter(Boolean).join(" · "))), jump(m));
  }
  /** Miniatura z WhatsAppa jest rozmazana. Zdjęcia widoczne na ekranie dostają prawdziwy obraz, po dwa naraz. */
  function sharpen(el) { g.wait.push(el); pump(); }
  async function pump() {
    const mine = g;
    if (!mine || mine.going >= 2) return;
    const el = mine.wait.shift();
    if (!el) return;
    mine.going++;
    try {
      const blob = await file(el.msg, false);
      if (g === mine && blob && el.isConnected) { let img = el.querySelector("img"); if (!img) el.prepend(img = make("img", { alt: "" })); img.src = link(el.msg, blob); }
    } catch (_) {}
    mine.going--;
    if (g === mine) pump();
  }
  // ------------------------------------------------------------- podgląd
  function view(m) {
    const mine = g, stage = make("div", { class: "stage" }), info = make("span", {}, [author(m), when(m)].filter(Boolean).join(" · "));
    const step = by => { const i = mine.list.findIndex(x => strId(x.id) === strId(m.id)) + by, next = i >= 0 && mine.list[i]; if (next) view(next); };
    mine.view?.remove();
    mine.view = make("div", { class: "view" }, make("header", {}, make("h2", {}, ""), make("button", { type: "button", "data-act": "back", "aria-label": "Zamknij podgląd", onclick: unview }, "✕")), stage,
      make("div", { class: "low" }, info, make("button", { type: "button", "aria-label": "Nowsze", onclick: () => step(-1) }, "‹"), make("button", { type: "button", "aria-label": "Starsze", onclick: () => step(1) }, "›"), make("button", { type: "button", class: "go", "data-act": "jump", onclick: () => show(m) }, "Pokaż w czacie")));
    let x = 0, y = 0;
    stage.addEventListener("touchstart", e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener("touchend", e => { if (e.target.tagName === "VIDEO") return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1); }, { passive: true });
    const thumb = small(m);
    if (thumb) stage.append(make("img", { src: thumb, alt: "", style: "width:100%" }));
    mine.all.append(mine.view);
    const own = mine.view;
    file(m, true).catch(() => null).then(blob => {
      if (g !== mine || mine.view !== own) return;
      if (!blob) { info.textContent = "Nie udało się wczytać. Plik może być już tylko w telefonie nadawcy."; return; }
      const src = link(m, blob);
      stage.replaceChildren(m.type === "video" ? make("video", { src, controls: "", playsinline: "", autoplay: "" }) : make("img", { src, alt: "" }));
    });
  }
  function unview() { g?.view?.remove(); if (g) g.view = null; }
  /** Otwiera rozmowę na tej wiadomości, tą samą drogą co wyszukiwarka WhatsAppa. */
  async function show(m) {
    const chat = g.chat, cmd = load("WAWebCmd")?.Cmd, search = load("WAWebChatMessageSearch");
    if (!cmd?.openChatAt || !search?.getSearchContext) { toast("WhatsApp zmienił budowę, nie umiem tam przejść"); return; }
    close();
    try { await cmd.openChatAt({ chat, msgContext: search.getSearchContext({ chat, msgKey: m.id }) }); } catch (_) { toast("Nie udało się przejść do wiadomości"); }
  }

  // ------------------------------------------------------------- wejście z menu ⋮ rozmowy
  // Ikonka w pozycji menu ma ukryty podpis („ic-search”), więc sam tekst nie wystarcza.
  const nameOf = el => (el.getAttribute("aria-label") || Array.from(el.querySelectorAll("span, div")).find(n => !n.children.length && n.textContent.trim())?.textContent || el.textContent).trim();
  let until = 0;
  const seen = new MutationObserver(put);
  function put() {
    if (performance.now() > until) { seen.disconnect(); return; }
    for (const menu of document.querySelectorAll('[role="menu"], [role="application"], ul')) {
      if (menu.closest("#main, #side") || menu.querySelector("." + ITEM)) continue;
      const items = Array.from(menu.querySelectorAll('[role="menuitem"], [role="button"], li')).filter(el => /^(szukaj|search)$/i.test(nameOf(el)) && !el.querySelector('[role="menuitem"]'));
      if (!items.length || menu.querySelectorAll('[role="menuitem"], li').length < 4) continue;
      const like = items[0], own = like.cloneNode(true);
      own.classList.add(ITEM); own.removeAttribute("id"); own.removeAttribute("data-testid");
      const svg = own.querySelector("svg");
      if (svg) {
        svg.setAttribute("viewBox", "0 0 24 24"); svg.replaceChildren();
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.500 9h.01");
        path.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round");
        svg.append(path);
      }
      const walk = document.createTreeWalker(own, NodeFilter.SHOW_TEXT);
      let text = null; while (walk.nextNode()) if (walk.currentNode.nodeValue.trim()) { text ? walk.currentNode.nodeValue = "" : (text = walk.currentNode).nodeValue = "Galeria czatu"; }
      if (own.hasAttribute("aria-label")) own.setAttribute("aria-label", "Galeria czatu");
      own.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); if (window.__wakEscape) window.__wakEscape(menu); else menu.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true })); setTimeout(open, 60); });
      like.after(own);
      seen.disconnect();
      return;
    }
  }
  window.addEventListener("click", e => {
    if (!e.target?.closest?.('#main header button, #main header [role="button"]')) return;
    until = performance.now() + 1500;
    seen.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { if (performance.now() >= until) seen.disconnect(); }, 1600);
    queueMicrotask(put);
  }, true);

  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__chatGallery) return;
    const wrapped = () => { if (!g) return typeof prev === "function" ? prev() : false; if (g.view) unview(); else close(); return true; };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__chatGallery = true;
    window.__wakHandleBack = wrapped;
  }
  (window.__wakHubTools ||= {})[FILE] = () => { open(); return true; };
  hookBack();
})();
