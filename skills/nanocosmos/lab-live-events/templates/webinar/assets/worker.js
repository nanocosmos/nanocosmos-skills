// Live webinar: interaction API + page hosting on Cloudflare Workers.
// Storage: one D1 database bound as DB. Host actions need the secret HOST_KEY.
// Pages are built into this file (PAGES below) by scripts/build_site.py.
// Optional: a page uploaded with POST /api/admin/page into the D1 table "pages" overrides the built-in one.

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS items (id TEXT PRIMARY KEY, room TEXT NOT NULL, type TEXT NOT NULL, title TEXT NOT NULL, body TEXT, options TEXT, correct INTEGER, state TEXT NOT NULL DEFAULT 'draft', created INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS items_room ON items(room, created)",
  "CREATE TABLE IF NOT EXISTS votes (item_id TEXT NOT NULL, voter TEXT NOT NULL, option INTEGER NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (item_id, voter))",
  "CREATE TABLE IF NOT EXISTS questions (id TEXT PRIMARY KEY, room TEXT NOT NULL, voter TEXT, name TEXT, text TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'new', created INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS questions_room ON questions(room, created)",
  "CREATE TABLE IF NOT EXISTS qvotes (question_id TEXT NOT NULL, voter TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (question_id, voter))",
  "CREATE TABLE IF NOT EXISTS rooms (room TEXT PRIMARY KEY, live_item TEXT, featured TEXT, rev INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS pages (name TEXT PRIMARY KEY, html TEXT NOT NULL, updated INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS chapters (id TEXT PRIMARY KEY, room TEXT NOT NULL, session INTEGER NOT NULL, t INTEGER NOT NULL, title TEXT NOT NULL, created INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS chapters_room ON chapters(room, session, t)",
  "CREATE TABLE IF NOT EXISTS settings (room TEXT NOT NULL, k TEXT NOT NULL, v TEXT, PRIMARY KEY (room, k))",
  "CREATE TABLE IF NOT EXISTS vods (url TEXT PRIMARY KEY, room TEXT NOT NULL, title TEXT, visible INTEGER NOT NULL DEFAULT 0, until INTEGER, updated INTEGER NOT NULL)"
];
const TYPES = ["poll", "quiz", "rating", "card", "cta"];
/* Question states: pending (waiting for the host's OK) -> new (everyone sees it, can upvote) -> featured
   (shown over the video) / answered / hide. archived = from an earlier webinar. */
const Q_PUBLIC = ["new", "featured", "answered"];
let schemaReady = null;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, x-host-key"
};
const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS, ...extra } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const clean = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
const cleanLines = (v, max) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, max);
const roomOk = (r) => /^[A-Za-z0-9_-]{3,40}$/.test(r || "");
const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);
const linkOk = (u) => /^https:\/\/[^\s"'<>]{3,490}$/.test(u || "");

async function ensureSchema(env) {
  if (!schemaReady) schemaReady = env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s))).catch((e) => { schemaReady = null; throw e; });
  return schemaReady;
}
async function bump(env, room) {
  await env.DB.prepare("INSERT INTO rooms (room, rev) VALUES (?, 1) ON CONFLICT(room) DO UPDATE SET rev = rev + 1").bind(room).run();
}
async function counts(env, itemId) {
  const { results } = await env.DB.prepare("SELECT option, COUNT(*) AS n FROM votes WHERE item_id = ? GROUP BY option").bind(itemId).all();
  const out = {};
  for (const r of results) out[r.option] = r.n;
  return out;
}
function ctaOf(row) {
  let url = "";
  try { url = JSON.parse(row.options || "[]")[0] || ""; } catch (e) {}
  return { url, note: row.body || "" };
}
function shapeItem(row, c, forHost) {
  if (!row) return null;
  const item = { id: row.id, type: row.type, title: row.title, body: row.body || "", options: JSON.parse(row.options || "[]"), state: row.state, created: row.created };
  if (row.type === "cta") { Object.assign(item, ctaOf(row)); item.options = []; }
  if (row.type === "quiz" && (forHost || row.state === "revealed")) item.correct = row.correct;
  if (c) { item.counts = c; item.total = Object.values(c).reduce((a, b) => a + b, 0); }
  return item;
}

/* Who is watching: viewers send their id with each state check; the count is kept in this
   server's memory (exact on one server, an estimate on Cloudflare where many copies run). */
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
function parseList(v, fn, max) {
  let a = [];
  try { a = JSON.parse(v || "[]"); } catch (e) {}
  return Array.isArray(a) ? a.map(fn).filter(Boolean).slice(0, max) : [];
}
const agendaRow = (x) => x && typeof x === "object" && clean(x.title, 100) ? { time: clean(x.time, 12), title: clean(x.title, 100), speaker: clean(x.speaker, 60) } : null;
const speakerRow = (x) => x && typeof x === "object" && clean(x.name, 60) ? { name: clean(x.name, 60), role: clean(x.role, 80) } : null;
async function readSettings(env, room) {
  const { results } = await env.DB.prepare("SELECT k, v FROM settings WHERE room = ?").bind(room).all();
  const o = {};
  for (const r of results) o[r.k] = r.v;
  const at = Number(o.nextClass);
  const agenda = parseList(o.agenda, agendaRow, 30);
  const nowIdx = o.agendaNow === "" || o.agendaNow == null ? null : Number(o.agendaNow);
  return {
    nextClass: Number.isFinite(at) && at > 0 ? at : null, nextNote: o.nextNote || "", nextMinutes: Number(o.nextMinutes) || 60, tz: o.tz || "",
    moderate: o.moderate !== "0",
    agenda, speakers: parseList(o.speakers, speakerRow, 12),
    agendaNow: Number.isInteger(nowIdx) && nowIdx >= 0 && nowIdx < agenda.length ? nowIdx : null,
    ctaLive: o.ctaLive || null
  };
}
const putSetting = (env, room, k, v) => env.DB.prepare("INSERT INTO settings (room, k, v) VALUES (?, ?, ?) ON CONFLICT(room, k) DO UPDATE SET v = excluded.v").bind(room, k, v);

async function qaList(env, room, states, limit) {
  const marks = states.map(() => "?").join(",");
  const { results } = await env.DB.prepare(
    "SELECT q.id, q.name, q.text, q.state, q.created, (SELECT COUNT(*) FROM qvotes v WHERE v.question_id = q.id) AS votes FROM questions q WHERE q.room = ? AND q.state IN (" + marks + ") ORDER BY votes DESC, q.created ASC LIMIT " + limit
  ).bind(room, ...states).all();
  return results;
}

async function viewerState(env, room) {
  const r = await env.DB.prepare("SELECT live_item, featured, rev FROM rooms WHERE room = ?").bind(room).first();
  const s = await readSettings(env, room);
  let live = null, featured = null, cta = null;
  if (r && r.live_item) {
    const row = await env.DB.prepare("SELECT * FROM items WHERE id = ? AND room = ?").bind(r.live_item, room).first();
    if (row) live = shapeItem(row, row.type === "card" ? null : await counts(env, row.id), false);
  }
  if (r && r.featured) {
    const q = await env.DB.prepare("SELECT id, name, text FROM questions WHERE id = ? AND room = ?").bind(r.featured, room).first();
    if (q) featured = q;
  }
  if (s.ctaLive) {
    const row = await env.DB.prepare("SELECT * FROM items WHERE id = ? AND room = ? AND type = 'cta'").bind(s.ctaLive, room).first();
    if (row) cta = { id: row.id, label: row.title, ...ctaOf(row) };
  }
  const qa = (await qaList(env, room, Q_PUBLIC, 60)).map((q) => ({ id: q.id, name: q.name || "", text: q.text, state: q.state, votes: q.votes }));
  return { live, featured, cta, qa, moderate: s.moderate, agenda: { items: s.agenda, speakers: s.speakers, now: s.agendaNow }, rev: r ? r.rev : 0 };
}

async function handleApi(req, env, url, ctx) {
  await ensureSchema(env);
  const path = url.pathname;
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
  const room = clean(url.searchParams.get("room") || body.room, 40);
  if (!roomOk(room)) return bad("Missing or invalid room");

  // ---------- viewers ----------
  if (path === "/api/state" && req.method === "GET") {
    seen(room, clean(url.searchParams.get("v"), 40));
    // all viewers poll this every few seconds: answer from a 1 s edge cache to spare the database
    const cache = caches.default;
    const key = new Request(url.origin + "/api/state?room=" + encodeURIComponent(room));
    const hit = await cache.match(key);
    if (hit) return hit;
    const res = json(await viewerState(env, room), 200, { "cache-control": "public, max-age=1" });
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  }
  if (path === "/api/info" && req.method === "GET") {
    const s = await readSettings(env, room);
    return json({ nextClass: s.nextClass, nextNote: s.nextNote, nextMinutes: s.nextMinutes, tz: s.tz });
  }
  if (path === "/api/vote" && req.method === "POST") {
    const voter = clean(body.voter, 40), option = Number(body.option), itemId = clean(body.item, 32);
    if (!voter || !Number.isInteger(option) || option < 0 || option > 20) return bad("Invalid vote");
    const row = await env.DB.prepare("SELECT type, state, options FROM items WHERE id = ? AND room = ?").bind(itemId, room).first();
    if (!row || row.type === "card" || row.type === "cta") return bad("Nothing to vote on", 404);
    if (row.state !== "live") return bad("Voting is closed", 409);
    const max = row.type === "rating" ? 5 : JSON.parse(row.options || "[]").length;
    if (option >= max) return bad("Invalid option");
    await env.DB.prepare("INSERT INTO votes (item_id, voter, option, created) VALUES (?, ?, ?, ?) ON CONFLICT(item_id, voter) DO UPDATE SET option = excluded.option, created = excluded.created").bind(itemId, voter, option, Date.now()).run();
    return json({ ok: true, counts: await counts(env, itemId) });
  }
  if (path === "/api/ask" && req.method === "POST") {
    const text = clean(body.text, 280), name = clean(body.name, 40), voter = clean(body.voter, 40);
    if (text.length < 3) return bad("Question is too short");
    if (voter) {
      const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM questions WHERE room = ? AND voter = ? AND created > ?").bind(room, voter, Date.now() - 20000).first();
      if (recent && recent.n > 0) return bad("Please wait a few seconds before asking again", 429);
    }
    const s = await readSettings(env, room);
    const id = newId(), state = s.moderate ? "pending" : "new";
    await env.DB.prepare("INSERT INTO questions (id, room, voter, name, text, state, created) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, room, voter, name, text, state, Date.now()).run();
    return json({ ok: true, id, pending: state === "pending" });
  }
  if (path === "/api/upvote" && req.method === "POST") {
    // one vote per viewer and question; on:false takes it back
    const voter = clean(body.voter, 40), id = clean(body.id, 32);
    if (!voter) return bad("Invalid vote");
    const q = await env.DB.prepare("SELECT state FROM questions WHERE id = ? AND room = ?").bind(id, room).first();
    if (!q || !Q_PUBLIC.includes(q.state)) return bad("Question not found", 404);
    if (body.on === false) await env.DB.prepare("DELETE FROM qvotes WHERE question_id = ? AND voter = ?").bind(id, voter).run();
    else await env.DB.prepare("INSERT INTO qvotes (question_id, voter, created) VALUES (?, ?, ?) ON CONFLICT(question_id, voter) DO NOTHING").bind(id, voter, Date.now()).run();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM qvotes WHERE question_id = ?").bind(id).first();
    return json({ ok: true, votes: n ? n.n : 0 });
  }
  if (path === "/api/cta-click" && req.method === "POST") {
    // counted once per viewer (the votes table, option 0)
    const voter = clean(body.voter, 40), itemId = clean(body.item, 32);
    if (!voter) return bad("Invalid click");
    const row = await env.DB.prepare("SELECT id FROM items WHERE id = ? AND room = ? AND type = 'cta'").bind(itemId, room).first();
    if (!row) return bad("Not found", 404);
    await env.DB.prepare("INSERT INTO votes (item_id, voter, option, created) VALUES (?, ?, 0, ?) ON CONFLICT(item_id, voter) DO NOTHING").bind(itemId, voter, Date.now()).run();
    return json({ ok: true });
  }

  if (path === "/api/vods" && req.method === "GET") {
    const { results } = await env.DB.prepare("SELECT url, title, until FROM vods WHERE room = ? AND visible = 1 AND (until IS NULL OR until > ?)").bind(room, Date.now()).all();
    return json({ vods: results });
  }
  if (path === "/api/chapters" && req.method === "GET") {
    const { results } = await env.DB.prepare("SELECT id, session, t, title FROM chapters WHERE room = ? ORDER BY session DESC, t ASC LIMIT 500").bind(room).all();
    const sessions = [];
    for (const c of results) {
      let s = sessions[sessions.length - 1];
      if (!s || s.session !== c.session) { s = { session: c.session, chapters: [] }; sessions.push(s); }
      s.chapters.push({ id: c.id, t: c.t, title: c.title });
    }
    return json({ sessions });
  }

  // ---------- host ----------
  if (path === "/api/host/settings" && req.method === "POST") {
    // next webinar: start time (ms since 1970, or null to clear), the topic, length in minutes
    const at = body.nextClass == null || body.nextClass === "" ? null : Math.round(Number(body.nextClass));
    if (at !== null && !(at > 0)) return bad("Pick a date and time");
    const mins = Math.min(600, Math.max(15, Math.round(Number(body.nextMinutes) || 60)));
    await env.DB.batch([putSetting(env, room, "nextClass", at === null ? "" : String(at)), putSetting(env, room, "nextNote", clean(body.nextNote, 120)), putSetting(env, room, "nextMinutes", String(mins)), putSetting(env, room, "tz", clean(body.tz, 60))]);
    return json({ ok: true, ...(await readSettings(env, room)) });
  }
  if (path === "/api/host/program" && req.method === "POST") {
    // agenda and speakers, saved together
    const agenda = (Array.isArray(body.agenda) ? body.agenda : []).map(agendaRow).filter(Boolean).slice(0, 30);
    const speakers = (Array.isArray(body.speakers) ? body.speakers : []).map(speakerRow).filter(Boolean).slice(0, 12);
    const s = await readSettings(env, room);
    const stmts = [putSetting(env, room, "agenda", JSON.stringify(agenda)), putSetting(env, room, "speakers", JSON.stringify(speakers))];
    if (s.agendaNow !== null && s.agendaNow >= agenda.length) stmts.push(putSetting(env, room, "agendaNow", ""));
    await env.DB.batch(stmts);
    await bump(env, room);
    return json({ ok: true, ...(await readSettings(env, room)) });
  }
  if (path === "/api/host/agenda-now" && req.method === "POST") {
    // which agenda point is on now (null = none)
    const s = await readSettings(env, room);
    const i = body.index == null ? null : Number(body.index);
    if (i !== null && !(Number.isInteger(i) && i >= 0 && i < s.agenda.length)) return bad("Unknown agenda point");
    await putSetting(env, room, "agendaNow", i === null ? "" : String(i)).run();
    await bump(env, room);
    return json({ ok: true, agendaNow: i });
  }
  if (path === "/api/host/moderate" && req.method === "POST") {
    await putSetting(env, room, "moderate", body.on ? "1" : "0").run();
    return json({ ok: true, moderate: !!body.on });
  }
  if (path === "/api/host/cta" && req.method === "POST") {
    // show one call-to-action to viewers (item id), or none (null)
    const itemId = body.item ? clean(body.item, 32) : null;
    if (itemId) {
      const row = await env.DB.prepare("SELECT id FROM items WHERE id = ? AND room = ? AND type = 'cta'").bind(itemId, room).first();
      if (!row) return bad("Button not found", 404);
    }
    await putSetting(env, room, "ctaLive", itemId || "").run();
    await bump(env, room);
    return json({ ok: true });
  }
  if (path === "/api/host/chapter" && req.method === "POST") {
    const session = Math.round(Number(body.session)), t = Math.round(Number(body.t)), title = clean(body.title, 80);
    if (!Number.isFinite(session) || session <= 0) return bad("Unknown webinar session");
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
  if (path === "/api/host/chapter-delete" && req.method === "POST") {
    await env.DB.prepare("DELETE FROM chapters WHERE id = ? AND room = ?").bind(clean(body.id, 32), room).run();
    return json({ ok: true });
  }
  if (path === "/api/host/overview" && req.method === "GET") {
    const r = await env.DB.prepare("SELECT live_item, featured FROM rooms WHERE room = ?").bind(room).first() || {};
    const { results: rows } = await env.DB.prepare("SELECT * FROM items WHERE room = ? ORDER BY created DESC LIMIT 100").bind(room).all();
    const items = [];
    for (const row of rows) items.push(shapeItem(row, row.type === "card" ? null : await counts(env, row.id), true));
    const qs = await qaList(env, room, ["pending", "new", "featured"], 200);
    const arch = await env.DB.prepare("SELECT COUNT(*) AS n FROM questions WHERE room = ? AND state IN ('answered', 'hide')").bind(room).first();
    const s = await readSettings(env, room);
    return json({ live: r.live_item || null, featured: r.featured || null, items, questions: qs, doneCount: arch ? arch.n : 0, watching: watching(room), settings: s });
  }
  if (path === "/api/host/item" && req.method === "POST") {
    const type = clean(body.type, 10);
    if (!TYPES.includes(type)) return bad("Unknown type");
    const title = clean(body.title, type === "cta" ? 40 : 140);
    if (!title) return bad(type === "cta" ? "Add the button text" : "Add a title");
    let options = Array.isArray(body.options) ? body.options.map((o) => clean(o, 80)).filter(Boolean).slice(0, 8) : [];
    if ((type === "poll" || type === "quiz") && options.length < 2) return bad("Add at least two answers");
    if (type === "rating" || type === "card") options = [];
    if (type === "cta") {
      const link = clean(body.url, 500);
      if (!linkOk(link)) return bad("Add a link that starts with https://");
      options = [link];
    }
    let correct = null;
    if (type === "quiz") { correct = Number(body.correct); if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) return bad("Pick the right answer"); }
    const id = newId();
    await env.DB.prepare("INSERT INTO items (id, room, type, title, body, options, correct, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, room, type, title, cleanLines(body.body, type === "cta" ? 160 : 1200), JSON.stringify(options), correct, Date.now()).run();
    return json({ ok: true, id });
  }
  if (path === "/api/host/live" && req.method === "POST") {
    // put an item on viewers' screens (null = clear). The previous live item is closed.
    const itemId = body.item ? clean(body.item, 32) : null;
    const cur = await env.DB.prepare("SELECT live_item FROM rooms WHERE room = ?").bind(room).first();
    const stmts = [];
    if (cur && cur.live_item && cur.live_item !== itemId) stmts.push(env.DB.prepare("UPDATE items SET state = CASE WHEN state = 'live' THEN 'closed' ELSE state END WHERE id = ?").bind(cur.live_item));
    if (itemId) {
      const row = await env.DB.prepare("SELECT id, type FROM items WHERE id = ? AND room = ?").bind(itemId, room).first();
      if (!row) return bad("Item not found", 404);
      if (row.type === "cta") return bad("Show buttons with /api/host/cta");
      stmts.push(env.DB.prepare("UPDATE items SET state = 'live' WHERE id = ?").bind(itemId));
    }
    stmts.push(env.DB.prepare("INSERT INTO rooms (room, live_item, rev) VALUES (?, ?, 1) ON CONFLICT(room) DO UPDATE SET live_item = excluded.live_item, rev = rev + 1").bind(room, itemId));
    await env.DB.batch(stmts);
    return json({ ok: true });
  }
  if (path === "/api/host/close" && req.method === "POST") {
    // stop voting but keep the results on screen
    await env.DB.prepare("UPDATE items SET state = 'closed' WHERE id = ? AND room = ? AND state = 'live'").bind(clean(body.item, 32), room).run();
    await bump(env, room);
    return json({ ok: true });
  }
  if (path === "/api/host/reveal" && req.method === "POST") {
    await env.DB.prepare("UPDATE items SET state = 'revealed' WHERE id = ? AND room = ? AND type = 'quiz'").bind(clean(body.item, 32), room).run();
    await bump(env, room);
    return json({ ok: true });
  }
  if (path === "/api/host/delete" && req.method === "POST") {
    const itemId = clean(body.item, 32);
    const s = await readSettings(env, room);
    const stmts = [
      env.DB.prepare("DELETE FROM votes WHERE item_id = ?").bind(itemId),
      env.DB.prepare("DELETE FROM items WHERE id = ? AND room = ?").bind(itemId, room),
      env.DB.prepare("UPDATE rooms SET live_item = NULL, rev = rev + 1 WHERE room = ? AND live_item = ?").bind(room, itemId)
    ];
    if (s.ctaLive === itemId) stmts.push(putSetting(env, room, "ctaLive", ""));
    await env.DB.batch(stmts);
    await bump(env, room);
    return json({ ok: true });
  }
  if (path === "/api/host/question" && req.method === "POST") {
    // action: approve | feature | unfeature | answered | hide
    const id = clean(body.id, 32), action = clean(body.action, 12);
    if (action === "feature") {
      await env.DB.batch([
        env.DB.prepare("UPDATE questions SET state = 'featured' WHERE id = ? AND room = ?").bind(id, room),
        env.DB.prepare("INSERT INTO rooms (room, featured, rev) VALUES (?, ?, 1) ON CONFLICT(room) DO UPDATE SET featured = excluded.featured, rev = rev + 1").bind(room, id)
      ]);
    } else if (["approve", "unfeature", "answered", "hide"].includes(action)) {
      const state = action === "approve" || action === "unfeature" ? "new" : action;
      await env.DB.batch([
        env.DB.prepare("UPDATE questions SET state = ? WHERE id = ? AND room = ?").bind(state, id, room),
        env.DB.prepare("UPDATE rooms SET featured = NULL WHERE room = ? AND featured = ?").bind(room, id)
      ]);
      await bump(env, room);
    } else return bad("Unknown action");
    return json({ ok: true });
  }
  if (path === "/api/host/archive-questions" && req.method === "POST") {
    // start fresh: every question so far moves to the archive (viewers no longer see them)
    await env.DB.batch([
      env.DB.prepare("UPDATE questions SET state = 'archived' WHERE room = ? AND state != 'archived'").bind(room),
      env.DB.prepare("UPDATE rooms SET featured = NULL, rev = rev + 1 WHERE room = ?").bind(room)
    ]);
    return json({ ok: true });
  }
  if (path === "/api/host/questions-export" && req.method === "GET") {
    // all questions with their votes, newest first, for after the webinar
    const { results } = await env.DB.prepare(
      "SELECT q.name, q.text, q.state, q.created, (SELECT COUNT(*) FROM qvotes v WHERE v.question_id = q.id) AS votes FROM questions q WHERE q.room = ? ORDER BY q.created DESC LIMIT 2000"
    ).bind(room).all();
    return json({ questions: results });
  }
  return bad("Not found", 404);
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
    const page = { "/": "class.html", "/webinar": "class.html", "/class.html": "class.html", "/studio": "studio.html", "/studio.html": "studio.html" }[url.pathname];
    if (page) {
      /* Pages are built into this file by build_site.py; a page uploaded to D1 (POST /api/admin/page) overrides it. */
      let html = PAGES[page];
      try { const row = await env.DB.prepare("SELECT html FROM pages WHERE name = ?").bind(page).first(); if (row) html = row.html; } catch (e) {}
      if (html) return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": page === "studio.html" ? "noindex" : "all" } });
      return new Response("This page is missing.", { status: 503 });
    }
    return new Response("Not found", { status: 404 });
  }
};
