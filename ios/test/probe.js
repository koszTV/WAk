// Simulator only: what fails inside the page. No account, so nothing private can appear here.
(() => {
  const say = (window.__probe = t => { try { webkit.messageHandlers.wak.postMessage({ t: "log", text: "probe " + String(t).replace(/\s+/g, " ").slice(0, 400) }); } catch (_) {} });
  const show = v => { try { return v instanceof Error || v?.message ? (v.name || "") + ": " + v.message + " @" + String(v.stack || "").split("\n").slice(0, 3).join(" < ").slice(0, 180) : typeof v === "object" ? JSON.stringify(v).slice(0, 200) : String(v).slice(0, 260); } catch (_) { return "?"; } };
  say("start " + location.pathname + location.search + " ready " + document.readyState + " ls " + localStorage.length + " persisted " + typeof navigator.storage?.persist + " locks " + typeof navigator.locks + " sw " + typeof navigator.serviceWorker + " opfs " + typeof navigator.storage?.getDirectory);
  let n = 0; for (const k of ["error", "warn"]) { const real = console[k]; console[k] = function (...a) { if (n++ < 60) say("console." + k + " " + a.map(show).join(" | ")); return real.apply(this, a); }; }
  addEventListener("error", e => say("error " + show(e.error || e.message) + " " + String(e.filename || e.target?.src || "").slice(-60) + ":" + e.lineno), true);
  addEventListener("unhandledrejection", e => say("rejection " + show(e.reason)));
  const open = IDBFactory.prototype.open;
  IDBFactory.prototype.open = function (name, v) { const r = open.apply(this, arguments), at = Date.now(); r.addEventListener("error", () => say("idb open FAIL " + name + " " + show(r.error))); r.addEventListener("blocked", () => say("idb blocked " + name)); r.addEventListener("success", () => { say("idb open ok " + name + " v" + r.result.version + " " + (Date.now() - at) + " ms"); r.result.addEventListener("close", () => say("idb CLOSED " + name)); }); return r; };
  const tx = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (...a) { try { const t = tx.apply(this, a); t.addEventListener("abort", () => say("idb abort " + this.name + " " + show(t.error))); return t; } catch (e) { say("idb tx throws " + this.name + " " + show(e)); throw e; } };
  const reg = navigator.serviceWorker && ServiceWorkerContainer.prototype.register;
  if (reg) ServiceWorkerContainer.prototype.register = function (...a) { const p = reg.apply(this, a); p.then(() => say("sw ok"), e => say("sw FAIL " + show(e))); return p; };
  const dir = navigator.storage?.getDirectory; if (dir) StorageManager.prototype.getDirectory = function () { const p = dir.apply(this, arguments); p.then(() => {}, e => say("opfs FAIL " + show(e))); return p; };
  addEventListener("pagehide", () => say("leaving, databases:"));
})();
