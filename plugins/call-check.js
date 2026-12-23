(() => {
  if (window.__wakCallCheckV2) return;
  window.__wakCallCheckV2 = true;
  window.__wakCallCheckV1 = true;

  let ran = false;

  async function runCheck() {
    if (ran) return;
    ran = true;

    let uaData = "brak";
    let uaHigh = "brak";
    try {
      const uad = navigator.userAgentData;
      if (uad) {
        const b = (uad.brands || []).map(x => `${x.brand}/${x.version}`).join(",");
        uaData = `plat=${uad.platform},mob=${uad.mobile},b=[${b}]`;
        if (typeof uad.getHighEntropyValues === "function") {
          const he = await uad.getHighEntropyValues(["platform", "platformVersion", "model", "mobile", "uaFullVersion"]);
          uaHigh = `plat=${he.platform}/${he.platformVersion},mob=${he.mobile},mod=${he.model || "-"},ver=${he.uaFullVersion || "-"}`;
        }
      }
    } catch (e) {
      uaData = "err:" + e.message;
    }

    let devices = "brak";
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        const list = await navigator.mediaDevices.enumerateDevices();
        const a = list.filter(d => d.kind === "audioinput").length;
        const v = list.filter(d => d.kind === "videoinput").length;
        const o = list.filter(d => d.kind === "audiooutput").length;
        devices = `mic=${a},cam=${v},spk=${o}`;
      }
    } catch (e) {
      devices = "err:" + e.message;
    }

    let codecs = "brak";
    try {
      if (window.RTCRtpSender && typeof RTCRtpSender.getCapabilities === "function") {
        const ac = (RTCRtpSender.getCapabilities("audio")?.codecs || []).map(c => c.mimeType.replace("audio/", ""));
        const vc = (RTCRtpSender.getCapabilities("video")?.codecs || []).map(c => c.mimeType.replace("video/", ""));
        codecs = `A[${Array.from(new Set(ac)).slice(0, 6).join(",")}] V[${Array.from(new Set(vc)).slice(0, 6).join(",")}]`;
      }
    } catch (e) {
      codecs = "err:" + e.message;
    }

    let sw = "brak";
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        const regs = await navigator.serviceWorker.getRegistrations();
        sw = `cnt=${regs.length},ctrl=${!!navigator.serviceWorker.controller}`;
      }
    } catch (_) {}

    const report = {
      v: "CC-v2",
      ua: navigator.userAgent,
      plat: navigator.platform,
      uaData,
      uaHigh,
      touch: `${navigator.maxTouchPoints}|ontouch=${"ontouchstart" in window}|coarse=${window.matchMedia ? window.matchMedia("(pointer: coarse)").matches : "?"}`,
      vp: `${window.innerWidth}x${window.innerHeight}|scr=${screen.width}x${screen.height}`,
      chrome: typeof window.chrome,
      secure: !!window.isSecureContext,
      coi: !!window.crossOriginIsolated,
      sab: typeof SharedArrayBuffer !== "undefined",
      wasm: typeof WebAssembly === "object",
      rtc: typeof RTCPeerConnection !== "undefined",
      gum: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      gdm: !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia),
      encStreams: !!(window.RTCRtpSender && RTCRtpSender.prototype && "createEncodedStreams" in RTCRtpSender.prototype),
      scriptTx: typeof window.RTCRtpScriptTransform !== "undefined",
      audioWorklet: !!(window.AudioContext && AudioContext.prototype && "audioWorklet" in AudioContext.prototype),
      setSinkId: !!(window.HTMLMediaElement && HTMLMediaElement.prototype && "setSinkId" in HTMLMediaElement.prototype),
      webCodecs: typeof window.VideoEncoder !== "undefined" && typeof window.VideoDecoder !== "undefined",
      trackProc: typeof window.MediaStreamTrackProcessor !== "undefined",
      notif: typeof Notification !== "undefined" ? Notification.permission : "brak",
      devices,
      codecs,
      sw
    };

    console.log("[WAk Call Check v2] RAPORT:", JSON.stringify(report));
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    setTimeout(runCheck, 1500);
    console.log("[WAk Call Check v2] Aktywny!");
  }

  start();
})();
