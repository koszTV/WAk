(() => {
  if (window.__wakCallCheckV1) return;
  window.__wakCallCheckV1 = true;

  let envLogged = false;
  let lastChatSig = "";

  async function logEnvironment() {
    if (envLogged) return;
    envLogged = true;

    let uaDataStr = "brak";
    try {
      const uad = navigator.userAgentData;
      if (uad) {
        const brands = (uad.brands || []).map(b => `${b.brand}/${b.version}`).join(", ");
        uaDataStr = `platform=${uad.platform}, mobile=${uad.mobile}, brands=[${brands}]`;
      }
    } catch (e) {
      uaDataStr = "err:" + e.message;
    }

    let devicesInfo = "brak mediaDevices";
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        const devs = await navigator.mediaDevices.enumerateDevices();
        const ai = devs.filter(d => d.kind === "audioinput").length;
        const vi = devs.filter(d => d.kind === "videoinput").length;
        const ao = devs.filter(d => d.kind === "audiooutput").length;
        const labeled = devs.filter(d => d.label && d.label.length > 0).length;
        devicesInfo = `mic=${ai}, cam=${vi}, spk=${ao}, z_nazwami=${labeled}`;
      }
    } catch (e) {
      devicesInfo = "err:" + e.message;
    }

    let permsInfo = "brak permissions API";
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const m = await navigator.permissions.query({ name: "microphone" }).then(r => r.state).catch(e => "err");
        const c = await navigator.permissions.query({ name: "camera" }).then(r => r.state).catch(e => "err");
        permsInfo = `mic=${m}, cam=${c}`;
      }
    } catch (e) {
      permsInfo = "err:" + e.message;
    }

    console.log("[WAk Call Check] SRODOWISKO:", {
      ua: navigator.userAgent,
      platform: navigator.platform,
      touchPoints: navigator.maxTouchPoints,
      uaData: uaDataStr,
      hasRTC: !!window.RTCPeerConnection,
      hasGetUserMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      devices: devicesInfo,
      perms: permsInfo,
      secure: window.isSecureContext
    });
  }

  function inspectHeaderButtons(reason) {
    const header = document.querySelector("#main header");
    if (!header) return;

    const btns = Array.from(header.querySelectorAll('button, [role="button"]'));
    const report = btns.map(b => {
      const cs = getComputedStyle(b);
      const icon = b.querySelector("[data-icon]")?.getAttribute("data-icon") || "";
      const aria = b.getAttribute("aria-label") || "";
      const title = b.getAttribute("title") || b.parentElement?.getAttribute("title") || "";
      const dis = b.disabled ? "disabled" : "";
      const adis = b.getAttribute("aria-disabled") || "";
      const tab = b.getAttribute("tabindex") || "";
      const txt = (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 25);
      return `${aria || title || icon || txt || "?"} [icon=${icon}, dis=${dis || adis || "nie"}, op=${cs.opacity}, pe=${cs.pointerEvents}, tab=${tab}, title="${title}"]`;
    });

    const sig = report.join(" | ");
    if (reason === "auto" && sig === lastChatSig) return;
    lastChatSig = sig;

    console.log(`[WAk Call Check] PRZYCISKI W CZACIE (${reason}):`, report);
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    setTimeout(logEnvironment, 1200);

    const obs = new MutationObserver(() => {
      if (document.querySelector("#main header")) {
        setTimeout(() => inspectHeaderButtons("auto"), 400);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("click", e => {
      const t = e.target;
      if (t && t.closest && t.closest("#main header")) {
        setTimeout(() => inspectHeaderButtons("klik"), 120);
      }
    }, true);

    console.log("[WAk Call Check v1] Aktywny!");
  }

  start();
})();
