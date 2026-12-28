// The real login page of WhatsApp Web, without an account. The page may load itself again, then this starts anew.
const wait = ms => new Promise(r => setTimeout(r, ms)), own = window.__wakIOS, buttons = () => [...document.querySelectorAll('button, [role="button"], a')].filter(b => b.offsetWidth);
const find = re => buttons().find(b => re.test((b.textContent || "").trim())), text = () => (document.body.innerText || "").replace(/\s+/g, " ").slice(0, 420);
const turn = Number(sessionStorage.getItem("wak-test") || 0) + 1; sessionStorage.setItem("wak-test", turn); own.log("login turn " + turn + " at " + location.pathname + location.search);
const NEXT = /continue to whatsapp web|przejdź do whatsapp web|kontynuuj/i, PHONE = /numer(em|u)? telefonu|phone number/i;
for (let i = 0; i < 60 && !find(NEXT) && !find(PHONE) && !document.querySelector("canvas, [data-ref]"); i++) await wait(1000);
await wait(2000); own.log("login text: " + text());
if (find(NEXT)) {
  own.log("SHOT plansza"); await wait(6000); const b = find(NEXT); own.log("continue is " + b.localName + " " + (b.getAttribute("href") || "")); b.click();
  for (let i = 0; i < 60 && !find(PHONE) && !document.querySelector("canvas, [data-ref]"); i++) await wait(1000);
  await wait(3000); own.log("after continue: " + text());
}
own.log("login: " + innerWidth + " width " + document.documentElement.scrollWidth + " qr " + !!document.querySelector("canvas, [data-ref]") + " " + document.documentElement.className.split(" ").filter(c => c.startsWith("wak-mode")) + " broken " + own.broken.join());
own.log("SHOT logowanie"); await wait(6000);
const phone = find(PHONE); own.log("phone login button: " + (phone ? phone.textContent.trim().slice(0, 60) : "none"));
if (phone) { phone.click(); await wait(5000); own.log("phone form: " + text()); own.log("SHOT logowanie-numerem"); await wait(6000); }
return (phone && document.querySelector("input") ? "PASS" : "FAIL") + " login by phone number " + !!phone;
