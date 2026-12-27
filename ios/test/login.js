// The real login page of WhatsApp Web, without an account.
const wait = ms => new Promise(r => setTimeout(r, ms)), own = window.__wakIOS;
for (let i = 0; i < 45 && !document.querySelector("canvas, [data-ref]"); i++) await wait(1000);
await wait(4000);
own.log("login text: " + (document.body.innerText || "").replace(/\s+/g, " ").slice(0, 500));
own.log("login: " + innerWidth + "x" + innerHeight + " width " + document.documentElement.scrollWidth + " qr " + !!document.querySelector("canvas") + " class " + document.documentElement.className + " broken " + own.broken.join() + " worker " + !!(await navigator.serviceWorker?.getRegistration?.().catch(() => null)));
own.log("SHOT logowanie"); await wait(5000);
const phone = [...document.querySelectorAll('button, [role="button"], a')].find(b => /numer(em|u)? telefonu|phone number/i.test(b.textContent || ""));
own.log("phone login button: " + (phone ? phone.textContent.trim().slice(0, 60) : "none"));
if (phone) { phone.click(); await wait(4000); own.log("SHOT logowanie-numerem"); await wait(5000); }
return "PASS login " + !!phone;
