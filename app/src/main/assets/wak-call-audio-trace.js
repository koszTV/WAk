/* Opt-in WebView call compatibility. Actual capture is still controlled by Android.
 * Adapt only the desktop-facing microphone permission status after a real capture.
 * No recording, automatic capture, change to constraints, or forced unmute. */
(() => {
  "use strict";
  if (location.origin !== "https://web.whatsapp.com" || window.top !== window ||
      typeof window.__wakCallAudioTraceV1 === "function") return;
  // Native code enables this only in the explicitly selected experimental mode,
  // with Android RECORD_AUDIO already granted. Other origins/permissions unchanged.
  const adaptPermission = false;
  const events = [];
  const liveTracks = new Set();
  const statuses = new Map();
  let verifiedAt = 0;
  let captureVerified = false;
  function verified() {
    if (!adaptPermission || !captureVerified || window.document?.visibilityState === "hidden") return false;
    for (const track of liveTracks) {
      if (track.readyState !== "live") liveTracks.delete(track);
      else if (!track.muted) return true;
    }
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
    if (window.document.visibilityState === "hidden") forget();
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
    if (adaptPermission) {
      for (const t of liveTracks) if (t.readyState !== "live") liveTracks.delete(t);
      if (liveTracks.size < 32) liveTracks.add(track);
    }
    status("track-start", track);
    for (const event of ["mute", "unmute", "ended"]) {
      track.addEventListener(event, () => {
        if (event === "ended") liveTracks.delete(track);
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
  // Return the original capture promise; never request capture ourselves.
  const media = patch(navigator.mediaDevices, "getUserMedia", original => function (...args) {
    let audio = false;
    try {
      audio = !!args[0]?.audio;
      if (audio) add(typeof args[0].audio === "object" && args[0].audio.deviceId ?
        "capture:device" : "capture:default");
    } catch (_) {}
    let result;
    try { result = Reflect.apply(original, this, args); }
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
      status("track-stop", this);
    }
    return result;
  });
  try {
    Object.defineProperty(window, "__wakCallAudioTraceV1", {
      configurable: false, value: () => ({
        media, permission, enabled, adapter: adaptPermission, events: events.slice()
      })
    });
  } catch (_) {}
})();
