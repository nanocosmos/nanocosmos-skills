/* ===== Shared part: going live from the browser (or OBS), and the OBS playout monitor. =====
   Lives in core/parts/; build_site.py puts it into every studio. Settings from the template: PAGE.key
   (storage names), PAGE.screenShare, PAGE.desktopHD (computers send 1280x720 at 1.8 Mbit/s, else 854x480). */
/* ----- Go live: from this browser (nanoStream Webcaster) or with OBS ----- */
const WEBCASTER_JS = "https://nanocosmos.github.io/webcaster/dist/nanostream.webcaster.js";
const go = { mode: "browser", client: null, live: false, busy: false, run: 0, sdk: null };
try { go.mode = localStorage.getItem(PAGE.key + "go-mode") || "browser"; } catch (e) {}
/* Phones and tablets (touch only): no OBS there, so only "From this browser". */
const ua = navigator.userAgent || "";
const touchOnly = /iPhone|iPod|Android/i.test(ua)
  || (/iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1)          // iPads, also in "desktop" mode
  || (matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches);
if (touchOnly) { document.body.classList.add("touch-only"); go.mode = "browser"; }
function setMode(m) {
  if (touchOnly) m = "browser";
  if (go.live && m !== go.mode) return;          // not while live
  go.mode = m;
  try { localStorage.setItem(PAGE.key + "go-mode", m); } catch (e) {}
  document.querySelectorAll(".modes button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  $("browserBox").hidden = m !== "browser";
  $("obsBox").hidden = m !== "obs";
  if (m === "obs") { camOff(); if (st.live) startPlayer(); } else stopPlayer();
}
document.querySelectorAll(".modes button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
function camMsg(t, err) { $("camMsg").textContent = t || ""; $("camMsg").classList.toggle("err", !!err); }
function audioSession() { try { if (navigator.audioSession) navigator.audioSession.type = "play-and-record"; } catch (e) {} }
function loadSdk() {
  if (window.WebcasterApiV6) return Promise.resolve();
  if (!go.sdk) go.sdk = new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = WEBCASTER_JS; sc.onload = ok; sc.onerror = () => { go.sdk = null; no(new Error("sdk")); }; document.head.appendChild(sc); });
  return go.sdk;
}
function camError(e) {
  const n = (e && (e.name || "")) + " " + (e && (e.message || "")) + " " + (e && e.code || "");
  if (/NotAllowed|Permission|denied/i.test(n)) return S.camBlocked;
  if (/NotFound|Overconstrained|no device/i.test(n)) return S.camNone;
  if (/NotReadable|Abort|in use|busy/i.test(n)) return S.camBusy;
  if (/409|already/i.test(n)) return S.camAlready;
  return tr("camOther", { error: (e && e.message) || S.unknownError });
}
/* Camera first: the studio opens camera and microphone itself and draws every frame UPRIGHT into a canvas,
   which is what is sent: 854x480 when the phone is sideways (or on a laptop), 480x854 when it is upright. */
const cam = { raw: null, out: null, vid: null, canvas: null, ctx: null, timer: null, tick: false, src: "camera", screen: null, screenVid: null, reader: null, frame: null };
function camStopTracks() {
  if (cam.timer) { cancelAnimationFrame(cam.timer); clearTimeout(cam.timer); cam.timer = null; }
  if (typeof tickStop === "function") tickStop();
  [cam.raw, cam.out].forEach((m) => { if (m) try { m.getTracks().forEach((t) => t.stop()); } catch (e) {} });
  cam.raw = cam.out = null;
}
/* Which way the phone is held: 0 upright, 90 turned left, -90 turned right, 180 upside down. */
function screenAngle() {
  if (typeof window.orientation === "number") return window.orientation;            // iPhone Safari
  const a = screen.orientation && screen.orientation.angle;                           // Android, others
  return typeof a === "number" ? (a > 180 ? a - 360 : a) : 0;
}
function screenLandscape() { return innerWidth > innerHeight; }
/* Rotation lock: with the phone's rotation lock on, the page stays upright even when the phone is held
   sideways. The motion sensor tells how the phone is really held; then the whole studio is turned with CSS
   (html.turned, which reuses the sideways layout) and the picture is turned to match. */
const tilt = { angle: 0, on: false };       // same values as screenAngle(): 0 upright, 90 top to the left, -90 top to the right
function onMotion(e) {
  const g = e.accelerationIncludingGravity; if (!g || g.x == null || g.y == null) return;
  const ios = /iPhone|iPad|iPod|Macintosh/.test(ua);
  const x = ios ? g.x : -g.x, y = ios ? g.y : -g.y;          // iPhone upright: y is about -9.8; Android has the opposite sign
  let a = tilt.angle;
  if (Math.abs(x) > 6 && Math.abs(x) > Math.abs(y) + 2) a = x < 0 ? 90 : -90;
  else if (Math.abs(y) > 6 && Math.abs(y) > Math.abs(x) + 2) a = 0;
  if (a !== tilt.angle) { tilt.angle = a; applyTurn(); }
}
function watchTilt() {                       // from a tap: iPhones ask once for "Motion & Orientation"
  if (!touchOnly || tilt.on || !window.DeviceMotionEvent) return;
  const start = () => { tilt.on = true; addEventListener("devicemotion", onMotion); };
  if (typeof DeviceMotionEvent.requestPermission === "function") {
    DeviceMotionEvent.requestPermission().then((r) => { if (r === "granted") start(); }).catch(() => {});
  } else start();
}
function turnedByUs() { return touchOnly && !screenLandscape() && tilt.angle !== 0; }
function applyTurn() {
  const on = turnedByUs(), h = document.documentElement;
  h.classList.toggle("turned", on);
  h.classList.toggle("turn-l", on && tilt.angle === 90);
  h.classList.toggle("turn-r", on && tilt.angle === -90);
  orientHint();
}
addEventListener("resize", applyTurn);
/* Copy the sideways-phone layout for html.turned (the media query can't match while the page is upright),
   with vw and vh swapped, since the screen's width is now its height. */
(function cloneSidewaysLayout() {
  let css = "";
  const swap = (t) => t.replace(/(\d)d?v([wh])\b/g, (m, n, a) => n + (a === "w" ? "dvh" : "vw"));
  for (const sh of document.styleSheets) {
    let rules; try { rules = sh.cssRules; } catch (e) { continue; }
    for (const r of rules) {
      if (!(r instanceof CSSMediaRule) || !/orientation:\s*landscape/.test(r.conditionText || r.media.mediaText)) continue;
      for (const inner of r.cssRules) {
        if (!inner.selectorText) continue;
        const sel = inner.selectorText.split(",").map((x) => "html.turned " + x.trim()).join(",");
        css += sel + "{" + swap(inner.style.cssText) + "}\n";
      }
    }
  }
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
})();
if (touchOnly && window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission !== "function") watchTilt();
/* The picture follows how the phone is held: sideways (or a laptop) sends widescreen 854x480, upright
   sends a tall 480x854. Each fills the frame edge to edge, so nobody sees black bars; the class page
   reshapes its player to match. */
function wantLandscape() { return !touchOnly || screenLandscape() || turnedByUs(); }
function sizeCanvas() {
  const c = cam.canvas; if (!c) return;
  const hd = PAGE.desktopHD && !touchOnly, land = wantLandscape(), W = land ? (hd ? 1280 : 854) : 480, H = land ? (hd ? 720 : 480) : 854;
  if (c.width !== W || c.height !== H) {
    c.width = W; c.height = H;
    const box = $("camPreview").closest(".video"); if (box) box.style.aspectRatio = W + " / " + H;
  }
}
function roundRect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function drawFrame() {
  const v = cam.vid, c = cam.canvas, x = cam.ctx;
  sizeCanvas();
  const sf = screenFrame();
  if (cam.src !== "camera" && sf) {
    /* Screen share: the screen fills the picture (no stretching); "Screen + camera" adds the camera
       as a small rounded window in the bottom right corner. */
    const W = c.width, H = c.height, sw = sf.w, sh = sf.h;
    x.fillStyle = "#0b0e14"; x.fillRect(0, 0, W, H);
    const s = Math.min(W / sw, H / sh), dw = sw * s, dh = sh * s;
    x.drawImage(sf.img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    if (cam.src === "both" && v && v.videoWidth) {
      const cw = Math.round(W * 0.24), ch = Math.round(cw * 9 / 16), m = Math.round(W * 0.018), cx = W - cw - m, cy = H - ch - m;
      const k = Math.max(cw / v.videoWidth, ch / v.videoHeight), cropW = cw / k, cropH = ch / k;
      x.save(); roundRect(x, cx, cy, cw, ch, 12); x.clip();
      x.drawImage(v, (v.videoWidth - cropW) / 2, (v.videoHeight - cropH) / 2, cropW, cropH, cx, cy, cw, ch);
      x.restore();
      x.lineWidth = 3; x.strokeStyle = "rgba(255,255,255,.9)"; roundRect(x, cx, cy, cw, ch, 12); x.stroke();
    }
  } else if (v && v.videoWidth) {
    let vw = v.videoWidth, vh = v.videoHeight, rot = 0;
    /* iPhones keep sending upright camera frames after the phone is turned (and always with rotation
       lock on): turn them ourselves, so the picture is always the right way up. */
    const land = wantLandscape(), ang = turnedByUs() ? tilt.angle : screenAngle();
    if (touchOnly && (vw >= vh) !== land) rot = -ang;
    const quarter = Math.abs(rot) === 90;
    const cw = quarter ? vh : vw, ch = quarter ? vw : vh;          // the picture's size after turning
    const W = c.width, H = c.height;
    const sameShape = (cw >= ch) === (W >= H);
    const s = sameShape ? Math.max(W / cw, H / ch) : Math.min(W / cw, H / ch);   // fill (normal case), or fit
    x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
    x.save(); x.translate(W / 2, H / 2); x.rotate(rot * Math.PI / 180);
    x.drawImage(v, -vw * s / 2, -vh * s / 2, vw * s, vh * s);
    x.restore();
  }
  if (!cam.tick) cam.timer = document.hidden ? setTimeout(drawFrame, 66) : requestAnimationFrame(drawFrame);
}
/* A clock in a Web Worker keeps drawing ~30 times a second while this tab is in the background (you are
   presenting slides in another window): timers in hidden tabs are slowed down, a worker's are not. */
const ticker = (() => { try { return new Worker(URL.createObjectURL(new Blob(["let t=null;onmessage=(e)=>{clearInterval(t);if(e.data>0)t=setInterval(()=>postMessage(0),e.data)}"], { type: "text/javascript" }))); } catch (e) { return null; } })();
if (ticker) ticker.onmessage = () => { if (cam.tick) drawFrame(); };
function tickStart() { if (!ticker) return; cam.tick = true; if (cam.timer) { cancelAnimationFrame(cam.timer); clearTimeout(cam.timer); cam.timer = null; } ticker.postMessage(33); }
function tickStop() { if (ticker) ticker.postMessage(0); cam.tick = false; }
/* ----- Screen share ----- */
const canShare = !!PAGE.screenShare && !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
/* The latest screen picture: read straight from the shared screen where the browser allows it (Chrome, Edge),
   so it keeps coming while this tab is hidden; otherwise from a hidden video element. */
function screenFrame() {
  if (cam.frame) return { img: cam.frame, w: cam.frame.displayWidth, h: cam.frame.displayHeight };
  const sv = cam.screenVid;
  return sv && sv.videoWidth ? { img: sv, w: sv.videoWidth, h: sv.videoHeight } : null;
}
async function startScreen() {
  const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 30 } }, audio: false });
  cam.screen = s;
  const track = s.getVideoTracks()[0];
  track.addEventListener("ended", () => { stopScreen(); camMsg(S.screenEnded); });
  if (window.MediaStreamTrackProcessor) {
    const reader = new MediaStreamTrackProcessor({ track }).readable.getReader();
    cam.reader = reader;
    (async () => { try { for (;;) { const { value, done } = await reader.read(); if (done) break; if (cam.frame) cam.frame.close(); cam.frame = value; } } catch (e) {} })();
  } else {
    if (!cam.screenVid) { cam.screenVid = document.createElement("video"); cam.screenVid.muted = true; cam.screenVid.playsInline = true; cam.screenVid.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0"; document.body.appendChild(cam.screenVid); }
    cam.screenVid.srcObject = s; await cam.screenVid.play().catch(() => {});
  }
}
function stopScreen() {
  if (cam.reader) { try { cam.reader.cancel(); } catch (e) {} cam.reader = null; }
  if (cam.frame) { try { cam.frame.close(); } catch (e) {} cam.frame = null; }
  if (cam.screen) { cam.screen.getTracks().forEach((t) => t.stop()); cam.screen = null; }
  if (cam.screenVid) cam.screenVid.srcObject = null;
  cam.src = "camera"; srcUi();
}
async function setSource(src) {
  if (src === cam.src || go.busy) return;
  if (src !== "camera" && !cam.screen) {
    try { await startScreen(); }
    catch (e) { camMsg(/NotAllowed|denied|Permission/i.test(String(e && (e.name + e.message))) ? S.screenBlocked : S.screenCancelled, true); return; }
  }
  if (src === "camera") { stopScreen(); camMsg(S.screenEnded); return; }
  cam.src = src; srcUi(); camMsg(src === "both" ? S.screenBothOn : S.screenOnlyOn);
}
function srcUi() {
  if (!$("srcRow")) return;   // templates without screen sharing may leave the row out
  document.querySelectorAll("#srcRow button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.src === cam.src)));
  $("srcRow").hidden = !cam.out || touchOnly || !canShare;
}
document.querySelectorAll("#srcRow button").forEach((b) => b.addEventListener("click", () => setSource(b.dataset.src)));
function orientHint() {
  /* phone held upright: the picture has bars at the sides, so suggest turning it */
  $("rotateTip").textContent = S.rotateTip;
  $("rotateTip").hidden = true;              // upright and sideways both give a full picture
}
addEventListener("orientationchange", () => setTimeout(orientHint, 300));
async function fillDevices() {
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    const put = (sel, kind, word) => {
      const list = all.filter((d) => d.kind === kind), cur = sel.value;
      sel.textContent = "";
      list.forEach((d, i) => { const o = document.createElement("option"); o.value = d.deviceId; o.textContent = d.label || word + " " + (i + 1); sel.appendChild(o); });
      const active = cam.raw && cam.raw.getTracks().find((t) => t.kind === (kind === "videoinput" ? "video" : "audio"));
      const id = active && active.getSettings && active.getSettings().deviceId;
      if (id && list.some((d) => d.deviceId === id)) sel.value = id; else if (cur && list.some((d) => d.deviceId === cur)) sel.value = cur;
    };
    put($("camSel"), "videoinput", S.camera); put($("micSel"), "audioinput", S.microphone);
    $("devRow").hidden = false;
  } catch (e) {}
}
async function camOn() {
  if (go.busy || go.live) return;
  if (!window.isSecureContext || !navigator.mediaDevices) { camMsg(S.camHttps, true); return; }
  go.busy = true; const run = ++go.run;
  $("btnCam").disabled = true; camMsg(S.camStarting);
  try {
    camStopTracks();
    audioSession();
    const video = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } };
    if ($("camSel").value) video.deviceId = { exact: $("camSel").value };
    const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
    if ($("micSel").value) audio.deviceId = { exact: $("micSel").value };
    const raw = await navigator.mediaDevices.getUserMedia({ video, audio });
    if (run !== go.run) { raw.getTracks().forEach((t) => t.stop()); return; }
    cam.raw = raw;
    if (!cam.vid) { cam.vid = document.createElement("video"); cam.vid.muted = true; cam.vid.playsInline = true; cam.vid.setAttribute("playsinline", ""); cam.vid.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0"; document.body.appendChild(cam.vid); }
    cam.vid.srcObject = raw; await cam.vid.play().catch(() => {});
    if (!cam.canvas) { cam.canvas = document.createElement("canvas"); cam.canvas.width = 2; cam.canvas.height = 2; cam.ctx = cam.canvas.getContext("2d"); }
    drawFrame();
    tickStart();
    cam.out = cam.canvas.captureStream(30);
    raw.getAudioTracks().forEach((t) => cam.out.addTrack(t));
    $("camPreview").srcObject = cam.out; $("camPreview").play().catch(() => {});
    $("camEmpty").style.display = "none";
    camLabel(); $("btnGo").hidden = false;
    camMsg(S.camCheck);
    orientHint();
    fillDevices();
  } catch (e) {
    camMsg(camError(e), true);
    camLabel();
  } finally { go.busy = false; $("btnCam").disabled = go.live; }
}
function camOff() {
  if (go.live) return;
  const c = go.client; go.client = null;
  if (c) { try { c.dispose(false); } catch (e) {} }
  stopScreen();
  camStopTracks();
  $("camPreview").srcObject = null;
  $("camEmpty").style.display = ""; $("btnGo").hidden = true; camLabel(); $("goState").textContent = "";
  orientHint();
}
function liveButtons(on) {
  $("btnGo").textContent = on ? S.stopLive : S.goLive;
  $("btnGo").classList.toggle("stop", on);
  $("btnStopTop").hidden = !on;
  document.body.classList.toggle("sending", on);
  $("camSel").disabled = $("micSel").disabled = $("btnCam").disabled = on;
  camLabel();
}
/* One camera button: "Turn on camera" / "Turn off camera"; while live it is locked and says "Camera on". */
function camLabel() {
  const b = $("btnCam"), isOn = !!cam.out;
  b.textContent = !isOn ? S.turnOnCamera : go.live ? S.camOn : S.turnOffCamera;
  b.classList.toggle("on", !isOn);
  b.setAttribute("aria-pressed", isOn ? "true" : "false");
  srcUi();
}
async function goLive() {
  if (!cam.out || go.busy) return;
  if (!streamName) { camMsg(S.unlockFirst || "", true); return; }
  go.busy = true; $("btnGo").disabled = $("btnStopTop").disabled = true;
  try {
    if (!go.live) {
      camMsg(S.goingLive);
      await loadSdk();
      const { Webcaster, HelperUtils } = window.WebcasterApiV6;
      if (go.client) { try { await go.client.dispose(false); } catch (e) {} }
      const c = new Webcaster({
        streamName,
        ingestUrl: ENV.ingestUrl,
        reconnect: true,
        inputCfg: { mediaStream: cam.out, broadcastCfg: { maxVideoBitrateBps: HelperUtils.kbps(PAGE.desktopHD && !touchOnly ? 1800 : 800), maxAudioBitrateBps: HelperUtils.kbps(64), maxEncodingFramerate: 30 } }
      });
      c.onConnectionStateChange = (state) => {
        if (state === "connected") { $("goState").textContent = S.stSending; camMsg(S.liveMsg); }
        else if (state === "connecting") $("goState").textContent = S.stConnecting;
        else if (state === "failed") { $("goState").textContent = S.stProblem; camMsg(S.connDropped, true); }
      };
      c.onReconnectionStateChange = (state) => { if (state === "reconnecting") camMsg(S.reconnecting); if (state === "failed") camMsg(S.reconnectFailed, true); };
      c.onError = (err) => camMsg(camError(err), true);
      go.client = c;
      audioSession();
      await c.setup();
      await c.startBroadcast();
      go.live = true; liveButtons(true);
    } else {
      camMsg(S.stopping);
      try { await go.client.stopBroadcast(); } finally {
        go.live = false; liveButtons(false); $("goState").textContent = "";
        try { await go.client.dispose(false); } catch (e) {} go.client = null;
      }
      camMsg(S.offAir);
    }
  } catch (e) { camMsg(e && e.message === "sdk" ? S.sdkFailed : camError(e), true); }
  finally { go.busy = false; $("btnGo").disabled = $("btnStopTop").disabled = false; }
}
$("btnCam").addEventListener("click", watchTilt);
$("btnCam").addEventListener("click", () => { if (go.live || go.busy) return; if (cam.out) { go.run++; camOff(); camMsg(""); } else camOn(); });
$("btnGo").addEventListener("click", goLive);
$("btnStopTop").addEventListener("click", () => { if (go.live) goLive(); });
$("camSel").addEventListener("change", () => { if (cam.out && !go.live) camOn(); });
$("micSel").addEventListener("change", () => { if (cam.out && !go.live) camOn(); });
addEventListener("beforeunload", (e) => { if (go.live) { e.preventDefault(); e.returnValue = ""; } });
addEventListener("pagehide", () => { if (go.client && go.live) { try { go.client.stopBroadcast(); } catch (e) {} } camStopTracks(); });
setMode(go.mode);

/* ----- Playout monitor (OBS mode: the live picture in the Go live card) ----- */
function pstate(t) { if (go.mode === "obs") $("goState").textContent = t === "idle" ? "" : (S["p_" + t] || t); }
function startPlayer() {
  if (typeof NanoPlayer === "undefined") { show("pStatus", "player library missing"); return; }
  if (st.player) return;
  $("playerEmpty").style.display = "none";
  pstate("connecting");
  const player = new NanoPlayer("playerDiv");
  st.player = player;
  player.setup({
    source: playerSource(streamName),
    playback: {
      autoplay: true, automute: true, muted: true, faststart: true, metadata: true,
      enableMediaOverQuic: true, enableQuicConnectionProbe: true,
      latencyControlMode: "fastadaptive",
      manageAudioSessionType: false            // the browser go-live needs the microphone (Safari)
    },
    style: { scaling: "letterbox", width: "100%", height: "100%", view: true, controls: false },
{{METRICS_HOST}}    events: {
      onReady: () => show("pStatus", "connecting"),
      onStreamInfo: () => show("pStatus", "buffering"),
      onPlay: () => { show("pStatus", "playing"); pstate("playing"); },
      onPause: () => { show("pStatus", "paused"); pstate("paused"); },
      onMute: () => { st.muted = true; },
      onUnmute: () => { st.muted = false; },
      onStreamInfoError: () => { show("pStatus", "not live yet"); retry(); },
      onError: (e) => { show("pStatus", (e.data && (e.data.message || e.data.code)) || "error"); retry(); },
      onStats: (e) => {
        const s = e.data && e.data.stats;
        if (!s) return;
        if (s.bitrate && typeof s.bitrate.current === "number") show("pBitrate", Math.round(s.bitrate.current / 1000) + " kbit/s");
        if (s.buffer && s.buffer.delay && typeof s.buffer.delay.current === "number") show("pBuffer", s.buffer.delay.current.toFixed(2) + " s");
      }
    }
  }).catch(() => retry());
}
function retry() {
  stopPlayer();
  if (st.live) setTimeout(() => { if (st.live) startPlayer(); }, 5000);
}
function stopPlayer() {
  if (st.player) { try { st.player.destroy(); } catch (e) {} st.player = null; }
  $("playerEmpty").style.display = "";
  pstate("idle");
  ["pStatus", "pBitrate", "pBuffer"].forEach((id) => show(id));
  st.muted = true;
}
