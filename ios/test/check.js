// Runs inside the page in the iPhone simulator (scripts/ios-test.sh). "SHOT x" asks the script for a picture of the screen.
const wait = ms => new Promise(r => setTimeout(r, ms)), own = window.__wakIOS, bad = [], ok = (c, n) => { own.log((c ? "ok   " : "BAD  ") + n); if (!c) bad.push(n); };
const shot = async n => { await wait(500); own.log("SHOT " + n); await wait(4500); }, root = document.documentElement, $ = q => document.querySelector(q);
const until = async (ms, f) => { for (const end = Date.now() + ms; Date.now() < end; await wait(100)) try { if (f()) return true; } catch (_) {} return false; };
await until(30000, () => root.classList.contains("wak-mode-list")); await wait(2500);
own.log("webkit " + navigator.userAgent.slice(-40) + " " + innerWidth + "x" + innerHeight + " sw " + ("serviceWorker" in navigator) + " idb " + ("indexedDB" in window));
own.log("running " + own.running.join(" "));
ok(own.broken.length === 0, "all add-ons start; broken: " + own.broken.join());
ok(own.running.length > 20, "add-ons: " + own.running.length);
ok(root.classList.contains("wak-mode-list"), "list on the whole screen: " + root.className);
const before = WAk.storeGet("chat-notes"); own.log("notes before: " + before.length);
await shot("lista");
window.__wakOpenHub(); await wait(300); const hub = $("#wak-ios-hub")?.shadowRoot; ok(hub && hub.querySelectorAll(".item").length > 8, "Hub"); await shot("hub");
ok(window.__wakHandleBack() === true && !$("#wak-ios-hub"), "back closes the Hub");
$("#pane-side [role=listitem]").click(); ok(await until(20000, () => root.classList.contains("wak-mode-chat")), "chat opens: " + root.className); await shot("czat");
const ui = () => $("#wak-theme-studio-host")?.shadowRoot, tap = q => ui().querySelector(q).click();
__wakHubTools["live-wallpaper.js"](); await wait(700); ok(!!ui(), "Theme Studio");
if (ui()) { [...ui().querySelectorAll("[data-tab]")].find(b => b.dataset.tab === "themes").click(); [...ui().querySelectorAll(".card")].find(c => c.textContent === "Granat").click(); tap("[data-tab=wall]"); tap("[data-live=snow]"); await wait(600); await shot("edytor"); tap("[data-act=save]"); await wait(1500); }
ok(__wakLive.state().kind === "snow" && __wakLive.state().running, "snow: " + JSON.stringify(__wakLive.state()) + " calm " + __wakLive.calm()); await shot("snieg");
ok(await until(4000, () => $("#wak-notes-btn")), "notes button"); $("#wak-notes-btn")?.click(); await wait(1200); const notes = $("#wak-chat-notes")?.shadowRoot, area = notes?.querySelector("textarea");
if (area) { area.value = "z iPhone'a"; area.dispatchEvent(new Event("input", { bubbles: true })); await wait(900); ok(WAk.storeGet("chat-notes").includes("z iPhone"), "note saved"); await shot("notatka"); window.__wakHandleBack(); } else own.log("no note window (the mock has no chat id)");
WAk.storeSet("chat-notes", WAk.storeGet("chat-notes") || JSON.stringify({ app: "WAk", type: "notatki", v: 1, notes: [{ ids: ["48111222333@c.us"], title: "Ola", text: "z iPhone'a", at: 1 }] }));
ok(document.documentElement.scrollWidth <= innerWidth + 1, "nothing sticks out: " + document.documentElement.scrollWidth);
return (bad.length ? "BAD " + bad.join("; ") : "PASS") + " notesBefore=" + before.length;
