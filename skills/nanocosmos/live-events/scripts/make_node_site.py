#!/usr/bin/env python3
"""Turn the built Cloudflare Worker (OUTPUT_DIR/worker.js) into site.mjs for Node hosting:
the own-computer server (core/local) or the Scaleway Function (core/scaleway). Works for every template.

Usage: python3 make_node_site.py OUTPUT_DIR/worker.js TARGET/site.mjs

Two Cloudflare-only parts are replaced; everything else runs unchanged:
1. the edge cache (for /api/state, and the wedding guestbook) -> a short cache in the server's memory
2. the page override read from the database -> pages are served as built (lets a database sleep)
"""
import sys

if len(sys.argv) != 3:
    sys.exit("usage: make_node_site.py worker.js site.mjs")
s = open(sys.argv[1], encoding="utf-8").read()

# The cooking class and the webinar cache /api/state inline; the wedding has a small cached() helper.
CACHES = [
    ("""    const cache = caches.default;
    const key = new Request(url.origin + "/api/state?room=" + encodeURIComponent(room));
    const hit = await cache.match(key);
    if (hit) return hit;
    const res = json(await viewerState(env, room), 200, { "cache-control": "public, max-age=1" });
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;""",
     """    const memo = (globalThis.__stateMemo ||= new Map());
    const hit = memo.get(room);
    if (hit && Date.now() - hit.t < 1000) return json(hit.data, 200, { "cache-control": "no-store" });
    const data = await viewerState(env, room);
    memo.set(room, { t: Date.now(), data });
    return json(data, 200, { "cache-control": "no-store" });"""),
    ("""  const cache = caches.default;
  const key = new Request(url.origin + path + "?room=" + encodeURIComponent(room));
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = json(await make(), 200, { "cache-control": "public, max-age=" + seconds });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;""",
     """  const memo = (globalThis.__memo ||= new Map()), k = path + "|" + room;
  const hit = memo.get(k);
  if (hit && Date.now() - hit.t < seconds * 1000) return json(hit.data, 200);
  const data = await make();
  memo.set(k, { t: Date.now(), data });
  return json(data, 200);"""),
]
done = 0
for old, new in CACHES:
    if s.count(old) == 1:
        s = s.replace(old, new)
        done += 1
if not done:
    sys.exit("make_node_site: edge cache block not found (worker.js template changed?)")
old = """      try { const row = await env.DB.prepare("SELECT html FROM pages WHERE name = ?").bind(page).first(); if (row) html = row.html; } catch (e) {}"""
if s.count(old) != 1:
    sys.exit("make_node_site: page override line not found (worker.js template changed?)")
s = s.replace(old, "")
if "caches." in s:
    sys.exit("make_node_site: worker.js still uses caches")
open(sys.argv[2], "w", encoding="utf-8").write(s)
print("Wrote " + sys.argv[2])
