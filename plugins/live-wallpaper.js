/* Żywe tapety: deszcz, śnieg, gwiazdy, zorza i własny film za wiadomościami. Wybiera się je w Theme Studio, w zakładce Tapeta.
 * Rysuje tylko wtedy, gdy rozmowa jest na ekranie, najwyżej 30 razy na sekundę, i sam zwalnia, gdy telefon nie nadąża.
 * Nie czyta rozmów, nie dotyka dźwięku i niczego nie wysyła. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakLive) return;

  const FILE = "live-wallpaper.js", TAG = "wak-live", root = document.documentElement;
  const KINDS = ["rain", "snow", "stars", "aurora"];
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const TAU = Math.PI * 2, PAD = 48; // o tyle zdjęcie wystaje poza ekran, żeby przy ruchu nie odsłonić brzegu

  // ------------------------------------------------------------- rysunki
  /** Miękka kropka narysowana raz; potem tylko kopiowana, co jest dużo tańsze niż rysowanie od nowa. */
  let dot = null;
  function softDot() {
    if (dot) return dot;
    dot = document.createElement("canvas");
    dot.width = dot.height = 32;
    const c = dot.getContext("2d"), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, 32, 32);
    return dot;
  }
  function ribbon([r, g, b]) {
    const s = document.createElement("canvas");
    s.width = 1; s.height = 64;
    const c = s.getContext("2d"), f = c.createLinearGradient(0, 0, 0, 64);
    f.addColorStop(0, `rgba(${r},${g},${b},0)`); f.addColorStop(0.62, `rgba(${r},${g},${b},.5)`); f.addColorStop(0.82, `rgba(${r},${g},${b},.9)`); f.addColorStop(1, `rgba(${r},${g},${b},0)`);
    c.fillStyle = f; c.fillRect(0, 0, 1, 64);
    return s;
  }
  // Każdy efekt: ile punktów na ekran 384×800, jak ustawić punkt i jak narysować klatkę.
  // s = { w, h, list, t: czas, dt, loud: 0–1 głośność głosówki, tilt: [x, y] piksele }
  const EFFECTS = {
    rain: {
      count: 80, scale: 1.25,
      make: s => ({ x: rnd(-40, s.w + 40), y: rnd(-s.h, s.h), z: rnd(0.45, 1) }),
      draw(c, s) {
        c.lineCap = "round";
        for (const near of [false, true]) { // dwie grupy zamiast osobnego koloru dla każdej kropli
          c.beginPath();
          for (const p of s.list) {
            if (p.z > 0.72 !== near) continue;
            p.y += p.z * 760 * (1 + s.loud * 0.7) * s.dt; p.x -= p.z * 90 * s.dt;
            if (p.y > s.h + 20) { p.y = rnd(-60, -10); p.x = rnd(-20, s.w + 60); }
            const x = p.x + s.tilt[0] * p.z, len = 13 + p.z * 13;
            c.moveTo(x, p.y); c.lineTo(x - len * 0.12, p.y + len);
          }
          c.strokeStyle = `rgba(165,210,255,${(near ? 0.5 : 0.28) + s.loud * 0.25})`; c.lineWidth = near ? 1.5 : 1;
          c.stroke();
        }
      }
    },
    snow: {
      count: 60, scale: 1.25,
      make: s => ({ x: rnd(0, s.w), y: rnd(-20, s.h), z: rnd(0.3, 1), a: rnd(0, TAU), v: rnd(0.5, 1.3) }),
      draw(c, s) {
        const img = softDot();
        for (const p of s.list) {
          p.y += (16 + p.z * 46) * (1 + s.loud * 0.8) * s.dt; p.a += p.v * s.dt;
          if (p.y > s.h + 8) { p.y = -8; p.x = rnd(0, s.w); }
          const r = 1.6 + p.z * 3.6 + s.loud * 1.4, x = p.x + Math.sin(p.a) * (6 + p.z * 12) + s.tilt[0] * p.z * 1.4;
          c.globalAlpha = 0.35 + p.z * 0.6;
          c.drawImage(img, x - r, p.y - r + s.tilt[1] * p.z, r * 2, r * 2);
        }
        c.globalAlpha = 1;
      }
    },
    stars: {
      count: 90, scale: 1.25,
      make: s => ({ x: rnd(0, s.w), y: rnd(0, s.h), z: rnd(0.25, 1), a: rnd(0, TAU), v: rnd(0.5, 2) }),
      draw(c, s) {
        const img = softDot();
        for (const p of s.list) {
          p.a += p.v * (1 + s.loud * 2) * s.dt;
          const r = 1 + p.z * 2.2 + s.loud * p.z * 1.6;
          c.globalAlpha = clamp((0.45 + p.z * 0.65) * (0.7 + 0.45 * Math.sin(p.a)) + s.loud * 0.3, 0.05, 1);
          c.drawImage(img, p.x + s.tilt[0] * p.z - r, p.y + s.tilt[1] * p.z - r, r * 2, r * 2);
        }
        c.globalAlpha = 1;
        // Od czasu do czasu spada jedna.
        s.next ??= s.t + rnd(3, 7);
        if (!s.fall && s.t > s.next) s.fall = { x: rnd(s.w * 0.3, s.w), y: rnd(0, s.h * 0.35), age: 0 };
        if (s.fall) {
          const f = s.fall; f.age += s.dt;
          const x = f.x - f.age * 420, y = f.y + f.age * 210, a = 1 - f.age / 0.9;
          if (a <= 0) { s.fall = null; s.next = s.t + rnd(6, 14); return; }
          const g = c.createLinearGradient(x, y, x + 80, y - 40);
          g.addColorStop(0, `rgba(255,255,255,${a * 0.9})`); g.addColorStop(1, "rgba(255,255,255,0)");
          c.strokeStyle = g; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 80, y - 40); c.stroke();
        }
      }
    },
    aurora: {
      count: 0, scale: 0.16, // mały obrazek rozciągnięty przez kartę graficzną: miękko i prawie za darmo
      make: () => ({}),
      draw(c, s) {
        s.bands ||= [[52, 211, 153], [56, 189, 248], [167, 139, 250]].map((rgb, i) => ({ img: ribbon(i || !s.color ? rgb : s.color), p: i * 2.1, v: 0.10 + i * 0.045, y: 0.16 + i * 0.13 }));
        c.globalCompositeOperation = "lighter";
        const step = 1 / s.scale; // jeden punkt małego obrazka
        for (const b of s.bands) {
          for (let x = 0; x < s.w; x += step) {
            const u = x / s.w * 3.1 + b.p + s.tilt[0] * 0.012, t = s.t * b.v * 4;
            const wave = Math.sin(u + t) * 0.5 + Math.sin(u * 2.3 - t * 0.7) * 0.3 + Math.sin(u * 5.1 + t * 1.3) * 0.12;
            const tall = s.h * (0.3 + 0.1 * Math.sin(u * 1.7 - t) + s.loud * 0.16);
            c.globalAlpha = clamp(0.34 + 0.24 * Math.sin(u * 3.4 + t * 1.6) + s.loud * 0.35, 0.04, 1);
            c.drawImage(b.img, x, s.h * b.y + wave * s.h * 0.09 - tall * 0.35 + s.tilt[1], step + 0.5, tall);
          }
        }
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      }
    }
  };

  // ------------------------------------------------------------- warstwa
  /** Jedno miejsce z animacją: prawdziwa rozmowa albo podgląd w edytorze. */
  function layer(parent, preview) {
    const host = document.createElement(TAG), shadow = host.attachShadow({ mode: "open" });
    // W cieniu, żeby inne dodatki nie wzięły rysunku za okno edycji zdjęcia.
    if (!preview) host.id = TAG;
    host.setAttribute("aria-hidden", "true");
    host.style.cssText = `position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;contain:strict`;
    const photo = document.createElement("div"), canvas = document.createElement("canvas"), c = canvas.getContext("2d");
    photo.style.cssText = `position:absolute;inset:-${PAD}px;background-repeat:no-repeat;background-position:center top;will-change:transform;display:none`;
    canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%";
    // Film leży na swojej klatce, którą maluje Theme Studio, więc gdy nie gra, widać zdjęcie. Zawsze bez dźwięku.
    const film = document.createElement("video"), shade = document.createElement("div");
    film.muted = film.defaultMuted = film.loop = film.playsInline = true; film.disableRemotePlayback = true; film.preload = "auto"; film.volume = 0;
    film.setAttribute("aria-hidden", "true");
    shade.style.cssText = "position:absolute;inset:0;display:none";
    let filmUrl = "", ready = false, bad = false;
    const reveal = () => { film.style.opacity = shade.style.opacity = ready ? "1" : "0"; };
    film.addEventListener("playing", () => { ready = true; reveal(); });
    film.addEventListener("error", () => { if (!filmUrl) return; bad = true; ready = false; reveal(); });
    photo.append(film, shade);
    shadow.append(photo, canvas);
    parent.append(host);
    const s = { w: 0, h: 0, list: [], t: 0, dt: 0, loud: 0, tilt: [0, 0], scale: 1 };
    let kind = null, quality = 1, move = 0.2, tilting = false;
    function size() {
      const w = host.offsetWidth, h = host.offsetHeight, fx = EFFECTS[kind];
      if (!w || !h || !fx) return false;
      const scale = fx.scale > 1 ? Math.min(fx.scale, window.devicePixelRatio || 1) * (quality < 0.6 ? 0.75 : 1) : fx.scale;
      const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      const want = Math.round(fx.count * clamp(w * h / (384 * 800), preview ? 0.25 : 0.4, 1.6) * quality);
      s.scale = scale; s.w = w;
      if (h > s.h) s.h = h; // klawiatura tylko zasłania dół, nie ściska padających płatków
      while (s.list.length < want) s.list.push(fx.make(s));
      s.list.length = want;
      return true;
    }
    return {
      host,
      set(cfg) {
        if (cfg.kind !== kind) { kind = cfg.kind; s.list = []; s.bands = s.fall = null; s.next = undefined; s.h = 0; canvas.width = canvas.width; }
        const rgb = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(cfg.color || ""), color = rgb ? rgb.slice(1).map(v => parseInt(v, 16)) : null;
        if (String(color) !== String(s.color || null)) { s.color = color; s.bands = null; }
        move = clamp(cfg.move ?? 20, 0, 100) / 100; tilting = !!cfg.tilt;
        if (!tilting) photo.style.transform = "none";
        canvas.style.opacity = String(clamp(cfg.power ?? 60, 20, 100) / 100);
        // Zdjęcie w tle rusza się tylko, gdy użytkownik tego chce; zwykle maluje je Theme Studio.
        const url = cfg.photo?.film || "", shown = !!url || cfg.tilt && cfg.photo?.url;
        if (url !== filmUrl) { filmUrl = url; ready = bad = false; reveal(); if (url) film.src = url; else { film.pause(); film.removeAttribute("src"); film.load(); } }
        photo.style.inset = url && !cfg.tilt ? "0" : `-${PAD}px`;
        film.style.cssText = `display:${url ? "block" : "none"};opacity:${ready ? 1 : 0};transition:opacity .25s;position:absolute;top:0;` + (preview ? "left:0;width:100%;height:100%;object-fit:cover;object-position:center top" : `left:50%;transform:translateX(-50%);width:${(cfg.tilt ? cfg.photo?.big : cfg.photo?.w) || 0}px;max-width:none;height:auto`);
        shade.style.display = url ? "block" : "none"; shade.style.background = cfg.photo?.shade || "none";
        photo.style.display = shown ? "block" : "none";
        if (shown && !url) { photo.style.backgroundImage = `linear-gradient(${cfg.photo.shade},${cfg.photo.shade}),url("${cfg.photo.url}")`; photo.style.backgroundSize = preview ? "auto,cover" : `auto,${cfg.photo.big || cfg.photo.w + PAD * 2}px auto`; }
        else photo.style.backgroundImage = "none";
        canvas.style.display = kind ? "block" : "none";
      },
      quality(q) { quality = q; },
      frame(dt, loud, tilt) {
        s.dt = dt; s.t += dt; s.loud = loud; s.tilt = tilt;
        if (photo.style.display === "block" && tilting) {
          // Porusza się samo tak mocno, jak ustawił użytkownik; przechylenie i głosówka dokładają swoje. Nigdy dalej niż PAD.
          const m = move, x = Math.sin(s.t * 0.35) * 26 * m - tilt[0] * 1.4, y = Math.sin(s.t * 0.26) * 20 * m - tilt[1] * 1.4;
          photo.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(1 + (m && 0.01 + m * 0.025) * (1 - Math.cos(s.t * 0.3)) + loud * 0.035).toFixed(4)})`;
        }
        if (!kind || !size()) return;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.setTransform(s.scale, 0, 0, s.scale, 0, 0);
        EFFECTS[kind].draw(c, s);
      },
      /** Dekoder filmu pracuje tylko wtedy, gdy film widać. */
      play(on) { if (!filmUrl || bad) return; if (on) { if (film.paused) film.play()?.catch?.(() => {}); } else if (!film.paused) film.pause(); },
      film: () => !!filmUrl && !film.paused && ready,
      remove() { film.pause(); film.removeAttribute("src"); film.load(); host.remove(); }
    };
  }

  // ------------------------------------------------------------- głosówka
  /** Głośność w tej chwili: z wykresu, który WhatsApp ma przy wiadomości. Samego dźwięku nie dotykamy. */
  let wave = { id: "", data: null };
  function loudness() {
    let now = null;
    try { now = window.__wakVoiceNow?.(); } catch (_) {}
    if (!now?.playing || !(now.length > 0)) return 0;
    if (now.id !== wave.id) {
      wave = { id: now.id, data: null };
      try {
        const all = window.require?.("WAWebCollections"), msg = all?.Msg?.get?.(now.id) || all?.Chat?.getActive?.()?.msgs?.getModelsArray?.().find(m => m?.id?.id === now.id), raw = msg?.waveform || msg?.__x_waveform;
        const data = raw && typeof raw !== "string" ? Array.from(raw).slice(0, 256).map(Number) : [];
        if (data.length > 7 && data.every(Number.isFinite)) { const top = Math.max(...data, 1); wave.data = data.map(v => clamp(v / top, 0, 1)); }
      } catch (_) {}
    }
    if (!wave.data) return 0.45 + 0.25 * Math.sin(now.at * 7); // bez wykresu: spokojne pulsowanie
    const at = clamp(now.at / now.length, 0, 0.9999) * wave.data.length, i = Math.floor(at), next = wave.data[Math.min(i + 1, wave.data.length - 1)];
    return wave.data[i] + (next - wave.data[i]) * (at - i);
  }

  // ------------------------------------------------------------- przechylanie
  let lean = [0, 0], rest = null, sensing = false, sensed = false;
  function onTilt(e) {
    if (!Number.isFinite(e.gamma) || !Number.isFinite(e.beta)) return;
    sensed = true;
    const now = [e.gamma, e.beta];
    rest ||= now.slice();
    for (const i of [0, 1]) {
      const off = ((now[i] - rest[i]) % 360 + 540) % 360 - 180; // najkrótszą drogą, także leżąc z telefonem nad głową
      rest[i] += off * 0.012; // zwykły sposób trzymania telefonu staje się środkiem
      lean[i] += (clamp(off * 0.9, -14, 14) - lean[i]) * 0.25;
    }
  }
  /** Strona WhatsAppa nie zawsze dostaje dane o przechyleniu, więc nowsza aplikacja podaje je sama. */
  const native = () => typeof window.WAk?.tilt === "function";
  function feel() {
    let now = "";
    try { now = String(window.WAk.tilt() || ""); } catch (_) {}
    const m = /^(-?[\d.]+),(-?[\d.]+)$/.exec(now);
    if (m) onTilt({ gamma: Number(m[1]), beta: Number(m[2]) });
  }
  function sense(on) {
    if (on === sensing) return;
    sensing = on;
    if (on && native()) rest = null; // pyta o nie pętla rysująca
    else if (on) { rest = null; window.addEventListener("deviceorientation", onTilt); }
    else { window.removeEventListener("deviceorientation", onTilt); lean = [0, 0]; }
  }

  // ------------------------------------------------------------- bateria
  let low = false;
  navigator.getBattery?.().then(b => {
    const look = () => { low = !b.charging && b.level <= 0.2; check(); };
    b.addEventListener("levelchange", look); b.addEventListener("chargingchange", look);
    look();
  }).catch(() => {});

  // ------------------------------------------------------------- pętla
  // Rysowanie tapety to około 80% pracy telefonu w otwartym czacie. Po chwili bez dotyku ruch łagodnie staje, dotknięcie go wznawia.
  const IDLE = 30000, EASE = 1500;
  let touched = performance.now(), nap = 0, pace = 1;
  const still = () => !peek && loud < 0.01 && performance.now() - touched > IDLE + EASE;
  function wake() {
    const was = still();
    touched = performance.now();
    if (was) check();
  }
  let config = null, main = null, shown = null, frame = 0, last = 0, loud = 0, slow = 0, fast = 0, quality = 1, gap = 32;
  const drawn = cfg => !!cfg && (KINDS.includes(cfg.kind) || !!(cfg.tilt && cfg.photo?.url)); // trzeba rysować klatka po klatce
  const wanted = cfg => drawn(cfg) || !!cfg?.photo?.film;
  const inCall = () => { try { return window.__wakCallAudioTraceV1?.().inCall === true; } catch (_) { return false; } };
  const chatVisible = () => document.visibilityState !== "hidden" && !!main && main.offsetWidth >= 100 && (!root.classList.contains("wak-v62") || root.classList.contains("wak-mode-chat"));
  const resting = () => low && config?.save !== false || root.classList.contains("wak-saver"); // dodatek „Oszczędzanie baterii”
  /** Sprawdza, czy warstwa ma być i czy ma się ruszać. Tanie, więc można wołać często. */
  function check() {
    const now = document.getElementById("main");
    if (now !== main || shown && !shown.host.isConnected) { shown?.remove(); shown = null; main = now; }
    // Podgląd w edytorze działa także z listy czatów, gdy żadna rozmowa nie jest otwarta.
    if (!wanted(config) || !main) { shown?.remove(); shown = null; if (peek) go(); else halt(); return; }
    if (!shown) { touched = performance.now(); shown = layer(main, false); shown.set(config); shown.quality(quality); }
    // Przy słabej baterii animacja znika, zdjęcie w tle zostaje.
    shown.host.style.visibility = resting() ? "hidden" : "visible";
    if ((chatVisible() && !resting() && !inCall()) || peek) go(); else halt();
  }
  function halt() { stopFrames(); shown?.play(false); peek?.view.play(false); }
  function stopFrames() { if (frame) cancelAnimationFrame(frame); clearTimeout(nap); frame = nap = 0; last = 0; sense(false); }
  function go() {
    const cfg = peek?.config || config;
    if (calm?.matches) { halt(); const view = peek?.view || shown; if (view && !view.still) { view.frame(0.016, 0, [0, 0]); view.still = true; } return; } // „Usuń animacje” w Androidzie
    if (peek) shown?.play(false); // rozmowa pod edytorem stoi
    (peek?.view || shown)?.play(true);
    if (!drawn(cfg)) { stopFrames(); return; }
    if (still() && !(cfg.voice !== false && loudness() > 0)) { stopFrames(); return; }
    sense(!!cfg?.tilt);
    if (!nap) frame ||= requestAnimationFrame(loop);
  }
  function loop(at) {
    frame = 0;
    if (!peek && (!shown?.host.isConnected || !chatVisible() || resting() || inCall())) { check(); return; }
    if (last && at - last < gap - 4) { frame = requestAnimationFrame(loop); return; }
    // Między klatkami śpi, zamiast budzić się przy każdym odświeżeniu ekranu (120 razy na sekundę).
    nap = setTimeout(() => { nap = 0; frame = requestAnimationFrame(loop); }, gap - 12);
    const dt = last ? Math.min(0.08, (at - last) / 1000) : 0.016, late = last && at - last > gap * 2.2;
    last = at;
    const cfg = peek?.config || config, target = cfg.voice === false ? 0 : loudness();
    if (cfg.tilt && native()) feel();
    loud += (target - loud) * (target > loud ? 0.5 : 0.18);
    const from = performance.now(), quiet = peek || loud >= 0.01 ? 1 : clamp((touched + IDLE + EASE - from) / EASE, 0, 1);
    pace += clamp(quiet - pace, -0.05, 0.05);
    if (still() && pace <= 0.05) { stopFrames(); return; }
    if (peek) peek.view.frame(dt, loud, lean); // rozmowa pod edytorem stoi
    else shown.frame(dt * pace, loud, lean);
    // Telefon nie nadąża: mniej punktów i rzadsze klatki. Wraca dopiero po dłuższym spokoju.
    if (performance.now() - from > 9 || late) { slow++; fast = 0; } else if (++fast > 600) { fast = 0; slow = 0; if (quality < 1) tune(quality < 0.6 ? 0.6 : 1); }
    if (slow > 20) { slow = 0; if (quality > 0.35) tune(quality > 0.6 ? 0.6 : 0.35); }
  }
  function tune(q) { quality = q; gap = q === 1 ? 32 : q === 0.6 ? 40 : 60; shown?.quality(q); }

  // ------------------------------------------------------------- dla Theme Studio
  let peek = null;
  const api = {
    kinds: KINDS,
    set(cfg) {
      const next = wanted(cfg) ? { ...cfg } : null;
      if (JSON.stringify(next) !== JSON.stringify(config)) { config = next; if (shown && next) { shown.set(next); shown.still = false; } }
      check();
    },
    /** Podgląd w edytorze. null kończy. */
    preview(parent, cfg) {
      if (peek && (peek.parent !== parent || !wanted(cfg))) { peek.view.remove(); peek = null; }
      if (parent && wanted(cfg)) { peek ||= { parent, view: layer(parent, true) }; peek.config = { ...cfg }; peek.view.set(peek.config); peek.view.still = false; }
      check();
    },
    check,
    sensor: () => sensed,
    /** Czy telefon może podawać przechylenie. */
    canTilt: () => sensed || native(),
    calm: () => calm?.matches === true,
    /** Ta wersja umie film: photo.film to adres pliku. */
    films: true,
    state: () => ({ kind: config?.kind || null, running: !!(frame || nap), quality, low, loud, film: !!(peek?.view || shown)?.film() })
  };
  Object.defineProperty(window, "__wakLive", { value: Object.freeze(api) });
  new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", check);
  calm?.addEventListener?.("change", check);
  window.addEventListener("wak-screen", check);
  setInterval(check, 1500);
  for (const n of ["pointerdown", "touchstart", "touchmove", "wheel", "keydown", "input", "resize", "wak-screen"]) window.addEventListener(n, wake, { capture: true, passive: true });
  document.addEventListener("visibilitychange", wake);
  // Przycisk w Hubie prowadzi prosto do wyboru.
  (window.__wakHubTools ||= {})[FILE] = () => {
    if (typeof window.__wakThemeWall !== "function") { try { window.WAk?.toast?.("Włącz też dodatek Theme Studio"); } catch (_) {} return true; }
    window.__wakThemeWall();
    return true;
  };
  window.dispatchEvent(new Event("wak-live-ready"));
})();
