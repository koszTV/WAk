/* Most do aplikacji na iPhonie: te same nazwy co na Androidzie, żeby dodatki działały bez zmian. */
(() => {
  "use strict";
  if (window.WAk || location.hostname !== "web.whatsapp.com") return;
  const own = window.__wakIOS, files = own.files || {}, post = body => { try { window.webkit.messageHandlers.wak.postMessage(body); } catch (_) {} };
  let note = null, timer = 0;
  function toast(text) {
    if (!note) { note = document.createElement("div"); note.id = "wak-ios-toast"; note.setAttribute("role", "status"); note.style.cssText = "position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:2147483647;max-width:88vw;padding:11px 16px;border-radius:14px;background:#1b262d;color:#f1f5f7;font:15px/1.35 -apple-system,sans-serif;box-shadow:0 6px 22px #000a;pointer-events:none;text-align:center"; }
    note.textContent = String(text); document.documentElement.append(note);
    clearTimeout(timer); timer = setTimeout(() => note.remove(), 3200);
  }
  const answer = name => Object.hasOwn(files, name) ? files[name] : "";
  window.WAk = {
    toast, hubTools: () => true, setOverlayOpen() {}, reload: () => location.reload(),
    speechState: () => '{"supported":false,"ready":false}', // zamiana głosówek na tekst jest na razie tylko na Androidzie
    openManager: () => window.__wakOpenHub?.(),
    storeGet: name => answer(String(name)),
    storeSet: (name, value) => { if (!/^[a-z][a-z0-9-]{0,39}$/.test(name) || String(value).length > 9e6) return false; files[name] = String(value); post({ t: "store", name, value: String(value) }); return true; },
    saveBase64File: (url, name) => { const data = String(url).split(",")[1]; if (data) post({ t: "file", name: String(name), data }); }
  };
  // Dodatki włączone domyślnie jak na Androidzie, chyba że użytkownik wybrał inaczej.
  let picked = {};
  try { picked = JSON.parse(answer("hub") || "{}") || {}; } catch (_) {}
  const broken = own.broken = [], running = own.running = [];
  own.isOn = item => item.optional ? (typeof picked[item.file] === "boolean" ? picked[item.file] : item.enabled !== false) : true;
  own.pick = (file, on) => { picked[file] = on; return window.WAk.storeSet("hub", JSON.stringify(picked)); };
  window.__wakRun = file => { const item = own.list.find(p => p.file === file), on = !!item && own.isOn(item); if (on) running.push(file); return on; };
  window.__wakFail = (file, e) => { broken.push(file); post({ t: "log", text: "ERROR " + file + ": " + (e && e.message) }); };
  window.addEventListener("error", e => post({ t: "log", text: "error " + String(e.message).slice(0, 200) + " " + e.lineno }));
  own.log = text => post({ t: "log", text: String(text) });
})();
