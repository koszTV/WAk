/* Kamera w rozmowie. Android WebView na pytanie strony o zgodę na kamerę zawsze odpowiada „prompt”
 * (aw_permission_manager.cc), także po zgodzie, a kamery wylicza dopiero po pierwszym udanym otwarciu.
 * WhatsApp przestaje wtedy próbować. Tu po prawdziwym, udanym otwarciu kamery strona widzi „granted”.
 * O zgodę dalej pyta Android. Skrypt otwiera kamerę sam tylko po dotknięciu przycisku kamery w rozmowie. */
(() => {
  "use strict";
  if (window.__wakCallCameraV1) return;

  // ------------------------------------------------------------ strona wczytana z zakazem mikrofonu i kamery
  // WhatsApp czasem przekierowuje „/” na „/login/”, a ta odpowiedź ma Permissions-Policy: camera=(), microphone=().
  // Zakaz trwa do przeładowania, także po zalogowaniu. Zwykły adres wczytujemy od nowa tylko na samym początku i najwyżej 2 razy.
  const barred = (() => { try { const p = document.permissionsPolicy || document.featurePolicy; return !!p?.allowsFeature && !p.allowsFeature("microphone") && !p.allowsFeature("camera"); } catch (_) { return false; } })();
  if (barred && window === window.top && performance.now() < 8000 && /^\/(login\/?)?$/.test(location.pathname)) try {
    const KEY = "wak_barred_page", tries = JSON.parse(sessionStorage.getItem(KEY) || "[]").filter(at => Date.now() - at < 120000);
    if (tries.length < 2) {
      sessionStorage.setItem(KEY, JSON.stringify([...tries, Date.now()])); // bez zapisu nie ma przeładowania, więc nie ma pętli
      console.info("[WAk] Strona zaczęła się bez prawa do mikrofonu i kamery, wczytuję ją od nowa");
      location.replace("/");
    }
  } catch (_) {}
  const md = navigator.mediaDevices, NAMES = ["camera", "video_capture"];
  if (typeof md?.getUserMedia !== "function") return;

  const events = [], known = new Set();
  const note = code => { if (events[events.length - 1] === code) return; if (events.length >= 40) events.shift(); events.push(code); };
  let granted = false, asked = 0, opening = 0; // asked: ile razy strona sama prosiła o obraz

  // ------------------------------------------------------------ odpowiedź na pytanie o zgodę
  const mine = new WeakSet(); // starsze WebView nie mówią, o co było pytanie
  try {
    const query = navigator.permissions?.query;
    if (typeof query === "function") Object.defineProperty(navigator.permissions, "query", { configurable: true, writable: true, value: function (...args) {
      const answer = Reflect.apply(query, this, args);
      if (args[0]?.name !== "camera") return answer;
      return answer.then(status => { try { mine.add(status); } catch (_) {} return status; });
    } });
  } catch (_) {}
  try {
    const proto = window.PermissionStatus?.prototype, real = proto && Object.getOwnPropertyDescriptor(proto, "state");
    if (real?.configurable && typeof real.get === "function") Object.defineProperty(proto, "state", { ...real, get() {
      const state = Reflect.apply(real.get, this, []);
      if (!mine.has(this) && !NAMES.includes(this.name)) return state;
      if (known.size < 32) known.add(this);
      if (state === "denied") granted = false;
      const said = state === "prompt" && granted ? "granted" : state;
      note("pytanie:" + said);
      return said;
    } });
  } catch (_) {}
  function setGranted(value) {
    if (granted === value) return;
    granted = value;
    // Strona mogła zapamiętać pierwszą odpowiedź i listę kamer bez nazw.
    for (const status of known) try { status.dispatchEvent(new Event("change")); } catch (_) {}
    if (value) setTimeout(() => { try { md.dispatchEvent(new Event("devicechange")); } catch (_) {} }, 0);
  }

  // ------------------------------------------------------------ otwieranie kamery
  const kind = e => /^[A-Za-z]{3,40}$/.test(e?.name || "") ? e.name : "inny";
  const original = md.getUserMedia;
  const open = ask => Reflect.apply(original, md, [ask]);
  function done(stream) {
    const track = stream.getVideoTracks()[0];
    if (!track) { note("kamera:brak-obrazu"); return stream; }
    const s = track.getSettings?.() || {};
    note("kamera:ok " + (s.width || "?") + "x" + (s.height || "?"));
    if (track.readyState === "live") setGranted(true);
    track.addEventListener("ended", () => note("kamera:koniec"));
    return stream;
  }
  function failed(e) {
    note("kamera:" + kind(e));
    if (e?.name === "NotAllowedError") setGranted(false);
  }
  // ------------------------------------------------------------ zapis odmów do raportu: tylko czas, urządzenie i rodzaj błędu
  const REFUSED = "wak_capture_notes", WORDS = ["Permission denied by system", "Permission denied", "Permission dismissed", "Could not start audio source", "Could not start video source", "Requested device not found", "Failed due to shutdown", "Invalid state"];
  let shownAt = performance.now();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) shownAt = performance.now(); });
  function refused(ask, e, from) {
    try {
      const list = JSON.parse(localStorage.getItem(REFUSED) || "[]"), s = ms => (ms / 1000).toFixed(1) + " s", p = n => String(n).padStart(2, "0"), d = new Date(), now = performance.now();
      const words = WORDS.find(w => String(e?.message || "").startsWith(w));
      list.push(p(d.getDate()) + "." + p(d.getMonth() + 1) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()) + " · " + (ask?.audio && ask?.video ? "mikrofon i kamera" : ask?.video ? "kamera" : "mikrofon") +
        " · błąd na stronie: " + kind(e) + (words ? " (" + words + ")" : "") + " · odpowiedź po " + s(now - from) + " · na ekranie od " + s(now - shownAt) + ", strona od " + s(now) + (document.hidden ? " · w tle" : "") + (barred ? " · strona z zakazem" : ""));
      localStorage.setItem(REFUSED, JSON.stringify(list.slice(-12)));
    } catch (_) {}
  }
  async function openFor(ask) {
    try { return done(await open(ask)); } catch (e) {
      failed(e);
      // Komputerowe wymagania (konkretna kamera, rozmiar) mogą nie pasować do telefonu.
      if (!["OverconstrainedError", "NotFoundError"].includes(e?.name)) throw e;
      try { return done(await open({ ...ask, video: { facingMode: "user" } })); } catch (again) { failed(again); throw e; }
    }
  }
  Object.defineProperty(md, "getUserMedia", { configurable: true, writable: true, value: function (...args) {
    const from = performance.now();
    if (!args[0]?.video) {
      const answer = Reflect.apply(original, this, args);
      answer?.then?.(null, e => refused(args[0], e, from)); // strona dostaje tę samą odpowiedź, tu tylko zapis
      return answer;
    }
    asked++;
    note("strona-prosi");
    return openFor(args[0]).catch(e => { refused(args[0], e, from); throw e; });
  } });

  // ------------------------------------------------------------ dotknięcie kamery, na które strona nie reaguje
  const talking = () => { try { return window.__wakCallAudioTraceV1?.().inCall === true; } catch (_) { return false; } };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const icons = btn => [...Array.from(btn.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon")), ...Array.from(btn.querySelectorAll("svg title"), e => e.textContent)].join(" ").slice(0, 60);
  const label = btn => [btn.getAttribute("aria-label"), btn.title, btn.getAttribute("data-testid"), icons(btn)].join(" ");
  const CAMERA = /camera|kamer|video|wideo/i, OTHER = /chevron|arrow|caret|down|opcj|option|wybierz|select|ustawie|setting|\bmic|\bend\b/i;
  const tell = text => { try { window.WAk?.toast?.(text); } catch (_) {} };
  const working = () => events.some(e => e.startsWith("kamera:ok"));
  function report(why) { console.info("[WAk] Kamera w rozmowie: " + why + ". " + events.join(", ")); }

  async function help(btn) {
    const before = asked;
    await wait(900);
    if (asked > before) { // WhatsApp sam otwiera kamerę
      await wait(4000);
      if (!working()) report("WhatsApp poprosił o kamerę, ale jej nie dostał");
      return;
    }
    if (granted || opening || !talking()) { if (granted) report("WhatsApp ma zgodę, ale nie prosi o obraz"); return; }
    opening = 1;
    try {
      note("wak-otwiera");
      const from = performance.now(), stream = done(await open({ video: { facingMode: "user" } }).catch(e => { refused({ video: true }, e, from); throw e; }));
      stream.getTracks().forEach(track => track.stop());
      await wait(1000); // na wiadomość o zgodzie strona może zareagować sama
      if (asked === before && btn.isConnected && talking()) { note("ponowne-dotkniecie"); btn.click(); }
      await wait(2500);
      if (asked === before) { report("WhatsApp nie prosi o obraz mimo zgody"); tell("WhatsApp nie włączył kamery. Szczegóły są w małej konsoli."); }
    } catch (e) {
      failed(e);
      report("telefon nie dał kamery");
      tell(e?.name === "NotAllowedError" ? "WAk nie ma zgody na kamerę. Ustawienia telefonu → Aplikacje → WAk → Uprawnienia → Aparat"
        : e?.name === "NotReadableError" ? "Kamera jest zajęta przez inną aplikację" : "Telefon nie włączył kamery (" + kind(e) + ")");
    } finally { opening = 0; }
  }
  window.addEventListener("click", e => {
    if (!e.isTrusted) return;
    const btn = e.target?.closest?.('button, [role="button"]');
    if (!btn || !btn.closest("[data-wak-call-root]") || !talking()) return;
    const name = label(btn);
    note("dotkniecie:" + (icons(btn) || "bez-ikony"));
    if (CAMERA.test(name) && !OTHER.test(name.replace(CAMERA, ""))) help(btn);
  }, true);

  Object.defineProperty(window, "__wakCallCameraV1", { value: () => ({ granted, asked, events: events.slice() }) });
})();
