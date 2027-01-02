(() => {
  if (window.__wakConsoleV2) return;
  window.__wakConsoleV2 = true;

  ["wak-console-style", "wak-con-btn", "wak-con-panel"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });

  const MAX_LOGS = 200;
  const logs = [];
  let filter = "all";
  let errCount = 0;
  let open = false;

  const style = document.createElement("style");
  style.id = "wak-console-style";
  style.textContent = `
    #wak-con-btn {
      position: fixed;
      left: 10px;
      top: 74px;
      z-index: 2147483646;
      height: 32px;
      padding: 0 10px;
      border-radius: 16px;
      border: 1px solid rgba(56, 189, 248, 0.55);
      background: rgba(15, 23, 42, 0.88);
      color: #38bdf8;
      font: 700 12px/32px ui-monospace, monospace;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    #wak-con-btn .wcb-err {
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
    #wak-con-panel {
      position: fixed;
      left: 6px;
      right: 6px;
      bottom: 72px;
      height: 46vh;
      max-height: 420px;
      z-index: 2147483647;
      display: none;
      flex-direction: column;
      border-radius: 14px;
      border: 1px solid rgba(56, 189, 248, 0.4);
      background: rgba(9, 13, 26, 0.96);
      color: #e2e8f0;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.7);
      overflow: hidden;
    }
    #wak-con-bar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 5px;
      padding: 6px 8px;
      background: #111827;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      flex-shrink: 0;
    }
    #wak-con-bar button {
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: #1e293b;
      color: #e2e8f0;
      border-radius: 8px;
      padding: 4px 8px;
      font: 600 11px system-ui, sans-serif;
    }
    #wak-con-bar button.is-on {
      background: #0284c7;
      border-color: #38bdf8;
      color: #fff;
    }
    #wak-con-list {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 6px 8px;
      font-size: 11px;
      line-height: 1.35;
      word-break: break-word;
      -webkit-user-select: text;
      user-select: text;
    }
    .wcl-row {
      padding: 4px 6px;
      margin-bottom: 4px;
      border-radius: 6px;
      border-left: 3px solid #475569;
      background: rgba(255, 255, 255, 0.03);
      white-space: pre-wrap;
    }
    .wcl-row.warn { border-left-color: #f59e0b; background: rgba(245, 158, 11, 0.10); color: #fde68a; }
    .wcl-row.error { border-left-color: #ef4444; background: rgba(239, 68, 68, 0.14); color: #fecaca; }
    .wcl-time { color: #64748b; margin-right: 6px; font-size: 10px; }
    #wak-con-eval {
      display: flex;
      gap: 6px;
      padding: 6px 8px;
      background: #111827;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      flex-shrink: 0;
    }
    #wak-con-input {
      flex: 1 1 auto;
      min-width: 0;
      background: #0b1220;
      color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 8px;
      padding: 6px 8px;
      font: 12px ui-monospace, monospace;
    }
    #wak-con-run {
      border: none;
      border-radius: 8px;
      padding: 0 12px;
      background: #21c063;
      color: #0b141a;
      font: 700 12px system-ui, sans-serif;
    }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("div");
  btn.id = "wak-con-btn";
  btn.setAttribute("data-wak-hub-shortcut", "1");
  btn.innerHTML = `<span>&gt;_</span><span class="wcb-err">0</span>`;
  const badge = btn.querySelector(".wcb-err");

  const panel = document.createElement("div");
  panel.id = "wak-con-panel";
  panel.innerHTML = `
    <div id="wak-con-bar">
      <button type="button" data-act="all" class="is-on">Wszystkie</button>
      <button type="button" data-act="err">Błędy</button>
      <button type="button" data-act="diag">Diag</button>
      <button type="button" data-act="copy">Kopiuj</button>
      <button type="button" data-act="clear">Wyczyść</button>
      <button type="button" data-act="close" style="margin-left:auto">✕</button>
    </div>
    <div id="wak-con-list"></div>
    <div id="wak-con-eval">
      <input id="wak-con-input" type="text" placeholder="JS lub komenda (np. __wakDiag())" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
      <button id="wak-con-run" type="button">Run</button>
    </div>
  `;

  const listEl = panel.querySelector("#wak-con-list");
  const inputEl = panel.querySelector("#wak-con-input");
  const runBtn = panel.querySelector("#wak-con-run");

  function fmt(arg) {
    if (arg instanceof Error) return (arg.message || String(arg)) + (arg.stack ? "\n" + arg.stack : "");
    if (typeof arg === "string") return arg;
    if (typeof arg === "object" && arg !== null) {
      try { return JSON.stringify(arg); } catch { return String(arg); }
    }
    return String(arg);
  }

  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(() => fallbackCopy(txt));
    } else {
      fallbackCopy(txt);
    }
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

  function render() {
    if (!open) return;
    listEl.innerHTML = "";
    const items = filter === "err" ? logs.filter(l => l.level === "error" || l.level === "warn") : logs;
    if (!items.length) {
      listEl.innerHTML = `<div style="color:#64748b;padding:8px;">Brak wpisów.</div>`;
      return;
    }
    const frag = document.createDocumentFragment();
    items.forEach(item => {
      const row = document.createElement("div");
      row.className = "wcl-row " + item.level;
      const t = document.createElement("span");
      t.className = "wcl-time";
      t.textContent = item.time;
      const msg = document.createElement("span");
      msg.textContent = item.text;
      row.append(t, msg);
      frag.appendChild(row);
    });
    listEl.appendChild(frag);
    listEl.scrollTop = listEl.scrollHeight;
  }

  function pushLog(level, args) {
    const now = new Date();
    const time = now.toTimeString().slice(0, 8);
    const text = Array.from(args).map(fmt).join(" ");
    logs.push({ level, time, text });
    if (logs.length > MAX_LOGS) logs.shift();
    if (level === "error") {
      errCount++;
      badge.textContent = errCount > 99 ? "99+" : String(errCount);
      badge.style.display = "inline-block";
    }
    if (open) render();
  }

  ["log", "warn", "error"].forEach(lvl => {
    const orig = console[lvl].bind(console);
    console[lvl] = (...args) => {
      try { pushLog(lvl, args); } catch {}
      return orig(...args);
    };
  });

  window.addEventListener("error", e => {
    pushLog("error", [e.error || `${e.message} (${e.filename}:${e.lineno})`]);
  });

  window.addEventListener("unhandledrejection", e => {
    pushLog("error", ["UnhandledPromise:", e.reason]);
  });

  let sx = 0, sy = 0, bx = 0, by = 0, moved = false;
  btn.addEventListener("touchstart", e => {
    e.stopPropagation();
    const t = e.touches[0];
    const r = btn.getBoundingClientRect();
    sx = t.clientX; sy = t.clientY; bx = r.left; by = r.top; moved = false;
  }, { passive: true });
  btn.addEventListener("touchmove", e => {
    e.stopPropagation();
    const t = e.touches[0];
    if (Math.hypot(t.clientX - sx, t.clientY - sy) > 8) moved = true;
    if (moved) {
      btn.style.left = Math.max(4, Math.min(window.innerWidth - btn.offsetWidth - 4, bx + (t.clientX - sx))) + "px";
      btn.style.top = Math.max(4, Math.min(window.innerHeight - btn.offsetHeight - 4, by + (t.clientY - sy))) + "px";
    }
  }, { passive: true });
  btn.addEventListener("click", e => {
    e.stopPropagation();
    if (moved) return;
    open = !open;
    showPanel();
  });

  window.__wakHubOpenConsole = () => {
    open = true;
    showPanel();
    return true;
  };

  // Klasa na <html> chowa pływające ikony, które zasłaniałyby otwartą konsolę.
  function showPanel() {
    panel.style.display = open ? "flex" : "none";
    document.documentElement.classList.toggle("wak-console-open", open);
    if (open) render();
  }

  function runDiag() {
    if (typeof window.__wakDiag === "function") {
      window.__wakDiag();
      return;
    }
    const side = document.getElementById("side");
    const main = document.getElementById("main");
    const rStr = el => el ? `${Math.round(el.getBoundingClientRect().left)},${Math.round(el.getBoundingClientRect().width)}px disp=${getComputedStyle(el).display}` : "null";
    console.log("[Diag]", {
      vp: `${window.innerWidth}x${window.innerHeight}`,
      htmlCls: document.documentElement.className,
      side: rStr(side),
      main: rStr(main)
    });
  }

  function runCode(raw) {
    const code = (raw || "").trim();
    if (!code) return;
    pushLog("log", ["> " + code]);
    if (code === "diag" || code === "__wakDiag()") {
      runDiag();
      return;
    }
    try {
      const fn = new Function("return (" + code + ");");
      const res = fn();
      pushLog("log", ["<= ", res]);
    } catch (e1) {
      try {
        const fn2 = new Function(code);
        const res2 = fn2();
        if (res2 !== undefined) pushLog("log", ["<= ", res2]);
      } catch (e2) {
        pushLog("error", [e2]);
      }
    }
  }

  panel.addEventListener("click", e => {
    e.stopPropagation();
    const act = e.target && e.target.getAttribute && e.target.getAttribute("data-act");
    if (!act) return;
    if (act === "all" || act === "err") {
      filter = act;
      panel.querySelectorAll('[data-act="all"], [data-act="err"]').forEach(b =>
        b.classList.toggle("is-on", b.getAttribute("data-act") === filter)
      );
      render();
    } else if (act === "diag") {
      runDiag();
    } else if (act === "clear") {
      logs.length = 0;
      errCount = 0;
      badge.style.display = "none";
      render();
    } else if (act === "copy") {
      const txt = logs.map(l => `[${l.time}] [${l.level.toUpperCase()}] ${l.text}`).join("\n");
      copyText(txt);
      if (window.WAk && window.WAk.toast) window.WAk.toast("Skopiowano " + logs.length + " logów");
    } else if (act === "close") {
      open = false;
      showPanel();
    }
  });

  runBtn.addEventListener("click", e => {
    e.stopPropagation();
    runCode(inputEl.value);
    inputEl.value = "";
  });
  inputEl.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      runCode(inputEl.value);
      inputEl.value = "";
    }
  });

  function mount() {
    if (!document.body) {
      setTimeout(mount, 80);
      return;
    }
    if (!btn.isConnected) document.body.appendChild(btn);
    if (!panel.isConnected) document.body.appendChild(panel);
    console.log("[WAk Mini Konsola] Gotowa!");
  }
  mount();
})();
