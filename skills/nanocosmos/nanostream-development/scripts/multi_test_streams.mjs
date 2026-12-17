#!/usr/bin/env node
// Run several live test streams at once: create the streams in bintu (or take
// existing ones), send one ffmpeg test stream into each, wait until bintu
// reports them live, then open the multiplayer page with all of them.
// Node 18+ (built-in fetch), no dependencies; needs ffmpeg in PATH.
//
// Usage: node multi_test_streams.mjs [options] [COUNT | stream name ...]
//
//   --count N        number of streams to create (default 5; a bare number as
//                    the only argument does the same); ignored when
//                    stream names are given
//   --input INPUT    what to send (default testsrc): testsrc, cnn, tagesschau,
//                    greenscreen, bluescreen, bluescreen-bad, a file or a URL
//   --size WxH       video size (default 320x240)
//   --fps N          frame rate (default 25; GOP is fixed at 2 seconds)
//   --bitrate RATE   video bitrate (default 300k)
//   --tag TAG        stream tag for created streams (repeatable; default multi-test)
//   --host HOST      ingest host for given stream names: stream (default,
//                    passthrough) or vtrans (transcoding / ABR)
//   --ingest BASE    RTMP ingest base URL, e.g. rtmp://host/live (overrides
//                    --host and the ingest URL of created streams)
//   --duration SECS  stop all streams after SECS seconds (default: until Ctrl-C)
//   --wait SECS      how long to wait for all streams to be live (default 60)
//   --no-open        don't open the multiplayer, only print its URL
//   --dry-run        print the requests and ffmpeg commands, send nothing
//   --help           show this help
//
// Creating streams needs an access token (NANO_API_TOKEN, preferred) or your
// organisation's API key (BINTU_API_KEY): from the environment, else from the first
// .env found among <skills repo root>/.env, <script dir>/.env,
// <script dir>/../.env, ~/.config/nanocosmos/.env, ./.env
// (NANOCOSMOS_ENV_FILE=<path> makes that file the only one read).
// Existing stream names need no credential.
//
// Examples:
//   node multi_test_streams.mjs                       # 5 new streams, 320x240
//   node multi_test_streams.mjs 3                     # 3 new streams
//   node multi_test_streams.mjs --count 3 --duration 600
//   node multi_test_streams.mjs --input cnn XXXXX-AAAAA XXXXX-BBBBB
//
// ffmpeg logs go to a temporary folder (printed at start). Ctrl-C stops all.

import { spawn, execFileSync } from "node:child_process";
import { existsSync, readFileSync, mkdtempSync, openSync } from "node:fs";
import { tmpdir, homedir, platform } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const API_URL = (process.env.BINTU_API_URL || "https://bintu.nanostream.cloud").replace(/\/$/, "");
const MULTIPLAYER = "https://web.pages.gitlab.nanocosmos.cloud/multiplayer/multiplayer.html";
const MP_ENV = process.env.MULTIPLAYER_ENV || "prod";
const VOD = "https://bintu-vod-eu-02-ak.nanocosmos.de/testvideos";
const PRESETS = {
  cnn: `${VOD}/news/cnn-rep-720.mp4`,
  tagesschau: `${VOD}/news/tagesschau24.mp4`,
  greenscreen: `${VOD}/chromakey/nano/Foreground/Green_Female_Red_New_Nano_Key1.mp4`,
  bluescreen: `${VOD}/chromakey/nano/Foreground/Blue_Male_White_New_Nano_Key4.mp4`,
  "bluescreen-bad": `${VOD}/chromakey/nano/Foreground/fg.mp4`,
};
const HOSTS = {
  stream: "rtmp://bintu-stream.nanocosmos.de/live",
  vtrans: "rtmp://bintu-vtrans.nanocosmos.de/live",
};

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    count: { type: "string", default: "5" },
    input: { type: "string", default: "testsrc" },
    size: { type: "string", default: "320x240" },
    fps: { type: "string", default: "25" },
    bitrate: { type: "string", default: "300k" },
    tag: { type: "string", multiple: true },
    host: { type: "string", default: "stream" },
    ingest: { type: "string" },
    duration: { type: "string" },
    wait: { type: "string", default: "60" },
    "no-open": { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
    help: { type: "boolean", default: false },
  },
});

if (opt.help) {
  const lines = readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1);
  console.log(lines.slice(0, lines.findIndex((l) => !l.startsWith("//"))).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(0);
}
// A bare number is the count: node multi_test_streams.mjs 5
let names = positionals;
if (names.length === 1 && /^\d+$/.test(names[0])) { opt.count = names[0]; names = []; }
const die = (msg) => { console.error(`error: ${msg}`); process.exit(1); };
if (!HOSTS[opt.host]) die(`unknown host '${opt.host}' (use stream or vtrans, or --ingest BASE)`);
const base = opt.ingest?.replace(/\/$/, "");
const tags = opt.tag?.length ? opt.tag : ["multi-test"];
const fps = Number(opt.fps);

// ---- credential (same lookup as create_stream.sh) ----------------------------
function credential() {
  let key = process.env.BINTU_API_KEY, token = process.env.NANO_API_TOKEN;
  if (!key && !token) {
    const files = process.env.NANOCOSMOS_ENV_FILE ? [process.env.NANOCOSMOS_ENV_FILE] : [
      join(SCRIPT_DIR, "../../.env"), join(SCRIPT_DIR, ".env"), join(SCRIPT_DIR, "../.env"),
      join(process.env.XDG_CONFIG_HOME || join(homedir(), ".config"), "nanocosmos/.env"),
      join(process.cwd(), ".env"),
    ];
    const file = files.find((f) => existsSync(f));
    if (file) {
      const read = (name) => [...readFileSync(file, "utf8").matchAll(new RegExp(`^${name}=(.*)$`, "gm"))]
        .map((m) => m[1].replace(/["'\r]/g, "")).pop();
      key = read("BINTU_API_KEY"); token = read("NANO_API_TOKEN");
    }
  }
  // Prefer the expiring access token over the never-expiring API key.
  if (token) return { "x-bintu-token": token };
  if (key) return { "x-bintu-apikey": key };
  die("neither BINTU_API_KEY nor NANO_API_TOKEN set or found in any .env\n" +
      "hint: put BINTU_API_KEY=<your organisation API key> into ~/.config/nanocosmos/.env");
}

async function createStream(auth) {
  const res = await fetch(`${API_URL}/stream`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", ...auth },
    body: JSON.stringify({ tags }),
  });
  const text = await res.text();
  if (!res.ok) die(`bintu answered HTTP ${res.status}\n${text}`);
  let d = JSON.parse(text);
  d = d.data ?? d;
  const rtmp = d.ingest?.rtmp ?? {};
  return {
    ingest: `${base || rtmp.url.replace(/\/$/, "")}/${rtmp.streamname}`,
    playout: d.playout?.rtmp?.[0]?.streamname || rtmp.streamname,
  };
}

// Keyless state read (no load on the token check), limited to 10 s.
async function state(name) {
  try {
    const res = await fetch(`${API_URL}/stream/${encodeURIComponent(name)}?profile=player`,
      { signal: AbortSignal.timeout(10_000) });
    return (await res.json()).state || "?";
  } catch { return "?"; }
}

function ffmpegArgs(out) {
  const src = PRESETS[opt.input] || opt.input;
  const input = src === "testsrc"
    ? ["-f", "lavfi", "-i", `testsrc=rate=${fps}:size=${opt.size},format=yuv420p`,
       "-f", "lavfi", "-i", "sine=frequency=150:sample_rate=48000:beep_factor=2"]
    : ["-stream_loop", "-1", "-i", src];   // loop files/URLs so every stream keeps running
  const gop = String(fps * 2);
  return ["-hide_banner", "-re", ...input,
    ...(opt.duration ? ["-t", opt.duration] : []),
    "-s", opt.size, "-r", String(fps),
    "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-profile:v", "baseline",
    "-b:v", opt.bitrate, "-maxrate", opt.bitrate, "-bufsize", opt.bitrate,
    "-g", gop, "-keyint_min", gop, "-sc_threshold", "0",
    "-c:a", "aac", "-b:a", "64k", "-ac", "2", "-ar", "48000",
    "-f", "flv", out];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- streams ---------------------------------------------------------------------
let streams;
if (names.length) {
  streams = names.map((n) => ({ ingest: `${base || HOSTS[opt.host]}/${n}`, playout: n }));
} else if (opt["dry-run"]) {
  console.log(`POST ${API_URL}/stream  (x${opt.count})\n${JSON.stringify({ tags })}`);
  streams = Array.from({ length: Number(opt.count) }, (_, i) =>
    ({ ingest: `${base || HOSTS[opt.host]}/XXXXX-NEW0${i + 1}`, playout: `XXXXX-NEW0${i + 1}` }));
} else {
  const auth = credential();
  streams = [];
  for (let i = 1; i <= Number(opt.count); i++) {
    streams.push(await createStream(auth));
    console.error(`created stream ${i}/${opt.count}: ${streams.at(-1).playout}`);
  }
}

const mpUrl = `${MULTIPLAYER}?streams=${streams.map((s) => s.playout).join(",")}&env=${MP_ENV}`;

if (opt["dry-run"]) {
  for (const s of streams) console.log(["ffmpeg", ...ffmpegArgs(s.ingest)].map((a) => /[\s=:&]/.test(a) ? `'${a}'` : a).join(" "));
  console.log(`multiplayer: ${mpUrl}`);
  process.exit(0);
}

try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { die("ffmpeg not found in PATH"); }

// ---- one ffmpeg per stream --------------------------------------------------------
const logdir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), "nanostream-multi."));
const procs = streams.map((s) => {
  const log = openSync(join(logdir, `${s.playout}.log`), "w");
  const p = spawn("ffmpeg", ffmpegArgs(s.ingest), { stdio: ["ignore", log, log] });
  p.on("exit", (code) => { p.exited = true; p.code = code; });
  return p;
});
console.error(`sending ${procs.length} streams (${opt.input}, ${opt.size}, ${fps} fps, ${opt.bitrate}); logs in ${logdir}`);

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const p of procs) if (!p.exited) p.kill("SIGTERM");
  console.error(`stopped ${procs.length} streams (logs: ${logdir})`);
  setTimeout(() => process.exit(code), 500);
}
process.on("SIGINT", () => stop(130));
process.on("SIGTERM", () => stop(143));

// ---- wait until bintu reports every stream live (every 4 s) ----------------------
const start = Date.now();
for (;;) {
  const dead = streams.findIndex((_, i) => procs[i].exited);
  if (dead >= 0) {
    const log = readFileSync(join(logdir, `${streams[dead].playout}.log`), "utf8").trim().split("\n").slice(-5).join("\n");
    console.error(`error: ffmpeg for ${streams[dead].playout} exited:\n${log}`);
    stop(1);
    await sleep(1000);
  }
  const states = [];
  for (const s of streams) states.push(await state(s.playout));   // one request at a time
  const live = states.filter((x) => x === "live").length;
  console.error(`live ${live}/${streams.length}: ${streams.map((s, i) => `${s.playout}=${states[i]}`).join(" ")}`);
  if (live === streams.length) break;
  if (Date.now() - start >= Number(opt.wait) * 1000) {
    console.error(`warning: not all streams are live after ${opt.wait}s; opening the multiplayer anyway`);
    break;
  }
  await sleep(4000);
}

console.log(`multiplayer: ${mpUrl}`);
if (!opt["no-open"]) {
  const cmd = platform() === "darwin" ? "open" : platform() === "win32" ? "explorer" : "xdg-open";
  spawn(cmd, [mpUrl], { stdio: "ignore", detached: true }).unref();
}
console.error("streams running; Ctrl-C to stop");

await Promise.all(procs.map((p) => p.exited ? null : new Promise((r) => p.on("exit", r))));
if (!stopping) console.error(`all streams ended (logs: ${logdir})`);
