/* ===== Shared part: recordings on the main stage, their chapters, the "past" strip. =====
   Needs: st, $, L, ENV, streamName, fmt(), plural(), ccUpdate(), apiGet(path) (the template's way to ask its
   server: with the room, or with the guest code). */
/* ----- A recording on the main stage ----- */
const PLAY = '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="17" fill="{{ACCENT}}"/><path d="M13.5 10.5l10 6.5-10 6.5z" fill="#fff"/></svg>';
function openVod(item, card) {
  const v = $("vodVideo");
  st.vod = item;
  if (v.dataset.url !== item.url) { v.src = item.url; v.dataset.url = item.url; }
  v.hidden = false;
  $("stage").classList.add("vodmode");
  $("wait").style.display = "none";
  if (st.player && !st.muted) try { st.player.mute(); } catch (e) {}
  document.querySelectorAll(".vcard").forEach((c) => { const on = c === card; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
  $("status").hidden = true;
  $("vodInfo").hidden = false;
  $("vodInfo").textContent = L.recordingPrefix + item.label;
  $("btnBack").hidden = false;
  $("btnBack").textContent = st.playing ? L.backToLive : L.closeRecording;
  $("btnBack").className = "ghost";
  ccUpdate();
  renderChapters(item);
  v.play().catch(() => {});
  const top = $("stage").getBoundingClientRect().top;
  if (top < 0 || top > innerHeight * 0.45) $("stage").scrollIntoView({ behavior: "smooth", block: "start" });
}
function closeVod() {
  const v = $("vodVideo");
  try { v.pause(); } catch (e) {}
  v.hidden = true;
  st.vod = null;
  $("stage").classList.remove("vodmode");
  document.querySelectorAll(".vcard").forEach((c) => { c.classList.remove("on"); c.setAttribute("aria-pressed", "false"); });
  $("vodChap").hidden = true;
  $("status").hidden = false;
  $("vodInfo").hidden = true;
  $("btnBack").hidden = true;
  $("wait").style.display = st.waitShown ? "" : "none";
  ccUpdate();
}
function renderChapters(item) {
  const list = $("vodChapList");
  list.textContent = "";
  $("vodChap").hidden = !item.chapters.length;
  item.chapters.forEach((c) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button"; b.dataset.t = c.t;
    const tt = document.createElement("b"); tt.textContent = fmtDur(c.t) || "0:00";
    const nm = document.createElement("span"); nm.textContent = c.title;
    b.append(tt, nm);
    b.addEventListener("click", () => { const v = $("vodVideo"); try { v.currentTime = c.t; v.play().catch(() => {}); } catch (e) {} });
    li.appendChild(b); list.appendChild(li);
  });
}
$("vodVideo").addEventListener("timeupdate", () => {
  const now = $("vodVideo").currentTime;
  const btns = [...$("vodChapList").querySelectorAll("button")];
  let cur = -1;
  btns.forEach((b, k) => { if (Number(b.dataset.t) <= now + 0.5) cur = k; });
  btns.forEach((b, k) => b.classList.toggle("cur", k === cur));
});
/* ----- Past events: recordings listed in the stream record (playout.web, type "vod") ----- */
function fmtDur(sec) {
  if (!isFinite(sec) || sec <= 0) return "";
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return h ? h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0") : m + ":" + String(s).padStart(2, "0");
}
async function loadRecordings() {
  const box = $("vods");
  if (!/^[A-Za-z0-9]{5}-[A-Za-z0-9]{5}$/.test(streamName)) { box.innerHTML = ""; return; }
  let items = [];
  try {
    const r = await fetch(ENV.api + "/stream/" + encodeURIComponent(streamName) + "?asset_limit=50");
    if (r.ok) {
      const j = await r.json();
      const web = (j.playout && j.playout.web) || [];
      items = web.filter((w) => w && w.type === "vod" && /^https:\/\//.test(w.url));
    }
  } catch (e) {}
  let sessions = [];
  try {
    const rc = await apiGet("/api/chapters");
    if (rc.ok) sessions = ((await rc.json()).sessions || []).filter((x) => x.chapters && x.chapters.length);
  } catch (e) {}
  const seen = new Set();
  items = items.filter((w) => !seen.has(w.url) && seen.add(w.url))
               .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  /* One event can be recorded twice: keep one per 10 minutes; skip the plain STREAM.mp4 alias. */
  if (items.some((w) => /-\d{6,}\.mp4$/.test(w.url))) items = items.filter((w) => !w.url.endsWith("/" + streamName + ".mp4"));
  const kept = [];
  items.forEach((w) => { const t = Date.parse(w.createdAt || ""); if (!kept.some((k) => Math.abs(Date.parse(k.createdAt || "") - t) < 600000)) kept.push(w); });
  items = kept;
  /* Only recordings the host made visible (and not past their end date) are shown. */
  let allowed = new Map();
  try {
    const rv = await apiGet("/api/vods");
    if (rv.ok) allowed = new Map(((await rv.json()).vods || []).map((x) => [x.url, x]));
  } catch (e) {}
  const have = new Set(items.map((w) => w.url));
  allowed.forEach((x, url) => {
    if (have.has(url) || !/^https:\/\//.test(url)) return;
    const m = url.match(/-(\d{9,})\.mp4$/);
    items.push({ url, type: "vod", createdAt: m ? new Date(Number(m[1]) * 1000).toISOString() : "" });
  });
  items = items.filter((w) => allowed.has(w.url))
               .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  box.textContent = "";
  items.forEach((w, i) => {
    const d = w.createdAt ? new Date(w.createdAt) : null;
    const dateText = d && !isNaN(d) ? d.toLocaleDateString(L.locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : fmt(L.classRecording, { n: i + 1 });
    const given = (allowed.get(w.url) || {}).title || "";
    const item = { url: w.url, label: given || dateText, chapters: [] };
    const card = document.createElement("button");
    card.type = "button";
    card.className = "vcard" + (st.vod && st.vod.url === w.url ? " on" : "");
    card.setAttribute("aria-pressed", st.vod && st.vod.url === w.url ? "true" : "false");
    card.hidden = true;
    const th = document.createElement("span"); th.className = "thumb";
    const tv = document.createElement("video");
    tv.muted = true; tv.preload = "metadata"; tv.playsInline = true; tv.tabIndex = -1;
    tv.setAttribute("aria-hidden", "true");
    tv.src = w.url + "#t=8";
    th.appendChild(tv);
    th.insertAdjacentHTML("beforeend", PLAY);
    const meta = document.createElement("span"); meta.className = "vmeta";
    const tb = document.createElement("b"); tb.textContent = item.label;
    const sub = document.createElement("small");
    const chn = document.createElement("small"); chn.className = "chn";
    meta.append(tb, sub, chn);
    card.append(th, meta);
    tv.addEventListener("loadedmetadata", () => {
      const sess = pickSession(sessions, w, i);
      if (sess) item.chapters = sess.chapters.filter((c) => !isFinite(tv.duration) || c.t <= tv.duration + 2);
      sub.textContent = (given ? dateText + " · " : "") + fmtDur(tv.duration);
      chn.textContent = item.chapters.length ? plural(L.chapters, item.chapters.length) : "";
      card.hidden = false;
      showPast();
    }, { once: true });
    tv.addEventListener("error", () => card.remove());
    card.addEventListener("click", () => openVod(item, card));
    box.appendChild(card);
  });
}
function showPast() {
  $("past").hidden = false;
  if (st.hasVods) return;
  st.hasVods = true;
  if ($("waitTitle").textContent === L.notLiveTitle) $("waitText").textContent = idleText();
}
function pickSession(sessions, w) {
  if (!sessions.length) return null;
  const free = sessions.filter((x) => !x.used);
  if (!free.length) return null;
  const at = w.createdAt ? Date.parse(w.createdAt) : NaN;
  let best = free[0];
  if (Number.isFinite(at)) best = free.reduce((a, b) => Math.abs(b.session - at) < Math.abs(a.session - at) ? b : a);
  best.used = true;
  return best;
}
