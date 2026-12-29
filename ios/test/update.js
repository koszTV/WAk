// Updates of add-ons in the simulator, with the real signed list from GitHub. The page loads anew on the way, so the step is kept by the app.
const wait = ms => new Promise(r => setTimeout(r, ms)), own = window.__wakIOS, $ = q => document.querySelector(q), step = Number(WAk.storeGet("ios-test") || 0), to = n => WAk.storeSet("ios-test", String(n));
const until = async (ms, f) => { for (const end = Date.now() + ms; Date.now() < end; await wait(100)) try { if (f()) return true; } catch (_) {} return false; };
const hub = () => $("#wak-ios-hub")?.shadowRoot, press = act => hub().querySelector("[data-act=" + act + "]").click();
const say = () => own.log("step " + step + " pack " + JSON.stringify(own.pack) + " state " + own.packState + " " + own.packText + " news " + own.news.map(n => n.name + " " + n.version).join(", "));
if (!await until(40000, () => own.running.length > 20)) return "FAIL add-ons did not start";
await wait(1500); own.log("step " + step);
if (step === 0) {
  if (own.pack.downloaded) return "FAIL not a fresh app";
  if (!await until(60000, () => /checked|error/.test(own.packState))) return "FAIL the app does not look for updates by itself"; say();
  own.askPack("check", { tamper: "index" }); await until(40000, () => own.packState === "error"); say();
  if (!/podpis/.test(own.packText) || own.news.length) return "FAIL a changed list was accepted";
  own.askPack("check"); await until(40000, () => /checked|error/.test(own.packState)); say();
  if (!own.news.some(n => n.name === "Podstawa WAka") || !own.news.some(n => n.name === "Płynne przejścia") || WAk.packNews() !== own.news.length) return "FAIL old scripts not noticed";
  own.askPack("install", { tamper: "file" }); await until(60000, () => own.packState === "error"); say();
  if (!/suma/.test(own.packText)) return "FAIL a changed file was accepted";
  own.askPack("check"); await until(40000, () => own.packState === "checked");
  WAk.storeSet("chat-notes", '{"probe":1}'); own.pick("smooth.js", false); to(1);
  window.__wakOpenHub(); await wait(500); own.log("SHOT aktualizacja"); await wait(5000); press("install"); await wait(90000); say(); return "FAIL not installed";
}
if (step === 1) {
  say(); if (!own.pack.downloaded || own.broken.length) return "FAIL the downloaded scripts do not run " + own.broken;
  if (WAk.storeGet("chat-notes") !== '{"probe":1}') return "FAIL the page got old notes after loading again";
  if (own.running.includes("smooth.js")) return "FAIL the switch did nothing";
  await until(60000, () => /checked|error/.test(own.packState)); say(); if (own.packState !== "checked" || own.news.length) return "FAIL still something new";
  window.__wakOpenHub(); await wait(500); own.log("SHOT po-aktualizacji"); await wait(5000); to(2); press("restore"); await wait(30000); return "FAIL not restored";
}
say(); to(0); own.pick("smooth.js", true);
return own.pack.downloaded ? "FAIL still downloaded" : "PASS update, switch and notes survive loading again";
