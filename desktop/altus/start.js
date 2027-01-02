  // ------------------------------------------------------------- wspólne dla dodatków na komputerze
  // Klawisze od pierwszej chwili: przy „Document start” żaden inny skrypt nie zdąży ich przechwycić.
  const desk = window.__wakDesktop = { cfg: null, keys: [], log: [], start: document.readyState };
  window.addEventListener("keydown", e => { for (const fn of desk.keys) { fn(e); if (e.defaultPrevented) return; } }, true);
  const KEY = "wak_altus_v1", DB = "wak_altus", make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (v != null) el.setAttribute(k, v);
    el.append(...kids.filter(k => k != null));
    return el;
  };
  // Pamięć strony znika po wylogowaniu z WhatsAppa, więc notatki i szablony mają drugą kopię w osobnej bazie.
  const files = new Map(), open = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
  let db = null, film = null; // film: { blob, url }
  const read = base => new Promise((ok, no) => { const r = base.transaction("files").objectStore("files").openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(base); if (typeof c.value === "string") files.set(c.key, c.value); else if (c.key === "film" && c.value instanceof Blob) film = { blob: c.value, url: URL.createObjectURL(c.value) }; c.continue(); }; r.onerror = () => no(r.error); });
  // Zablokowana baza nie może zatrzymać całego skryptu.
  try { db = await Promise.race([open().then(read), new Promise((_, no) => setTimeout(no, 15000))]); } catch (_) {}
  const local = name => { try { return localStorage.getItem(KEY + ":" + name); } catch (_) { return null; } };
  function storeGet(name) { return local(name) || files.get(name) || ""; }
  function storeSet(name, value) {
    let ok = false;
    try { localStorage.setItem(KEY + ":" + name, value); ok = true; } catch (_) {}
    if (db) try { db.transaction("files", "readwrite").objectStore("files").put(value, name); files.set(name, value); ok = true; } catch (_) {}
    return ok;
  }

  let note = null, noteTimer = 0;
  function toast(text) {
    if (!note) { note = make("div", { id: "wak-altus-toast", role: "status", style: "position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:2147483647;max-width:min(520px,80vw);padding:10px 16px;border-radius:12px;background:#10171c;color:#f1f5f7;border:1px solid #33414b;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 22px #000a;pointer-events:none" }); }
    note.textContent = String(text);
    document.documentElement.append(note);
    clearTimeout(noteTimer); noteTimer = setTimeout(() => note.remove(), 3500);
  }
  function saveBase64File(dataUrl, name) {
    const [head, body] = String(dataUrl).split(","), bytes = Uint8Array.from(atob(body || ""), c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: /:([^;]+)/.exec(head)?.[1] || "application/json" })), a = make("a", { href: url, download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  if (!window.WAk) window.WAk = { toast, storeGet, storeSet, saveBase64File, setOverlayOpen() {} };

  const cfg = { off: [], live: null, power: 60, voice: true, enter: true, dim: 20, pos: null };
  try {
    const raw = JSON.parse(storeGet("settings") || "{}");
    if (Array.isArray(raw.off)) cfg.off = raw.off.filter(v => typeof v === "string").slice(0, 20);
    if (["rain", "snow", "stars", "aurora"].includes(raw.live)) cfg.live = raw.live;
    if (Number.isFinite(raw.power)) cfg.power = Math.min(100, Math.max(20, raw.power));
    if (Number.isFinite(raw.dim)) cfg.dim = Math.min(80, Math.max(0, raw.dim));
    for (const k of ["voice", "enter"]) if (typeof raw[k] === "boolean") cfg[k] = raw[k];
    if (Number.isFinite(raw.pos?.x) && Number.isFinite(raw.pos?.y)) cfg.pos = { x: raw.pos.x, y: raw.pos.y };
  } catch (_) {}
  const keep = () => storeSet("settings", JSON.stringify(cfg));
  desk.cfg = cfg;
  while (!document.body || document.readyState === "loading") await new Promise(ok => setTimeout(ok, 30));
  const started = new Set(cfg.off), broken = new Set();
  /** Jeden zepsuty dodatek nie zatrzymuje pozostałych. */
  function run(id, start) { if (cfg.off.includes(id)) return; try { start(); } catch (e) { broken.add(id); console.error("[WAk] " + id, e); } }

