/* Local, opt-in call diagnostics. Observes API outcomes and track flags only.
 * Never changes a permission, capture constraint, mute state, or media sample. */
(() => {
  "use strict";
  if (location.origin !== "https://web.whatsapp.com" || window.top !== window ||
      typeof window.__wakCallAudioTraceV1 === "function") return;
  const events = [];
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
    status("track-start", track);
    for (const event of ["mute", "unmute", "ended"]) {
      track.addEventListener(event, () => status("track-event", track));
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
  // Return the original promises and results; diagnostics never requests access.
  const media = patch(navigator.mediaDevices, "getUserMedia", original => function (...args) {
    let audio = false;
    try {
      audio = !!args[0]?.audio;
      if (audio) add(typeof args[0].audio === "object" && args[0].audio.deviceId ?
        "capture:device" : "capture:default");
    } catch (_) {}
    let result;
    try { result = Reflect.apply(original, this, args); }
    catch (e) { if (audio) add("capture-error:" + errorKind(e)); throw e; }
    if (audio) try {
      result.then(stream => {
        try {
          const tracks = stream.getAudioTracks();
          add(tracks.length ? "capture:ok" : "capture:no-track");
          for (const track of tracks) watch(track);
        } catch (_) {}
      }, e => { try { add("capture-error:" + errorKind(e)); } catch (_) {} });
    } catch (_) {}
    return result;
  });
  const permission = patch(navigator.permissions, "query", original => function (...args) {
    let mic = false;
    try { mic = args[0]?.name === "microphone"; } catch (_) {}
    const result = Reflect.apply(original, this, args);
    if (mic) try {
      result.then(value => {
        try {
          const state = value.state;
          if (["granted", "prompt", "denied"].includes(state)) add("permission:" + state);
        } catch (_) {}
      }, () => add("permission:error"));
    } catch (_) {}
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
  try {
    Object.defineProperty(window, "__wakCallAudioTraceV1", {
      configurable: false, value: () => ({
        media, permission, enabled, events: events.slice()
      })
    });
  } catch (_) {}
})();
