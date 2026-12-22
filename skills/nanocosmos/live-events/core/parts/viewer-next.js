/* ===== Shared part: the next date (countdown, the host's time zone, calendar, share). =====
   Needs: st, nx {at, note, mins, tz, loaded}, $, L, fmt(), title, room, streamName, setBadge(), apiGet();
   PAGE.ics {id, alarm, file, minutes}; HOOKS.onWaiting, HOOKS.shareUrl (optional). The template starts it:
   loadInfo() and the timers. */
/* ===================== The next date: countdown, calendar, share ===================== */
function whenText(at, tz) {
  const d = new Date(at), o = tz ? { timeZone: tz } : {};
  const day = d.toLocaleDateString(L.locale, Object.assign({ weekday: "long", day: "numeric", month: "long" }, o));
  const time = d.toLocaleTimeString(L.locale, Object.assign({ hour: "2-digit", minute: "2-digit" }, o));
  return day.charAt(0).toLocaleUpperCase(L.locale) + day.slice(1) + " · " + time;
}
function relText(at) {
  const ms = at - Date.now();
  if (ms < 5 * 60000) return L.startingNow;
  let rtf; try { rtf = new Intl.RelativeTimeFormat(L.locale, { numeric: "auto" }); } catch (e) { return ""; }
  const min = Math.round(ms / 60000), h = Math.round(ms / 3600000);
  if (min < 60) return rtf.format(min, "minute");
  if (h < 36) return rtf.format(h, "hour");
  const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(at); b.setHours(0, 0, 0, 0);
  return rtf.format(Math.round((b - a) / 86400000), "day");
}
/* Viewers abroad see their own time; the host's time is added when it differs (pages with a #nextTz line). */
function tzLine(at, tz) {
  let mine = ""; try { mine = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
  if (!tz || !mine || tz === mine || !L.tzThere) return "";
  const t1 = new Date(at).toLocaleTimeString(L.locale, { hour: "2-digit", minute: "2-digit", timeZone: tz });
  const t2 = new Date(at).toLocaleTimeString(L.locale, { hour: "2-digit", minute: "2-digit" });
  if (t1 === t2) return "";
  return fmt(L.tzThere, { time: t1, place: tz.split("/").pop().replace(/_/g, " ") });
}
function renderNext() {
  const has = !!(nx.at && nx.at > Date.now() - 3600000);
  const waiting = !!st.polling && !st.playing && /^[A-Za-z0-9]{5}-[A-Za-z0-9]{5}$/.test(streamName);
  $("next").hidden = !(has && waiting);
  document.body.classList.toggle("between", !!st.polling && !st.playing);
  $("wait").classList.toggle("hasnext", has && waiting);
  if (has) {
    $("nextWhen").textContent = whenText(nx.at);
    if ($("nextTz")) { const tzl = tzLine(nx.at, nx.tz); $("nextTz").textContent = tzl; $("nextTz").hidden = !tzl; }
    $("nextRel").textContent = [nx.note, relText(nx.at)].filter(Boolean).join(" · ");
  }
  if (waiting && has && nx.at - Date.now() < 15 * 60000) setBadge(L.startingSoon);
  if (waiting && !st.playing && HOOKS.onWaiting) HOOKS.onWaiting();
}
function waitBadge(t) {
  setBadge(nx.at && nx.at - Date.now() < 15 * 60000 && nx.at > Date.now() - 3600000 ? L.startingSoon : t);
}
async function loadInfo() {
  if (document.hidden && nx.loaded) return;
  try {
    const r = await apiGet("/api/info");
    if (!r.ok) return;
    const d = await r.json();
    nx.at = d.nextClass || null; nx.note = d.nextNote || ""; nx.mins = d.nextMinutes || PAGE.ics.minutes; nx.tz = d.tz || ""; nx.loaded = true;
  } catch (e) {}
  renderNext();
}
function icsDate(ms) { return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); }
function icsText(t) { return String(t).replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n"); }
$("btnCal").addEventListener("click", () => {
  if (!nx.at) return;
  const name = title + (nx.note ? " · " + nx.note : "");
  const page = location.href.split("#")[0];      // never a guest code or key in the calendar
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//" + PAGE.ics.id + "//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    "UID:" + room + "-" + nx.at + "@" + PAGE.ics.id, "DTSTAMP:" + icsDate(Date.now()), "DTSTART:" + icsDate(nx.at),
    "DTEND:" + icsDate(nx.at + nx.mins * 60000), "SUMMARY:" + icsText(name), "DESCRIPTION:" + icsText(page), "URL:" + page,
    "BEGIN:VALARM", "TRIGGER:" + PAGE.ics.alarm, "ACTION:DISPLAY", "DESCRIPTION:" + icsText(name), "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = (title.replace(/[^\p{L}\p{N} _&-]/gu, "").trim() || PAGE.ics.file) + ".ics";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
});
$("btnShare").addEventListener("click", async () => {
  const url = HOOKS.shareUrl ? HOOKS.shareUrl() : location.href.split("#")[0];
  if (navigator.share) { try { await navigator.share({ title, url }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); $("btnShare").textContent = L.linkCopied; setTimeout(() => { $("btnShare").textContent = L.share; }, 1800); } catch (e) {}
});
