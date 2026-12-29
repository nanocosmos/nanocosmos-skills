#!/usr/bin/env node
// Your organisations at a glance, and read-only access links for them.
// Node 18+, no dependencies. Run through readonly_orgs.sh (loads .env).
//
// Works with YOUR OWN organisation API keys (Dashboard -> Organisation ->
// API Access). No other credential is used.
//
//   bash scripts/readonly_orgs.sh list  [--keys-file F] [--streams N]
//   bash scripts/readonly_orgs.sh users [--keys-file F]
//   bash scripts/readonly_orgs.sh mint  [--keys-file F] [--days N] [--out FILE] [--page URL]
//
//   --keys-file F  one organisation API key per line (# comments allowed), "-"
//                  reads stdin. Keep the file outside any repository, mode 600.
//                  Without it: BINTU_API_KEY from the environment or .env (one
//                  organisation).
//   list           per organisation: name, hash, enabled/trial, its read-only
//                  user, and the N latest streams (default 3)
//   users          per organisation: every user with role and verified flag
//   mint           one read-only access token per organisation and the link to
//                  the stream overview page that carries them:
//                    --days N    lifetime, default 1 (max 365)
//                    --out FILE  where the link goes, mode 600
//                                (default ~/.config/nanocosmos/orga-streams-url.txt)
//                    --page URL  overview page the link opens
//                                (default: OVERVIEW_PAGE_URL, else orga-streams.html)
//
// How a read-only token is made: the token service mints from the API key with
// "iss" set to the id of a user with the role read only (nanoReadOnly), so the
// token carries that user's read-only rights (bintu and metrics audiences).
// Without "iss" a token would carry the full rights of the API key; this script
// never mints one. An organisation without a read-only user gets no token:
// invite one in the Dashboard (e.g. support-ro@your-domain), then run it again.
// A token cannot be shortened once minted; deleting the read-only user
// invalidates every token minted for it.
//
// Exit codes: 0 ok (mint: also when some organisations lack a read-only user,
// with a warning); 1 usage error, nothing minted, or a mint/check failed.
// Keys and tokens are never printed.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Hosts: readonly_orgs.sh sources env.sh, which exports BINTU_API_URL and CTS_API_URL
// (the standard hosts unless the .env or the environment names others).
const API = (process.env.BINTU_API_URL || "https://bintu.nanostream.cloud").replace(/\/+$/, "");
const CTS = (process.env.CTS_API_URL || "https://token.nanostream.cloud").replace(/\/+$/, "") + "/bintu/token";

async function call(url, headers, body) {
  const r = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  let b = null;
  try { b = await r.json(); } catch { /* not JSON */ }
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(b && ((b.error && b.error.message) || b.message)) || ""}`.trim());
  return b;
}

export function readKeys(file) {
  if (!file) return process.env.BINTU_API_KEY ? [process.env.BINTU_API_KEY] : [];
  const text = fs.readFileSync(file === "-" ? 0 : file, "utf8");
  const keys = [];
  for (const line of text.split(/\r?\n/)) {
    const k = line.split("#")[0].trim();
    if (k && !keys.includes(k)) keys.push(k);
  }
  return keys;
}

// Which read-only user to use: a "+ro@" address, then "support...", then verified.
function rank(u) {
  const e = String(u.email || "").toLowerCase();
  return (e.includes("+ro@") ? 0 : e.startsWith("support") ? 1 : 2) * 2 + (u.verified ? 0 : 1);
}
export function readonlyUser(users) {
  const ro = (Array.isArray(users) ? users : []).filter((u) => u.permission === "nanoReadOnly");
  ro.sort((a, b) => rank(a) - rank(b));
  return ro[0] || null;
}

async function orgOverview(key, n) {
  const h = { "x-bintu-apikey": key };
  const out = { org: {}, ro: null, users: [], streams: [], error: null };
  try {
    out.org = (await call(`${API}/organisation`, h)) || {};
    out.users = (await call(`${API}/user`, h)) || [];
    out.ro = readonlyUser(out.users);
    if (n) {
      const st = await call(`${API}/stream?quantity=${n}&offset=0&order=DESC`, h);
      out.streams = Array.isArray(st) ? st : [];
    }
  } catch (e) { out.error = String(e.message).slice(0, 100); }
  return out;
}

// At most `limit` organisations at a time.
async function overviews(keys, n, limit = 8) {
  const res = new Array(keys.length);
  let next = 0;
  async function worker() { while (next < keys.length) { const i = next++; res[i] = await orgOverview(keys[i], n); } }
  await Promise.all(Array.from({ length: Math.min(limit, keys.length) }, worker));
  return res;
}

const label = (o, i) => `${o.org.hash || "?"}  ${String(o.org.name || "").trim() || `key ${i + 1}`}`;
const nameOf = (o) => String(o.org.name || "").trim().toLowerCase();

export async function cmdList(keys, n) {
  const res = (await overviews(keys, n)).map((o, i) => [i, o]).sort((a, b) => nameOf(a[1]).localeCompare(nameOf(b[1])));
  let ok = 0;
  for (const [i, o] of res) {
    if (o.error) { console.log(`\nkey ${i + 1}  error: ${o.error}`); continue; }
    const flags = [o.org.isEnabled ? "enabled" : "DISABLED", ...(o.org.trial ? ["trial"] : [])];
    const ro = o.ro ? `read-only user: ${o.ro.email}` : "NO read-only user (no token)";
    if (o.ro) ok++;
    console.log(`\n${label(o, i)}  [${flags.join(", ")}]  created ${String(o.org.created_at || "").slice(0, 10)}  ${ro}`);
    for (const s of o.streams) {
      const name = (s.ingest && s.ingest.rtmp && s.ingest.rtmp.streamname) || s.id;
      console.log(`    ${String(name).padEnd(14)} ${String(s.state || "").padEnd(9)} ${String(s.type || "").padEnd(12)} ${String(s.updatedAt || "").slice(0, 16).replace("T", " ")}`);
    }
    if (n && !o.streams.length) console.log("    (no streams)");
  }
  console.log(`\n${ok} of ${keys.length} organisations can get a read-only token.`);
  return 0;
}

export async function cmdUsers(keys) {
  for (const [i, o] of (await overviews(keys, 0)).entries()) {
    if (o.error) { console.log(`key ${i + 1}\terror: ${o.error}`); continue; }
    for (const u of [...o.users].sort((a, b) => String(a.permission).localeCompare(String(b.permission)))) {
      console.log([label(o, i), u.permission, u.id, u.email, u.verified ? "" : "UNVERIFIED"].join("\t"));
    }
  }
  return 0;
}

async function mintOne(key, days, note) {
  const o = await orgOverview(key, 0);
  const lab = label(o, 0);
  if (o.error) return { lab, msg: `error: ${o.error}` };
  if (!o.ro) return { lab, missing: true, msg: "no read-only user (nanoReadOnly) - no token" };
  const exp = Math.floor(Date.now() / 1000) + days * 86400;
  const res = await call(CTS, { "x-bintu-apikey": key }, { exp, aud: ["bintu", "metrics"], iss: String(o.ro.id), custom: note });
  const tok = (res && res.data && res.data.token) || (res && res.token);
  if (!tok) return { lab, msg: "error: the token service returned no token" };
  const t = { "x-bintu-token": tok };
  await call(`${API}/organisation`, t);
  await call(`${API}/stream?quantity=1&offset=0`, t);
  return { lab, tok, msg: `ok  read-only as ${o.ro.email}` };
}

export async function cmdMint(keys, days, out, page, note = "readonly_orgs") {
  if (!(days >= 1 && days <= 365)) { console.error("error: --days must be 1..365"); return 1; }
  const tokens = [], missing = [], failed = [];
  for (const k of keys) {
    let r;
    try { r = await mintOne(k, days, note); } catch (e) { r = { lab: "?", msg: `error: ${String(e.message).slice(0, 100)}` }; }
    console.error(`${r.lab}  ${r.msg}`);
    if (r.tok) tokens.push(r.tok);
    else (r.missing ? missing : failed).push(r.lab.split(" ")[0]);
  }
  if (tokens.length) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, `${page}#tokens=${tokens.join(",")}\n`, { mode: 0o600 });
    fs.chmodSync(out, 0o600);
    console.error(`wrote ${tokens.length} token(s), valid ${days} day(s), to ${out}`);
  }
  if (missing.length) console.error(`no read-only user (invite one with role nanoReadOnly): ${missing.join(" ")}`);
  if (failed.length) { console.error(`failed: ${failed.join(" ")}`); return 1; }
  if (!tokens.length) { console.error(`error: no token minted - nothing written, ${out} left unchanged`); return 1; }
  return 0;
}

async function main(argv) {
  const cmd = argv[0], a = argv.slice(1);
  if (!["list", "users", "mint"].includes(cmd)) {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1).filter((l) => l.startsWith("//"));
    console.log(head.map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
    return ["-h", "--help"].includes(cmd) ? 0 : 1;
  }
  const opt = (name, def) => { const i = a.indexOf(name); return i >= 0 && i + 1 < a.length ? a[i + 1] : def; };
  const keys = readKeys(opt("--keys-file"));
  if (!keys.length) { console.error("error: no API key (--keys-file, or BINTU_API_KEY in the environment / .env)"); return 1; }
  if (cmd === "list") return cmdList(keys, parseInt(opt("--streams", "3"), 10));
  if (cmd === "users") return cmdUsers(keys);
  const cfg = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
  const out = opt("--out", path.join(cfg, "nanocosmos", "orga-streams-url.txt"));
  const page = opt("--page", process.env.OVERVIEW_PAGE_URL || "orga-streams.html");
  return cmdMint(keys, parseInt(opt("--days", "1"), 10), out, page);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  main(process.argv.slice(2)).then((rc) => process.exit(rc), (e) => { console.error(`error: ${e.message}`); process.exit(1); });
}
