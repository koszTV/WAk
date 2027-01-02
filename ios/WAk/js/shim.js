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
    packNews: () => own.news.length,
    openManager: () => window.__wakOpenHub?.(),
    storeGet: name => answer(String(name)),
    storeSet: (name, value) => { if (!/^[a-z][a-z0-9-]{0,39}$/.test(name) || String(value).length > 9e6) return false; files[name] = String(value); post({ t: "store", name, value: String(value) }); return true; },
    saveBase64File: (url, name) => { const data = String(url).split(",")[1]; if (data) post({ t: "file", name: String(name), data }); }
  };
  // Aktualizacje dodatków. Pobiera je i sprawdza aplikacja, instaluje dopiero przycisk w Hubie.
  own.news = []; own.packState = ""; own.packText = "";
  let asked = 0;
  own.askPack = (what, extra) => { own.packState = what; own.packText = ""; if (what === "check") asked = Date.now(); post({ t: "pack", do: what, ...extra }); own.onPack?.(); };
  window.__wakPack = info => { own.packState = info.state; own.packText = String(info.text || ""); if (info.state === "checked") own.news = info.items || []; own.onPack?.(); };
  const quiet = () => { if (ready && document.visibilityState === "visible" && Date.now() - asked > 6e5 && !/^(check|install|restore)$/.test(own.packState)) own.askPack("check"); };
  setInterval(quiet, 5000);
  // Dodatki włączone domyślnie jak na Androidzie, chyba że użytkownik wybrał inaczej.
  let picked = {};
  try { picked = JSON.parse(answer("hub") || "{}") || {}; } catch (_) {}
  const broken = own.broken = [], running = own.running = [];
  own.isOn = item => item.optional ? (typeof picked[item.file] === "boolean" ? picked[item.file] : item.enabled !== false) : true;
  own.pick = (file, on) => { picked[file] = on; return window.WAk.storeSet("hub", JSON.stringify(picked)); };
  // Dodatki czekają na listę czatów. Do tego czasu WhatsApp pokazuje swoje logowanie, którego nie ruszamy.
  const queue = [], EARLY = new Set(["wak-brand.js"]);
  let ready = false;
  function start(file, code) {
    const item = own.list.find(p => p.file === file);
    if (file && !(item && own.isOn(item))) return;
    try { code(); if (file) running.push(file); } catch (e) { broken.push(file || "hub"); post({ t: "log", text: "ERROR " + file + ": " + (e && e.message) }); }
  }
  window.__wakAdd = (file, code) => { if (ready || EARLY.has(file)) start(file, code); else queue.push([file, code]); };
  function viewport(content) {
    let tag = document.querySelector('meta[name="viewport"]');
    if (!tag) { tag = document.createElement("meta"); tag.name = "viewport"; document.head?.append(tag); }
    if (tag.content !== content) tag.content = content;
  }
  const LOGIN = 600; // tyle miejsca potrzebuje strona logowania
  let wide = false;
  function look() {
    if (ready) return;
    if (document.querySelector("#side, #pane-side")) {
      ready = true; clearInterval(timer2); watch.disconnect();
      if (wide) post({ t: "scroll", on: false });
      viewport("width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover");
      for (const [file, code] of queue.splice(0)) start(file, code);
      return;
    }
    if (wide || !document.body) return;
    const width = window.innerWidth;
    if (Array.from(document.querySelectorAll("#app button, #app a, #app canvas, #app h1, #app h2, #app [role=button]")).some(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > width + 8; }) || document.querySelector("#app canvas, #app [data-ref]")) {
      wide = true; viewport("width=" + LOGIN + ", viewport-fit=cover"); post({ t: "scroll", on: true });
    }
  }
  const watch = new MutationObserver(() => { if (document.querySelector("#side, #pane-side")) look(); }), timer2 = setInterval(look, 400);
  watch.observe(document, { childList: true, subtree: true });
  window.addEventListener("error", e => post({ t: "log", text: "error " + String(e.message).slice(0, 200) + " " + e.lineno }));
  own.log = text => post({ t: "log", text: String(text) });
})();
