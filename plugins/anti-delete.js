(() => {
  if (window.__wakAntiDeleteV1) return;

  if (typeof window.__wakAntiDeleteCleanup === "function") {
    try { window.__wakAntiDeleteCleanup(); } catch (_) {}
  }

  window.__wakAntiDeleteV1 = true;

  const STYLE_ID = "wak-anti-delete-v1-style";
  const FAB_ID = "wak-ad-fab";
  const DRAWER_HOST_ID = "wak-ad-drawer-host";
  const VIEWER_HOST_ID = "wak-ad-viewer-host";
  const TOAST_ID = "wak-ad-toast";

  const VAULT_STORAGE_KEY = "wak_antidelete_vault_v1";
  const RING_STORAGE_KEY = "wak_antidelete_ring_v1";
  const FAB_POS_KEY = "wak_antidelete_fab_pos_v1";
  const IDB_NAME = "WAkAntiDeleteMediaDB";
  const IDB_STORE = "media";

  const MAX_VAULT_ITEMS = 250;
  const MAX_RING_ITEMS = 450;
  const MAX_MEDIA_BYTES = 18 * 1024 * 1024; // 18 MB limit per saved blob

  const abortCtrl = typeof AbortController === "function" ? new AbortController() : null;
  const sig = abortCtrl ? abortCtrl.signal : undefined;
  let instanceDestroyed = false;

  // =========================================================================
  // 1. PAMIEC TRWALA: VAULT (usuniete/edytowane) + RING BUFFER + INDEXEDDB
  // =========================================================================
  const vaultMap = new Map();     // fullId -> entry
  const vaultTailMap = new Map(); // shortId -> fullId
  const ringMap = new Map();      // fullId -> snapshot
  const ringTailMap = new Map();  // shortId -> fullId
  const liveMap = new Map();      // fullId -> live snapshot (z mediaKey/directPath w RAM)
  const liveTailMap = new Map();  // shortId -> fullId
  const blobUrlCache = new Map(); // key -> { url, mime, ext }

  let unreadCount = 0;

  function getTailId(idStr) {
    if (!idStr || typeof idStr !== "string") return "";
    const parts = idStr.split("_");
    const last = parts[parts.length - 1] || "";
    return last.length >= 6 ? last : idStr;
  }

  function getMsgIdStr(obj) {
    if (!obj || typeof obj !== "object") return "";
    const id = obj.id;
    if (!id) return "";
    if (typeof id === "string") return id;
    if (typeof id._serialized === "string") return id._serialized;
    if (typeof id.id === "string") {
      const remote = id.remote && (id.remote._serialized || String(id.remote));
      if (remote && typeof id.fromMe === "boolean") {
        return `${id.fromMe}_${remote}_${id.id}`;
      }
      return id.id;
    }
    try {
      const s = String(id);
      if (s && s !== "[object Object]") return s;
    } catch (_) {}
    return "";
  }

  function lookupByAnyId(map, tailMap, idOrTail) {
    if (!idOrTail) return null;
    if (map.has(idOrTail)) return map.get(idOrTail);
    const tail = getTailId(idOrTail);
    const mapped = tail && tailMap.get(tail);
    if (mapped && map.has(mapped)) return map.get(mapped);
    return null;
  }

  function putInIndexedMap(map, tailMap, idStr, value) {
    if (!idStr) return;
    map.set(idStr, value);
    const tail = getTailId(idStr);
    if (tail) tailMap.set(tail, idStr);
  }

  function loadStorage() {
    try {
      const rawV = localStorage.getItem(VAULT_STORAGE_KEY);
      if (rawV) {
        const arr = JSON.parse(rawV);
        if (Array.isArray(arr)) {
          for (const item of arr) {
            if (item && typeof item.id === "string") {
              putInIndexedMap(vaultMap, vaultTailMap, item.id, item);
            }
          }
        }
      }
    } catch (_) {}

    try {
      const rawR = localStorage.getItem(RING_STORAGE_KEY);
      if (rawR) {
        const arr = JSON.parse(rawR);
        if (Array.isArray(arr)) {
          for (const item of arr) {
            if (item && typeof item.id === "string") {
              putInIndexedMap(ringMap, ringTailMap, item.id, item);
            }
          }
        }
      }
    } catch (_) {}
  }

  let saveVaultTimer = 0;
  function scheduleSaveVault() {
    if (saveVaultTimer) return;
    saveVaultTimer = setTimeout(() => {
      saveVaultTimer = 0;
      try {
        const list = Array.from(vaultMap.values())
          .sort((a, b) => (b.updatedAt || b.deletedAt || b.ts || 0) - (a.updatedAt || a.deletedAt || a.ts || 0))
          .slice(0, MAX_VAULT_ITEMS);
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(list));
      } catch (_) {}
    }, 300);
  }

  let saveRingTimer = 0;
  function scheduleSaveRing() {
    if (saveRingTimer) return;
    saveRingTimer = setTimeout(() => {
      saveRingTimer = 0;
      try {
        const list = Array.from(ringMap.values())
          .sort((a, b) => (b.ts || 0) - (a.ts || 0))
          .slice(0, MAX_RING_ITEMS);
        localStorage.setItem(RING_STORAGE_KEY, JSON.stringify(list));
      } catch (_) {}
    }, 1500);
  }

  // IndexedDB na usuniete zdjecia / glosowki / filmy / naklejki
  let idbPromise = null;
  function openMediaDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise(resolve => {
      try {
        if (!window.indexedDB) {
          resolve(null);
          return;
        }
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = ev => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: "key" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return idbPromise;
  }

  async function idbPutMedia(key, blob, mime, ext) {
    if (!key || !(blob instanceof Blob) || blob.size < 16 || blob.size > MAX_MEDIA_BYTES) return false;
    const db = await openMediaDB();
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put({ key, blob, mime: mime || blob.type || "", ext: ext || "bin", ts: Date.now() });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function idbGetMedia(key) {
    if (!key) return null;
    const db = await openMediaDB();
    if (!db) return null;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function idbClearAll() {
    const db = await openMediaDB();
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).clear();
    } catch (_) {}
  }

  // =========================================================================
  // 2. POMOCNICZE UI + STYLE GLOBALNE + SHADOW DOM (ARCHIWUM + PODGLAD)
  // =========================================================================
  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatClock(ms) {
    try {
      const d = new Date(ms || Date.now());
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (_) {
      return "";
    }
  }

  function formatDateShort(ms) {
    try {
      const d = new Date(ms || Date.now());
      return d.toLocaleString([], { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    } catch (_) {
      return "";
    }
  }

  function mediaTypeLabel(type) {
    switch (type) {
      case "image": return "📷 Zdjęcie";
      case "video": return "🎬 Film";
      case "ptv": return "📹 Notatka wideo";
      case "ptt": return "🎤 Wiadomość głosowa";
      case "audio": return "🎵 Audio";
      case "sticker": return "🎨 Naklejka";
      case "document": return "📄 Dokument";
      case "location": return "📍 Lokalizacja";
      case "vcard":
      case "multi_vcard": return "👤 Kontakt";
      default: return "";
    }
  }

  function isMediaMsgType(type) {
    return ["image", "video", "ptv", "ptt", "audio", "sticker", "document"].includes(type);
  }

  function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  let toastTimer = 0;
  function showToast(text) {
    let node = document.getElementById(TOAST_ID);
    if (!node) {
      node = makeEl("div");
      node.id = TOAST_ID;
      node.setAttribute("data-wak-mef-notemoji", "1");
      node.setAttribute("data-wak-emoji-closing", "1");
      document.body.appendChild(node);
    }
    node.textContent = text;
    node.classList.add("wak-ad-tshow");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      node.classList.remove("wak-ad-tshow");
    }, 2500);
  }

  function injectGlobalStyles() {
    const old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      /* Przywrocona usunieta wiadomosc w dymku */
      .wak-ad-restored {
        margin-top: 6px !important;
        padding: 7px 9px !important;
        border-radius: 10px !important;
        background: rgba(241, 92, 109, 0.14) !important;
        border: 1px solid rgba(241, 92, 109, 0.45) !important;
        color: #f4f7f9 !important;
        font-family: system-ui, -apple-system, sans-serif !important;
        font-size: 13px !important;
        line-height: 1.38 !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
        word-break: break-word !important;
        white-space: pre-wrap !important;
      }
      .wak-ad-restored-head {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        margin-bottom: 4px !important;
        font-size: 11px !important;
        font-weight: 700 !important;
        color: #ff8a98 !important;
      }
      .wak-ad-restored-text {
        color: #eef3f5 !important;
        font-size: 13.5px !important;
        line-height: 1.38 !important;
        user-select: text !important;
        -webkit-user-select: text !important;
      }
      .wak-ad-thumb {
        display: block !important;
        max-width: 180px !important;
        max-height: 160px !important;
        border-radius: 8px !important;
        margin: 5px 0 4px 0 !important;
        object-fit: cover !important;
        cursor: pointer !important;
      }
      .wak-ad-btn-row {
        display: flex !important;
        flex-wrap: wrap !important;
        gap: 6px !important;
        margin-top: 6px !important;
      }
      .wak-ad-mini-btn {
        border: 1px solid rgba(255, 255, 255, 0.18) !important;
        background: rgba(17, 27, 33, 0.65) !important;
        color: #e9edef !important;
        border-radius: 999px !important;
        padding: 3px 9px !important;
        font-size: 11px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 4px !important;
      }
      .wak-ad-mini-btn.media {
        background: rgba(0, 168, 132, 0.25) !important;
        border-color: rgba(0, 230, 118, 0.5) !important;
        color: #7df7c8 !important;
      }

      /* Historia edycji w dymku */
      .wak-ad-edited {
        margin-top: 6px !important;
        margin-bottom: 18px !important; /* miejsce na „Edytowano” i godzinę, które WhatsApp kładzie na dole dymka */
        padding: 6px 8px !important;
        border-radius: 9px !important;
        background: rgba(255, 193, 7, 0.11) !important;
        border: 1px solid rgba(255, 193, 7, 0.36) !important;
        color: #e9edef !important;
        font-family: system-ui, -apple-system, sans-serif !important;
        font-size: 12px !important;
        line-height: 1.35 !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
        word-break: break-word !important;
      }
      .wak-ad-edited-head {
        font-size: 10.5px !important;
        font-weight: 700 !important;
        color: #ffd54f !important;
        margin-bottom: 3px !important;
      }
      .wak-ad-edit-line {
        color: #cfd8dc !important;
        font-size: 12.5px !important;
        padding: 2px 0 !important;
        border-top: 1px solid rgba(255, 255, 255, 0.06) !important;
        white-space: pre-wrap !important;
      }
      .wak-ad-edit-line:first-of-type {
        border-top: none !important;
      }

      /* Przeciagalny przycisk Archiwum Anti-Delete (ukrywany przy modalach/klawiaturze) */
      #${FAB_ID} {
        position: fixed !important;
        left: 10px !important;
        top: 150px !important;
        width: 40px !important;
        height: 40px !important;
        border-radius: 50% !important;
        background: rgba(24, 34, 41, 0.88) !important;
        border: 1.5px solid rgba(241, 92, 109, 0.6) !important;
        color: #ff8a98 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-size: 18px !important;
        z-index: 9940 !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45) !important;
        cursor: pointer !important;
        user-select: none !important;
        -webkit-user-select: none !important;
        touch-action: none !important;
        transition: opacity 0.15s ease, transform 0.12s ease !important;
      }
      #${FAB_ID}:active {
        transform: scale(0.92) !important;
      }
      #${FAB_ID} .wak-ad-badge {
        position: absolute !important;
        top: -4px !important;
        right: -4px !important;
        min-width: 17px !important;
        height: 17px !important;
        padding: 0 4px !important;
        border-radius: 999px !important;
        background: #f15c6d !important;
        color: #fff !important;
        font-family: system-ui, -apple-system, sans-serif !important;
        font-size: 10px !important;
        font-weight: 700 !important;
        display: none !important;
        align-items: center !important;
        justify-content: center !important;
        box-sizing: border-box !important;
      }
      #${FAB_ID}.has-unread .wak-ad-badge {
        display: inline-flex !important;
      }
      html.wak-mod-picker-open #${FAB_ID},
      html.wak-ms-sheet-open #${FAB_ID},
      html.wak-emoji-open #${FAB_ID} {
        opacity: 0 !important;
        pointer-events: none !important;
      }

      #${DRAWER_HOST_ID},
      #${VIEWER_HOST_ID} {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100dvh !important;
        z-index: 99992 !important;
        display: block !important;
        pointer-events: auto !important;
        background: transparent !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
      }
      #${VIEWER_HOST_ID} {
        z-index: 99996 !important;
      }

      #${TOAST_ID} {
        position: fixed;
        bottom: 86px;
        left: 50%;
        transform: translateX(-50%) translateY(10px);
        background: rgba(17, 27, 33, 0.96);
        color: #e9edef;
        border: 1px solid #f15c6d;
        border-radius: 999px;
        padding: 8px 16px;
        font-size: 12.5px;
        font-family: system-ui, -apple-system, sans-serif;
        font-weight: 500;
        z-index: 99999;
        pointer-events: none;
        opacity: 0;
        white-space: nowrap;
        max-width: 90vw;
        overflow: hidden;
        text-overflow: ellipsis;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55);
        transition: opacity 0.16s ease, transform 0.16s ease;
      }
      #${TOAST_ID}.wak-ad-tshow {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    `;
    document.head.appendChild(style);
  }

  const DRAWER_SHADOW_CSS = `
    :host { all: initial; display: block; width: 100%; height: 100%; }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    .bg {
      position: fixed; inset: 0; width: 100vw; height: 100dvh;
      background: rgba(0, 0, 0, 0.65);
      display: flex; align-items: flex-end; justify-content: center;
      font-family: system-ui, -apple-system, Roboto, sans-serif;
      color: #e9edef;
    }
    .sheet {
      width: 100%; max-width: 460px; height: 84dvh;
      background: #111b21;
      border-top: 1px solid #2a3942;
      border-radius: 18px 18px 0 0;
      display: flex; flex-direction: column;
      overflow: hidden;
      box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.65);
    }
    .hdr {
      flex: 0 0 auto;
      display: flex; align-items: center; justify-content: space-between;
      padding: 13px 14px;
      background: #1f2c34;
      border-bottom: 1px solid #2a3942;
    }
    .hdr-title { font-size: 15px; font-weight: 700; color: #e9edef; }
    .hdr-sub { font-size: 11px; color: #8696a0; margin-top: 2px; }
    .hdr-btns { display: flex; gap: 8px; }
    .hbtn {
      border: 1px solid #2f3f48; background: #26353e; color: #e9edef;
      border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 600;
      cursor: pointer;
    }
    .hbtn.danger { color: #ff8a98; border-color: rgba(241, 92, 109, 0.45); }
    .tabs {
      flex: 0 0 auto; display: flex; gap: 6px; padding: 10px 12px 8px 12px;
      background: #111b21; border-bottom: 1px solid #202c33;
    }
    .tab {
      flex: 1; padding: 7px 8px; border-radius: 10px;
      border: 1px solid #233138; background: #182229; color: #aebac1;
      font-size: 12.5px; font-weight: 600; cursor: pointer; text-align: center;
    }
    .tab.active {
      background: #00a884; border-color: #00a884; color: #111b21;
    }
    .search-wrap {
      flex: 0 0 auto; padding: 6px 12px 8px 12px;
      background: #111b21; border-bottom: 1px solid #202c33;
    }
    .search {
      width: 100%; padding: 8px 12px; border-radius: 10px;
      border: 1px solid #2a3942; background: #1f2c34; color: #e9edef;
      font-size: 13px; outline: none;
    }
    .list {
      flex: 1 1 auto; min-height: 0; overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: 10px 12px 24px 12px;
      display: flex; flex-direction: column; gap: 10px;
    }
    .empty {
      margin-top: 40px; text-align: center; color: #8696a0;
      font-size: 13.5px; line-height: 1.5; padding: 0 18px;
    }
    .item {
      background: #1b272f; border: 1px solid #2a3942; border-radius: 12px;
      padding: 10px 12px; display: flex; flex-direction: column; gap: 6px;
    }
    .item.del { border-left: 3.5px solid #f15c6d; }
    .item.edt { border-left: 3.5px solid #ffd54f; }
    .itop {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .who {
      font-size: 13px; font-weight: 700; color: #e9edef;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .tag {
      font-size: 10.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px;
      flex: 0 0 auto;
    }
    .tag.del { background: rgba(241, 92, 109, 0.2); color: #ff8a98; }
    .tag.edt { background: rgba(255, 193, 7, 0.18); color: #ffd54f; }
    .time { font-size: 11px; color: #8696a0; }
    .body {
      font-size: 13.5px; color: #f0f4f6; line-height: 1.4;
      white-space: pre-wrap; word-break: break-word;
      user-select: text; -webkit-user-select: text;
    }
    .edit-box {
      background: rgba(0, 0, 0, 0.24); border-radius: 8px; padding: 6px 8px;
      font-size: 12.5px; color: #cfd8dc; white-space: pre-wrap; word-break: break-word;
    }
    .edit-lbl { font-size: 10.5px; color: #ffd54f; font-weight: 700; margin-bottom: 2px; }
    .thumb {
      max-width: 180px; max-height: 150px; border-radius: 8px; object-fit: cover;
      cursor: pointer; align-self: flex-start;
    }
    .iacts { display: flex; gap: 8px; margin-top: 2px; flex-wrap: wrap; }
    .ibtn {
      border: 1px solid #2f3f48; background: #233138; color: #e9edef;
      border-radius: 999px; padding: 5px 11px; font-size: 11.5px; font-weight: 600;
      cursor: pointer;
    }
    .ibtn.pri { background: #00a884; border-color: #00a884; color: #111b21; }
  `;

  const VIEWER_SHADOW_CSS = `
    :host { all: initial; display: block; width: 100%; height: 100%; }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    .overlay {
      position: fixed; inset: 0; width: 100vw; height: 100dvh;
      background: rgba(8, 13, 17, 0.96);
      display: flex; flex-direction: column;
      font-family: system-ui, -apple-system, Roboto, sans-serif; color: #e9edef;
    }
    .topbar {
      flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between;
      gap: 10px; padding: 12px 14px; background: #182229; border-bottom: 1px solid #233138;
    }
    .title { font-size: 14px; font-weight: 600; color: #ff8a98; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .actions { display: flex; gap: 8px; flex: 0 0 auto; }
    .tbtn {
      border: 1px solid #2f3f48; background: #202c33; color: #e9edef;
      border-radius: 999px; padding: 7px 14px; font-size: 13px; font-weight: 600; cursor: pointer;
    }
    .tbtn.pri { background: #00a884; border-color: #00a884; color: #111b21; }
    .stage {
      flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center;
      padding: 12px; overflow: auto;
    }
    .stage img, .stage video { max-width: 100%; max-height: 100%; border-radius: 10px; }
    .stage audio { width: min(340px, 92vw); }
    .acard {
      background: #1f2c34; border: 1px solid #2f3f48; border-radius: 18px;
      padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 14px;
    }
    .cap {
      flex: 0 0 auto; padding: 12px 16px 18px 16px; background: #182229;
      border-top: 1px solid #233138; font-size: 14px; text-align: center; word-break: break-word;
    }
    .msg { font-size: 14px; color: #8696a0; text-align: center; max-width: 320px; line-height: 1.5; }
  `;

  // =========================================================================
  // 3. WEWNETRZNE MODULY WHATSAPP WEB + PRZECHWYTYWANIE
  // =========================================================================
  const waState = {
    msgCollection: null,
    chatCollection: null,
    downloadManager: null,
    hookedProtoSet: false,
    hookedColAdd: false,
    hookedColEvents: false,
    decodeHooks: [],
    loggedSummary: false
  };

  function safeExport(map, name) {
    let mod = map[name] && map[name].exports;
    if (!mod) {
      try { mod = window.require(name); } catch (_) { mod = null; }
    }
    return mod;
  }

  function patchExportFn(obj, key, wrapperFactory) {
    if (!obj || (typeof obj !== "object" && typeof obj !== "function")) return false;
    let orig;
    try { orig = obj[key]; } catch (_) { return false; }
    if (typeof orig !== "function" || orig.__wakAdHooked) return false;

    const wrapped = wrapperFactory(orig);
    wrapped.__wakAdHooked = true;

    try {
      obj[key] = wrapped;
      if (obj[key] === wrapped) return true;
    } catch (_) {}

    try {
      const desc = Object.getOwnPropertyDescriptor(obj, key);
      if (!desc || desc.configurable) {
        Object.defineProperty(obj, key, {
          value: wrapped,
          writable: true,
          configurable: true,
          enumerable: desc ? desc.enumerable : true
        });
        if (obj[key] === wrapped) return true;
      }
    } catch (_) {}

    return false;
  }

  function resolveChatName(msg) {
    try {
      const chat = msg.chat || (typeof msg.getChat === "function" && msg.getChat()) ||
        (waState.chatCollection && msg.id && msg.id.remote && waState.chatCollection.get(msg.id.remote));
      if (chat) {
        const nm = chat.formattedTitle || chat.name || (chat.contact && (chat.contact.name || chat.contact.pushname));
        if (nm && typeof nm === "string") return nm.trim();
      }
    } catch (_) {}
    const remote = msg && msg.id && msg.id.remote && (msg.id.remote.user || msg.id.remote._serialized || String(msg.id.remote));
    return remote ? String(remote).replace(/@.*$/, "") : "Czat";
  }

  function resolveSenderName(msg) {
    if (!msg) return "Nieznany";
    if (msg.id && msg.id.fromMe) return "Ty";
    try {
      const s = msg.senderObj || msg.notifyName;
      if (typeof s === "string" && s.trim()) return s.trim();
      if (s && typeof s === "object") {
        const nm = s.name || s.shortName || s.pushname || s.verifiedName;
        if (nm) return String(nm).trim();
      }
    } catch (_) {}
    return resolveChatName(msg);
  }

  function extractTextFromModel(msg) {
    if (!msg || typeof msg !== "object") return "";
    const type = msg.type || "";
    if (type === "revoked" || type === "protocol" || type === "ciphertext") return "";
    if (isMediaMsgType(type)) {
      return typeof msg.caption === "string" ? msg.caption.trim() : "";
    }
    if (typeof msg.body === "string") return msg.body.trim();
    if (typeof msg.caption === "string") return msg.caption.trim();
    return "";
  }

  function extractThumbDataUrl(msg) {
    if (!msg || typeof msg !== "object") return "";
    if (!isMediaMsgType(msg.type)) return "";
    if (msg.type === "ptt" || msg.type === "audio" || msg.type === "document") return "";
    if (typeof msg.body === "string" && msg.body.length > 40 && msg.body.length < 28000) {
      if (msg.body.startsWith("data:image/")) return msg.body;
      if (/^[A-Za-z0-9+/=\r\n]+$/.test(msg.body.slice(0, 80))) {
        return "data:image/jpeg;base64," + msg.body.replace(/\s+/g, "");
      }
    }
    return "";
  }

  function buildSnapshotFromModel(msg) {
    const idStr = getMsgIdStr(msg);
    if (!idStr) return null;
    const type = msg.type || "chat";
    if (type === "revoked" || type === "protocol" || type === "gp2" || type === "e2e_notification" || type === "notification_template") {
      return null;
    }

    const text = extractTextFromModel(msg);
    const thumb = extractThumbDataUrl(msg);
    const hasMedia = isMediaMsgType(type);
    if (!text && !hasMedia && !thumb) return null;

    const existingLive = lookupByAnyId(liveMap, liveTailMap, idStr);
    const tsMs = typeof msg.t === "number" ? (msg.t < 1e12 ? msg.t * 1000 : msg.t) : Date.now();

    const snap = {
      id: idStr,
      shortId: getTailId(idStr),
      chatName: resolveChatName(msg),
      sender: resolveSenderName(msg),
      fromMe: !!(msg.id && msg.id.fromMe),
      type,
      mimetype: msg.mimetype || (existingLive && existingLive.mimetype) || "",
      filename: msg.filename || (existingLive && existingLive.filename) || "",
      text: text || (existingLive && existingLive.text) || "",
      thumb: thumb || (existingLive && existingLive.thumb) || "",
      ts: tsMs
    };

    // Zapisz lekka wersje w ring buffer (przetrwa restart!)
    putInIndexedMap(ringMap, ringTailMap, idStr, {
      id: snap.id,
      shortId: snap.shortId,
      chatName: snap.chatName,
      sender: snap.sender,
      fromMe: snap.fromMe,
      type: snap.type,
      mimetype: snap.mimetype,
      filename: snap.filename,
      text: snap.text.slice(0, 1800),
      thumb: snap.thumb.length < 18000 ? snap.thumb : "",
      ts: snap.ts
    });
    scheduleSaveRing();

    // Zapisz bogata wersje w RAM (wraz z kluczami do ewentualnego pobrania mediow przed usunieciem)
    const liveSnap = Object.assign({}, snap, {
      mediaKey: msg.mediaKey || (existingLive && existingLive.mediaKey) || null,
      directPath: msg.directPath || (existingLive && existingLive.directPath) || null,
      encFilehash: msg.encFilehash || (existingLive && existingLive.encFilehash) || null,
      filehash: msg.filehash || (existingLive && existingLive.filehash) || null,
      mediaKeyTimestamp: msg.mediaKeyTimestamp || (existingLive && existingLive.mediaKeyTimestamp) || null,
      msgRef: msg
    });
    putInIndexedMap(liveMap, liveTailMap, idStr, liveSnap);

    return liveSnap;
  }

  function getExtFromMime(mime, type, filename) {
    if (filename && filename.includes(".")) {
      const ext = filename.split(".").pop().replace(/[^a-zA-Z0-9]/g, "");
      if (ext && ext.length <= 6) return ext;
    }
    const m = (mime || "").toLowerCase();
    if (m.includes("mp4")) return "mp4";
    if (m.includes("webm")) return "webm";
    if (m.includes("png")) return "png";
    if (m.includes("webp")) return "webp";
    if (m.includes("gif")) return "gif";
    if (m.includes("ogg") || m.includes("opus")) return "ogg";
    if (m.includes("mpeg") || m.includes("mp3")) return "mp3";
    if (m.includes("pdf")) return "pdf";
    if (type === "video" || type === "ptv") return "mp4";
    if (type === "ptt" || type === "audio") return "ogg";
    if (type === "sticker") return "webp";
    return "jpg";
  }

  function extractBlobFromModel(msg) {
    const md = msg && msg.mediaData;
    if (!md || !md.mediaBlob) return null;
    const mb = md.mediaBlob;
    if (mb instanceof Blob) return mb;
    if (mb._blob instanceof Blob) return mb._blob;
    if (typeof mb.forceToBlob === "function") {
      try {
        const b = mb.forceToBlob();
        if (b instanceof Blob) return b;
      } catch (_) {}
    }
    return null;
  }

  const downloadingMediaKeys = new Set();
  async function preserveMediaBlob(vaultKey, liveSnap) {
    if (!vaultKey || !liveSnap || !isMediaMsgType(liveSnap.type)) return false;
    if (downloadingMediaKeys.has(vaultKey)) return false;
    downloadingMediaKeys.add(vaultKey);

    try {
      const mime = liveSnap.mimetype || (
        liveSnap.type === "video" || liveSnap.type === "ptv" ? "video/mp4" :
        liveSnap.type === "ptt" || liveSnap.type === "audio" ? "audio/ogg" :
        liveSnap.type === "sticker" ? "image/webp" : "image/jpeg"
      );
      const ext = getExtFromMime(mime, liveSnap.type, liveSnap.filename);

      // 1. Moze blob juz siedzi w pamieci modelu?
      let blob = extractBlobFromModel(liveSnap.msgRef);

      // 2. Jesli nie, pobierz i odszyfruj natychmiast przez WAWebDownloadManager (zanim klucze znikna!)
      if (!blob && waState.downloadManager && liveSnap.directPath && liveSnap.mediaKey) {
        try {
          const encType =
            liveSnap.type === "video" ? "video" :
            liveSnap.type === "ptv" ? "ptv" :
            liveSnap.type === "ptt" ? "ptt" :
            liveSnap.type === "audio" ? "audio" :
            liveSnap.type === "sticker" ? "sticker" :
            liveSnap.type === "document" ? "document" : "image";
          const buf = await waState.downloadManager.downloadAndMaybeDecrypt({
            directPath: liveSnap.directPath,
            encFilehash: liveSnap.encFilehash,
            filehash: liveSnap.filehash,
            mediaKey: liveSnap.mediaKey,
            mediaKeyTimestamp: liveSnap.mediaKeyTimestamp,
            type: encType,
            signal: new AbortController().signal
          });
          if (buf) {
            blob = buf instanceof Blob ? buf : new Blob([buf], { type: mime });
          }
        } catch (err) {
          console.warn("[WAk AntiDelete v1] Media decrypt err:", err);
        }
      }

      if (blob && blob.size >= 16) {
        const ok = await idbPutMedia(vaultKey, blob, blob.type || mime, ext);
        if (ok) {
          const entry = lookupByAnyId(vaultMap, vaultTailMap, vaultKey);
          if (entry) {
            entry.hasSavedMedia = true;
            entry.mediaMime = blob.type || mime;
            entry.mediaExt = ext;
            scheduleSaveVault();
            scheduleDomRestoreScan();
            if (drawerOpen) renderDrawerList();
          }
          return true;
        }
      }
    } finally {
      downloadingMediaKeys.delete(vaultKey);
    }
    return false;
  }

  // Zapisanie USUNIECIA wiadomosci do Vault
  function recordDeletedMessage(idOrTail, modelBeforeWipe) {
    const idStr = (modelBeforeWipe && getMsgIdStr(modelBeforeWipe)) || idOrTail || "";
    if (!idStr) return;

    const liveSnap =
      (modelBeforeWipe && buildSnapshotFromModel(modelBeforeWipe)) ||
      lookupByAnyId(liveMap, liveTailMap, idStr) ||
      lookupByAnyId(ringMap, ringTailMap, idStr);

    if (!liveSnap) return;

    const existing = lookupByAnyId(vaultMap, vaultTailMap, liveSnap.id);
    if (existing && existing.deleted) return; // Juz zapisana jako usunieta

    const now = Date.now();
    const entry = existing || {
      id: liveSnap.id,
      shortId: liveSnap.shortId || getTailId(liveSnap.id),
      chatName: liveSnap.chatName,
      sender: liveSnap.sender,
      fromMe: !!liveSnap.fromMe,
      type: liveSnap.type,
      mimetype: liveSnap.mimetype || "",
      filename: liveSnap.filename || "",
      text: liveSnap.text || "",
      thumb: liveSnap.thumb || "",
      ts: liveSnap.ts || now,
      edits: [],
      hasSavedMedia: false
    };

    entry.deleted = true;
    entry.deletedAt = now;
    entry.updatedAt = now;
    if (!entry.text && liveSnap.text) entry.text = liveSnap.text;
    if (!entry.thumb && liveSnap.thumb) entry.thumb = liveSnap.thumb;

    putInIndexedMap(vaultMap, vaultTailMap, entry.id, entry);
    scheduleSaveVault();

    if (isMediaMsgType(entry.type)) {
      preserveMediaBlob(entry.id, liveSnap);
    }

    unreadCount++;
    updateFabBadge();
    scheduleDomRestoreScan();
    if (drawerOpen) renderDrawerList();

    const who = entry.fromMe ? "Usunięto własną wiadomość" : `${entry.sender} usunął wiadomość`;
    showToast(`🗑️ ${who} — zachowano!`);
    console.log("[WAk AntiDelete v1] Zachowano usunieta wiadomosc:", {
      id: entry.shortId,
      sender: entry.sender,
      type: entry.type,
      len: (entry.text || "").length
    });
  }

  // Zapisanie EDYCJI wiadomosci do Vault
  function recordEditedMessage(idOrTail, oldText, newText, modelObj) {
    const cleanOld = (oldText || "").trim();
    const cleanNew = (newText || "").trim();
    if (!cleanOld || !cleanNew || cleanOld === cleanNew) return;

    const idStr = (modelObj && getMsgIdStr(modelObj)) || idOrTail || "";
    if (!idStr) return;

    const snap =
      lookupByAnyId(liveMap, liveTailMap, idStr) ||
      lookupByAnyId(ringMap, ringTailMap, idStr) ||
      (modelObj && buildSnapshotFromModel(modelObj));

    const entryId = (snap && snap.id) || idStr;
    const now = Date.now();
    const existing = lookupByAnyId(vaultMap, vaultTailMap, entryId);

    const entry = existing || {
      id: entryId,
      shortId: getTailId(entryId),
      chatName: (snap && snap.chatName) || (modelObj ? resolveChatName(modelObj) : "Czat"),
      sender: (snap && snap.sender) || (modelObj ? resolveSenderName(modelObj) : "Nieznany"),
      fromMe: !!(snap ? snap.fromMe : (modelObj && modelObj.id && modelObj.id.fromMe)),
      type: (snap && snap.type) || (modelObj && modelObj.type) || "chat",
      mimetype: (snap && snap.mimetype) || "",
      filename: (snap && snap.filename) || "",
      text: cleanNew,
      thumb: (snap && snap.thumb) || "",
      ts: (snap && snap.ts) || now,
      deleted: false,
      edits: [],
      hasSavedMedia: false
    };

    if (!Array.isArray(entry.edits)) entry.edits = [];
    const lastSaved = entry.edits[entry.edits.length - 1];
    if (!lastSaved || lastSaved.text !== cleanOld) {
      entry.edits.push({ text: cleanOld, ts: now });
      if (entry.edits.length > 10) entry.edits = entry.edits.slice(-10);
    }
    entry.text = cleanNew;
    entry.edited = true;
    entry.editedAt = now;
    entry.updatedAt = now;

    putInIndexedMap(vaultMap, vaultTailMap, entry.id, entry);
    scheduleSaveVault();

    // Zaktualizuj biezacy tekst w liveMap i ringMap, zeby kolejna edycja zlapala ten krok
    const live = lookupByAnyId(liveMap, liveTailMap, entry.id);
    if (live) live.text = cleanNew;
    const ring = lookupByAnyId(ringMap, ringTailMap, entry.id);
    if (ring) ring.text = cleanNew;
    scheduleSaveRing();

    unreadCount++;
    updateFabBadge();
    scheduleDomRestoreScan();
    if (drawerOpen) renderDrawerList();

    const who = entry.fromMe ? "Zapisano wersję przed edycją" : `${entry.sender} edytował wiadomość`;
    showToast(`✏️ ${who}`);
    console.log("[WAk AntiDelete v1] Zachowano edycje:", {
      id: entry.shortId,
      sender: entry.sender,
      versions: entry.edits.length
    });
  }

  // =========================================================================
  // 4. HAKI: Msg.prototype.set + MsgCollection + decodeProtobuf
  // =========================================================================
  function inspectSetArgs(model, key, val) {
    if (!model || typeof model !== "object") return;
    const idStr = getMsgIdStr(model);
    if (!idStr) return;

    let attrs = null;
    if (typeof key === "object" && key !== null) {
      attrs = key;
    } else if (typeof key === "string") {
      attrs = { [key]: val };
    }
    if (!attrs) return;

    const nextType = attrs.type;
    const curType = model.type || "";

    // 1. WYKRYCIE COFNIECIA (REVOKE) ZANIM MODEL ZOSTANIE WYCZYSZCZONY!
    if (
      (nextType === "revoked" && curType !== "revoked") ||
      (attrs.subtype === "sender" && nextType === "revoked") ||
      (attrs.subtype === "admin" && nextType === "revoked")
    ) {
      recordDeletedMessage(idStr, model);
      return;
    }

    // 2. WYKRYCIE EDYCJI WIADOMOSCI
    if (curType !== "revoked" && nextType !== "revoked") {
      if (typeof attrs.body === "string" && !isMediaMsgType(curType)) {
        const oldBody = typeof model.body === "string" ? model.body : "";
        if (oldBody && attrs.body && oldBody !== attrs.body && (attrs.latestEditMsgKey || attrs.latestEditSenderTimestampMs || model.t)) {
          recordEditedMessage(idStr, oldBody, attrs.body, model);
        }
      }
      if (typeof attrs.caption === "string" && isMediaMsgType(curType)) {
        const oldCap = typeof model.caption === "string" ? model.caption : "";
        if (oldCap && attrs.caption && oldCap !== attrs.caption) {
          recordEditedMessage(idStr, oldCap, attrs.caption, model);
        }
      }
    }
  }

  function hookMsgPrototypeFromSample(sampleModel) {
    if (waState.hookedProtoSet || !sampleModel || typeof sampleModel !== "object") return;
    let proto = Object.getPrototypeOf(sampleModel);
    while (proto && proto !== Object.prototype) {
      if (Object.prototype.hasOwnProperty.call(proto, "set") && typeof proto.set === "function") {
        const ok = patchExportFn(proto, "set", orig => function (key, val, opts) {
          if (!instanceDestroyed) {
            try { inspectSetArgs(this, key, val); } catch (_) {}
          }
          return orig.call(this, key, val, opts);
        });
        if (ok) {
          waState.hookedProtoSet = true;
          console.log("[WAk AntiDelete v1] Podpieto hak na MsgModel.prototype.set!");
        }
        return;
      }
      proto = Object.getPrototypeOf(proto);
    }
  }

  function hookDecodeProtobufForRevokes(map) {
    const names = Object.keys(map);
    for (const name of names) {
      const entry = map[name];
      const mod = entry && entry.exports;
      if (!mod || (typeof mod !== "object" && typeof mod !== "function")) continue;

      let keys;
      try { keys = Object.keys(mod); } catch (_) { continue; }
      if (keys.length === 0 || keys.length > 120) continue;

      for (const key of keys) {
        if (!/^decodeProtobuf/i.test(key)) continue;
        const fullName = `${name}.${key}`;
        if (waState.decodeHooks.includes(fullName)) continue;

        const ok = patchExportFn(mod, key, orig => function (...args) {
          const out = orig.apply(this, args);
          if (!instanceDestroyed && out && typeof out === "object") {
            try {
              const pm = out.protocolMessage || (out.message && out.message.protocolMessage);
              if (pm && typeof pm === "object") {
                // REVOKE (type === 0 lub "REVOKE")
                if ((pm.type === 0 || pm.type === "REVOKE") && pm.key && pm.key.id) {
                  const targetShortId = pm.key.id;
                  setTimeout(() => {
                    if (!instanceDestroyed) recordDeletedMessage(targetShortId, null);
                  }, 40);
                }
                // MESSAGE_EDIT (type === 14 lub "MESSAGE_EDIT")
                if ((pm.type === 14 || pm.type === "MESSAGE_EDIT") && pm.key && pm.key.id && pm.editedMessage) {
                  const targetShortId = pm.key.id;
                  const em = pm.editedMessage;
                  const newTxt =
                    em.conversation ||
                    (em.extendedTextMessage && em.extendedTextMessage.text) ||
                    (em.imageMessage && em.imageMessage.caption) ||
                    (em.videoMessage && em.videoMessage.caption) ||
                    "";
                  if (newTxt) {
                    const prevSnap =
                      lookupByAnyId(liveMap, liveTailMap, targetShortId) ||
                      lookupByAnyId(ringMap, ringTailMap, targetShortId);
                    if (prevSnap && prevSnap.text && prevSnap.text !== newTxt) {
                      recordEditedMessage(prevSnap.id, prevSnap.text, newTxt, prevSnap.msgRef || null);
                    }
                  }
                }
              }
            } catch (_) {}
          }
          return out;
        });

        if (ok) waState.decodeHooks.push(fullName);
      }
    }
  }

  function hookCollections(map) {
    if (!waState.msgCollection) {
      const names = Object.keys(map).filter(n => /^WAWebMsgCollection$/i.test(n) || /msgcollection/i.test(n));
      for (const name of names) {
        const mod = safeExport(map, name);
        const col = mod && (mod.MsgCollection || mod.default || mod);
        if (col && typeof col.get === "function") {
          waState.msgCollection = col;
          break;
        }
      }
    }

    if (!waState.chatCollection) {
      const names = Object.keys(map).filter(n => /^WAWebChatCollection$/i.test(n) || /chatcollection/i.test(n));
      for (const name of names) {
        const mod = safeExport(map, name);
        const col = mod && (mod.ChatCollection || mod.default || mod);
        if (col && typeof col.get === "function") {
          waState.chatCollection = col;
          break;
        }
      }
    }

    if (!waState.downloadManager) {
      const names = Object.keys(map).filter(n => /^WAWebDownloadManager$/i.test(n) || /downloadmanager/i.test(n));
      for (const name of names) {
        const mod = safeExport(map, name);
        const dm = mod && (mod.downloadManager || mod.default || mod);
        if (dm && typeof dm.downloadAndMaybeDecrypt === "function") {
          waState.downloadManager = dm;
          break;
        }
      }
    }

    const col = waState.msgCollection;
    if (!col) return;

    // Zeskanuj istniejace modele i podepnij prototyp set()
    try {
      const arr = typeof col.getModelsArray === "function"
        ? col.getModelsArray()
        : (Array.isArray(col._models) ? col._models : []);
      if (arr.length > 0 && !waState.hookedProtoSet) {
        hookMsgPrototypeFromSample(arr[0]);
      }
      for (const m of arr) {
        buildSnapshotFromModel(m);
      }
    } catch (_) {}

    // Hook na add/gadd
    for (const methodName of ["add", "gadd"]) {
      const ok = patchExportFn(col, methodName, orig => function (models, ...rest) {
        if (!instanceDestroyed && models) {
          const list = Array.isArray(models) ? models : [models];
          for (const item of list) {
            try {
              if (item && item.type === "revoked") {
                const targetId = getMsgIdStr(item) || (item.protocolMessageKey && item.protocolMessageKey.id);
                if (targetId) recordDeletedMessage(targetId, null);
              }
            } catch (_) {}
          }
        }
        const res = orig.call(this, models, ...rest);
        if (!instanceDestroyed && res) {
          const outList = Array.isArray(res) ? res : [res];
          for (const m of outList) {
            try {
              if (m && !waState.hookedProtoSet) hookMsgPrototypeFromSample(m);
              if (m && m.type === "revoked") {
                recordDeletedMessage(getMsgIdStr(m), null);
              } else if (m) {
                buildSnapshotFromModel(m);
              }
            } catch (_) {}
          }
        }
        return res;
      });
      if (ok) waState.hookedColAdd = true;
    }

    // Nasluchy Backbone na kolekcji jako dodatkowa siec bezpieczenstwa
    if (!waState.hookedColEvents && typeof col.on === "function") {
      waState.hookedColEvents = true;
      col.on("add", model => {
        if (instanceDestroyed || !model) return;
        try {
          if (!waState.hookedProtoSet) hookMsgPrototypeFromSample(model);
          if (model.type === "revoked") {
            recordDeletedMessage(getMsgIdStr(model), null);
          } else {
            buildSnapshotFromModel(model);
          }
        } catch (_) {}
      });
      col.on("change:type", (model, newType) => {
        if (instanceDestroyed || !model) return;
        try {
          if (newType === "revoked") {
            recordDeletedMessage(getMsgIdStr(model), null);
          }
        } catch (_) {}
      });
      col.on("change:body", (model, newBody) => {
        if (instanceDestroyed || !model || model.type === "revoked") return;
        try {
          const idStr = getMsgIdStr(model);
          const prev = lookupByAnyId(liveMap, liveTailMap, idStr) || lookupByAnyId(ringMap, ringTailMap, idStr);
          if (prev && prev.text && typeof newBody === "string" && newBody.trim() && prev.text !== newBody.trim()) {
            recordEditedMessage(idStr, prev.text, newBody.trim(), model);
          } else {
            buildSnapshotFromModel(model);
          }
        } catch (_) {}
      });
      col.on("change:caption", (model, newCap) => {
        if (instanceDestroyed || !model || model.type === "revoked") return;
        try {
          const idStr = getMsgIdStr(model);
          const prev = lookupByAnyId(liveMap, liveTailMap, idStr) || lookupByAnyId(ringMap, ringTailMap, idStr);
          if (prev && prev.text && typeof newCap === "string" && newCap.trim() && prev.text !== newCap.trim()) {
            recordEditedMessage(idStr, prev.text, newCap.trim(), model);
          } else {
            buildSnapshotFromModel(model);
          }
        } catch (_) {}
      });
    }
  }

  function initInternalHooks() {
    if (instanceDestroyed || typeof window.require !== "function") return false;
    let dbg;
    try {
      dbg = window.require("__debug");
    } catch (_) {
      return false;
    }
    const map = dbg && (dbg.modulesMap || dbg.modules);
    if (!map || typeof map !== "object") return false;

    hookCollections(map);
    hookDecodeProtobufForRevokes(map);

    if (!waState.loggedSummary && waState.msgCollection) {
      waState.loggedSummary = true;
      console.log("[WAk AntiDelete v1] Podpieto haki:", {
        msgCol: !!waState.msgCollection,
        protoSet: waState.hookedProtoSet,
        addHook: waState.hookedColAdd,
        decodeHooks: waState.decodeHooks.length,
        dlMgr: !!waState.downloadManager,
        vault: vaultMap.size,
        ring: ringMap.size
      });
    }
    return !!(waState.msgCollection && waState.hookedProtoSet);
  }

  // =========================================================================
  // 5. PELNOEKRANOWY PODGLAD ZACHOWANYCH MEDIOW (SHADOW DOM)
  // =========================================================================
  let viewerHost = null;

  function closeViewer() {
    if (viewerHost && viewerHost.isConnected) viewerHost.remove();
    const stray = document.getElementById(VIEWER_HOST_ID);
    if (stray) stray.remove();
    viewerHost = null;
  }

  function triggerDownloadUrl(url, filename) {
    if (!url) return;
    try {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 400);
      showToast(`⬇ Pobieranie: ${filename}`);
    } catch (_) {
      showToast("Nie udało się zapisać pliku");
    }
  }

  async function openSavedMediaViewer(entry) {
    if (!entry) return;
    closeViewer();

    const host = makeEl("div");
    host.id = VIEWER_HOST_ID;
    host.setAttribute("data-wak-mef-notemoji", "1");
    host.setAttribute("data-wak-emoji-closing", "1");
    viewerHost = host;

    const shadow = host.attachShadow({ mode: "closed" });
    const st = makeEl("style");
    st.textContent = VIEWER_SHADOW_CSS;
    shadow.appendChild(st);

    const overlay = makeEl("div", "overlay");
    ["touchstart", "touchend", "pointerdown", "click"].forEach(ev => {
      overlay.addEventListener(ev, e => e.stopPropagation());
    });

    const topbar = makeEl("div", "topbar");
    topbar.appendChild(makeEl("div", "title", `🗑️ ${entry.sender} — ${mediaTypeLabel(entry.type) || "Plik"}`));
    const acts = makeEl("div", "actions");
    const dlBtn = makeEl("button", "tbtn pri", "⬇ Pobierz");
    dlBtn.type = "button";
    dlBtn.style.display = "none";
    const closeBtn = makeEl("button", "tbtn", "✕");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeViewer);
    acts.appendChild(dlBtn);
    acts.appendChild(closeBtn);
    topbar.appendChild(acts);

    const stage = makeEl("div", "stage");
    stage.appendChild(makeEl("div", "msg", "Ładowanie zachowanego pliku..."));

    overlay.appendChild(topbar);
    overlay.appendChild(stage);
    if (entry.text) overlay.appendChild(makeEl("div", "cap", entry.text));

    shadow.appendChild(overlay);
    document.body.appendChild(host);

    let mediaObj = blobUrlCache.get(entry.id) || null;
    if (!mediaObj) {
      const rec = await idbGetMedia(entry.id);
      if (rec && rec.blob instanceof Blob) {
        mediaObj = {
          url: URL.createObjectURL(rec.blob),
          mime: rec.mime || rec.blob.type || entry.mediaMime || "",
          ext: rec.ext || entry.mediaExt || getExtFromMime(rec.mime, entry.type, entry.filename)
        };
        blobUrlCache.set(entry.id, mediaObj);
      }
    }

    if (!viewerHost || viewerHost !== host) return;
    while (stage.firstChild) stage.firstChild.remove();

    if (!mediaObj && entry.thumb) {
      const img = makeEl("img");
      img.src = entry.thumb;
      stage.appendChild(img);
      dlBtn.style.display = "inline-flex";
      dlBtn.onclick = () => triggerDownloadUrl(entry.thumb, `WAk_Deleted_${entry.shortId || "img"}.jpg`);
      return;
    }

    if (!mediaObj) {
      stage.appendChild(makeEl("div", "msg", "Pełny plik nie zdążył się zapisać przed usunięciem lub wygasł."));
      return;
    }

    dlBtn.style.display = "inline-flex";
    const fname = entry.filename || `WAk_Deleted_${(entry.shortId || Date.now()).toString().slice(-8)}.${mediaObj.ext}`;
    dlBtn.onclick = () => triggerDownloadUrl(mediaObj.url, fname);

    const mimeLow = (mediaObj.mime || "").toLowerCase();
    if (mimeLow.startsWith("video/") || entry.type === "video" || entry.type === "ptv") {
      const vid = makeEl("video");
      vid.src = mediaObj.url;
      vid.controls = true;
      vid.autoplay = true;
      vid.playsInline = true;
      stage.appendChild(vid);
    } else if (mimeLow.startsWith("audio/") || entry.type === "ptt" || entry.type === "audio") {
      const card = makeEl("div", "acard");
      card.appendChild(makeEl("div", "", "🎤 Zachowana głosówka / audio"));
      const aud = makeEl("audio");
      aud.src = mediaObj.url;
      aud.controls = true;
      aud.autoplay = true;
      card.appendChild(aud);
      stage.appendChild(card);
    } else if (mimeLow.startsWith("image/") || entry.type === "image" || entry.type === "sticker") {
      const img = makeEl("img");
      img.src = mediaObj.url;
      stage.appendChild(img);
    } else {
      stage.appendChild(makeEl("div", "msg", `📄 Zachowany dokument: ${fname}\nKliknij „Pobierz” w prawym górnym rogu.`));
    }
  }

  // =========================================================================
  // 6. PRZYWRACANIE USUNIETYCH I EDYTOWANYCH BEZPOSREDNIO W DYMKACH CZATU
  // =========================================================================
  function restoreMessagesInDom() {
    if (instanceDestroyed || vaultMap.size === 0) return;
    const main = document.getElementById("main");
    if (!main) return;

    const rows = main.querySelectorAll("div[data-id]");
    for (const node of rows) {
      const dataId = node.getAttribute("data-id") || "";
      if (!dataId) continue;

      const entry = lookupByAnyId(vaultMap, vaultTailMap, dataId);
      if (!entry) continue;

      const bubble = node.querySelector(".message-in, .message-out") || node;
      const target =
        bubble.querySelector("[data-pre-plain-text]") ||
        bubble.querySelector(".copyable-text") ||
        bubble.firstElementChild ||
        bubble;

      // 1. USUNIETA WIADOMOSC
      if (entry.deleted) {
        const existingBox = node.querySelector(".wak-ad-restored");
        const mediaFlag = entry.hasSavedMedia ? "1" : "0";
        if (existingBox && existingBox.dataset.wakAdMedia === mediaFlag) continue;
        if (existingBox) existingBox.remove();

        const box = makeEl("div", "wak-ad-restored");
        box.dataset.wakAdMedia = mediaFlag;
        box.setAttribute("data-wak-mef-notemoji", "1");
        box.setAttribute("data-wak-emoji-closing", "1");

        const head = makeEl("div", "wak-ad-restored-head");
        const whoLbl = entry.fromMe ? "🗑️ Usunięta (Twoja)" : "🗑️ Usunięta — zachowano";
        head.appendChild(makeEl("span", "", whoLbl));
        head.appendChild(makeEl("span", "", formatClock(entry.deletedAt)));
        box.appendChild(head);

        if (entry.thumb) {
          const img = makeEl("img", "wak-ad-thumb");
          img.src = entry.thumb;
          img.addEventListener("click", ev => {
            ev.stopPropagation();
            openSavedMediaViewer(entry);
          });
          box.appendChild(img);
        }

        const typeTag = mediaTypeLabel(entry.type);
        const displayTxt = entry.text
          ? (typeTag ? `${typeTag}: ${entry.text}` : entry.text)
          : (typeTag || "(pusta wiadomość)");
        box.appendChild(makeEl("div", "wak-ad-restored-text", displayTxt));

        const btnRow = makeEl("div", "wak-ad-btn-row");
        if (entry.text) {
          const cpBtn = makeEl("button", "wak-ad-mini-btn", "📋 Kopiuj");
          cpBtn.type = "button";
          cpBtn.addEventListener("click", ev => {
            ev.stopPropagation();
            if (copyText(entry.text)) showToast("Skopiowano usunięty tekst");
          });
          btnRow.appendChild(cpBtn);
        }
        if (entry.hasSavedMedia || entry.thumb) {
          const viewBtn = makeEl(
            "button",
            "wak-ad-mini-btn media",
            entry.hasSavedMedia ? "👁️ Otwórz / Pobierz" : "👁️ Podgląd"
          );
          viewBtn.type = "button";
          viewBtn.addEventListener("click", ev => {
            ev.stopPropagation();
            openSavedMediaViewer(entry);
          });
          btnRow.appendChild(viewBtn);
        }
        if (btnRow.childNodes.length > 0) box.appendChild(btnRow);

        try { target.appendChild(box); } catch (_) {}
      }

      // 2. EDYTOWANA WIADOMOSC (pokaz poprzednie wersje!)
      if (entry.edits && entry.edits.length > 0) {
        const existingEd = node.querySelector(".wak-ad-edited");
        const cntStr = String(entry.edits.length);
        if (existingEd && existingEd.dataset.wakAdEdits === cntStr) continue;
        if (existingEd) existingEd.remove();

        const edBox = makeEl("div", "wak-ad-edited");
        edBox.dataset.wakAdEdits = cntStr;
        edBox.setAttribute("data-wak-mef-notemoji", "1");
        edBox.setAttribute("data-wak-emoji-closing", "1");

        edBox.appendChild(
          makeEl(
            "div",
            "wak-ad-edited-head",
            entry.edits.length > 1 ? `✏️ Poprzednie wersje (${entry.edits.length}):` : "✏️ Przed edycją:"
          )
        );
        for (const ed of entry.edits) {
          const line = makeEl(
            "div",
            "wak-ad-edit-line",
            entry.edits.length > 1 ? `[${formatClock(ed.ts)}] ${ed.text}` : ed.text
          );
          edBox.appendChild(line);
        }

        try { target.appendChild(edBox); } catch (_) {}
      }
    }
  }

  let domRestoreRaf = 0;
  function scheduleDomRestoreScan() {
    if (domRestoreRaf || instanceDestroyed) return;
    domRestoreRaf = requestAnimationFrame(() => {
      domRestoreRaf = 0;
      try { restoreMessagesInDom(); } catch (_) {}
    });
  }

  // =========================================================================
  // 7. PANEL ARCHIWUM (VAULT DRAWER) + PRZECIAGALNA IKONA 🗑️
  // =========================================================================
  let drawerHost = null;
  let drawerOpen = false;
  let drawerTab = "all"; // "all" | "del" | "edt"
  let drawerQuery = "";
  let drawerListEl = null;

  function closeDrawer() {
    drawerOpen = false;
    drawerListEl = null;
    if (drawerHost && drawerHost.isConnected) drawerHost.remove();
    const stray = document.getElementById(DRAWER_HOST_ID);
    if (stray) stray.remove();
    drawerHost = null;
  }

  function renderDrawerList() {
    if (!drawerListEl) return;
    while (drawerListEl.firstChild) drawerListEl.firstChild.remove();

    const q = drawerQuery.trim().toLowerCase();
    const items = Array.from(vaultMap.values())
      .filter(it => {
        if (drawerTab === "del" && !it.deleted) return false;
        if (drawerTab === "edt" && !(it.edits && it.edits.length > 0)) return false;
        if (!q) return true;
        const hay = [
          it.sender || "",
          it.chatName || "",
          it.text || "",
          ...(it.edits || []).map(e => e.text || "")
        ].join(" ").toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => (b.updatedAt || b.deletedAt || b.ts || 0) - (a.updatedAt || a.deletedAt || a.ts || 0));

    if (items.length === 0) {
      drawerListEl.appendChild(
        makeEl(
          "div",
          "empty",
          vaultMap.size === 0
            ? "Archiwum jest puste.\nGdy ktoś usunie lub edytuje wiadomość (gdy WAk działa), pojawi się ona automatycznie tutaj oraz prosto w czacie."
            : "Brak wpisów pasujących do filtra."
        )
      );
      return;
    }

    for (const entry of items) {
      const card = makeEl("div", entry.deleted ? "item del" : "item edt");

      const top = makeEl("div", "itop");
      const title = entry.chatName && entry.chatName !== entry.sender
        ? `${entry.sender} • ${entry.chatName}`
        : entry.sender;
      top.appendChild(makeEl("div", "who", title || "Nieznany"));

      const tag = makeEl(
        "div",
        entry.deleted ? "tag del" : "tag edt",
        entry.deleted ? "🗑️ USUNIĘTA" : `✏️ EDYTOWANA (${entry.edits.length})`
      );
      top.appendChild(tag);
      card.appendChild(top);

      const whenMs = entry.deleted ? entry.deletedAt : (entry.editedAt || entry.updatedAt);
      card.appendChild(makeEl("div", "time", formatDateShort(whenMs)));

      if (entry.thumb) {
        const img = makeEl("img", "thumb");
        img.src = entry.thumb;
        img.addEventListener("click", () => openSavedMediaViewer(entry));
        card.appendChild(img);
      }

      if (entry.deleted) {
        const typeTag = mediaTypeLabel(entry.type);
        const bodyTxt = entry.text
          ? (typeTag ? `${typeTag}: ${entry.text}` : entry.text)
          : (typeTag || "(pusta wiadomość)");
        card.appendChild(makeEl("div", "body", bodyTxt));
      } else {
        card.appendChild(makeEl("div", "body", `Teraz: ${entry.text || ""}`));
      }

      if (entry.edits && entry.edits.length > 0) {
        const edBox = makeEl("div", "edit-box");
        edBox.appendChild(makeEl("div", "edit-lbl", "Przed edycją:"));
        for (const ed of entry.edits) {
          edBox.appendChild(makeEl("div", "", `• [${formatClock(ed.ts)}] ${ed.text}`));
        }
        card.appendChild(edBox);
      }

      const iacts = makeEl("div", "iacts");
      const copyTarget = entry.deleted
        ? entry.text
        : ((entry.edits && entry.edits[0] && entry.edits[0].text) || entry.text);
      if (copyTarget) {
        const cp = makeEl("button", "ibtn", "📋 Kopiuj");
        cp.type = "button";
        cp.addEventListener("click", () => {
          if (copyText(copyTarget)) showToast("Skopiowano do schowka");
        });
        iacts.appendChild(cp);
      }
      if (entry.hasSavedMedia || entry.thumb) {
        const op = makeEl("button", "ibtn pri", entry.hasSavedMedia ? "👁️ Otwórz / Pobierz" : "👁️ Podgląd");
        op.type = "button";
        op.addEventListener("click", () => openSavedMediaViewer(entry));
        iacts.appendChild(op);
      }
      if (iacts.childNodes.length > 0) card.appendChild(iacts);

      drawerListEl.appendChild(card);
    }
  }

  function openDrawer() {
    closeDrawer();
    unreadCount = 0;
    updateFabBadge();
    drawerOpen = true;

    const host = makeEl("div");
    host.id = DRAWER_HOST_ID;
    host.setAttribute("data-wak-mef-notemoji", "1");
    host.setAttribute("data-wak-emoji-closing", "1");
    drawerHost = host;

    const shadow = host.attachShadow({ mode: "closed" });
    const st = makeEl("style");
    st.textContent = DRAWER_SHADOW_CSS;
    shadow.appendChild(st);

    const bg = makeEl("div", "bg");
    ["touchstart", "touchend", "pointerdown", "click"].forEach(ev => {
      bg.addEventListener(ev, e => e.stopPropagation());
    });
    bg.addEventListener("click", e => {
      if (e.target === bg) closeDrawer();
    });

    const sheet = makeEl("div", "sheet");

    const hdr = makeEl("div", "hdr");
    const hdrLeft = makeEl("div");
    hdrLeft.appendChild(makeEl("div", "hdr-title", "🗑️ Anti-Delete Pro"));
    hdrLeft.appendChild(makeEl("div", "hdr-sub", `Zapisano: ${vaultMap.size} • Bufor: ${ringMap.size}`));
    hdr.appendChild(hdrLeft);

    const hdrBtns = makeEl("div", "hdr-btns");
    const clearBtn = makeEl("button", "hbtn danger", "Wyczyść");
    clearBtn.type = "button";
    clearBtn.addEventListener("click", () => {
      vaultMap.clear();
      vaultTailMap.clear();
      try { localStorage.removeItem(VAULT_STORAGE_KEY); } catch (_) {}
      idbClearAll();
      document.querySelectorAll(".wak-ad-restored, .wak-ad-edited").forEach(n => n.remove());
      renderDrawerList();
      showToast("Wyczyszczono archiwum Anti-Delete");
    });

    const closeBtn = makeEl("button", "hbtn", "✕");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeDrawer);

    hdrBtns.appendChild(clearBtn);
    hdrBtns.appendChild(closeBtn);
    hdr.appendChild(hdrBtns);
    sheet.appendChild(hdr);

    const tabs = makeEl("div", "tabs");
    const tabDefs = [
      { id: "all", label: "Wszystkie" },
      { id: "del", label: "🗑️ Usunięte" },
      { id: "edt", label: "✏️ Edytowane" }
    ];
    const tabNodes = [];
    for (const td of tabDefs) {
      const tb = makeEl("button", td.id === drawerTab ? "tab active" : "tab", td.label);
      tb.type = "button";
      tb.addEventListener("click", () => {
        drawerTab = td.id;
        tabNodes.forEach(n => n.node.classList.toggle("active", n.id === drawerTab));
        renderDrawerList();
      });
      tabNodes.push({ id: td.id, node: tb });
      tabs.appendChild(tb);
    }
    sheet.appendChild(tabs);

    const sw = makeEl("div", "search-wrap");
    const inp = makeEl("input", "search");
    inp.type = "search";
    inp.placeholder = "Szukaj nadawcy lub treści...";
    inp.value = drawerQuery;
    inp.addEventListener("input", () => {
      drawerQuery = inp.value || "";
      renderDrawerList();
    });
    sw.appendChild(inp);
    sheet.appendChild(sw);

    const list = makeEl("div", "list");
    drawerListEl = list;
    sheet.appendChild(list);

    bg.appendChild(sheet);
    shadow.appendChild(bg);
    document.body.appendChild(host);

    renderDrawerList();
  }

  let fabEl = null;
  let fabBadgeEl = null;

  function updateFabBadge() {
    if (!fabEl || !fabBadgeEl) return;
    if (unreadCount > 0) {
      fabEl.classList.add("has-unread");
      fabBadgeEl.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    } else {
      fabEl.classList.remove("has-unread");
      fabBadgeEl.textContent = "";
    }
  }

  function createFloatingFab() {
    const old = document.getElementById(FAB_ID);
    if (old) old.remove();

    const fab = makeEl("div", "", "🗑️");
    fab.id = FAB_ID;
    fab.setAttribute("data-wak-hub-shortcut", "1");
    window.__wakHubOpenArchive = () => {
      if (instanceDestroyed) return false;
      openDrawer();
      return true;
    };
    fab.setAttribute("title", "Archiwum Anti-Delete Pro");
    fab.setAttribute("data-wak-mef-notemoji", "1");
    fab.setAttribute("data-wak-emoji-closing", "1");

    const badge = makeEl("span", "wak-ad-badge", "");
    fab.appendChild(badge);
    fabEl = fab;
    fabBadgeEl = badge;

    // Przywroc zapisana pozycje (domyslnie lewa krawedz)
    try {
      const saved = JSON.parse(localStorage.getItem(FAB_POS_KEY) || "null");
      if (saved && typeof saved.x === "number" && typeof saved.y === "number") {
        const maxX = Math.max(10, (window.innerWidth || 360) - 50);
        const maxY = Math.max(60, (window.innerHeight || 700) - 100);
        fab.style.setProperty("left", `${Math.min(Math.max(8, saved.x), maxX)}px`, "important");
        fab.style.setProperty("top", `${Math.min(Math.max(54, saved.y), maxY)}px`, "important");
      }
    } catch (_) {}

    let dragging = false;
    let moved = false;
    let sx = 0, sy = 0, ox = 0, oy = 0;

    fab.addEventListener("pointerdown", e => {
      dragging = true;
      moved = false;
      sx = e.clientX;
      sy = e.clientY;
      const r = fab.getBoundingClientRect();
      ox = r.left;
      oy = r.top;
      try { fab.setPointerCapture(e.pointerId); } catch (_) {}
      e.stopPropagation();
    });

    fab.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (moved) {
        const vw = window.innerWidth || 360;
        const vh = window.innerHeight || 700;
        const nx = Math.min(Math.max(6, ox + dx), vw - 46);
        const ny = Math.min(Math.max(48, oy + dy), vh - 84);
        fab.style.setProperty("left", `${Math.round(nx)}px`, "important");
        fab.style.setProperty("top", `${Math.round(ny)}px`, "important");
      }
      e.stopPropagation();
    });

    fab.addEventListener("pointerup", e => {
      if (!dragging) return;
      dragging = false;
      e.stopPropagation();
      if (moved) {
        const r = fab.getBoundingClientRect();
        try { localStorage.setItem(FAB_POS_KEY, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (_) {}
      } else {
        openDrawer();
      }
    });

    document.body.appendChild(fab);
    updateFabBadge();
  }

  // =========================================================================
  // 8. PRZYCISK WSTECZ + CYKL ZYCIA
  // =========================================================================
  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__adV1Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (!instanceDestroyed) {
        if (viewerHost && viewerHost.isConnected) {
          closeViewer();
          return true;
        }
        if (drawerOpen) {
          closeDrawer();
          return true;
        }
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__adV1Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  let bodyObs = null;
  let retryTimer = 0;
  let periodicTimer = 0;

  window.__wakAntiDeleteCleanup = () => {
    instanceDestroyed = true;
    delete window.__wakHubOpenArchive;
    closeViewer();
    closeDrawer();
    if (bodyObs) { bodyObs.disconnect(); bodyObs = null; }
    if (retryTimer) { clearInterval(retryTimer); retryTimer = 0; }
    if (periodicTimer) { clearInterval(periodicTimer); periodicTimer = 0; }
    if (abortCtrl) { try { abortCtrl.abort(); } catch (_) {} }
    const fab = document.getElementById(FAB_ID);
    if (fab) fab.remove();
    const st = document.getElementById(STYLE_ID);
    if (st) st.remove();
    document.querySelectorAll(".wak-ad-restored, .wak-ad-edited").forEach(n => n.remove());
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }

    loadStorage();
    injectGlobalStyles();
    createFloatingFab();
    hookBackButton();

    initInternalHooks();
    let tries = 0;
    retryTimer = setInterval(() => {
      tries++;
      const ok = initInternalHooks();
      if ((ok && waState.decodeHooks.length > 0) || tries >= 25) {
        clearInterval(retryTimer);
        retryTimer = 0;
      }
    }, 800);

    bodyObs = new MutationObserver(() => {
      if (instanceDestroyed) return;
      scheduleDomRestoreScan();
    });
    bodyObs.observe(document.body, { childList: true, subtree: true });

    periodicTimer = setInterval(() => {
      if (instanceDestroyed) return;
      if (waState.msgCollection && !waState.hookedProtoSet) initInternalHooks();
      scheduleDomRestoreScan();
    }, 2200);

    scheduleDomRestoreScan();
    console.log("[WAk AntiDelete v1] Aktywny! (Anti-Delete + Anti-Edit + Archiwum mediow + przywracanie w czacie)");
  }

  start();
})();
