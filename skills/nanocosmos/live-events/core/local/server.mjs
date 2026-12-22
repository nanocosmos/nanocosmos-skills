// Live event (cooking class, webinar, wedding ...): the website, studio and API, running on your own computer.
// Start:  node server.mjs        (needs Node 22.13 or newer; no npm install)
// Data:   site.db next to this file (copy it now and then as a backup).
// Settings: config.json next to this file ({ "port": 8787, "hostKey": "..." }), made on first start.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { D1Sqlite } from "./d1-sqlite.mjs";
import site from "./site.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const cfgFile = path.join(HERE, "config.json");
let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(cfgFile, "utf8")); } catch (_) {}
if (!cfg.hostKey) {
  cfg = { port: 8787, ...cfg, hostKey: "studio-" + crypto.randomBytes(9).toString("base64url") };
  fs.writeFileSync(cfgFile, JSON.stringify(cfg, null, 2) + "\n", { mode: 0o600 });
  console.log("\nNew host key (keep this safe, it unlocks your studio controls):\n  " + cfg.hostKey + "\nIt is saved in config.json.\n");
}
/* Port: the PORT environment variable, else "port" in config.json, else 8787. The start message says which. */
const portFrom = process.env.PORT ? "the PORT environment variable" : cfg.port ? "config.json" : "the default";
const port = Number(process.env.PORT || cfg.port || 8787);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error("The port " + JSON.stringify(process.env.PORT || cfg.port) + " (from " + portFrom + ") is not usable. Use a number from 1024 to 65535, for example 8787.");
  process.exit(1);
}
const env = { DB: new D1Sqlite(path.join(HERE, "site.db")), HOST_KEY: cfg.hostKey };
const ctx = { waitUntil: (p) => Promise.resolve(p).catch(() => {}), passThroughOnException() {} };

http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length && !["GET", "HEAD"].includes(req.method) ? Buffer.concat(chunks) : undefined;
    const proto = req.headers["x-forwarded-proto"] || "http";
    const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (v != null) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
    const r = await site.fetch(new Request(proto + "://" + host + req.url, { method: req.method, headers, body }), env, ctx);
    const out = {};
    r.headers.forEach((v, k) => { out[k] = v; });
    res.writeHead(r.status, out);
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    res.writeHead(500, { "content-type": "text/plain" });
    res.end("Server error: " + (e && e.message));
  }
}).on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    console.error("\nPort " + port + " (from " + portFrom + ") is already in use.");
    console.error("Most likely the live page server is already running in another Terminal window: use that one, or close it (Ctrl+C) and start again.");
    console.error("Or pick another port: set \"port\" in config.json (for example 8788), then start again and use the new port for the tunnel.");
  } else console.error("The server could not start: " + e.message);
  process.exit(1);
}).listen(port, "127.0.0.1", () => {
  console.log("Your live page is running (port " + port + ", from " + portFrom + ").");
  console.log("  Viewer page: http://localhost:" + port + "/");
  console.log("  Studio:      http://localhost:" + port + "/studio#key=" + encodeURIComponent(cfg.hostKey) + "   (opens unlocked; keep it private)");
  console.log("Public address (Tailscale), in a second Terminal window:  tailscale funnel --bg " + port);
  console.log("Keep this window open during the event. Stop with Ctrl+C.");
});
