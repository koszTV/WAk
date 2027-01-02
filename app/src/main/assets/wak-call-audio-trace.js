/* Opt-in WebView call compatibility. Actual capture is still controlled by Android.
 * Adapt only the desktop-facing microphone permission status after a real capture.
 * No recording, automatic capture or forced unmute. The separate opt-in system
 * microphone variant uses default Android routing and echo cancellation. */
(() => {
  "use strict";
  if (location.origin !== "https://web.whatsapp.com" || window.top !== window ||
      typeof window.__wakCallAudioTraceV1 === "function") return;
  // Native code enables this only in the explicitly selected experimental mode,
  // with Android RECORD_AUDIO already granted. Other origins/permissions unchanged.
  const adaptPermission = false;
  const systemMic = false;
  // Default variant: phones differ in which settings give real sound. Some deliver only
  // zeros with processing (Chromium issue 502356103), others only without it. Open the
  // microphone, check for real samples and hand the page the first one that works.
  const autoMic = false;
  const rawMic = false;
  const own3A = new WeakSet(); // constraints of WAk's own explicit comparison test
  // Same local measurement as the manual one, started by itself during a call.
  const autoCheck = false;
  const events = [];
  const liveTracks = new Set();
  const captureTracks = new Set();
  const statuses = new Map();
  let verifiedAt = 0;
  let captureVerified = false;
  function verified() {
    if (!adaptPermission || !captureVerified) return false;
    // A real live track stays valid when the user switches apps during a call.
    for (const track of liveTracks) {
      if (track.readyState !== "live") liveTracks.delete(track);
      else if (!track.muted) return true;
    }
    if (window.document?.visibilityState === "hidden") return false;
    // A site may stop its successful probe immediately before checking permission.
    // Scope that evidence to a brief interval within this document.
    return Date.now() - verifiedAt <= 15000;
  }
  function announce() {
    // Desktop sites sometimes retain the first PermissionStatus and subscribe
    // to change. Notify that same instance when verified capture changes it.
    for (const [value, previous] of statuses) {
      try {
        const next = value.state;
        if (next === previous) continue;
        statuses.set(value, next);
        value.dispatchEvent?.(new Event("change"));
      } catch (_) {}
    }
  }
  function forget() {
    captureVerified = false; verifiedAt = 0; liveTracks.clear();
    // Schedule after capture outcome processing, to avoid recursive getters.
    if (adaptPermission) Promise.resolve().then(announce);
  }
  window.document?.addEventListener("visibilitychange", () => {
    if (window.document.visibilityState === "hidden" && !verified()) forget();
  });
  const observed = new WeakSet();
  const errors = new Set(["NotAllowedError", "NotFoundError", "NotReadableError",
    "OverconstrainedError", "SecurityError", "AbortError", "InvalidStateError",
    "NotSupportedError", "TypeError", "OperationError"]);
  const add = code => {
    if (events[events.length - 1] === code) return;
    if (events.length >= 48) events.shift();
    events.push(code);
  };
  const errorKind = e => errors.has(e?.name) ? e.name : "other-error";
  const status = (prefix, track) => {
    try {
      if (track.kind !== "audio") return;
      add(prefix + ":" + (track.readyState === "ended" ? "ended" :
        !track.enabled ? "disabled" : track.muted ? "muted" : "enabled"));
    } catch (_) {}
  };
  const watch = track => {
    if (track.kind !== "audio" || observed.has(track)) return;
    observed.add(track);
    for (const t of captureTracks) if (t.readyState !== "live") captureTracks.delete(t);
    if (captureTracks.size < 32) captureTracks.add(track);
    if (adaptPermission) {
      for (const t of liveTracks) if (t.readyState !== "live") liveTracks.delete(t);
      if (liveTracks.size < 32) liveTracks.add(track);
    }
    status("track-start", track);
    planCheck();
    for (const event of ["mute", "unmute", "ended"]) {
      track.addEventListener(event, () => {
        if (event === "ended") { liveTracks.delete(track); captureTracks.delete(track); }
        if (event === "mute" && adaptPermission) forget();
        status("track-event", track);
      });
    }
  };
  const patch = (object, key, wrap) => {
    try {
      const original = object?.[key];
      if (typeof original !== "function") return false;
      Object.defineProperty(object, key, {
        configurable: true, writable: true, value: wrap(original)
      });
      return true;
    } catch (_) { return false; }
  };
  // A voice note always starts with a touch in the message bar, a call never does.
  let noteAt = -9999;
  window.addEventListener?.("pointerdown", event => {
    noteAt = event.target?.closest?.("#main footer") ? Date.now() : -9999;
  }, { capture: true, passive: true });
  // Android picks the microphone; everything else the page asked for is kept.
  function plainAudio(audio) {
    const constraints = typeof audio === "object" ? { ...audio } : {};
    for (const key of ["deviceId", "groupId", "advanced", "voiceIsolation"]) delete constraints[key];
    for (const key of Object.keys(constraints)) if (/^goog/.test(key)) delete constraints[key];
    return Object.assign(constraints, { echoCancellation: false, noiseSuppression: false, autoGainControl: false });
  }
  const PROCESSING = ["echoCancellation", "noiseSuppression", "autoGainControl"];
  const allSet = value => Object.fromEntries(PROCESSING.map(key => [key, value]));
  const picked = new WeakMap(); // track -> processing that was checked to give sound
  /** True as soon as one sample is not exactly zero. Unknown counts as working. */
  async function hasSamples(stream) {
    let ctx;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      ctx = new Audio();
      own.add(ctx);
      await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 600))]);
      if (ctx.state !== "running") return true;
      const analyser = ctx.createAnalyser(), buffer = new Float32Array(analyser.fftSize = 1024);
      ctx.createMediaStreamSource(stream).connect(analyser);
      for (const until = Date.now() + 1000; Date.now() < until;) {
        analyser.getFloatTimeDomainData(buffer);
        const real = buffer.some(sample => sample !== 0);
        buffer.fill(0);
        if (real) return true;
        await new Promise(r => setTimeout(r, 80));
      }
      return false;
    } catch (_) { return true; }
    finally { try { ctx?.close()?.catch?.(() => {}); } catch (_) {} }
  }
  async function openWorking(self, original, input) {
    const open = ask => Reflect.apply(original, self, [ask]);
    const tries = [["system", { ...input, audio: allSet(true) }], ["page", input], ["raw", { ...input, audio: allSet(false) }]];
    const keep = (stream, name) => {
      add("capture:auto-" + name);
      if (name !== "page") for (const track of stream.getAudioTracks()) picked.set(track, allSet(name === "system"));
      return stream;
    };
    // Reopening would make the camera blink, so a video call takes the first variant.
    if (input.video) return keep(await open(tries[0][1]), "system");
    let failure = null;
    for (const [name, ask] of tries) {
      let stream;
      try { stream = await open(ask); } catch (e) {
        failure ||= e;
        if (e?.name === "NotAllowedError" || e?.name === "SecurityError") throw e;
        continue;
      }
      if (await hasSamples(stream)) return keep(stream, name);
      add("capture:auto-zero");
      stream.getTracks().forEach(track => track.stop());
    }
    if (failure) throw failure;
    return keep(await open(tries[0][1]), "system"); // nothing better, the page still gets a microphone
  }
  // The page could change the processing of a running call to one that gives no sound.
  if (rawMic || autoMic) patch(window.MediaStreamTrack?.prototype, "applyConstraints", original => function (...args) {
    if (rawMic && observed.has(this) && args[0]) try { args[0] = plainAudio(args[0]); } catch (_) {}
    if (picked.has(this) && args[0]) try { args[0] = { ...plainAudio(args[0]), ...picked.get(this) }; } catch (_) {}
    return Reflect.apply(original, this, args);
  });
  // Return the original capture promise; never request capture ourselves.
  const media = patch(navigator.mediaDevices, "getUserMedia", original => function (...args) {
    // WAk's own comparison test is not a call and is not measured as one.
    if (args[0] && typeof args[0] === "object" && own3A.has(args[0])) return Reflect.apply(original, this, args);
    // Voice notes keep WhatsApp's own recording, untouched and unmeasured.
    if (args[0]?.audio && !args[0].video && Date.now() - noteAt < 3000) return Reflect.apply(original, this, args);
    let audio = false;
    try {
      audio = !!args[0]?.audio;
      if (audio) add(typeof args[0].audio === "object" && args[0].audio.deviceId ?
        "capture:device" : "capture:default");
    } catch (_) {}
    // Only the explicit experimental system-microphone variant. Desktop
    // device IDs can select virtual Android communication endpoints. Let
    // Android choose the current real microphone; request its voice EC preset.
    if (audio && systemMic) {
      try {
        const input = args[0];
        const constraints = typeof input.audio === "object" ? { ...input.audio } : {};
        delete constraints.deviceId;
        delete constraints.groupId;
        constraints.echoCancellation = true;
        args[0] = { ...input, audio: constraints };
        add("capture:system-mic");
      } catch (_) {}
    } else if (audio && rawMic) {
      try {
        const input = args[0];
        args[0] = { ...input, audio: plainAudio(input.audio) };
        add("capture:raw-mic");
      } catch (_) {}
    }
    let result;
    try { result = audio && autoMic ? openWorking(this, original, args[0]) : Reflect.apply(original, this, args); }
    catch (e) { if (audio) { forget(); add("capture-error:" + errorKind(e)); } throw e; }
    if (audio) try {
      result.then(stream => {
        try {
          const tracks = stream.getAudioTracks();
          add(tracks.length ? "capture:ok" : "capture:no-track");
          if (adaptPermission && tracks.some(track => track.readyState === "live" && !track.muted)) {
            captureVerified = true;
            verifiedAt = Date.now();
          } else if (adaptPermission) forget();
          for (const track of tracks) watch(track);
          if (adaptPermission) announce();
        } catch (_) {}
      }, e => { try { forget(); add("capture-error:" + errorKind(e)); } catch (_) {} });
    } catch (_) {}
    return result;
  });
  const permission = patch(navigator.permissions, "query", original => function (...args) {
    let mic = false;
    try { mic = args[0]?.name === "microphone"; } catch (_) {}
    const result = Reflect.apply(original, this, args);
    if (!mic) return result;
    const inspect = value => {
      try {
        const state = value.state;
        if (["granted", "prompt", "denied"].includes(state)) add("permission:" + state);
        if (state === "denied") forget();
        if (adaptPermission && state === "prompt" && !statuses.has(value)) {
          // Keep the genuine PermissionStatus/EventTarget. Only its 'prompt' state
          // is translated while a real, recent capture substantiates access.
          const descriptor = Object.getOwnPropertyDescriptor(value, "state") ||
            Object.getOwnPropertyDescriptor(Object.getPrototypeOf(value), "state");
          const read = typeof descriptor?.get === "function" ?
            () => Reflect.apply(descriptor.get, value, []) : () => state;
          Object.defineProperty(value, "state", { configurable: true, get() {
            const real = read();
            if (real === "denied") return real;
            if (real === "prompt" && verified()) return "granted";
            return real;
          } });
          if (statuses.size >= 32) statuses.delete(statuses.keys().next().value);
          statuses.set(value, value.state);
        }
        if (adaptPermission && state === "prompt" && value.state === "granted") {
          add("permission:verified-capture");
        }
      } catch (_) { if (adaptPermission) add("permission:adapter-unavailable"); }
      return value;
    };
    if (adaptPermission) return result.then(inspect, e => {
      forget(); add("permission:error"); throw e;
    });
    try { result.then(inspect, () => add("permission:error")); } catch (_) {}
    return result;
  });
  // This setter is forwarded unchanged, including errors and explicit user mute.
  let enabled = false;
  try {
    const proto = window.MediaStreamTrack?.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, "enabled");
    if (desc?.configurable && typeof desc.set === "function") {
      Object.defineProperty(proto, "enabled", { ...desc, set(value) {
        Reflect.apply(desc.set, this, [value]);
        if (observed.has(this)) status("track-set", this);
      } });
      enabled = true;
    }
  } catch (_) {}
  patch(window.MediaStreamTrack?.prototype, "stop", original => function (...args) {
    const result = Reflect.apply(original, this, args);
    if (observed.has(this)) {
      liveTracks.delete(this);
      captureTracks.delete(this);
      status("track-stop", this);
    }
    return result;
  });
  patch(window.MediaStreamTrack?.prototype, "clone", original => function (...args) {
    const clone = Reflect.apply(original, this, args);
    if (observed.has(this)) try { watch(clone); } catch (_) {}
    if (picked.has(this)) try { picked.set(clone, picked.get(this)); } catch (_) {}
    return clone;
  });
  // Where the captured audio goes next. Observes objects the page creates itself:
  // no new connection, no changed argument, no SDP/address/content is read out.
  const peers = new Set(), inputs = new Set();
  const own = new WeakSet();
  let worklets = 0, lastOutbound = null, lastZero = -1;
  const keep = (set, value) => {
    if (set.size >= 16) set.delete(set.values().next().value);
    set.add(value);
  };
  const observeNew = (name, after) => {
    try {
      const Original = window[name];
      if (typeof Original !== "function") return;
      Object.defineProperty(window, name, { configurable: true, writable: true,
        value: new Proxy(Original, { construct(target, args, newTarget) {
          const made = Reflect.construct(target, args, newTarget);
          try { after(made, args); } catch (_) {}
          return made;
        } })
      });
    } catch (_) {}
  };
  const addInput = (context, stream) => {
    if (own.has(context)) return;
    const tracks = stream.getAudioTracks().filter(track => observed.has(track));
    if (tracks.length) keep(inputs, { context, track: tracks[0] });
  };
  observeNew("RTCPeerConnection", pc => keep(peers, pc));
  observeNew("AudioWorkletNode", () => { worklets++; });
  observeNew("MediaStreamAudioSourceNode", (_, args) => addInput(args[0], args[1].mediaStream));
  observeNew("MediaStreamTrackProcessor", (_, args) => {
    const track = args[0]?.track || args[0];
    if (observed.has(track)) keep(inputs, { context: null, track });
  });
  patch(window.AudioContext?.prototype, "createMediaStreamSource", original => function (...args) {
    const node = Reflect.apply(original, this, args);
    try { addInput(this, args[0]); } catch (_) {}
    return node;
  });
  const trackState = track => track.readyState !== "live" ? "track-ended" :
    !track.enabled ? "track-disabled" : track.muted ? "track-muted" : "";
  const inputState = ({ context, track }) => trackState(track) ||
    (!context || context.state === "running" ? "running" :
      context.state === "closed" ? "context-closed" : "suspended");
  async function snapshot() {
    const now = { peers: 0, connected: 0, senders: [], rtp: -1, channel: -1, transport: -1, energy: -1 };
    const sum = (key, value) => {
      if (Number.isFinite(value)) now[key] = Math.max(now[key], 0) + value;
    };
    const jobs = [];
    for (const pc of peers) {
      try {
        if (pc.connectionState === "closed" || pc.signalingState === "closed") { peers.delete(pc); continue; }
        now.peers++;
        if (pc.connectionState === "connected") now.connected++;
        for (const { track } of pc.getSenders()) {
          if (track?.kind === "audio" && now.senders.length < 6)
            now.senders.push((observed.has(track) ? "captured:" : "processed:") + (trackState(track) || "running"));
        }
        jobs.push(pc.getStats().then(stats => stats.forEach(s => {
          const audio = (s.kind || s.mediaType) === "audio";
          if (s.type === "outbound-rtp" && audio) sum("rtp", s.bytesSent);
          else if (s.type === "media-source" && audio) sum("energy", s.totalAudioEnergy);
          else if (s.type === "data-channel") sum("channel", s.bytesSent);
          else if (s.type === "transport") sum("transport", s.bytesSent);
        })).catch(() => {}));
      } catch (_) {}
    }
    if (jobs.length) await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 700))]);
    return now;
  }
  async function measureCall(state) {
    lastOutbound = null;
    const began = Date.now();
    const before = await snapshot();
    const result = await measure(state);
    const rest = 1500 - (Date.now() - began);
    if (before.peers && rest > 0 && !state?.cancelled) await new Promise(r => setTimeout(r, rest));
    const after = await snapshot();
    const seconds = Math.max((Date.now() - began) / 1000, .5);
    // -1: this kind of transmission does not exist; 0: exists, but nothing moved.
    const rate = key => after[key] < 0 ? -1 :
      Math.round(Math.max(after[key] - Math.max(before[key], 0), 0) / seconds);
    lastOutbound = { peers: after.peers, connected: after.connected, senders: after.senders,
      inputs: Array.from(inputs, inputState).slice(-6), worklets,
      rtpRate: rate("rtp"), channelRate: rate("channel"), transportRate: rate("transport"),
      senderSound: after.energy < 0 ? "none" :
        after.energy - Math.max(before.energy, 0) > 1e-5 ? "sound" : "silence" };
    return result;
  }
  // Up to three short checks per call, so the result survives hanging up.
  const CHECKS = [5000, 12000, 30000];
  let lastCall = null, checkTimer = 0, checkStep = 0;
  function planCheck() {
    if (!autoCheck || checkTimer) return;
    if (checkStep >= CHECKS.length) return;
    checkTimer = setTimeout(async () => {
      const live = active();
      // A short capture used only to test access is not a call.
      const inCall = live.length > 0 && (inputs.size > 0 || peers.size > 0);
      if (!live.length) { checkTimer = 0; checkStep = 0; return; }
      if (waiting()) { checkTimer = 0; planCheck(); return; } // still ringing, nothing to measure
      if (inCall && live.some(track => track.enabled && !track.muted)) {
        const manual = lastOutbound;
        const signal = await measureCall(null);
        if (checkStep === 0) lastCall = null;
        // One silent check may just be a pause in talking.
        const best = lastCall?.signal === "signal-present" ? "signal-present" : signal;
        if (!lastCall || signal === "signal-present" || lastCall.signal !== "signal-present")
          lastCall = { signal: best, checks: (lastCall?.checks || 0) + 1, outbound: lastOutbound, zero: lastZero };
        else lastCall.checks++;
        lastOutbound = manual;
      }
      checkStep++;
      checkTimer = 0;
      if (checkStep >= CHECKS.length) checkTimer = setTimeout(function wait() {
        if (active().length) { checkTimer = setTimeout(wait, 5000); return; }
        checkTimer = 0; checkStep = 0;
      }, 5000);
      else planCheck();
    }, CHECKS[checkStep]);
  }
  /** While the other phone rings WhatsApp keeps its microphone reader suspended. */
  function waiting() {
    const live = active(), readers = Array.from(inputs).filter(input => live.includes(input.track)).map(inputState);
    return readers.length > 0 && readers.includes("suspended") && !readers.includes("running");
  }
  function inCall() {
    const live = active();
    return live.length > 0 && (Array.from(inputs).some(input => live.includes(input.track)) ||
      Array.from(peers).some(pc => pc.connectionState !== "closed" && pc.signalingState !== "closed"));
  }
  const active = () => {
    for (const track of captureTracks) if (track.readyState !== "live") captureTracks.delete(track);
    return Array.from(captureTracks);
  };
  // Explicit local live-signal test. Reuses the existing call track, never
  // starts a capture or attaches anything to the speakers. Only a fixed code
  // is returned; the temporary sample buffer is not retained or transmitted.
  async function measure(state) {
    let ctx, source, analyser, buffer;
    try {
      if (state?.cancelled) return "cancelled";
      const usable = active().filter(t => t.enabled && !t.muted);
      // Prefer the track the call really reads over an unrelated live capture.
      const used = Array.from(inputs, input => input.track);
      const track = usable.findLast(t => used.includes(t)) || usable[0];
      if (!track) return "no-live-track";
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio || !window.MediaStream) return "unsupported";
      ctx = new Audio();
      own.add(ctx);
      await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 1000))]);
      if (ctx.state !== "running") return "audio-context-suspended";
      source = ctx.createMediaStreamSource(new window.MediaStream([track]));
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      buffer = new Float32Array(analyser.fftSize);
      source.connect(analyser);
      let loud = 0, sampled = 0, zero = 0;
      const until = Date.now() + 2600;
      while (Date.now() < until && !state?.cancelled && track.readyState === "live" && track.enabled && !track.muted) {
        analyser.getFloatTimeDomainData(buffer);
        let sum = 0;
        for (const sample of buffer) sum += sample * sample;
        if (Math.sqrt(sum / buffer.length) > 0.003) loud++;
        if (sum === 0) zero++; // a real microphone is never exactly silent
        sampled++;
        buffer.fill(0);
        await new Promise(r => setTimeout(r, 80));
      }
      if (state?.cancelled) return "cancelled";
      if (sampled < 3) return "no-live-track";
      lastZero = Math.round(100 * zero / sampled);
      return loud >= 2 ? "signal-present" : zero >= sampled * .9 ? "signal-zero" : "signal-silent";
    } catch (_) { return "signal-unavailable"; }
    finally {
      try { buffer?.fill(0); source?.disconnect(); analyser?.disconnect(); } catch (_) {}
      try { ctx?.close()?.catch?.(() => {}); } catch (_) {}
    }
  }
  try {
    // Lets only the explicit comparison test open the processed variant too.
    Object.defineProperty(window, "__wakCallOwnConstraintsV1", { configurable: false, value: value => { own3A.add(value); return value; } });
    Object.defineProperty(window, "__wakCallMeasureAudioV1", { configurable: false, value: measureCall });
    Object.defineProperty(window, "__wakCallAudioTraceV1", {
      configurable: false, value: () => ({
        media, permission, enabled, adapter: adaptPermission, systemMic, liveAudio: active().length, events: events.slice(),
        outbound: lastOutbound, call: lastCall, inCall: inCall(), waiting: waiting(), checked: checkStep > 0
      })
    });
  } catch (_) {}
})();
