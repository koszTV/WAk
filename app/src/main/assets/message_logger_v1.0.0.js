(() => {
  if (window.__wakLoggerV3) return;
  if (typeof window.__wakLoggerStop === "function") {
    try { window.__wakLoggerStop(); } catch {}
  }
  window.__wakLoggerV3 = true;

  ["wak-logger-style", "wak-log-btn", "wak-log-modal"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });

  const STORE_KEY = "wak_msg_logger_v3";
  const MAX_CACHE = 700;
  const MAX_EVENTS = 200;
  const MAX_THUMBS = 25;

  let db = { msgs: {}, byToken: {}, events: [] };
  let dirty = false;
  let saveTimer = 0;
  let scanTimer = 0;
  let modalOpen = false;
  let activeFilter = "deleted"; // "deleted" | "edited" | "all"
  let searchQuery = "";
  let lastDiagSig = "";
  const chatPreviewMap = new Map();

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          db.msgs = parsed.msgs && typeof parsed.msgs === "object" ? parsed.msgs : {};
          db.byToken = parsed.byToken && typeof parsed.byToken === "object" ? parsed.byToken : {};
          db.events = Array.isArray(parsed.events) ? parsed.events : [];
        }
      }
    } catch (e) {
      console.warn("[WAk Logger] Błąd odczytu pamięci:", e);
    }
  }

  function extractToken(id) {
    if (!id || typeof id !== "string") return "";
    const parts = id.split("_");
    if (parts.length >= 3 && parts[2].length >= 8) return parts[2];
    const m = id.match(/[A-F0-9]{14,}/i);
    return m ? m[0] : "";
  }

  function getSavedMsg(id) {
    if (!id) return null;
    if (db.msgs[id]) return db.msgs[id];
    const tok = extractToken(id);
    if (tok && db.byToken[tok] && db.msgs[db.byToken[tok]]) {
      return db.msgs[db.byToken[tok]];
    }
    return null;
  }

  function setSavedMsg(id, record) {
    db.msgs[id] = record;
    const tok = extractToken(id);
    if (tok) db.byToken[tok] = id;
  }

  function pruneDB() {
    const entries = Object.entries(db.msgs);
    if (entries.length > MAX_CACHE) {
      entries.sort((a, b) => {
        const pa = (a[1].deleted || (a[1].edits && a[1].edits.length)) ? 1 : 0;
        const pb = (b[1].deleted || (b[1].edits && b[1].edits.length)) ? 1 : 0;
        if (pa !== pb) return pa - pb;
        return (a[1].ts || 0) - (b[1].ts || 0);
      });
      const toDrop = entries.length - MAX_CACHE;
      for (let i = 0; i < toDrop; i++) {
        const oldId = entries[i][0];
        const tok = extractToken(oldId);
        delete db.msgs[oldId];
        if (tok && db.byToken[tok] === oldId) delete db.byToken[tok];
      }
    }
    const withThumbs = Object.values(db.msgs).filter(m => m && m.thumb);
    if (withThumbs.length > MAX_THUMBS) {
      withThumbs.sort((a, b) => (a.ts || 0) - (b.ts || 0));
      for (let i = 0; i < withThumbs.length - MAX_THUMBS; i++) {
        delete withThumbs[i].thumb;
      }
    }
    if (db.events.length > MAX_EVENTS) {
      db.events = db.events.slice(-MAX_EVENTS);
    }
  }

  function scheduleSave() {
    dirty = true;
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = 0;
      if (!dirty) return;
      dirty = false;
      pruneDB();
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(db));
      } catch {
        Object.values(db.msgs).forEach(m => { if (m) delete m.thumb; });
        try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch {}
        console.warn("[WAk Logger] Brak miejsca w localStorage — wyczyszczono miniaturki.");
      }
    }, 450);
  }

  loadDB();

  // === STYLE ===
  const style = document.createElement("style");
  style.id = "wak-logger-style";
  style.textContent = `
    .wa-logger-box {
      margin-top: 6px !important;
      padding: 7px 9px !important;
      border-radius: 8px !important;
      border-left: 3px solid #ef4444 !important;
      background: rgba(127, 29, 29, 0.42) !important;
      color: #fee2e2 !important;
      font-size: 13px !important;
      line-height: 1.35 !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
      word-break: break-word !important;
      overflow-wrap: anywhere !important;
      white-space: pre-wrap !important;
      user-select: text !important;
      -webkit-user-select: text !important;
    }
    .wa-logger-box.wa-logger-edit {
      border-left-color: #f59e0b !important;
      background: rgba(120, 53, 15, 0.38) !important;
      color: #fef3c7 !important;
    }
    .wa-logger-title {
      font-size: 11px !important;
      font-weight: 700 !important;
      color: #f87171 !important;
      margin-bottom: 3px !important;
      display: flex !important;
      align-items: center !important;
      gap: 5px !important;
    }
    .wa-logger-box.wa-logger-edit .wa-logger-title {
      color: #fbbf24 !important;
    }
    .wa-logger-thumb {
      display: block !important;
      margin-top: 5px !important;
      max-width: 170px !important;
      max-height: 170px !important;
      border-radius: 6px !important;
      object-fit: contain !important;
    }

    #wak-log-btn {
      position: fixed;
      left: 10px;
      top: 114px;
      z-index: 2147481999;
      height: 32px;
      padding: 0 10px;
      border-radius: 16px;
      border: 1px solid rgba(248, 113, 113, 0.55);
      background: rgba(15, 23, 42, 0.90);
      color: #fca5a5;
      font: 700 11.5px/32px system-ui, sans-serif;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    #wak-log-btn .wlb-cnt {
      display: none;
      min-width: 16px;
      height: 16px;
      padding: 0 4px;
      border-radius: 999px;
      background: #ef4444;
      color: #fff;
      font-size: 10px;
      line-height: 16px;
      text-align: center;
    }

    #wak-log-modal {
      position: fixed;
      top: 50px;
      left: 8px;
      right: 8px;
      bottom: 72px;
      z-index: 2147483645;
      display: none;
      flex-direction: column;
      border-radius: 16px;
      border: 1px solid rgba(248, 113, 113, 0.35);
      background: rgba(10, 15, 28, 0.98);
      color: #f1f5f9;
      font-family: system-ui, -apple-system, Roboto, sans-serif;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8);
      overflow: hidden;
    }
    #wak-log-head {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 9px 10px;
      background: #111827;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      flex-shrink: 0;
      flex-wrap: wrap;
    }
    #wak-log-head button {
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: #1e293b;
      color: #e2e8f0;
      border-radius: 8px;
      padding: 5px 9px;
      font: 600 11.5px system-ui, sans-serif;
    }
    #wak-log-head button.is-on {
      background: #dc2626;
      border-color: #f87171;
      color: #fff;
    }
    #wak-log-search-wrap {
      padding: 7px 10px;
      background: #0f172a;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      flex-shrink: 0;
    }
    #wak-log-search {
      width: 100%;
      box-sizing: border-box;
      background: #1e293b;
      color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 8px;
      padding: 6px 10px;
      font: 12.5px system-ui, sans-serif;
      outline: none;
    }
    #wak-log-body {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      -webkit-overflow-scrolling: touch;
    }
    .wlm-card {
      padding: 9px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.045);
      border-left: 3px solid #ef4444;
      font-size: 13px;
      line-height: 1.38;
      word-break: break-word;
      overflow-wrap: anywhere;
      user-select: text;
      -webkit-user-select: text;
    }
    .wlm-card.edit { border-left-color: #f59e0b; }
    .wlm-card.cache { border-left-color: #38bdf8; }
    .wlm-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
      color: #94a3b8;
      margin-bottom: 4px;
    }
    .wlm-chat {
      font-weight: 700;
      color: #f8fafc;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1 1 auto;
    }
    .wlm-copy {
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.06);
      color: #cbd5e1;
      border-radius: 6px;
      padding: 2px 6px;
      font: 600 10.5px system-ui, sans-serif;
      flex-shrink: 0;
    }
    .wlm-text { white-space: pre-wrap; }
    .wlm-empty {
      text-align: center;
      color: #64748b;
      padding: 28px 12px;
      font-size: 13px;
    }
  `;
  document.head.appendChild(style);

  // === UI ===
  const logBtn = document.createElement("div");
  logBtn.id = "wak-log-btn";
  logBtn.innerHTML = `<span>Log</span><span class="wlb-cnt">0</span>`;
  const countBadge = logBtn.querySelector(".wlb-cnt");

  const modal = document.createElement("div");
  modal.id = "wak-log-modal";
  modal.innerHTML = `
    <div id="wak-log-head">
      <button type="button" data-f="deleted" class="is-on">Usunięte</button>
      <button type="button" data-f="edited">Edytowane</button>
      <button type="button" data-f="all">Cache</button>
      <button type="button" data-act="clear">Wyczyść</button>
      <button type="button" data-act="close" style="margin-left:auto">✕</button>
    </div>
    <div id="wak-log-search-wrap">
      <input id="wak-log-search" type="text" placeholder="Szukaj po nazwie czatu lub treści..." autocomplete="off" />
    </div>
    <div id="wak-log-body"></div>
  `;
  const bodyEl = modal.querySelector("#wak-log-body");
  const searchEl = modal.querySelector("#wak-log-search");

  function fmtTime(ts) {
    try {
      const d = new Date(ts || Date.now());
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch {
      return "";
    }
  }

  function copyToClipboard(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(() => fallbackCopy(txt));
    } else {
      fallbackCopy(txt);
    }
    if (window.WAk && window.WAk.toast) window.WAk.toast("Skopiowano wiadomość");
  }

  function fallbackCopy(txt) {
    const ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch {}
    ta.remove();
  }

  function updateBadge() {
    const n = db.events.length;
    if (n > 0) {
      countBadge.textContent = n > 99 ? "99+" : String(n);
      countBadge.style.display = "inline-block";
    } else {
      countBadge.style.display = "none";
    }
    const delN = db.events.filter(e => e.type === "deleted").length;
    const edN = db.events.filter(e => e.type === "edited").length;
    const cacheN = Object.keys(db.msgs).length;
    const bDel = modal.querySelector('[data-f="deleted"]');
    const bEd = modal.querySelector('[data-f="edited"]');
    const bAll = modal.querySelector('[data-f="all"]');
    if (bDel) bDel.textContent = delN ? `Usunięte (${delN})` : "Usunięte";
    if (bEd) bEd.textContent = edN ? `Edytowane (${edN})` : "Edytowane";
    if (bAll) bAll.textContent = cacheN ? `Cache (${cacheN})` : "Cache";
  }

  function closeModal() {
    modalOpen = false;
    modal.style.display = "none";
  }

  function renderModal() {
    if (!modalOpen) return;
    bodyEl.innerHTML = "";
    let list = [];
    if (activeFilter === "deleted") {
      list = db.events.filter(e => e.type === "deleted").slice().reverse();
    } else if (activeFilter === "edited") {
      list = db.events.filter(e => e.type === "edited").slice().reverse();
    } else {
      list = Object.values(db.msgs)
        .filter(m => m && (m.text || m.thumb || m.mediaType))
        .sort((a, b) => (b.ts || 0) - (a.ts || 0))
        .slice(0, 120)
        .map(m => ({
          type: "cache",
          chat: m.chat || "Czat",
          sender: m.sender || "",
          text: m.text || (m.mediaType ? `[${m.mediaType}]` : ""),
          thumb: m.thumb || "",
          ts: m.ts
        }));
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(item => {
        const hay = [item.chat, item.sender, item.text, item.oldText, item.newText].filter(Boolean).join(" ").toLowerCase();
        return hay.includes(q);
      });
    }

    if (!list.length) {
      bodyEl.innerHTML = `<div class="wlm-empty">Brak zapisanych wpisów${q ? " dla tego filtra" : ""}.</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    list.forEach(item => {
      const card = document.createElement("div");
      card.className = "wlm-card " + (item.type === "edited" ? "edit" : item.type === "cache" ? "cache" : "");

      const meta = document.createElement("div");
      meta.className = "wlm-meta";

      const ch = document.createElement("span");
      ch.className = "wlm-chat";
      const icon = item.type === "deleted" ? "🗑️ " : item.type === "edited" ? "✏️ " : "💬 ";
      const who = item.sender && item.sender !== item.chat ? `${item.chat} • ${item.sender}` : (item.chat || "Czat");
      ch.textContent = icon + who;

      const tm = document.createElement("span");
      tm.textContent = fmtTime(item.ts);

      const copyTextStr = item.type === "edited"
        ? `Było: ${item.oldText}\nJest: ${item.newText}`
        : (item.text || "[Brak tekstu]");

      const cpBtn = document.createElement("button");
      cpBtn.type = "button";
      cpBtn.className = "wlm-copy";
      cpBtn.textContent = "Kopiuj";
      cpBtn.addEventListener("click", ev => {
        ev.stopPropagation();
        copyToClipboard(copyTextStr);
      });

      meta.append(ch, tm, cpBtn);

      const txt = document.createElement("div");
      txt.className = "wlm-text";
      txt.textContent = copyTextStr;

      card.append(meta, txt);

      if (item.thumb) {
        const img = document.createElement("img");
        img.className = "wa-logger-thumb";
        img.src = item.thumb;
        card.appendChild(img);
      }
      frag.appendChild(card);
    });
    bodyEl.appendChild(frag);
  }

  let sx = 0, sy = 0, bx = 0, by = 0, moved = false;
  logBtn.addEventListener("touchstart", e => {
    e.stopPropagation();
    const t = e.touches[0];
    const r = logBtn.getBoundingClientRect();
    sx = t.clientX; sy = t.clientY; bx = r.left; by = r.top; moved = false;
  }, { passive: true });
  logBtn.addEventListener("touchmove", e => {
    e.stopPropagation();
    const t = e.touches[0];
    if (Math.hypot(t.clientX - sx, t.clientY - sy) > 8) moved = true;
    if (moved) {
      logBtn.style.left = Math.max(4, Math.min(window.innerWidth - logBtn.offsetWidth - 4, bx + (t.clientX - sx))) + "px";
      logBtn.style.top = Math.max(4, Math.min(window.innerHeight - logBtn.offsetHeight - 4, by + (t.clientY - sy))) + "px";
    }
  }, { passive: true });
  logBtn.addEventListener("click", e => {
    e.stopPropagation();
    if (moved) return;
    if (document.activeElement && document.activeElement.blur) {
      try { document.activeElement.blur(); } catch {}
    }
    modalOpen = !modalOpen;
    modal.style.display = modalOpen ? "flex" : "none";
    if (modalOpen) {
      runScan();
      updateBadge();
      renderModal();
    }
  });

  searchEl.addEventListener("input", e => {
    searchQuery = e.target.value || "";
    renderModal();
  });

  modal.addEventListener("click", e => {
    e.stopPropagation();
    const f = e.target && e.target.getAttribute && e.target.getAttribute("data-f");
    const act = e.target && e.target.getAttribute && e.target.getAttribute("data-act");
    if (f) {
      activeFilter = f;
      modal.querySelectorAll("#wak-log-head [data-f]").forEach(b => b.classList.toggle("is-on", b.getAttribute("data-f") === f));
      renderModal();
    } else if (act === "clear") {
      if (activeFilter === "deleted") {
        db.events = db.events.filter(ev => ev.type !== "deleted");
      } else if (activeFilter === "edited") {
        db.events = db.events.filter(ev => ev.type !== "edited");
      } else {
        db.msgs = {};
        db.byToken = {};
      }
      updateBadge();
      scheduleSave();
      renderModal();
      console.log("[WAk Logger] Wyczyszczono zakładkę:", activeFilter);
    } else if (act === "close") {
      closeModal();
    }
  });

  const origHandleBack = window.__wakHandleBack;
  window.__wakHandleBack = () => {
    if (modalOpen) {
      closeModal();
      return true;
    }
    return typeof origHandleBack === "function" ? origHandleBack() : false;
  };

  // === DETEKCJA ID, TREŚCI I MODELU REACTA (DZIAŁA NAWET BEZ [data-id]!) ===
  function getActiveChatName() {
    const h = document.querySelector("#main header");
    if (!h) return "Czat";
    const t = h.querySelector("span[title]") || Array.from(h.querySelectorAll('span[dir="auto"]')).find(s => !s.closest("#wak-back-btn"));
    return t ? (t.textContent || "").trim() : "Czat";
  }

  function isInsideQuote(el, root) {
    let cur = el;
    while (cur && cur !== root) {
      if (cur.matches('[data-testid="quoted-message"], .wa-bfx-quote, [aria-label*="Cytowana" i], [aria-label*="Quoted" i]')) {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function isMetaNode(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches('[data-testid="msg-meta"], [data-testid="msg-dblcheck"], [data-testid="msg-check"], [data-testid="msg-time"], [data-testid="reactions-pill"], button, [role="button"]')) {
      return true;
    }
    const lbl = (el.getAttribute("aria-label") || "").toLowerCase();
    if (lbl.includes("reakcj") || lbl.includes("reaction") || lbl.includes("dostarczono") || lbl.includes("odczytano")) {
      return true;
    }
    return false;
  }

  function extractTextWithEmojis(node, skipMeta = false) {
    let out = "";
    const walk = n => {
      if (!n) return;
      if (n.nodeType === 3) {
        out += n.nodeValue || "";
        return;
      }
      if (n.nodeType !== 1) return;
      if (n.classList && (n.classList.contains("wa-logger-box") || n.classList.contains("wa-bfx-quote"))) return;
      if (skipMeta && isMetaNode(n)) return;
      if (n.tagName === "BR") { out += "\n"; return; }
      if (n.tagName === "IMG") {
        const alt = n.getAttribute("alt") || n.getAttribute("data-plain-text") || "";
        if (alt) out += alt;
        return;
      }
      if (n.tagName === "SVG" || n.tagName === "STYLE" || n.tagName === "SCRIPT") return;
      for (const ch of n.childNodes) walk(ch);
    };
    walk(node);
    return out.trim();
  }

  function stripTrailingMeta(str) {
    if (!str) return "";
    return str
      .replace(/(?:\s*(?:Edytowano|Edited))?\s*\b\d{1,2}:\d{2}(?:\s*[AP]M)?\s*$/i, "")
      .trim();
  }

  function isDeletedPhrase(str) {
    const t = (str || "").toLowerCase().trim();
    return (
      t.includes("ta wiadomość została usunięta") ||
      t.includes("usunąłeś(-ęłaś) tę wiadomość") ||
      t.includes("usunięto tę wiadomość") ||
      t.includes("this message was deleted") ||
      t.includes("you deleted this message")
    );
  }

  // Wyciąga ID i opcjonalny obiekt wiadomości z DOM [data-id] LUB z React Fiber
  function inspectRowMeta(row) {
    let id = "";
    let src = "";
    let fiberMsg = null;

    // 1. Sprawdź [data-id] na row, w dzieciach lub rodzicu
    const selfId = row.getAttribute("data-id");
    const childWithId = !selfId ? row.querySelector("[data-id]") : null;
    const parentWithId = (!selfId && !childWithId && row.parentElement && row.parentElement.id !== "main")
      ? row.parentElement.closest("[data-id]")
      : null;
    const domId = selfId || (childWithId && childWithId.getAttribute("data-id")) || (parentWithId && parentWithId.getAttribute("data-id")) || "";
    if (domId && domId.length >= 6) {
      id = domId;
      src = "data-id";
    }

    // 2. Sprawdź React Fiber (znajduje ID i obiekt msg nawet gdy WhatsApp usunął data-id z HTML!)
    const probes = [
      row,
      row.firstElementChild,
      row.querySelector(".message-in, .message-out, [data-pre-plain-text], [data-testid='msg-container']")
    ].filter(Boolean);

    for (const node of probes) {
      const fKey = Object.keys(node).find(k => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"));
      if (!fKey) continue;
      let fib = node[fKey];
      for (let i = 0; i < 18 && fib; i++, fib = fib.return) {
        const p = fib.memoizedProps;
        if (p && typeof p === "object") {
          const cand = p.msg || p.message || (p.item && (p.item.msg || p.item.message)) || (p.data && p.data.msg);
          if (cand && typeof cand === "object" && cand.id) {
            fiberMsg = cand;
            if (!id) {
              const ser = typeof cand.id === "string" ? cand.id : (cand.id._serialized || cand.id.id || "");
              if (ser && String(ser).length >= 6) {
                id = String(ser);
                src = "fiber-msg";
              }
            }
            break;
          }
          if (!id) {
            const pId = p["data-id"] || p.msgId || p.messageId || (typeof p.id === "string" ? p.id : (p.id && p.id._serialized));
            if (typeof pId === "string" && pId.length >= 8 && (pId.includes("_") || pId.includes("@") || /^[A-F0-9]{12,}$/i.test(pId))) {
              id = pId;
              src = "fiber-prop";
            }
          }
        }
        if (!id && typeof fib.key === "string" && fib.key.length >= 10) {
          const k = fib.key;
          if ((k.includes("_") && (k.includes("@") || k.startsWith("true") || k.startsWith("false"))) || /^[A-F0-9]{16,}$/i.test(k)) {
            id = k;
            src = "fiber-key";
          }
        }
      }
      if (id && fiberMsg) break;
    }

    // 3. Ostateczny fallback ID
    if (!id) {
      const pre = row.querySelector("[data-pre-plain-text]");
      if (pre) {
        const preTxt = (pre.getAttribute("data-pre-plain-text") || "").trim();
        if (preTxt) {
          id = "pre_" + preTxt;
          src = "pre-plain";
        }
      }
    }

    return { id, src, fiberMsg };
  }

  function looksLikeMessageRow(row, meta) {
    if (meta.id || meta.fiberMsg) return true;
    if (row.querySelector(".message-in, .message-out, [data-pre-plain-text], [data-testid='msg-container']")) return true;
    const raw = (row.textContent || "").trim();
    return /\b\d{1,2}:\d{2}\b/.test(raw);
  }

  function extractSender(row, id, fiberMsg) {
    if ((id && id.startsWith("true_")) || (fiberMsg && fiberMsg.id && fiberMsg.id.fromMe)) return "Ty";
    if (row.querySelector(".message-out")) return "Ty";
    const cp = row.querySelector("[data-pre-plain-text]");
    if (cp) {
      const pre = cp.getAttribute("data-pre-plain-text") || "";
      const idx = pre.indexOf("]");
      if (idx !== -1) {
        const rest = pre.slice(idx + 1).trim();
        if (rest.endsWith(":")) return rest.slice(0, -1).trim();
      }
    }
    return "";
  }

  function extractMessageText(row, fiberMsg) {
    // 1. Model React Fiber
    if (fiberMsg) {
      const body = typeof fiberMsg.caption === "string" && fiberMsg.caption.trim()
        ? fiberMsg.caption.trim()
        : (typeof fiberMsg.body === "string" && fiberMsg.type === "chat" ? fiberMsg.body.trim() : "");
      if (body && !isDeletedPhrase(body)) return body;
    }

    // 2. Kontener [data-pre-plain-text]
    const copyables = Array.from(row.querySelectorAll("[data-pre-plain-text]"));
    for (const c of copyables) {
      if (c.closest(".wa-logger-box") || isInsideQuote(c, row)) continue;
      const sels = Array.from(c.querySelectorAll('.selectable-text, [data-testid="selectable-text"]')).filter(
        s => !s.closest(".wa-logger-box") && !isInsideQuote(s, row)
      );
      if (sels.length) {
        const txt = sels.map(s => extractTextWithEmojis(s, false)).filter(Boolean).join("\n").trim();
        if (txt) return txt;
      }
      const fallbackCopy = stripTrailingMeta(extractTextWithEmojis(c, true));
      if (fallbackCopy) return fallbackCopy;
    }

    // 3. Dowolny .selectable-text poza cytatem
    const allSel = Array.from(row.querySelectorAll('.selectable-text, [data-testid="selectable-text"], [data-testid="msg-text"]')).filter(
      s => !s.closest(".wa-logger-box") && !isInsideQuote(s, row)
    );
    if (allSel.length) {
      const txt = extractTextWithEmojis(allSel[allSel.length - 1], false);
      if (txt) return txt;
    }

    // 4. Fallback bezpośrednio z dymka (z wycięciem godziny i "Edytowano")
    const bubble = findBubbleHost(row);
    if (bubble && bubble !== row) {
      const cleaned = stripTrailingMeta(extractTextWithEmojis(bubble, true));
      if (cleaned && !/^\d{1,2}\.\d{2}\.\d{4}$/.test(cleaned)) return cleaned;
    }
    return "";
  }

  function isDeletedRow(row, fiberMsg) {
    if (fiberMsg && (fiberMsg.type === "revoked" || fiberMsg.subtype === "revoked")) return true;
    if (row.querySelector('[data-icon="recalled"], [data-icon="recalled-in"], [data-icon="recalled-out"], [data-icon*="revoke"]')) {
      return true;
    }
    const visibleText = Array.from(row.querySelectorAll("span"))
      .filter(s => !s.closest(".wa-logger-box") && !isInsideQuote(s, row))
      .map(s => (s.textContent || "").trim())
      .join(" ");
    if (!isDeletedPhrase(visibleText)) return false;
    return !row.querySelector("[data-pre-plain-text]");
  }

  function captureThumb(row) {
    const imgs = Array.from(row.querySelectorAll("img")).filter(img => {
      if (img.closest(".wa-logger-box") || isInsideQuote(img, row)) return false;
      const cls = typeof img.className === "string" ? img.className : "";
      if (/emoji/i.test(cls) || img.hasAttribute("data-plain-text")) return false;
      const src = img.currentSrc || img.src || "";
      if (!src.startsWith("blob:") && !src.startsWith("data:image/")) return false;
      return img.complete && img.naturalWidth >= 80 && img.naturalHeight >= 80;
    });
    if (!imgs.length) return "";
    const img = imgs[0];
    try {
      const maxDim = 180;
      const scale = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight, 1);
      const w = Math.max(32, Math.round(img.naturalWidth * scale));
      const h = Math.max(32, Math.round(img.naturalHeight * scale));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      const data = c.toDataURL("image/jpeg", 0.62);
      return data.length < 35000 ? data : "";
    } catch {
      return "";
    }
  }

  function detectMediaLabel(row, fiberMsg) {
    if (fiberMsg && fiberMsg.type) {
      if (fiberMsg.type === "ptt" || fiberMsg.type === "audio") return "Wiadomość głosowa";
      if (fiberMsg.type === "video") return "Wideo";
      if (fiberMsg.type === "sticker") return "Naklejka";
      if (fiberMsg.type === "document") return "Dokument";
      if (fiberMsg.type === "image") return "Zdjęcie";
    }
    if (row.querySelector("audio, [data-icon='audio-play'], [aria-label*='Wiadomość głosowa' i]")) return "Wiadomość głosowa";
    if (row.querySelector("video, [data-icon='video-pip'], [data-icon='media-play']")) return "Wideo";
    if (row.querySelector('[data-testid="sticker"], [aria-label*="Naklejk" i]')) return "Naklejka";
    if (row.querySelector('[data-icon*="document"], [data-testid*="document"]')) return "Dokument";
    if (row.querySelector('img[src^="blob:"]')) return "Zdjęcie";
    return "";
  }

  function hasVisibleBg(el) {
    const bg = getComputedStyle(el).backgroundColor;
    if (!bg || bg === "transparent") return false;
    const m = bg.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*([\d.]+))?\s*\)/);
    return m ? (m[1] === undefined || parseFloat(m[1]) > 0.08) : false;
  }

  function findBubbleHost(row) {
    const anchor =
      row.querySelector("[data-pre-plain-text]") ||
      row.querySelector('[data-icon*="recalled"], [data-icon*="revoke"]') ||
      row.querySelector('.selectable-text, [data-testid="selectable-text"]') ||
      Array.from(row.querySelectorAll("span")).find(s => !s.closest(".wa-logger-box") && isDeletedPhrase(s.textContent));

    if (anchor) {
      let cur = anchor.parentElement;
      for (let i = 0; i < 6 && cur && cur !== row; i++, cur = cur.parentElement) {
        const r = cur.getBoundingClientRect();
        if (r.width >= 70 && r.width < window.innerWidth * 0.92 && hasVisibleBg(cur)) {
          return cur;
        }
      }
      if (anchor.parentElement && anchor.parentElement !== row) return anchor.parentElement;
    }

    const divs = Array.from(row.querySelectorAll("div"));
    for (const d of divs) {
      if (d.closest(".wa-logger-box") || d.closest("button, [role='button']")) continue;
      const r = d.getBoundingClientRect();
      if (r.width >= 70 && r.width < window.innerWidth * 0.90 && r.height >= 26 && hasVisibleBg(d)) {
        return d;
      }
    }
    return row.querySelector(".message-in > div, .message-out > div") || row.firstElementChild || row;
  }

  function injectBox(row, id, kind, title, text, thumb) {
    const sig = `${kind}|${text}|${thumb ? 1 : 0}`;
    const existing = row.querySelector(`.wa-logger-box[data-wak-kind="${kind}"]`);
    if (existing && existing.dataset.wakSig === sig) return;
    if (existing) existing.remove();

    const box = document.createElement("div");
    box.className = "wa-logger-box" + (kind === "edit" ? " wa-logger-edit" : "");
    box.dataset.wakKind = kind;
    box.dataset.wakSig = sig;
    box.dataset.wakMsgId = id;

    const hdr = document.createElement("div");
    hdr.className = "wa-logger-title";
    hdr.textContent = title;
    box.appendChild(hdr);

    if (text) {
      const body = document.createElement("div");
      body.textContent = text;
      box.appendChild(body);
    }
    if (thumb) {
      const img = document.createElement("img");
      img.className = "wa-logger-thumb";
      img.src = thumb;
      box.appendChild(img);
    }

    const host = findBubbleHost(row);
    host.appendChild(box);
  }

  // === GŁÓWNE SKANOWANIE OTWARTEGO CZATU (#main) ===
  function scanOpenChat() {
    const main = document.getElementById("main");
    if (!main) return;
    const chatName = getActiveChatName();

    const rows = Array.from(main.querySelectorAll('[role="row"]'));
    if (!rows.length) return;

    let msgRowsCount = 0;
    let idFoundCount = 0;
    let savedNowCount = 0;
    let srcSample = "";

    rows.forEach(row => {
      const meta = inspectRowMeta(row);
      if (!looksLikeMessageRow(row, meta)) return;
      msgRowsCount++;

      const id = meta.id;
      if (!id) return;
      idFoundCount++;
      if (!srcSample) srcSample = meta.src;

      const deletedNow = isDeletedRow(row, meta.fiberMsg);
      const saved = getSavedMsg(id);

      if (deletedNow) {
        if (saved && (saved.text || saved.thumb || saved.mediaType)) {
          const displayTxt = saved.text || `[${saved.mediaType || "Załącznik"}]`;
          if (!saved.deleted) {
            saved.deleted = true;
            saved.deletedAt = Date.now();
            db.events.push({
              id,
              type: "deleted",
              chat: saved.chat || chatName,
              sender: saved.sender || "",
              text: displayTxt,
              thumb: saved.thumb || "",
              ts: saved.deletedAt
            });
            updateBadge();
            scheduleSave();
            console.log(`[WAk Logger] 🗑️ Złapano usuniętą (${saved.chat || chatName}): ${displayTxt}`);
            if (modalOpen) renderModal();
          }
          injectBox(row, id, "del", "Usunięta wiadomość:", displayTxt, saved.thumb || "");
        }
        return;
      }

      const text = extractMessageText(row, meta.fiberMsg);
      const mediaType = !text ? detectMediaLabel(row, meta.fiberMsg) : "";
      const thumb = captureThumb(row);
      const sender = extractSender(row, id, meta.fiberMsg);

      if (!text && !mediaType && !thumb) return;
      savedNowCount++;

      if (!saved) {
        setSavedMsg(id, {
          chat: chatName,
          sender,
          text,
          mediaType,
          thumb,
          ts: Date.now(),
          edits: []
        });
        updateBadge();
        scheduleSave();
      } else {
        if (text && saved.text && text !== saved.text && !isDeletedPhrase(text)) {
          const oldText = saved.text;
          saved.edits = saved.edits || [];
          if (saved.edits[saved.edits.length - 1] !== oldText) {
            saved.edits.push(oldText);
            db.events.push({
              id,
              type: "edited",
              chat: saved.chat || chatName,
              sender: saved.sender || sender,
              oldText,
              newText: text,
              ts: Date.now()
            });
            updateBadge();
            console.log(`[WAk Logger] ✏️ Wykryto edycję (${saved.chat || chatName}): "${oldText}" -> "${text}"`);
            if (modalOpen) renderModal();
          }
          saved.text = text;
          saved.ts = Date.now();
          scheduleSave();
        } else if (!saved.text && text) {
          saved.text = text;
          scheduleSave();
        }
        if (!saved.thumb && thumb) {
          saved.thumb = thumb;
          scheduleSave();
        }
        if (!saved.sender && sender) {
          saved.sender = sender;
          scheduleSave();
        }
        if (saved.edits && saved.edits.length > 0) {
          injectBox(row, id, "edit", "Przed edycją:", saved.edits.join("\n↳ "), "");
        }
      }
    });

    const diagSig = `${chatName}|${msgRowsCount}|${idFoundCount}|${savedNowCount}|${srcSample}`;
    if (diagSig !== lastDiagSig && msgRowsCount > 0) {
      lastDiagSig = diagSig;
      console.log(`[WAk Logger v3] Skan "${chatName}": wiersze=${msgRowsCount}, ID=${idFoundCount} (${srcSample || "brak"}), tekst=${savedNowCount}`);
      if (idFoundCount === 0 || savedNowCount === 0) {
        const sample = rows[rows.length - 1];
        const attrs = sample ? Array.from(sample.attributes).map(a => `${a.name}=${a.value.slice(0, 24)}`).join(", ") : "";
        const dataIds = main.querySelectorAll("[data-id]").length;
        const prePlain = main.querySelectorAll("[data-pre-plain-text]").length;
        console.warn(`[WAk Logger Diag] data-id=${dataIds}, pre-plain=${prePlain}, lastRow=[${attrs}]`);
      }
    }
  }

  // === ŁAPANIE USUNIĘĆ Z PODGLĄDU NA LIŚCIE CZATÓW (#pane-side) ===
  function scanChatListPreviews() {
    const pane = document.getElementById("pane-side");
    if (!pane) return;
    pane.querySelectorAll('[role="listitem"], [role="row"]').forEach(row => {
      const titleEl = row.querySelector('span[title][dir="auto"]');
      if (!titleEl) return;
      const chat = (titleEl.getAttribute("title") || titleEl.textContent || "").trim();
      if (!chat) return;

      const spans = Array.from(row.querySelectorAll('span[dir="ltr"], span[title]')).filter(s => s !== titleEl);
      let preview = "";
      for (let i = spans.length - 1; i >= 0; i--) {
        const t = extractTextWithEmojis(spans[i], false);
        if (t && t !== chat && !/^\d{1,2}:\d{2}$/.test(t) && !/^\d{1,2}\.\d{2}\.\d{4}$/.test(t)) {
          preview = t;
          break;
        }
      }
      if (!preview) return;

      const prev = chatPreviewMap.get(chat);
      if (isDeletedPhrase(preview)) {
        if (prev && !isDeletedPhrase(prev)) {
          db.events.push({
            id: "preview_" + Date.now(),
            type: "deleted",
            chat: chat + " (z listy)",
            sender: "",
            text: prev,
            ts: Date.now()
          });
          chatPreviewMap.set(chat, preview);
          updateBadge();
          scheduleSave();
          console.log(`[WAk Logger] 🗑️ Złapano z listy (${chat}): ${prev}`);
          if (modalOpen) renderModal();
        }
      } else {
        chatPreviewMap.set(chat, preview);
      }
    });
  }

  function runScan() {
    try { scanOpenChat(); } catch (e) { console.error("[WAk Logger] Błąd scanOpenChat:", e); }
    try { scanChatListPreviews(); } catch (e) { console.error("[WAk Logger] Błąd scanList:", e); }
  }

  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = 0;
      runScan();
    }, 220);
  }

  const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
      const t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement;
      if (t && t.closest && t.closest("#wak-log-btn, #wak-log-modal, #wak-con-btn, #wak-con-panel, #wak-hf-send-btn, .wa-logger-box")) {
        continue;
      }
      scheduleScan();
      break;
    }
  });

  function mount() {
    if (!document.body) return setTimeout(mount, 150);
    document.body.append(logBtn, modal);
    updateBadge();
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    runScan();
    const cachedCount = Object.keys(db.msgs).length;
    console.log(`[WAk Logger v3] Aktywny! W pamięci: ${cachedCount} wiadomości, ${db.events.length} zdarzeń.`);
  }

  const iv = setInterval(runScan, 1200);
  mount();

  window.__wakLoggerStop = () => {
    observer.disconnect();
    clearInterval(iv);
    if (saveTimer) clearTimeout(saveTimer);
    if (scanTimer) clearTimeout(scanTimer);
    if (typeof origHandleBack === "function") window.__wakHandleBack = origHandleBack;
    window.__wakLoggerV3 = false;
  };
})();
