(() => {
  if (window.__wakViewOnceV3) return;

  if (typeof window.__wakViewOnceCleanup === "function") {
    try { window.__wakViewOnceCleanup(); } catch (_) {}
  } else if (window.__wakViewOnceV1) {
    console.log("[WAk ViewOnce v3] Wykryto stara wersje w pamieci — zrestartuj WAk.");
    return;
  }

  window.__wakViewOnceV3 = true;
  window.__wakViewOnceV2 = true;
  window.__wakViewOnceV1 = true;

  const STYLE_ID = "wak-view-once-v3-style";
  const VIEWER_HOST_ID = "wak-vo-viewer-host";
  const TOAST_ID = "wak-vo-toast";
  const STORAGE_KEY = "wak_view_once_unlocked_v1";
  const MAX_STORED_IDS = 300;
  const PLACEHOLDER_RE = /(jednorazowego wyświetlenia|view once message|otworzyć tylko na swoim telefonie|open it on your phone)/i;

  const abortCtrl = typeof AbortController === "function" ? new AbortController() : null;
  let instanceDestroyed = false;

  // =========================================================================
  // 1. PAMIEC ODBLOKOWANYCH WIADOMOSCI
  // =========================================================================
  const unlockedMap = new Map();
  const blobCache = new Map();

  function loadStoredIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return;
      for (const item of arr) {
        if (item && typeof item.id === "string") {
          unlockedMap.set(item.id, {
            ts: item.ts || Date.now(),
            type: item.type || "",
            mime: item.mime || ""
          });
        }
      }
    } catch (_) {}
  }

  let saveTimer = 0;
  function scheduleSaveIds() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = 0;
      try {
        const entries = Array.from(unlockedMap.entries())
          .sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0))
          .slice(0, MAX_STORED_IDS)
          .map(([id, meta]) => ({ id, ts: meta.ts, type: meta.type, mime: meta.mime }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      } catch (_) {}
    }, 300);
  }

  function rememberUnlocked(idStr, type, mime) {
    if (!idStr) return;
    const prev = unlockedMap.get(idStr);
    unlockedMap.set(idStr, {
      ts: prev ? prev.ts : Date.now(),
      type: type || (prev && prev.type) || "",
      mime: mime || (prev && prev.mime) || ""
    });
    scheduleSaveIds();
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

  function isIdUnlocked(idStr) {
    if (!idStr) return false;
    if (unlockedMap.has(idStr)) return true;
    const parts = idStr.split("_");
    const tail = parts[parts.length - 1];
    if (tail && tail.length >= 10) {
      for (const key of unlockedMap.keys()) {
        if (key === tail || key.endsWith("_" + tail)) return true;
      }
    }
    return false;
  }

  // =========================================================================
  // 2. STYLE + IZOLOWANY PODGLAD (SHADOW DOM)
  // =========================================================================
  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function injectGlobalStyles() {
    [
      "wak-view-once-v1-style",
      "wak-view-once-v2-style",
      STYLE_ID
    ].forEach(id => {
      const old = document.getElementById(id);
      if (old) old.remove();
    });

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .wak-vo-pill {
        display: inline-flex !important;
        align-items: center !important;
        gap: 5px !important;
        margin: 6px 0 2px 0 !important;
        padding: 4px 10px !important;
        border-radius: 999px !important;
        background: rgba(0, 168, 132, 0.24) !important;
        border: 1px solid rgba(0, 230, 118, 0.5) !important;
        color: #7df7c8 !important;
        font-family: system-ui, -apple-system, sans-serif !important;
        font-size: 11.5px !important;
        font-weight: 600 !important;
        line-height: 1.3 !important;
        cursor: pointer !important;
        pointer-events: auto !important;
        user-select: none !important;
        -webkit-user-select: none !important;
        -webkit-tap-highlight-color: transparent !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      .wak-vo-pill:active {
        background: rgba(0, 230, 118, 0.36) !important;
        transform: scale(0.97) !important;
      }
      .wak-vo-pill.wak-vo-warn {
        background: rgba(255, 193, 7, 0.14) !important;
        border-color: rgba(255, 193, 7, 0.45) !important;
        color: #ffd54f !important;
      }
      #${VIEWER_HOST_ID} {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100dvh !important;
        z-index: 99995 !important;
        display: block !important;
        pointer-events: auto !important;
        background: transparent !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
      }
      #${TOAST_ID} {
        position: fixed;
        bottom: 86px;
        left: 50%;
        transform: translateX(-50%) translateY(10px);
        background: rgba(17, 27, 33, 0.96);
        color: #e9edef;
        border: 1px solid #00a884;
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
      #${TOAST_ID}.wak-vo-tshow {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    `;
    document.head.appendChild(style);
  }

  const VIEWER_SHADOW_CSS = `
    :host {
      all: initial;
      display: block;
      width: 100%;
      height: 100%;
    }
    * {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }
    .overlay {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100dvh;
      background: rgba(8, 13, 17, 0.96);
      display: flex;
      flex-direction: column;
      font-family: system-ui, -apple-system, Roboto, sans-serif;
      color: #e9edef;
    }
    .topbar {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 14px;
      background: rgba(17, 27, 33, 0.95);
      border-bottom: 1px solid #233138;
    }
    .title {
      font-size: 14px;
      font-weight: 600;
      color: #7df7c8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 0 0 auto;
    }
    .tbtn {
      border: 1px solid #2f3f48;
      background: #202c33;
      color: #e9edef;
      border-radius: 999px;
      padding: 7px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .tbtn.primary {
      background: #00a884;
      border-color: #00a884;
      color: #111b21;
    }
    .tbtn:active {
      transform: scale(0.96);
    }
    .stage {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      overflow: auto;
    }
    .stage img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 10px;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.65);
    }
    .stage video {
      max-width: 100%;
      max-height: 100%;
      border-radius: 10px;
      background: #000;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.65);
    }
    .stage audio {
      width: min(340px, 92vw);
    }
    .audio-card {
      background: #1f2c34;
      border: 1px solid #2f3f48;
      border-radius: 18px;
      padding: 20px 18px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
    }
    .audio-ico {
      font-size: 38px;
    }
    .caption {
      flex: 0 0 auto;
      padding: 12px 16px 18px 16px;
      background: rgba(17, 27, 33, 0.94);
      border-top: 1px solid #233138;
      font-size: 14px;
      line-height: 1.4;
      color: #e9edef;
      text-align: center;
      word-break: break-word;
    }
    .loading {
      font-size: 14px;
      color: #8696a0;
      text-align: center;
      line-height: 1.5;
      max-width: 320px;
    }
  `;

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
    node.classList.add("wak-vo-tshow");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      node.classList.remove("wak-vo-tshow");
    }, 2400);
  }

  // =========================================================================
  // 3. ROZPAKOWYWANIE VIEW ONCE NA POZIOMIE PROTOBUFA + MODELI
  // =========================================================================
  const waState = {
    msgCollection: null,
    downloadManager: null,
    downloadMediaAction: null,
    decodeHooks: [],
    parserHooks: [],
    failedHooks: [],
    hookedAdd: false,
    hookedEvent: false,
    decodeCalls: 0,
    parserCalls: 0,
    protoHits: 0,
    unlockedCount: 0,
    loggedSummary: false
  };

  function safeExport(map, name) {
    let mod = map[name] && map[name].exports;
    if (!mod) {
      try { mod = window.require(name); } catch (_) { mod = null; }
    }
    return mod;
  }

  function patchExportFn(mod, key, wrapperFactory) {
    if (!mod || (typeof mod !== "object" && typeof mod !== "function")) return false;
    let orig;
    try { orig = mod[key]; } catch (_) { return false; }
    if (typeof orig !== "function" || orig.__wakVoV3Hooked) return false;

    const wrapped = wrapperFactory(orig);
    wrapped.__wakVoV3Hooked = true;

    try {
      mod[key] = wrapped;
      if (mod[key] === wrapped) return true;
    } catch (_) {}

    try {
      const desc = Object.getOwnPropertyDescriptor(mod, key);
      if (!desc || desc.configurable) {
        Object.defineProperty(mod, key, {
          value: wrapped,
          writable: true,
          configurable: true,
          enumerable: desc ? desc.enumerable : true
        });
        if (mod[key] === wrapped) return true;
      }
    } catch (_) {}

    return false;
  }

  // Rozpakowuje ViewOnce w obiekcie protobuf (takze wewnatrz ephemeralMessage, deviceSentMessage, WebMessageInfo)
  function unwrapProtoInPlace(obj, depth) {
    if (!obj || typeof obj !== "object" || depth > 4) return false;
    let changed = false;

    for (let i = 0; i < 3; i++) {
      const box = obj.viewOnceMessageV2 || obj.viewOnceMessage || obj.viewOnceMessageV2Extension;
      if (box && box.message && typeof box.message === "object") {
        const inner = box.message;
        try {
          delete obj.viewOnceMessageV2;
          delete obj.viewOnceMessage;
          delete obj.viewOnceMessageV2Extension;
          for (const k of Object.keys(inner)) {
            if (obj[k] === undefined || k !== "messageContextInfo") {
              obj[k] = inner[k];
            }
          }
          changed = true;
        } catch (_) {
          break;
        }
      } else {
        break;
      }
    }

    const mediaKeys = ["imageMessage", "videoMessage", "audioMessage", "documentMessage", "ptvMessage"];
    for (const mk of mediaKeys) {
      const sub = obj[mk];
      if (sub && typeof sub === "object" && sub.viewOnce) {
        try {
          sub.viewOnce = false;
          changed = true;
        } catch (_) {}
      }
    }

    const wrappers = ["message", "ephemeralMessage", "deviceSentMessage", "documentWithCaptionMessage", "editedMessage"];
    for (const wk of wrappers) {
      const child = obj[wk];
      if (child && typeof child === "object") {
        if (unwrapProtoInPlace(child, depth + 1)) changed = true;
      }
    }

    return changed;
  }

  function hasMediaKeys(msg) {
    if (!msg || typeof msg !== "object") return false;
    return !!(
      msg.mediaKey ||
      msg.directPath ||
      msg.deprecatedMms3Url ||
      (msg.mediaData && msg.mediaData.mediaBlob)
    );
  }

  function stripViewOnceFlags(msg, notify) {
    if (!msg || typeof msg !== "object") return false;

    const wasMarked = !!(
      msg.isViewOnce ||
      msg.__x_isViewOnce ||
      msg.viewOnce ||
      msg.__x_viewOnce ||
      msg.isViewOnceOpened ||
      msg.__x_isViewOnceOpened
    );

    const idStr = getMsgIdStr(msg);
    if (!wasMarked && !isIdUnlocked(idStr)) return false;

    if (wasMarked) {
      rememberUnlocked(idStr, msg.type || "", msg.mimetype || "");
      waState.unlockedCount++;
    }

    try { msg.__wakWasViewOnce = true; } catch (_) {}

    if (wasMarked && hasMediaKeys(msg)) {
      try {
        if (typeof msg.set === "function") {
          msg.set({ isViewOnce: false, viewOnce: false }, { silent: false });
        }
      } catch (_) {}
      try { msg.isViewOnce = false; } catch (_) {}
      try { msg.__x_isViewOnce = false; } catch (_) {}
      try { msg.viewOnce = false; } catch (_) {}
      try { msg.__x_viewOnce = false; } catch (_) {}
      try { msg.isViewOnceOpened = false; } catch (_) {}
      try { msg.__x_isViewOnceOpened = false; } catch (_) {}

      try {
        if (typeof msg.trigger === "function") {
          msg.trigger("change:isViewOnce", msg, false);
          msg.trigger("change", msg);
        }
      } catch (_) {}

      prefetchMediaSafe(msg);

      if (notify) {
        const label =
          msg.type === "video" ? "film" :
          (msg.type === "ptt" || msg.type === "audio") ? "głosówkę" : "zdjęcie";
        showToast(`👁️ Odblokowano „Wyświetl raz” (${label})`);
      }

      scheduleDomBadgeScan();
      return true;
    }

    scheduleDomBadgeScan();
    return false;
  }

  // =========================================================================
  // 4. UNIWERSALNE PODPINANIE PO EKSPORTACH (NIEZALEZNE OD NAZW MODULOW!)
  // =========================================================================
  const DECODE_FN_RE = /^decodeProtobuf/i;
  const PARSER_FN_RE = /^(parseMsgProto|parseE2EMessageProto|processDecryptedMessageProto|processDecryptedProto|decodeMsgProto|parseWebMessageInfo|parseIncomingMsgProto)$/i;

  function scanAllLoadedExportsForHooks(map) {
    const names = Object.keys(map);

    for (const name of names) {
      // Skanujemy TYLKO juz zaladowane moduly (bez wywolywania window.require na losowych modulach!)
      const entry = map[name];
      const mod = entry && entry.exports;
      if (!mod || (typeof mod !== "object" && typeof mod !== "function")) continue;

      let keys;
      try { keys = Object.keys(mod); } catch (_) { continue; }
      if (keys.length === 0 || keys.length > 120) continue;

      for (const key of keys) {
        if (DECODE_FN_RE.test(key)) {
          const fullName = `${name}.${key}`;
          if (waState.decodeHooks.includes(fullName)) continue;
          const ok = patchExportFn(mod, key, orig => function (...args) {
            waState.decodeCalls++;
            const out = orig.apply(this, args);
            if (!instanceDestroyed && out && typeof out === "object") {
              try {
                if (unwrapProtoInPlace(out, 0)) {
                  waState.protoHits++;
                  const maybeId = (out.key && out.key.id) || "";
                  if (maybeId) rememberUnlocked(maybeId, "", "");
                  console.log("[WAk ViewOnce v3] HIT decodeProtobuf!", {
                    mod: fullName,
                    id: maybeId || "live",
                    keys: Object.keys(out).slice(0, 8)
                  });
                  showToast("👁️ Przechwycono „Wyświetl raz” — odblokowane!");
                }
              } catch (_) {}
            }
            return out;
          });
          if (ok) waState.decodeHooks.push(fullName);
          else if (!waState.failedHooks.includes(fullName)) waState.failedHooks.push(fullName);
        } else if (PARSER_FN_RE.test(key)) {
          const fullName = `${name}.${key}`;
          if (waState.parserHooks.includes(fullName)) continue;
          const ok = patchExportFn(mod, key, orig => function (...args) {
            waState.parserCalls++;
            let detectedVO = false;
            try {
              if (!instanceDestroyed && args.length > 0 && args[0] && typeof args[0] === "object") {
                if (unwrapProtoInPlace(args[0], 0)) {
                  detectedVO = true;
                  waState.protoHits++;
                }
              }
            } catch (_) {}

            const out = orig.apply(this, args);

            if (!instanceDestroyed && out && typeof out === "object") {
              try {
                if (detectedVO || out.isViewOnce || out.viewOnce) {
                  const idStr = getMsgIdStr(out) || (args[1] && getMsgIdStr(args[1])) || "";
                  if (idStr) rememberUnlocked(idStr, out.type || "", out.mimetype || "");
                  out.isViewOnce = false;
                  out.viewOnce = false;
                  out.__wakWasViewOnce = true;
                  console.log("[WAk ViewOnce v3] HIT parser!", { mod: fullName, id: idStr, type: out.type });
                  showToast("👁️ Przechwycono „Wyświetl raz” — odblokowane!");
                }
              } catch (_) {}
            }
            return out;
          });
          if (ok) waState.parserHooks.push(fullName);
          else if (!waState.failedHooks.includes(fullName)) waState.failedHooks.push(fullName);
        }
      }
    }
  }

  // Dodatkowo docelowo podciagnij znane moduly (bezpiecznie, bo nazwa jest precyzyjna)
  function forceLoadKnownProtoModules(map) {
    const names = Object.keys(map);
    const targeted = names.filter(n =>
      /^(WAWebDecodeProtobuf|WAWebProtobufRuntime|WAWebParseMsgProto|WAWebMsgProtoParser|WAWebE2EProtoParser|WAWebProcessDecryptedProto|WAWebDownloadManager)$/i.test(n) ||
      (/parsemsgproto|decodeprotobuf/i.test(n) && !/test|mock|view|component|style/i.test(n))
    );
    for (const name of targeted) {
      safeExport(map, name);
    }
  }

  function resolveDownloadTools(map) {
    const names = Object.keys(map);

    if (!waState.downloadManager) {
      const dmNames = names.filter(n => /^WAWebDownloadManager$/i.test(n) || /downloadmanager/i.test(n));
      for (const name of dmNames) {
        const mod = safeExport(map, name);
        const dm = mod && (mod.downloadManager || mod.default || mod);
        if (dm && typeof dm.downloadAndMaybeDecrypt === "function") {
          waState.downloadManager = dm;
          break;
        }
      }
    }

    if (!waState.downloadMediaAction) {
      const actNames = names.filter(n =>
        /downloadmedia|msgdownload/i.test(n) &&
        !/view|component|modal|icon|svg|style|css|test|mock|button/i.test(n)
      );
      for (const name of actNames) {
        const mod = safeExport(map, name);
        if (!mod || typeof mod !== "object") continue;
        const k = Object.keys(mod).find(fn => /^(downloadMedia|downloadMediaMsg)$/i.test(fn));
        if (k && typeof mod[k] === "function") {
          waState.downloadMediaAction = mod[k].bind(mod);
          break;
        }
      }
    }
  }

  function hookMsgCollection(map) {
    if (!waState.msgCollection) {
      const names = Object.keys(map).filter(n => /^WAWebMsgCollection$/i.test(n) || /msgcollection/i.test(n));
      for (const name of names) {
        const mod = safeExport(map, name);
        if (!mod) continue;
        const col = mod.MsgCollection || mod.default || mod;
        if (col && typeof col.get === "function") {
          waState.msgCollection = col;
          break;
        }
      }
    }

    const col = waState.msgCollection;
    if (!col) return;

    for (const methodName of ["add", "gadd"]) {
      const ok = patchExportFn(col, methodName, orig => function (models, ...rest) {
        if (!instanceDestroyed && models) {
          const list = Array.isArray(models) ? models : [models];
          for (const item of list) {
            try { stripViewOnceFlags(item, false); } catch (_) {}
          }
        }
        const result = orig.call(this, models, ...rest);
        if (!instanceDestroyed && result) {
          const outList = Array.isArray(result) ? result : [result];
          for (const m of outList) {
            try { stripViewOnceFlags(m, true); } catch (_) {}
          }
        }
        return result;
      });
      if (ok) waState.hookedAdd = true;
    }

    if (!waState.hookedEvent && typeof col.on === "function") {
      waState.hookedEvent = true;
      col.on("add", model => {
        if (instanceDestroyed) return;
        try {
          if (model && (model.type === "view_once" || model.subtype === "view_once" || model.isViewOnce || model.type === "ciphertext")) {
            console.log("[WAk ViewOnce v3] Nowy model w MsgCol:", {
              id: getMsgIdStr(model),
              type: model.type,
              subtype: model.subtype,
              isVO: !!(model.isViewOnce || model.__x_isViewOnce),
              hasKey: !!model.mediaKey,
              hasPath: !!model.directPath,
              decodeCalls: waState.decodeCalls,
              parserCalls: waState.parserCalls,
              protoHits: waState.protoHits
            });
          }
          stripViewOnceFlags(model, true);
        } catch (_) {}
      });
    }
  }

  function scanExistingMessages() {
    if (instanceDestroyed || !waState.msgCollection) return 0;
    let found = 0;
    try {
      const arr = typeof waState.msgCollection.getModelsArray === "function"
        ? waState.msgCollection.getModelsArray()
        : (Array.isArray(waState.msgCollection._models) ? waState.msgCollection._models : []);
      for (const m of arr) {
        if (stripViewOnceFlags(m, false)) found++;
      }
    } catch (_) {}
    if (found > 0) scheduleDomBadgeScan();
    return found;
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

    forceLoadKnownProtoModules(map);
    scanAllLoadedExportsForHooks(map);
    hookMsgCollection(map);
    resolveDownloadTools(map);
    scanExistingMessages();

    if (!waState.loggedSummary && (waState.msgCollection || waState.decodeHooks.length > 0 || waState.parserHooks.length > 0)) {
      waState.loggedSummary = true;
      const protoHints = Object.keys(map)
        .filter(k => /parsemsg|e2eproto|viewonce|decodeproto/i.test(k) && !/icon|svg|style|css|test|mock|nux|tooltip/i.test(k))
        .slice(0, 10);
      console.log("[WAk ViewOnce v3] Haki:", {
        decode: waState.decodeHooks,
        parser: waState.parserHooks,
        failed: waState.failedHooks,
        msgCol: !!waState.msgCollection,
        addHook: waState.hookedAdd,
        dlMgr: !!waState.downloadManager,
        hints: protoHints
      });
    }
    return !!waState.msgCollection;
  }

  // =========================================================================
  // 5. POBIERANIE I DESZYFROWANIE MEDIOW VIEW ONCE
  // =========================================================================
  function getExtFromMime(mime, type) {
    const m = (mime || "").toLowerCase();
    if (m.includes("mp4")) return "mp4";
    if (m.includes("webm")) return "webm";
    if (m.includes("png")) return "png";
    if (m.includes("webp")) return "webp";
    if (m.includes("gif")) return "gif";
    if (m.includes("ogg") || m.includes("opus")) return "ogg";
    if (m.includes("mpeg") || m.includes("mp3")) return "mp3";
    if (m.includes("aac") || m.includes("m4a")) return "m4a";
    if (type === "video") return "mp4";
    if (type === "ptt" || type === "audio") return "ogg";
    return "jpg";
  }

  function extractBlobFromMediaData(msg) {
    const md = msg && msg.mediaData;
    if (!md) return null;
    const mb = md.mediaBlob;
    if (!mb) return null;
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

  function base64ToBlob(b64, mime) {
    try {
      const clean = b64.includes(",") ? b64.split(",")[1] : b64;
      const bin = atob(clean);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes], { type: mime || "image/jpeg" });
    } catch (_) {
      return null;
    }
  }

  const prefetchingIds = new Set();
  async function prefetchMediaSafe(msg) {
    const idStr = getMsgIdStr(msg);
    if (!idStr || blobCache.has(idStr) || prefetchingIds.has(idStr)) return;
    if (!hasMediaKeys(msg)) return;

    prefetchingIds.add(idStr);
    try {
      await fetchDecryptedMedia(msg, true);
    } catch (_) {
    } finally {
      prefetchingIds.delete(idStr);
    }
  }

  async function fetchDecryptedMedia(msg, silent) {
    if (!msg) return null;
    const idStr = getMsgIdStr(msg);

    if (idStr && blobCache.has(idStr)) {
      return blobCache.get(idStr);
    }

    const mime = msg.mimetype || (msg.type === "video" ? "video/mp4" : (msg.type === "ptt" || msg.type === "audio" ? "audio/ogg" : "image/jpeg"));
    const ext = getExtFromMime(mime, msg.type);

    const storeAndReturn = blob => {
      if (!blob || !(blob instanceof Blob) || blob.size < 16) return null;
      const url = URL.createObjectURL(blob);
      const entry = { blob, url, mime: blob.type || mime, ext };
      if (idStr) blobCache.set(idStr, entry);
      return entry;
    };

    const existingBlob = extractBlobFromMediaData(msg);
    if (existingBlob) return storeAndReturn(existingBlob);

    if (typeof msg.downloadMedia === "function") {
      try {
        await msg.downloadMedia({
          downloadEvenIfExpensive: true,
          rmrReason: 1,
          isUserInitiated: !silent
        });
        const b = extractBlobFromMediaData(msg);
        if (b) return storeAndReturn(b);
      } catch (_) {}
    }

    if (waState.downloadMediaAction) {
      try {
        await waState.downloadMediaAction({
          msg,
          downloadEvenIfExpensive: true,
          isUserInitiated: !silent
        });
        const b = extractBlobFromMediaData(msg);
        if (b) return storeAndReturn(b);
      } catch (_) {}
    }

    if (waState.downloadManager && msg.directPath && msg.mediaKey) {
      try {
        const encType =
          msg.type === "video" ? "video" :
          msg.type === "ptt" ? "ptt" :
          msg.type === "audio" ? "audio" : "image";
        const buf = await waState.downloadManager.downloadAndMaybeDecrypt({
          directPath: msg.directPath,
          encFilehash: msg.encFilehash,
          filehash: msg.filehash,
          mediaKey: msg.mediaKey,
          mediaKeyTimestamp: msg.mediaKeyTimestamp,
          type: encType,
          signal: new AbortController().signal
        });
        if (buf) {
          const blob = buf instanceof Blob ? buf : new Blob([buf], { type: mime });
          const res = storeAndReturn(blob);
          if (res) return res;
        }
      } catch (err) {
        if (!silent) console.warn("[WAk ViewOnce v3] downloadAndMaybeDecrypt err:", err);
      }
    }

    if (!silent && typeof msg.body === "string" && msg.body.length > 60 && msg.type !== "ptt" && msg.type !== "audio") {
      const thumbBlob = base64ToBlob(msg.body, "image/jpeg");
      if (thumbBlob) {
        showToast("Pełny plik wygasł — pokazuję zapisaną miniaturkę");
        return { blob: thumbBlob, url: URL.createObjectURL(thumbBlob), mime: "image/jpeg", ext: "jpg", isThumb: true };
      }
    }

    return null;
  }

  function triggerBlobDownload(entry, msgIdStr) {
    if (!entry || !entry.url) return;
    try {
      const shortId = (msgIdStr || String(Date.now())).slice(-8).replace(/[^a-zA-Z0-9]/g, "");
      const filename = `WAk_ViewOnce_${shortId}.${entry.ext || "jpg"}`;
      const a = document.createElement("a");
      a.href = entry.url;
      a.download = filename;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 400);
      showToast(`⬇ Pobieranie: ${filename}`);
    } catch (err) {
      console.warn("[WAk ViewOnce v3] Download err:", err);
      showToast("Nie udało się zapisać pliku");
    }
  }

  // =========================================================================
  // 6. PELNOEKRANOWY PODGLAD MEDIA (ZAMKNIETY SHADOW DOM)
  // =========================================================================
  let viewerHost = null;

  function closeViewer() {
    if (viewerHost && viewerHost.isConnected) {
      viewerHost.remove();
    }
    const stray = document.getElementById(VIEWER_HOST_ID);
    if (stray) stray.remove();
    viewerHost = null;
  }

  async function openViewerForMsg(msg) {
    if (!msg) {
      showToast("Nie znaleziono danych tej wiadomości");
      return;
    }

    console.log("[WAk ViewOnce v3] Otwieram model:", {
      id: getMsgIdStr(msg),
      type: msg.type,
      subtype: msg.subtype,
      isVO: !!(msg.isViewOnce || msg.__x_isViewOnce),
      hasKey: !!msg.mediaKey,
      hasPath: !!msg.directPath,
      hasBlob: !!extractBlobFromMediaData(msg),
      decodeCalls: waState.decodeCalls,
      parserCalls: waState.parserCalls,
      protoHits: waState.protoHits,
      decodeHooks: waState.decodeHooks.length,
      parserHooks: waState.parserHooks.length
    });

    closeViewer();

    const host = makeEl("div");
    host.id = VIEWER_HOST_ID;
    host.setAttribute("data-wak-mef-notemoji", "1");
    host.setAttribute("data-wak-emoji-closing", "1");
    viewerHost = host;

    const shadow = host.attachShadow({ mode: "closed" });
    const styleEl = makeEl("style");
    styleEl.textContent = VIEWER_SHADOW_CSS;
    shadow.appendChild(styleEl);

    const overlay = makeEl("div", "overlay");
    ["touchstart", "touchend", "pointerdown", "click"].forEach(evName => {
      overlay.addEventListener(evName, ev => ev.stopPropagation());
    });

    const topbar = makeEl("div", "topbar");
    const titleEl = makeEl("div", "title", "👁️ Wyświetl raz (odblokowane)");
    const actionsEl = makeEl("div", "actions");

    const dlBtn = makeEl("button", "tbtn primary", "⬇ Pobierz");
    dlBtn.type = "button";
    dlBtn.style.display = "none";

    const closeBtn = makeEl("button", "tbtn", "✕");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeViewer);

    actionsEl.appendChild(dlBtn);
    actionsEl.appendChild(closeBtn);
    topbar.appendChild(titleEl);
    topbar.appendChild(actionsEl);

    const stage = makeEl("div", "stage");
    stage.appendChild(makeEl("div", "loading", "Deszyfrowanie i pobieranie pliku..."));

    overlay.appendChild(topbar);
    overlay.appendChild(stage);

    if (msg.caption && typeof msg.caption === "string" && msg.caption.trim()) {
      overlay.appendChild(makeEl("div", "caption", msg.caption.trim()));
    }

    shadow.appendChild(overlay);
    document.body.appendChild(host);

    const entry = await fetchDecryptedMedia(msg, false);
    if (!viewerHost || viewerHost !== host) return;

    while (stage.firstChild) stage.firstChild.remove();

    if (!entry) {
      const diagLine = `type=${msg.type || "?"} | key=${!!msg.mediaKey} | hooks=${waState.decodeHooks.length}/${waState.parserHooks.length} | calls=${waState.decodeCalls}/${waState.parserCalls} | hits=${waState.protoHits}`;
      const infoBox = makeEl(
        "div",
        "loading",
        hasMediaKeys(msg)
          ? `Nie udało się pobrać pliku z serwera WhatsApp.\n(${diagLine})`
          : `Brak klucza mediaKey w tej wiadomości — WhatsApp wysłał samą zaślepkę albo odrzucił plik przed naszym hakiem.\n(${diagLine})`
      );
      infoBox.style.whiteSpace = "pre-line";
      stage.appendChild(infoBox);
      return;
    }

    dlBtn.style.display = "inline-flex";
    dlBtn.onclick = () => triggerBlobDownload(entry, getMsgIdStr(msg));

    const mimeLow = (entry.mime || "").toLowerCase();
    const isVideo = !entry.isThumb && (mimeLow.startsWith("video/") || msg.type === "video");
    const isAudio = !entry.isThumb && (mimeLow.startsWith("audio/") || msg.type === "ptt" || msg.type === "audio");

    if (isVideo) {
      const vid = makeEl("video");
      vid.src = entry.url;
      vid.controls = true;
      vid.autoplay = true;
      vid.playsInline = true;
      stage.appendChild(vid);
    } else if (isAudio) {
      const card = makeEl("div", "audio-card");
      card.appendChild(makeEl("div", "audio-ico", "🎤"));
      const aud = makeEl("audio");
      aud.src = entry.url;
      aud.controls = true;
      aud.autoplay = true;
      card.appendChild(aud);
      stage.appendChild(card);
    } else {
      const img = makeEl("img");
      img.src = entry.url;
      img.alt = "View Once";
      stage.appendChild(img);
    }
  }

  // =========================================================================
  // 7. ZNACZNIK NA DYMKU W CZACIE
  // =========================================================================
  function getMsgModelByDomEl(rowEl) {
    if (!rowEl) return null;
    const dataId = rowEl.getAttribute("data-id") || (rowEl.closest("[data-id]") && rowEl.closest("[data-id]").getAttribute("data-id")) || "";

    if (dataId && waState.msgCollection) {
      try {
        const direct = waState.msgCollection.get(dataId);
        if (direct) return direct;
      } catch (_) {}
      try {
        if (typeof waState.msgCollection.getModelsArray === "function") {
          const arr = waState.msgCollection.getModelsArray();
          const hit = arr.find(m => m && getMsgIdStr(m) === dataId);
          if (hit) return hit;
        }
      } catch (_) {}
    }

    try {
      const fKey = Object.keys(rowEl).find(k => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"));
      if (fKey) {
        let fiber = rowEl[fKey];
        for (let d = 0; d < 24 && fiber; d++, fiber = fiber.return) {
          const props = fiber.memoizedProps;
          if (!props || typeof props !== "object") continue;
          for (const k of ["msg", "message", "data", "model"]) {
            const v = props[k];
            if (v && typeof v === "object" && v.id && (v.type || v.t)) return v;
          }
        }
      }
    } catch (_) {}

    return null;
  }

  function scanDomForViewOnceBadges() {
    if (instanceDestroyed) return;
    const main = document.getElementById("main");
    if (!main) return;

    const msgNodes = main.querySelectorAll("div[data-id]");
    for (const node of msgNodes) {
      const dataId = node.getAttribute("data-id") || "";
      if (!dataId) continue;
      if (node.querySelector(".wak-vo-pill")) continue;

      let msg = null;
      let isUnlocked = isIdUnlocked(dataId);
      let isPlaceholder = false;

      if (!isUnlocked) {
        const txt = node.textContent || "";
        const hasVoIcon = !!node.querySelector('[data-icon*="view-once" i], [data-icon*="viewonce" i]');
        if (hasVoIcon || PLACEHOLDER_RE.test(txt)) {
          isPlaceholder = true;
          msg = getMsgModelByDomEl(node);
          if (msg && hasMediaKeys(msg)) {
            stripViewOnceFlags(msg, false);
            rememberUnlocked(dataId, msg.type || "", msg.mimetype || "");
            isUnlocked = true;
            isPlaceholder = false;
          }
        }
      }

      if (!isUnlocked && !isPlaceholder) continue;

      const bubble = node.querySelector(".message-in, .message-out") || node;
      const innerTarget =
        bubble.querySelector("[data-pre-plain-text]") ||
        bubble.querySelector(".copyable-text") ||
        bubble.firstElementChild ||
        bubble;

      const hasKeys = isUnlocked || (msg && hasMediaKeys(msg));
      const pill = makeEl(
        "button",
        hasKeys ? "wak-vo-pill" : "wak-vo-pill wak-vo-warn",
        hasKeys ? "👁️ Wyświetl raz • Otwórz / Pobierz" : "👁️ Brak klucza (sprawdź info)"
      );
      pill.type = "button";
      pill.setAttribute("data-wak-mef-notemoji", "1");
      pill.setAttribute("data-wak-emoji-closing", "1");
      pill.addEventListener("click", ev => {
        ev.preventDefault();
        ev.stopPropagation();
        const liveMsg = msg || getMsgModelByDomEl(node);
        if (liveMsg) stripViewOnceFlags(liveMsg, false);
        openViewerForMsg(liveMsg);
      });

      try {
        innerTarget.appendChild(pill);
      } catch (_) {}
    }
  }

  let domScanRaf = 0;
  function scheduleDomBadgeScan() {
    if (domScanRaf || instanceDestroyed) return;
    domScanRaf = requestAnimationFrame(() => {
      domScanRaf = 0;
      try {
        scanDomForViewOnceBadges();
      } catch (_) {}
    });
  }

  // =========================================================================
  // 8. OBSLUGA PRZYCISKU WSTECZ + CYKL ZYCIA
  // =========================================================================
  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__voV3Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (!instanceDestroyed && viewerHost && viewerHost.isConnected) {
        closeViewer();
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__voV3Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  let bodyObs = null;
  let retryTimer = 0;
  let periodicTimer = 0;

  window.__wakViewOnceCleanup = () => {
    instanceDestroyed = true;
    closeViewer();
    if (bodyObs) {
      bodyObs.disconnect();
      bodyObs = null;
    }
    if (retryTimer) {
      clearInterval(retryTimer);
      retryTimer = 0;
    }
    if (periodicTimer) {
      clearInterval(periodicTimer);
      periodicTimer = 0;
    }
    if (abortCtrl) {
      try { abortCtrl.abort(); } catch (_) {}
    }
    document.querySelectorAll(".wak-vo-pill").forEach(el => el.remove());
    const oldStyle = document.getElementById(STYLE_ID);
    if (oldStyle) oldStyle.remove();
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }

    loadStoredIds();
    injectGlobalStyles();
    hookBackButton();

    initInternalHooks();
    let tries = 0;
    retryTimer = setInterval(() => {
      tries++;
      const ok = initInternalHooks();
      if ((ok && (waState.decodeHooks.length > 0 || waState.parserHooks.length > 0)) || tries >= 25) {
        clearInterval(retryTimer);
        retryTimer = 0;
      }
    }, 800);

    bodyObs = new MutationObserver(() => {
      if (instanceDestroyed) return;
      scheduleDomBadgeScan();
    });
    bodyObs.observe(document.body, { childList: true, subtree: true });

    periodicTimer = setInterval(() => {
      if (instanceDestroyed) return;
      scanExistingMessages();
      scheduleDomBadgeScan();
    }, 2500);

    console.log("[WAk ViewOnce v3] Aktywny! (Skan wszystkich eksportow decodeProtobuf/parser + pelna diagnostyka w podgladzie)");
  }

  start();
})();
