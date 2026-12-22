/* ===== Shared part: chapters, recordings, the next date, and unlocking the studio. =====
   Settings from the template: PAGE.key, PAGE.chaptersPath, PAGE.lengths, PAGE.defaultLength. */
/* ===================== Chapters ===================== */
const CH_PRESETS = P.chapters;
function fmtT(sec) { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(x).padStart(2, "0"); }
function parseT(v) { const p = String(v).trim().split(":").map(Number); if (!p.length || p.some((n) => !Number.isFinite(n) || n < 0)) return NaN; return p.reduce((a, n) => a * 60 + n, 0); }
function chHint(t) { $("chHint").textContent = t; }

CH_PRESETS.forEach((name) => {
  const b = document.createElement("button"); b.type = "button"; b.textContent = name;
  b.addEventListener("click", () => mark(name));
  $("chPresets").appendChild(b);
});
$("btnMark").addEventListener("click", () => mark($("chTitle").value.trim() || "Chapter"));
$("chTitle").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("btnMark").click(); } });

async function mark(title) {
  if (!st.live || !st.session) { chHint(S.goLiveFirst); return; }
  const t = Math.round((Date.now() - st.session) / 1000);
  try {
    await apiCall("/api/host/chapter", { body: { room, session: st.session, t, title } });
    $("chTitle").value = "";
    chHint(tr("marked", { title, time: fmtT(t) }));
    loadChapters();
  } catch (e) { chHint(e.message); }
}

async function loadChapters() {
  let d;
  try { d = await apiCall(PAGE.chaptersPath, { query: { room } }); } catch (e) { $("chState").textContent = S.noChapters; return; }
  $("chState").textContent = "";
  const box = $("chapters"); box.textContent = "";
  const sessions = (d.sessions || []).slice(0, 4);
  const cur = st.live && st.session ? st.session : st.lastSession;
  if (cur && !sessions.some((x) => x.session === cur)) sessions.unshift({ session: cur, chapters: [] });
  if (!sessions.length) { box.appendChild(el("small", "", S.chaptersNone)); return; }
  sessions.forEach((sess) => {
    const wrap = el("article", "sess");
    const d0 = new Date(sess.session);
    const head = el("header");
    head.style.cssText = "all:unset;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap";
    head.append(el("strong", "", tr("classOf", { when: d0.toLocaleDateString(LOC, { weekday: "short", day: "numeric", month: "short" }) + ", " + d0.toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" }) })),
      el("span", "tag" + (st.live && sess.session === st.session ? " live" : ""), st.live && sess.session === st.session ? S.liveNow : plural("chapterCount", sess.chapters.length)));
    wrap.appendChild(head);
    sess.chapters.forEach((c) => wrap.appendChild(chapterRow(sess.session, c)));
    const add = btn(S.addChapter, () => { wrap.insertBefore(chapterRow(sess.session, { t: 0, title: "" }), add); });
    add.style.justifySelf = "start";
    wrap.appendChild(add);
    box.appendChild(wrap);
  });
}

function chapterRow(session, c) {
  const row = el("div", "chrow");
  const time = el("input"); time.value = fmtT(c.t || 0); time.setAttribute("aria-label", S.timeLabel);
  const title = el("input"); title.value = c.title || ""; title.maxLength = 80; title.placeholder = S.chapterName; title.setAttribute("aria-label", S.chapterName);
  const save = btn(S.save, async () => {
    const t = parseT(time.value);
    if (!Number.isFinite(t)) { chHint(S.timeFormat); return; }
    try { await apiCall("/api/host/chapter", { body: { room, session, id: c.id, t, title: title.value.trim() } }); chHint(S.savedDot); loadChapters(); }
    catch (e) { chHint(e.message); }
  }, true);
  const del = btn(c.id ? S.delete : S.cancel, async () => {
    if (!c.id) { row.remove(); return; }
    try { await apiCall("/api/host/chapter-delete", { body: { room, id: c.id } }); loadChapters(); } catch (e) { chHint(e.message); }
  });
  row.append(time, title, save, del);
  return row;
}
/* ===================== Recordings ===================== */
/* Same list as the viewer page: newest first, without the plain STREAM.mp4 alias, one per class. */
async function listRecordings() {
  let items = [];
  try {
    const r = await fetch(ENV.api + "/stream/" + encodeURIComponent(streamName) + "?asset_limit=50", { cache: "no-store" });
    if (r.ok) { const j = await r.json(); items = ((j.playout && j.playout.web) || []).filter((w) => w && w.type === "vod" && /^https:\/\//.test(w.url)); }
  } catch (e) {}
  const seen = new Set();
  items = items.filter((w) => !seen.has(w.url) && seen.add(w.url)).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  if (items.some((w) => /-\d{6,}\.mp4$/.test(w.url))) items = items.filter((w) => !w.url.endsWith("/" + streamName + ".mp4"));
  const kept = [];
  items.forEach((w) => { const t = Date.parse(w.createdAt || ""); if (!kept.some((k) => Math.abs(Date.parse(k.createdAt || "") - t) < 600000)) kept.push(w); });
  return kept;
}
function ymd(ms) { const d = new Date(ms); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function endOfDay(v) { const p = String(v).split("-").map(Number); return p.length === 3 && p.every(Number.isFinite) ? new Date(p[0], p[1] - 1, p[2], 23, 59, 59).getTime() : null; }

async function loadRecs() {
  $("recState").textContent = S.checking;
  const [items, saved] = await Promise.all([listRecordings(), apiCall("/api/host/vods", { query: { room } }).then((d) => d.vods || []).catch(() => null)]);
  if (saved === null) { $("recState").textContent = S.noServer; return; }
  const byUrl = new Map(saved.map((v) => [v.url, v]));
  const box = $("recs"); box.textContent = "";
  let pending = items.length;
  const done = () => { if (--pending <= 0) { $("recState").textContent = ""; if (!box.querySelector(".rec:not([hidden])")) box.replaceChildren(el("small", "", S.recsNone)); } };
  if (!items.length) { pending = 1; done(); return; }
  items.forEach((w) => {
    const v0 = byUrl.get(w.url) || { title: "", visible: 0, until: null };
    const when = w.createdAt ? new Date(w.createdAt) : null;
    const dateText = when && !isNaN(when) ? when.toLocaleDateString(LOC, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + ", " + when.toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" }) : S.classRecording;
    const card = el("article", "item rec"); card.hidden = true;
    const head = el("header");
    const h = el("h3", "", v0.title || dateText);
    const expired = v0.visible && v0.until && v0.until < Date.now();
    const tag = el("span", "tag" + (v0.visible && !expired ? " ok" : ""), expired ? S.expired : v0.visible ? S.visible : S.hidden);
    head.append(h, tag);
    const sub = el("small", "", dateText);
    const video = document.createElement("video"); video.preload = "metadata"; video.controls = true; video.playsInline = true; video.muted = true; video.hidden = true; video.src = w.url;
    const row = el("div", "recrow");
    const nameL = el("label", "", S.nameForViewers); const name = el("input"); name.maxLength = 100; name.placeholder = P.placeholders.recording || ""; name.value = v0.title || ""; nameL.appendChild(name);
    const untilL = el("label", "", S.visibleUntil); const until = el("input"); until.type = "date"; if (v0.until) until.value = ymd(v0.until); untilL.appendChild(until);
    const sw = el("label", "switch"); const cb = el("input"); cb.type = "checkbox"; cb.checked = !!v0.visible; sw.append(cb, document.createTextNode(S.visible));
    row.append(nameL, untilL, sw);
    const acts = el("div", "acts");
    const msg = el("small", "");
    acts.append(btn(S.save, async () => {
      try {
        await apiCall("/api/host/vod", { body: { room, url: w.url, title: name.value.trim(), visible: cb.checked, until: until.value ? endOfDay(until.value) : null } });
        const exp = cb.checked && until.value && endOfDay(until.value) < Date.now();
        tag.className = "tag" + (cb.checked && !exp ? " ok" : ""); tag.textContent = exp ? S.expired : cb.checked ? S.visible : S.hidden;
        h.textContent = name.value.trim() || dateText; msg.textContent = S.savedDot;
      } catch (e) { msg.textContent = e.message; }
    }, true), btn(S.preview, () => { video.hidden = !video.hidden; if (video.hidden) video.pause(); }), msg);
    card.append(head, sub, video, row, acts);
    video.addEventListener("loadedmetadata", () => { card.hidden = false; sub.textContent = dateText + (isFinite(video.duration) ? " · " + fmtT(video.duration) : ""); done(); }, { once: true });
    video.addEventListener("error", () => { card.remove(); done(); }, { once: true });
    box.appendChild(card);
  });
}
$("btnRecs").addEventListener("click", loadRecs);
/* ===================== Next class ===================== */
function pad(n) { return String(n).padStart(2, "0"); }
function fillNext(s) {
  if (s.nextClass) { const d = new Date(s.nextClass); $("nextDate").value = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); $("nextTime").value = pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  else { $("nextDate").value = ""; $("nextTime").value = ""; }
  $("nextNote").value = s.nextNote || "";
  $("nextLen").value = String(PAGE.lengths.includes(s.nextMinutes) ? s.nextMinutes : PAGE.defaultLength);
  nextHint(s.nextClass);
}
function nextHint(at) {
  if (!at) { $("nextState").textContent = S.notSet; $("nextHint").textContent = S.nextHintNone; return; }
  const d = new Date(at);
  $("nextState").textContent = at < Date.now() - 3600000 ? S.inPast : "";
  $("nextHint").textContent = tr(at < Date.now() - 3600000 ? "viewersSeePast" : "viewersSee", { when: d.toLocaleDateString(LOC, { weekday: "long", day: "numeric", month: "long" }) + ", " + d.toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" }) });
}
$("btnNext").addEventListener("click", async () => {
  const dv = $("nextDate").value, tv = $("nextTime").value;
  if (!dv || !tv) { $("nextHint").textContent = S.pickDate; return; }
  const [y, m, dd] = dv.split("-").map(Number), [hh, mm] = tv.split(":").map(Number);
  const at = new Date(y, m - 1, dd, hh, mm).getTime();
  try { const r = await apiCall("/api/host/settings", { body: { room, nextClass: at, nextNote: $("nextNote").value.trim(), nextMinutes: Number($("nextLen").value), tz: (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ""; } })() } }); fillNext(r); $("nextState").textContent = S.savedState; }
  catch (e) { $("nextHint").textContent = e.message; }
});
$("btnNextClear").addEventListener("click", async () => {
  try { const r = await apiCall("/api/host/settings", { body: { room, nextClass: null, nextNote: "", nextMinutes: PAGE.defaultLength } }); fillNext(r); } catch (e) { $("nextHint").textContent = e.message; }
});
$("btnLock").addEventListener("click", () => { try { localStorage.removeItem(PAGE.key + "host-key"); } catch (e) {} ix.key = ""; $("hostKey").value = ""; lockControls(); });
$("btnKey").addEventListener("click", () => {
  ix.key = $("hostKey").value.trim();
  if (!ix.key) return;
  try { localStorage.setItem(PAGE.key + "host-key", ix.key); } catch (e) {}
  unlock();
});
/* A private studio link (#key=...) unlocks this device; the key is then removed from the address bar. */
{
  const m = location.hash.match(/(?:^#|&)key=([^&]+)/);
  if (m) {
    try { ix.key = decodeURIComponent(m[1]); localStorage.setItem(PAGE.key + "host-key", ix.key); } catch (e) {}
    history.replaceState(null, "", location.pathname + location.search);
  }
}
if (ix.key) unlock(); else lockControls();