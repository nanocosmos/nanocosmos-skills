/* ===== Shared part: wait for the stream, play it, keep the box in the picture's shape, full screen. =====
   Needs from the template: st, $, L, ENV, streamName, playerSource(), setWait(), setBadge(), status(), idleText(),
   waitBadge(), ccUpdate(), closeVod(), loadRecordings(); PAGE.overlays (what comes along into full screen);
   HOOKS.onPlay (optional). */
/* ----- Wait for the stream to go live (keyless, light check every 5 s) ----- */
async function checkState() {
  if (document.hidden) return;
  try {
    const r = await fetch(ENV.api + "/stream/" + encodeURIComponent(streamName) + "?profile=player");
    if (r.status === 404) { setWait(true, L.notLiveTitle, idleText()); waitBadge(L.badgeNotLive); status(L.statusWaitingHost); return; }
    if (!r.ok) return;
    const j = await r.json();
    if (j.state === "live") { stopPolling(); startPlayer(); }
    else if (j.state === "ended") { setWait(true, L.endedTitle, L.endedText); waitBadge(L.badgeEnded); status(L.badgeEnded); if (!st.vodRefreshed) { st.vodRefreshed = true; setTimeout(loadRecordings, 120000); } }
    else { setWait(true, L.notLiveTitle, idleText()); waitBadge(L.badgeNotLive); status(L.statusWaitingHost); }
  } catch (e) { status(L.statusWaitingStream); }
}
function pollLive() { stopPolling(); checkState(); st.polling = setInterval(checkState, 5000); }
function stopPolling() { clearInterval(st.polling); st.polling = null; }
document.addEventListener("visibilitychange", () => { if (!document.hidden && st.polling) checkState(); });

/* ----- Player ----- */
function watchShape() {
  const el = document.querySelector("#playerDiv video, #playerDiv canvas"), vod = $("vodVideo");
  let w = 0, h = 0;
  if (vod && !vod.hidden && vod.videoWidth) { w = vod.videoWidth; h = vod.videoHeight; }
  else if (el && el.tagName === "VIDEO" && el.videoWidth) { w = el.videoWidth; h = el.videoHeight; }
  else if (el && el.tagName === "CANVAS" && el.width > 2) { w = el.width; h = el.height; }
  const ar = w && h ? (w / h).toFixed(4) : "1.7778";
  if (document.documentElement.style.getPropertyValue("--ar") !== ar) document.documentElement.style.setProperty("--ar", ar);
}
setInterval(watchShape, 1000);
function startPlayer() {
  if (st.player) return;
  status(L.connecting);
  const player = new NanoPlayer("playerDiv");
  st.player = player;
  player.setup({
    source: playerSource(streamName),
    playback: {
      autoplay: true, automute: true, muted: true, faststart: true, metadata: true,
      enableMediaOverQuic: true, enableQuicConnectionProbe: true,
      latencyControlMode: "balancedadaptive"
    },
    style: { scaling: "letterbox", width: "100%", height: "100%", view: true, controls: true, fullScreenControl: true, interactive: true },
{{METRICS_VIEWER}}    events: {
      onReady: () => status(L.connecting),
      onStreamInfo: () => status(L.loadingVideo),
      onPlay: () => {
        st.playing = true;
        document.body.classList.add("is-live");
        setWait(false);
        renderNext();
        setBadge(L.badgeLive, true);
        status(L.statusLive);
        if (st.vod) { $("btnBack").textContent = L.liveWatchNow; $("btnBack").className = "sound"; }
        ccUpdate();
        if (HOOKS.onPlay) HOOKS.onPlay();
      },
      onPause: (e) => {
        st.playing = false;
        const reason = e && e.data && e.data.reason;
        if (reason === "streamstopped" || reason === "connectionclose" || reason === "playbackerror") restartWaiting();
        else status(L.paused);
      },
      onMute: () => { st.muted = true; },
      onUnmute: () => { st.muted = false; },
      onFullscreenChange: () => setTimeout(overlaysToFullscreen, 50),
      onStreamInfoError: () => restartWaiting(),
      onError: () => { status(L.playbackProblem); restartWaiting(); }
    }
  }).catch(() => restartWaiting());
}
function restartWaiting() {
  if (st.player) { try { st.player.destroy(); } catch (e) {} st.player = null; }
  st.playing = false;
  document.body.classList.remove("is-live");
  if (st.vod) { $("btnBack").textContent = L.closeRecording; $("btnBack").className = "ghost"; }
  ccUpdate();
  setWait(true, L.oneMoment, L.reconnectText);
  setBadge(L.badgeReconnecting);
  setTimeout(pollLive, 3000);
}
/* The player's own full-screen button: bring the captions and the viewer question along. */
function overlaysToFullscreen() {
  const fs = document.fullscreenElement || document.webkitFullscreenElement;
  const inPlayer = fs && (fs === $("playerDiv") || $("playerDiv").contains(fs));
  const host = inPlayer ? fs : document.querySelector(".video");
  for (const id of PAGE.overlays) { const el = $(id); if (el.parentNode !== host) host.appendChild(el); el.classList.toggle("fs", !!inPlayer); }
}
document.addEventListener("fullscreenchange", overlaysToFullscreen);
document.addEventListener("webkitfullscreenchange", overlaysToFullscreen);
$("btnBack").addEventListener("click", closeVod);
