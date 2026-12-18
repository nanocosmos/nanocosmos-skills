/* ===== Shared part: live captions (nanoStream Messenger, one channel per language). =====
   Needs: CONFIG.captions, st, $, L, streamName; PAGE.ccLangKey (where the picked language is remembered). */
/* ----- Live captions (nanoStream Messenger, one channel per language) ----- */
const CC = CONFIG.captions || { languages: {} };
const ccLangs = Object.keys(CC.languages || {});
const cc = { m: null, lang: "off", joined: "", clearT: null, quietT: null };
try { const s = localStorage.getItem(PAGE.ccLangKey); if (s && (s === "off" || ccLangs.includes(s))) cc.lang = s; } catch (e) {}
const ccReady = typeof NanoMessenger !== "undefined" && ccLangs.length > 0;
const CaptionClient = ccReady ? class extends NanoMessenger {
  receiveMessage(msg) {
    const parse = (v) => { if (typeof v === "string") { try { return JSON.parse(v); } catch (e) { return { text: v }; } } return v; };
    const m = parse(msg), d = m && parse(m.data);
    const t = (d && (d.text || d.message)) || (m && (m.text || m.message));
    if (t) ccShow(String(t));
  }
} : null;
function ccShow(text) {
  $("cc").textContent = text;
  $("ccNote").textContent = "";
  clearTimeout(cc.clearT); clearTimeout(cc.quietT);
  cc.clearT = setTimeout(() => { $("cc").textContent = ""; }, 7000);
}
function ccRender() {
  const box = $("ccPick");
  box.textContent = "";
  [["off", L.off]].concat(ccLangs.map((k) => [k, CC.languages[k]])).forEach(([k, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.lang = k === "off" ? "" : k;
    b.setAttribute("aria-pressed", String(cc.lang === k));
    b.addEventListener("click", () => { cc.lang = k; try { localStorage.setItem(PAGE.ccLangKey, k); } catch (e) {} ccRender(); ccUpdate(); });
    box.appendChild(b);
  });
}
function ccUpdate() {
  if (!ccReady) return;
  const live = st.playing && !st.vod;
  $("ccBar").hidden = !live;
  const on = live && cc.lang !== "off";
  $("stage").classList.toggle("ccon", on);
  if (!on) {
    if (cc.m) { try { cc.m.disconnect("captions off"); } catch (e) {} }
    cc.joined = ""; clearTimeout(cc.quietT);
    $("cc").textContent = ""; $("ccNote").textContent = "";
    return;
  }
  const channel = streamName + "-" + (CC.source || "en") + "-" + cc.lang;
  if (cc.joined === channel && cc.m && cc.m.isConnected()) return;
  if (!cc.m) cc.m = new CaptionClient("nmessenger.nanostream.cloud", 443, { overlayDiv: "cc-unused", statusDiv: "cc-unused" });
  $("cc").textContent = "";
  try { if (cc.m.isConnected()) cc.m.joinChannel(channel); else cc.m.connect(null, null, channel); } catch (e) {}
  cc.joined = channel;
  $("ccNote").textContent = L.ccSpeak;
  clearTimeout(cc.quietT);
  cc.quietT = setTimeout(() => { if (!$("cc").textContent) $("ccNote").textContent = L.ccNone; }, 25000);
}
if (ccReady) ccRender();
