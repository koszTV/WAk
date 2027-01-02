/* A local, opt-in probe. Never clicks controls, collects chat text, or sends media. */
(async function wakCallDiagnostics(mode, state) {
  "use strict";
  const allowedErrors = new Set(["NotAllowedError", "NotFoundError", "NotReadableError",
    "OverconstrainedError", "SecurityError", "AbortError", "InvalidStateError",
    "NotSupportedError", "TypeError", "OperationError"]);
  const errorKind = e => allowedErrors.has(e && e.name) ? e.name : "other-error";
  const present = x => typeof x === "function";
  const secure = window.isSecureContext === true;
  const md = navigator.mediaDevices;
  const cap = {
    secure, mediaDevices: !!md, getUserMedia: present(md && md.getUserMedia),
    enumerateDevices: present(md && md.enumerateDevices),
    rtc: present(window.RTCPeerConnection), audioContext: present(window.AudioContext || window.webkitAudioContext),
    mediaRecorder: present(window.MediaRecorder), wasm: typeof WebAssembly === "object",
    worker: present(window.Worker), sharedArrayBuffer: typeof SharedArrayBuffer === "function",
    isolated: window.crossOriginIsolated === true
  };
  // Check real allocation and atomic access, not only the presence of a global.
  // Never send buffers, contents or exceptions outside this local report.
  cap.sharedMemoryWorks = false;
  cap.wasmSharedMemory = false;
  try {
    if (cap.sharedArrayBuffer) {
      const shared = new SharedArrayBuffer(4);
      const word = new Int32Array(shared);
      Atomics.store(word, 0, 7);
      cap.sharedMemoryWorks = Atomics.load(word, 0) === 7;
    }
  } catch (_) {}
  try {
    if (cap.wasm) {
      const memory = new WebAssembly.Memory({ initial: 1, maximum: 1, shared: true });
      cap.wasmSharedMemory = Object.prototype.toString.call(memory.buffer) === "[object SharedArrayBuffer]";
    }
  } catch (_) {}
  function chromeMajor(ua) {
    const m = /(?:Chrome|Chromium)\/(\d{1,4})\./.exec(typeof ua === "string" ? ua : "");
    return m ? Number(m[1]) : 0;
  }
  function platform() {
    const p = String(navigator.userAgentData?.platform || navigator.platform || "").toLowerCase();
    if (/win/.test(p)) return "Windows";
    if (/android/.test(p)) return "Android";
    if (/mac/.test(p)) return "Mac";
    if (/linux/.test(p)) return "Linux";
    if (/iphone|ipad|ios/.test(p)) return "iOS";
    return p ? "other" : "unknown";
  }
  function bounded(promise, ms) {
    let timer;
    return Promise.race([Promise.resolve(promise), new Promise(resolve => {
      timer = setTimeout(() => resolve("timeout"), ms);
    })]).finally(() => clearTimeout(timer));
  }
  function codec(kind, names) {
    try {
      if (!present(window.RTCRtpSender?.getCapabilities)) return "unknown";
      const items = window.RTCRtpSender.getCapabilities(kind)?.codecs;
      if (!Array.isArray(items)) return "unknown";
      return items.some(c => names.includes(String(c.mimeType).toLowerCase())) ? "yes" : "no";
    } catch (_) { return "unknown"; }
  }
  const codecs = {
    opus: codec("audio", ["audio/opus"]), vp8: codec("video", ["video/vp8"]),
    vp9: codec("video", ["video/vp9"]), h264: codec("video", ["video/h264"]),
    av1: codec("video", ["video/av1", "video/av1x"])
  };
  const buttonSelector = 'button, [role="button"], [role="menuitem"], [aria-disabled], [tabindex]';
  function classify(control) {
    if (control.disabled || control.closest(':disabled, [aria-disabled="true"], [inert]')) return "disabled";
    for (let el = control; el && el !== document.documentElement; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return "hidden";
    }
    if (getComputedStyle(control).pointerEvents === "none") return "pointer-blocked";
    const r = control.getBoundingClientRect();
    const l = Math.max(0, r.left), t = Math.max(0, r.top);
    const rr = Math.min(window.innerWidth, r.right), bb = Math.min(window.innerHeight, r.bottom);
    if (rr <= l || bb <= t) return "offscreen";
    const hit = document.elementFromPoint((l + rr) / 2, (t + bb) / 2);
    if (hit && control.contains(hit)) return "available";
    if (hit?.closest('[id^="wak-"], [id^="wa-"], [data-wak-hub-shortcut], [data-wak-mod-backdrop], [data-wak-mod-popup]')) {
      return "covered-wak";
    }
    return hit ? "covered-other" : "no-hit";
  }
  function buttonSummary() {
    const header = document.querySelector('#main header, #main [role="banner"], #main [data-testid="conversation-header"]');
    const result = { header: !!header, audio: [], video: [], generic: [] };
    if (!header) return result;
    const seen = new Set();
    for (const candidate of header.querySelectorAll(buttonSelector + ', [data-icon]')) {
      const control = candidate.closest(buttonSelector);
      if (!control || !header.contains(control) || seen.has(control)) continue;
      seen.add(control);
      // Labels are only inspected locally for known call words. Never return them.
      const clues = [control.getAttribute("aria-label"), control.getAttribute("title"),
        control.getAttribute("data-testid"), control.getAttribute("data-icon"),
        ...Array.from(control.querySelectorAll("[data-icon]"), n => n.getAttribute("data-icon"))]
        .filter(Boolean).join(" ").toLowerCase();
      if (!/(call|phone|telefon|połącze|rozmow|zadzwoń|słuchawk|voip)/i.test(clues)) continue;
      if (/(missed|history|transfer|end-call|hangup|call-link|histori)/i.test(clues)) continue;
      const type = /(video|wideo|kamera)/i.test(clues) ? "video" :
        /(voice|audio|głosow|phone|telefon|słuchawk)/i.test(clues) ? "audio" : "generic";
      const status = classify(control);
      if (result[type].length < 8) result[type].push(status);
    }
    return result;
  }
  const report = {
    schema: 1, mode, chromeMajor: chromeMajor(navigator.userAgent), platform: platform(),
    capabilities: cap, codecs, buttons: buttonSummary(), markers: {
      pack: typeof window.__wakBootToken === "string",
      mobile: typeof window.__wakMobileViewV68 !== "undefined",
      callsTab: typeof window.__wakCallsTabFixV7 !== "undefined"
    }, offer: "not-tested", capture: "not-tested", liveSignal: "not-tested"
  };
  // Snapshot only the allowlisted observer codes; no media or site internals.
  try {
    if (typeof window.__wakCallAudioTraceV1 === "function")
      report.audioTrace = window.__wakCallAudioTraceV1();
  } catch (_) {}
  if (state.cancelled) return report;
  if (mode === "passive") {
    if (!cap.rtc) report.offer = "unsupported";
    else {
      let pc;
      try {
        pc = new window.RTCPeerConnection({ iceServers: [] });
        pc.addTransceiver("audio", { direction: "recvonly" });
        pc.addTransceiver("video", { direction: "recvonly" });
        // createOffer alone does not run ICE: no setLocalDescription, SDP is discarded.
        const result = await bounded(pc.createOffer().then(() => "ok"), 4000);
        report.offer = result;
      } catch (e) { report.offer = errorKind(e); }
      finally { if (pc) { try { pc.close(); } catch (_) {} } }
    }
  } else if (mode === "live-audio") {
    report.liveSignal = typeof window.__wakCallMeasureAudioV1 === "function" ?
      await bounded(window.__wakCallMeasureAudioV1(state), 8000) : "unsupported";
    // The outbound summary exists only after the measurement.
    try { report.audioTrace = window.__wakCallAudioTraceV1?.() ?? report.audioTrace; } catch (_) {}
  } else if (mode === "compare-mic") {
    // Explicit test without a call: opens the microphone twice for about three seconds
    // and keeps only a fixed code and the share of exactly empty samples.
    const listen = async processing => {
      let stream, ctx;
      try {
        let ask = { audio: { echoCancellation: processing, noiseSuppression: processing, autoGainControl: processing } };
        ask = window.__wakCallOwnConstraintsV1?.(ask) ?? ask;
        stream = await bounded(md.getUserMedia(ask), 15000);
        if (typeof stream === "string") return { code: "timeout", zero: -1 };
        if (state.cancelled) return { code: "cancelled", zero: -1 };
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        await bounded(ctx.resume(), 1000);
        if (ctx.state !== "running") return { code: "audio-context-suspended", zero: -1 };
        const analyser = ctx.createAnalyser(), data = new Float32Array(analyser.fftSize = 2048);
        ctx.createMediaStreamSource(stream).connect(analyser);
        await new Promise(r => setTimeout(r, 500));
        let loud = 0, zero = 0, count = 0;
        for (const until = Date.now() + 3000; Date.now() < until && !state.cancelled; count++) {
          analyser.getFloatTimeDomainData(data);
          let sum = 0;
          for (const v of data) sum += v * v;
          if (Math.sqrt(sum / data.length) > 0.003) loud++;
          if (sum === 0) zero++;
          data.fill(0);
          await new Promise(r => setTimeout(r, 60));
        }
        return { code: loud >= 2 ? "signal-present" : zero >= count * .9 ? "signal-zero" : "signal-silent", zero: Math.round(100 * zero / Math.max(count, 1)) };
      } catch (e) { return { code: errorKind(e), zero: -1 }; }
      finally {
        try { stream?.getTracks?.().forEach(track => track.stop()); } catch (_) {}
        try { ctx?.close()?.catch?.(() => {}); } catch (_) {}
      }
    };
    if (!secure || !cap.getUserMedia || !cap.audioContext) report.compare = { raw: { code: "unsupported", zero: -1 }, processed: { code: "unsupported", zero: -1 } };
    else {
      const raw = await listen(false);
      report.compare = { raw, processed: state.cancelled ? { code: "cancelled", zero: -1 } : await listen(true) };
    }
  } else if (mode === "audio" || mode === "video") {
    if (!secure || !cap.getUserMedia) report.capture = "unsupported";
    else {
      try {
        // Explicit user action only; no recording, preview, peer connection or upload.
        // Also stops late tracks if permission is granted after timeout/cancellation.
        const result = await bounded(md.getUserMedia({ audio: mode === "audio", video: mode === "video" })
          .then(stream => {
            const tracks = stream.getTracks();
            let okay = false;
            try { okay = tracks.some(track => track.kind === mode && track.readyState === "live"); }
            finally { tracks.forEach(track => { try { track.stop(); } catch (_) {} }); }
            return state.cancelled ? "cancelled" : okay ? "ok" : "no-track";
          }), 20000);
        report.capture = result;
      } catch (e) { report.capture = errorKind(e); }
    }
  }
  return report;
})
