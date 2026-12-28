// The real login page of WhatsApp Web, without an account. The page may load itself again, then this starts anew.
const wait = ms => new Promise(r => setTimeout(r, ms)), own = window.__wakIOS || { log: t => webkit.messageHandlers.wak.postMessage({ t: "log", text: String(t) }), broken: [] }, buttons = () => [...document.querySelectorAll('button, [role="button"], a')].filter(b => b.offsetWidth);
const find = re => buttons().find(b => re.test((b.textContent || "").trim())), text = () => (document.body.innerText || "").replace(/\s+/g, " ").slice(0, 420);
const turn = Number(sessionStorage.getItem("wak-test") || 0) + 1; sessionStorage.setItem("wak-test", turn); own.log("login turn " + turn + " at " + location.pathname + location.search);
const NEXT = /continue to whatsapp web|przejdź do whatsapp web|kontynuuj/i, PHONE = /numer(em|u)? telefonu|phone number/i;
for (let i = 0; i < 60 && !find(NEXT) && !find(PHONE) && !document.querySelector("canvas, [data-ref]"); i++) await wait(1000);
await wait(2000); own.log("login text: " + text());
if (find(NEXT)) {
   const b = find(NEXT); own.log("continue is " + b.localName + " " + (b.getAttribute("href") || "")); b.click();
  for (let i = 0; i < 60 && !find(PHONE) && !document.querySelector("canvas, [data-ref]"); i++) await wait(1000);
  await wait(3000); own.log("after continue: " + text());
}
own.log("login: " + innerWidth + " width " + document.documentElement.scrollWidth + " qr " + !!document.querySelector("canvas, [data-ref]") + " " + document.documentElement.className.split(" ").filter(c => c.startsWith("wak-mode")) + " broken " + own.broken.join());
own.log("SHOT logowanie-" + (window.__wakIOS ? "wak" : "czysty")); await wait(6000);
const forms = () => [...document.querySelectorAll("input")].filter(x => x.offsetWidth > 60 && !["checkbox", "radio"].includes(x.type));
for (const re of [/^link with phone number/i, /^log in with phone number|^zaloguj się/i, PHONE]) { const b = forms().length ? null : find(re); if (!b) continue; const r = b.getBoundingClientRect(); own.log("pressing " + b.localName + " '" + b.textContent.trim().slice(0, 50) + "' at " + [r.left, r.top, r.width, r.height].map(Math.round)); b.click(); for (let i = 0; i < 12 && !forms().length; i++) await wait(1000); }
await wait(1500); const box = forms()[0]?.getBoundingClientRect();
own.log("phone form: " + text()); own.log("field at " + (box && [box.left, box.top, box.width, box.height].map(Math.round))); own.log("SHOT numer-" + (window.__wakIOS ? "wak" : "czysty")); await wait(6000);
const kicked = /logout_reason/.test(location.search);
const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt"]), saved = await new Promise(ok => { const r = indexedDB.open("wak_test_key", 1); r.onupgradeneeded = () => r.result.createObjectStore("k"); r.onsuccess = () => { try { const t = r.result.transaction("k", "readwrite"); t.objectStore("k").put(key, 1); t.oncomplete = () => ok(true); t.onabort = () => ok(false); } catch (e) { ok(false); } }; r.onerror = () => ok(false); });
own.log("a key can be stored: " + saved);
return (box && box.left >= 0 && box.right <= innerWidth && !kicked && saved ? "PASS" : "FAIL") + " phone number form " + !!box + " logged out by itself " + kicked;
