// Live wedding: interaction API + page hosting on Cloudflare Workers.
// Storage: one D1 database bound as DB. Host actions need the secret HOST_KEY.
// Guests need the guest code: without it the site gives out nothing (not even the stream name).
// Pages and SITE are built into this file by scripts/build_site.py.

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS greetings (id TEXT PRIMARY KEY, room TEXT NOT NULL, voter TEXT, name TEXT NOT NULL, text TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'show', created INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS greetings_room ON greetings(room, created)",
  "CREATE TABLE IF NOT EXISTS reactions (room TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (room, kind))",
  "CREATE TABLE IF NOT EXISTS rooms (room TEXT PRIMARY KEY, featured TEXT, rev INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS pages (name TEXT PRIMARY KEY, html TEXT NOT NULL, updated INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS chapters (id TEXT PRIMARY KEY, room TEXT NOT NULL, session INTEGER NOT NULL, t INTEGER NOT NULL, title TEXT NOT NULL, created INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS chapters_room ON chapters(room, session, t)",
  "CREATE TABLE IF NOT EXISTS settings (room TEXT NOT NULL, k TEXT NOT NULL, v TEXT, PRIMARY KEY (room, k))",
  "CREATE TABLE IF NOT EXISTS vods (url TEXT PRIMARY KEY, room TEXT NOT NULL, title TEXT, visible INTEGER NOT NULL DEFAULT 0, until INTEGER, updated INTEGER NOT NULL)"
];
const KINDS = ["heart", "cheers", "tears", "clap", "party"];
let schemaReady = null;

/* Filled in by build_site.py: the room (the site's name), the stream and the first guest code. */
const SITE = /*__SITE__*/{ room: "", stream: "", guestCode: "" };

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, x-host-key, x-guest-code"
};
const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS, ...extra } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const clean = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
const cleanLines = (v, max) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);
const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

async function ensureSchema(env) {
  if (!schemaReady) schemaReady = env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s))).catch((e) => { schemaReady = null; throw e; });
  return schemaReady;
}
async function bump(env, room) {
  await env.DB.prepare("INSERT INTO rooms (room, rev) VALUES (?, 1) ON CONFLICT(room) DO UPDATE SET rev = rev + 1").bind(room).run();
}

/* Who is watching (kept in this server's memory: exact on one server, an estimate on Cloudflare). */
function seen(room, v) {
  const m = (globalThis.__presence ||= new Map());
  if (!m.has(room)) m.set(room, new Map());
  if (v) m.get(room).set(v, Date.now());
}
function watching(room) {
  const r = (globalThis.__presence || new Map()).get(room);
  if (!r) return 0;
  const cut = Date.now() - 20000;
  for (const [k, t] of r) if (t < cut) r.delete(k);
  return r.size;
}
/* Wrong guest codes: at most 30 a minute per address (guests at the venue share one Wi-Fi), far too few to guess one. */
function tooManyTries(ip) {
  const m = (globalThis.__tries ||= new Map()), now = Date.now();
  const list = (m.get(ip) || []).filter((t) => now - t < 60000);
  m.set(ip, list);
  return list.length >= 30;
}
function noteTry(ip) { const m = (globalThis.__tries ||= new Map()); (m.get(ip) || m.set(ip, []).get(ip)).push(Date.now()); }

function parseList(v, fn, max) {
  let a = [];
  try { a = JSON.parse(v || "[]"); } catch (e) {}
  return Array.isArray(a) ? a.map(fn).filter(Boolean).slice(0, max) : [];
}
const programRow = (x) => x && typeof x === "object" && clean(x.title, 100) ? { time: clean(x.time, 12), title: clean(x.title, 100), note: clean(x.note, 80) } : null;
async function readSettings(env, room) {
  const { results } = await env.DB.prepare("SELECT k, v FROM settings WHERE room = ?").bind(room).all();
  const o = {};
  for (const r of results) o[r.k] = r.v;
  const at = Number(o.nextClass);
  const program = parseList(o.program, programRow, 30);
  const nowIdx = o.programNow === "" || o.programNow == null ? null : Number(o.programNow);
  return {
    nextClass: Number.isFinite(at) && at > 0 ? at : null, nextNote: o.nextNote || "", nextMinutes: Number(o.nextMinutes) || 120,
    tz: o.tz || "", guestCode: o.guestCode || SITE.guestCode,
    program, programNow: Number.isInteger(nowIdx) && nowIdx >= 0 && nowIdx < program.length ? nowIdx : null
  };
}
const putSetting = (env, room, k, v) => env.DB.prepare("INSERT INTO settings (room, k, v) VALUES (?, ?, ?) ON CONFLICT(room, k) DO UPDATE SET v = excluded.v").bind(room, k, v);
async function reactionTotals(env, room) {
  const { results } = await env.DB.prepare("SELECT kind, n FROM reactions WHERE room = ?").bind(room).all();
  const out = {};
  for (const k of KINDS) out[k] = 0;
  for (const r of results) if (KINDS.includes(r.kind)) out[r.kind] = r.n;
  return out;
}
async function guestState(env, room) {
  const r = await env.DB.prepare("SELECT featured, rev FROM rooms WHERE room = ?").bind(room).first();
  const s = await readSettings(env, room);
  let featured = null;
  if (r && r.featured) {
    const g = await env.DB.prepare("SELECT id, name, text FROM greetings WHERE id = ? AND room = ? AND state = 'show'").bind(r.featured, room).first();
    if (g) featured = g;
  }
  return { featured, program: { items: s.program, now: s.programNow }, reactions: await reactionTotals(env, room), rev: r ? r.rev : 0 };
}
async function cached(ctx, url, room, path, seconds, make) {
  const cache = caches.default;
  const key = new Request(url.origin + path + "?room=" + encodeURIComponent(room));
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = json(await make(), 200, { "cache-control": "public, max-age=" + seconds });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

async function handleApi(req, env, url, ctx) {
  await ensureSchema(env);
  const path = url.pathname;
  const room = SITE.room;
  const isHost = path.startsWith("/api/host/");
  if (isHost) {
    if (!env.HOST_KEY) return bad("HOST_KEY is not set on the Worker", 500);
    if (req.headers.get("x-host-key") !== env.HOST_KEY) return bad("Wrong host key", 401);
  }
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  if (path === "/api/admin/page" && req.method === "POST") {
    if (!env.HOST_KEY || req.headers.get("x-host-key") !== env.HOST_KEY) return bad("Wrong host key", 401);
    const name = clean(body.name, 40);
    if (!["studio.html", "class.html"].includes(name) || typeof body.html !== "string" || body.html.length > 300000) return bad("Invalid page");
    await env.DB.prepare("INSERT INTO pages (name, html, updated) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET html = excluded.html, updated = excluded.updated").bind(name, body.html, Date.now()).run();
    return json({ ok: true, name, length: body.html.length });
  }

  // ---------- guests: everything needs the guest code ----------
  if (!isHost) {
    const ip = req.headers.get("cf-connecting-ip") || "local";
    if (tooManyTries(ip)) return bad("Too many tries. Wait a minute.", 429);
    const s = await readSettings(env, room);
    const given = normCode(req.headers.get("x-guest-code") || url.searchParams.get("code") || body.code);
    if (!given || given !== normCode(s.guestCode)) { noteTry(ip); return bad("Wrong guest code", 403); }
    if (path === "/api/join" && req.method === "POST") return json({ ok: true, stream: SITE.stream });

    if (path === "/api/state" && req.method === "GET") {
      seen(room, clean(url.searchParams.get("v"), 40));
      return cached(ctx, url, room, "/api/state", 1, () => guestState(env, room));
    }
    if (path === "/api/info" && req.method === "GET") return json({ nextClass: s.nextClass, nextNote: s.nextNote, nextMinutes: s.nextMinutes, tz: s.tz });
    if (path === "/api/guestbook" && req.method === "GET") {
      return cached(ctx, url, room, "/api/guestbook", 4, async () => {
        const { results } = await env.DB.prepare("SELECT id, name, text, created FROM greetings WHERE room = ? AND state = 'show' ORDER BY created DESC LIMIT 300").bind(room).all();
        return { entries: results };
      });
    }
    if (path === "/api/greet" && req.method === "POST") {
      const text = cleanLines(body.text, 500), name = clean(body.name, 60), voter = clean(body.voter, 40);
      if (!name) return bad("Add your name");
      if (text.length < 2) return bad("Write a few words");
      if (voter) {
        const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM greetings WHERE room = ? AND voter = ? AND created > ?").bind(room, voter, Date.now() - 20000).first();
        if (recent && recent.n > 0) return bad("Please wait a few seconds before writing again", 429);
      }
      const id = newId();
      await env.DB.prepare("INSERT INTO greetings (id, room, voter, name, text, created) VALUES (?, ?, ?, ?, ?, ?)").bind(id, room, voter, name, text, Date.now()).run();
      return json({ ok: true, id });
    }
    if (path === "/api/react" && req.method === "POST") {
      // taps are collected on the phone and sent together: { counts: { heart: 3, cheers: 1 } }
      const c = body.counts && typeof body.counts === "object" ? body.counts : {};
      const stmts = [];
      for (const k of KINDS) {
        const n = Math.min(30, Math.max(0, Math.round(Number(c[k]) || 0)));
        if (n) stmts.push(env.DB.prepare("INSERT INTO reactions (room, kind, n) VALUES (?, ?, ?) ON CONFLICT(room, kind) DO UPDATE SET n = n + excluded.n").bind(room, k, n));
      }
      if (stmts.length) await env.DB.batch(stmts);
      return json({ ok: true });
    }
    if (path === "/api/vods" && req.method === "GET") {
      const { results } = await env.DB.prepare("SELECT url, title, until FROM vods WHERE room = ? AND visible = 1 AND (until IS NULL OR until > ?)").bind(room, Date.now()).all();
      return json({ vods: results });
    }
    if (path === "/api/chapters" && req.method === "GET") return json({ sessions: await chapterSessions(env, room) });
    return bad("Not found", 404);
  }

  // ---------- host ----------
  if (path === "/api/host/overview" && req.method === "GET") {
    const r = await env.DB.prepare("SELECT featured FROM rooms WHERE room = ?").bind(room).first() || {};
    const { results } = await env.DB.prepare("SELECT id, name, text, state, created FROM greetings WHERE room = ? ORDER BY created DESC LIMIT 500").bind(room).all();
    return json({ room, stream: SITE.stream, featured: r.featured || null, greetings: results, reactions: await reactionTotals(env, room), watching: watching(room), settings: await readSettings(env, room) });
  }
  if (path === "/api/host/greeting" && req.method === "POST") {
    // action: feature (over the video) | unfeature | hide | show
    const id = clean(body.id, 32), action = clean(body.action, 12);
    if (action === "feature") {
      await env.DB.batch([
        env.DB.prepare("UPDATE greetings SET state = 'show' WHERE id = ? AND room = ?").bind(id, room),
        env.DB.prepare("INSERT INTO rooms (room, featured, rev) VALUES (?, ?, 1) ON CONFLICT(room) DO UPDATE SET featured = excluded.featured, rev = rev + 1").bind(room, id)
      ]);
    } else if (action === "unfeature") {
      await env.DB.prepare("UPDATE rooms SET featured = NULL, rev = rev + 1 WHERE room = ? AND featured = ?").bind(room, id).run();
    } else if (action === "hide" || action === "show") {
      await env.DB.batch([
        env.DB.prepare("UPDATE greetings SET state = ? WHERE id = ? AND room = ?").bind(action, id, room),
        env.DB.prepare("UPDATE rooms SET featured = NULL, rev = rev + 1 WHERE room = ? AND featured = ?").bind(room, id)
      ]);
    } else return bad("Unknown action");
    return json({ ok: true });
  }
  if (path === "/api/host/guest-code" && req.method === "POST") {
    const code = clean(body.code, 24).toUpperCase();
    if (normCode(code).length < 4) return bad("The guest code needs at least 4 letters or digits");
    await putSetting(env, room, "guestCode", code).run();
    return json({ ok: true, guestCode: code });
  }
  if (path === "/api/host/settings" && req.method === "POST") {
    // the big day: start time (ms since 1970, or null), a short line, length in minutes, the couple's time zone
    const at = body.nextClass == null || body.nextClass === "" ? null : Math.round(Number(body.nextClass));
    if (at !== null && !(at > 0)) return bad("Pick a date and time");
    const mins = Math.min(900, Math.max(15, Math.round(Number(body.nextMinutes) || 120)));
    await env.DB.batch([putSetting(env, room, "nextClass", at === null ? "" : String(at)), putSetting(env, room, "nextNote", clean(body.nextNote, 120)),
      putSetting(env, room, "nextMinutes", String(mins)), putSetting(env, room, "tz", clean(body.tz, 60))]);
    return json({ ok: true, ...(await readSettings(env, room)) });
  }
  if (path === "/api/host/program" && req.method === "POST") {
    const program = (Array.isArray(body.program) ? body.program : []).map(programRow).filter(Boolean).slice(0, 30);
    const s = await readSettings(env, room);
    const stmts = [putSetting(env, room, "program", JSON.stringify(program))];
    if (s.programNow !== null && s.programNow >= program.length) stmts.push(putSetting(env, room, "programNow", ""));
    await env.DB.batch(stmts);
    await bump(env, room);
    return json({ ok: true, ...(await readSettings(env, room)) });
  }
  if (path === "/api/host/program-now" && req.method === "POST") {
    const s = await readSettings(env, room);
    const i = body.index == null ? null : Number(body.index);
    if (i !== null && !(Number.isInteger(i) && i >= 0 && i < s.program.length)) return bad("Unknown program point");
    await putSetting(env, room, "programNow", i === null ? "" : String(i)).run();
    await bump(env, room);
    return json({ ok: true, programNow: i });
  }
  if (path === "/api/host/book" && req.method === "GET") {
    // everything for the keepsake book: visible greetings, oldest first, and the day's program
    const { results } = await env.DB.prepare("SELECT name, text, created FROM greetings WHERE room = ? AND state = 'show' ORDER BY created ASC LIMIT 3000").bind(room).all();
    return json({ greetings: results, settings: await readSettings(env, room), reactions: await reactionTotals(env, room) });
  }
  if (path === "/api/host/chapters" && req.method === "GET") return json({ sessions: await chapterSessions(env, room) });
  if (path === "/api/host/chapter" && req.method === "POST") {
    const session = Math.round(Number(body.session)), t = Math.round(Number(body.t)), title = clean(body.title, 80);
    if (!Number.isFinite(session) || session <= 0) return bad("Unknown session");
    if (!Number.isFinite(t) || t < 0 || t > 86400) return bad("Invalid time");
    if (!title) return bad("Add a chapter name");
    if (body.id) {
      await env.DB.prepare("UPDATE chapters SET t = ?, title = ? WHERE id = ? AND room = ?").bind(t, title, clean(body.id, 32), room).run();
      return json({ ok: true, id: clean(body.id, 32) });
    }
    const id = newId();
    await env.DB.prepare("INSERT INTO chapters (id, room, session, t, title, created) VALUES (?, ?, ?, ?, ?, ?)").bind(id, room, session, t, title, Date.now()).run();
    return json({ ok: true, id, t });
  }
  if (path === "/api/host/chapter-delete" && req.method === "POST") {
    await env.DB.prepare("DELETE FROM chapters WHERE id = ? AND room = ?").bind(clean(body.id, 32), room).run();
    return json({ ok: true });
  }
  if (path === "/api/host/vods" && req.method === "GET") {
    const { results } = await env.DB.prepare("SELECT url, title, visible, until, updated FROM vods WHERE room = ?").bind(room).all();
    return json({ vods: results });
  }
  if (path === "/api/host/vod" && req.method === "POST") {
    const vurl = String(body.url || "").slice(0, 500);
    if (!/^https:\/\/\S+\.mp4$/.test(vurl)) return bad("Invalid recording");
    const until = body.until == null || body.until === "" ? null : Math.round(Number(body.until));
    if (until !== null && !Number.isFinite(until)) return bad("Invalid date");
    await env.DB.prepare("INSERT INTO vods (url, room, title, visible, until, updated) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(url) DO UPDATE SET title = excluded.title, visible = excluded.visible, until = excluded.until, updated = excluded.updated").bind(vurl, room, clean(body.title, 100), body.visible ? 1 : 0, until, Date.now()).run();
    return json({ ok: true });
  }
  return bad("Not found", 404);
}
async function chapterSessions(env, room) {
  const { results } = await env.DB.prepare("SELECT id, session, t, title FROM chapters WHERE room = ? ORDER BY session DESC, t ASC LIMIT 500").bind(room).all();
  const sessions = [];
  for (const c of results) {
    let s = sessions[sessions.length - 1];
    if (!s || s.session !== c.session) { s = { session: c.session, chapters: [] }; sessions.push(s); }
    s.chapters.push({ id: c.id, t: c.t, title: c.title });
  }
  return sessions;
}

/* Filled in by build_site.py */
const PAGES = /*__PAGES__*/{};

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (url.pathname.startsWith("/api/")) {
      try { return await handleApi(req, env, url, ctx); }
      catch (e) { return bad("Server error: " + (e && e.message ? e.message : e), 500); }
    }
    const page = { "/": "class.html", "/wedding": "class.html", "/class.html": "class.html", "/studio": "studio.html", "/studio.html": "studio.html" }[url.pathname];
    if (page) {
      let html = PAGES[page];
      try { const row = await env.DB.prepare("SELECT html FROM pages WHERE name = ?").bind(page).first(); if (row) html = row.html; } catch (e) {}
      if (html) return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
      return new Response("This page is missing.", { status: 503 });
    }
    return new Response("Not found", { status: 404 });
  }
};
