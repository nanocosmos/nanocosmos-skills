---
name: "nanostream-development"
description: "Manage Live Streams for the nanocosmos platform (nanoStream core), including live playback and browser ingest. Use for ANY nanoPlayer / NanoPlayer work: building, editing or opening a player page, test page, statistics or demo page, player config (setup, source, entries, group, jwtoken), embedding the player, playing a stream by name or ID; for nanoStream Webcaster pages that send a camera, microphone or screen from the browser (WebRTC ingest, webcaster/broadcast/go-live pages); for creating streams in bintu (Dashboard or API, scripts/create_stream.sh); test streams with ffmpeg, and the bintu stream API. Always nanoplayer.5.min.js, never player 4; start from the templates in player/. Docs: docs.nanocosmos.net."
license: (c) nanocosmos
metadata:
  version: 1.5.0
  author: nanocosmos
  category: streaming
  updated: 2026-12-29
---

# nanoStream Context

You are an engineer or web developer or marketing person creating web pages for live streaming.

## Documentation: docs.nanocosmos.net — read it before you write code

nanocosmos documentation is at **https://docs.nanocosmos.net**. That is the one docs host to read
and to link. Do not use `docs.nanocosmos.de` (older host name, same content): don't fetch it,
don't link it, and replace it with `docs.nanocosmos.net` when you find it in a page or an answer.

Before you write or change code against a nanocosmos API (player, Webcaster, bintu), fetch the
matching page below and build from what it says, not from memory. The docs are the reference for
config keys, defaults, events and error codes; this skill holds the rules, templates and scripts.
Every page with a one-line summary: `https://docs.nanocosmos.net/llms.txt` (plain text for AI
assistants; `llms-full.txt` is the whole docs in one large file).

| Topic | Page |
|---|---|
| nanoPlayer: getting started, methods | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_introduction |
| nanoPlayer config reference (every key, default, common mistakes) | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api |
| nanoPlayer features (MOQ, autoplay, ABR, switching, responsive, metadata) | https://docs.nanocosmos.net/docs/player/features |
| nanoPlayer events and error codes | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api_errors |
| Embed the player (JavaScript, iframe, demo player URL parameters) | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_embed_detailed |
| Latency control modes | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_feature_latency_control_modes |
| Playback tokens (JWT) | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_token_security |
| Webcaster (browser ingest): getting started | https://docs.nanocosmos.net/docs/webrtc/nanostream_webrtc_introduction |
| Webcaster guides (input sources, devices, quality, reconnect, stats) | https://docs.nanocosmos.net/docs/webcaster/guides |
| Webcaster API reference, v5 → v6 migration | https://docs.nanocosmos.net/docs/webrtc/nanostream_webrtc_api |
| Webcaster class reference; SDK + samples | https://nanocosmos.github.io/webcaster/docs/ ; https://github.com/nanocosmos/webcaster |
| Create a stream, send from an encoder, embed the player | https://docs.nanocosmos.net/docs/cloud/cloud_getting_started |
| RTMP ingest and encoder settings (OBS, ffmpeg) | https://docs.nanocosmos.net/docs/cloud/live_encoding |
| bintu REST API (create, read, states, tags) | https://docs.nanocosmos.net/docs/cloud/bintu_api |
| bintu REST reference (all routes, response schemas) | https://api.nanostream.cloud/docs/bintu/ |
| ABR / transcoding; stream groups | https://docs.nanocosmos.net/docs/dashboard/abr_transcoding ; https://docs.nanocosmos.net/docs/cloud/how_to_setup_streamgroups |

`api.nanostream.cloud/docs/bintu/` is a different site (the bintu REST reference) and stays as is.
Build new Webcaster pages on v6.

**When the docs and the minified SDK seem to disagree about the player API, the docs win.**
Example: `updateSource` looks like a two-argument call `(source, options)` in
`nanoplayer.5.min.js`; the docs show one argument with `options` inside it, and that is correct.
Checking the SDK file is still useful for what the docs don't cover; cross-check the docs before
writing it down as fact.

## Where the details are

Read the reference before working on its topic; `SKILL.md` holds only the rules and the start.

| File | Read it when |
|---|---|
| `references/player-config.md` | a player page goes beyond the minimal config: latency mode, ABR rule, events, stop/pause/destroy, switching streams, JWT, groups, timecode |
| `references/player-pages.md` | playing all streams of an organisation, multiplayer options, URL parameters of the local player pages |
| `references/webcaster.md` | building a Webcaster page (the four stages, local HTTPS, camera errors, Safari audio, creating the stream from the page) |
| `references/ffmpeg.md` | test stream options and presets, several test streams at once, a manual ffmpeg call, ffplay on the desktop |
| `references/bintu-streams.md` | calling the bintu API from code: create a stream, ingest vs. playout names, keyless reads, polling the live state |
| `references/abr-stream-groups.md` | listing, creating, extending or playing Adaptive Bitrate streams |
| `references/api-authentication.md` | any question about API keys, access tokens or credentials |

Every stream has an ID (stream ID or group ID for adaptive bitrate), and a stream name like XXXXX-YYYYY.

Ingest is with OBS or ffmpeg or other encoders, via rtmp or srt.
Two generic RTMP ingest hosts exist — pick the right one:

- `rtmp://bintu-stream.nanocosmos.de/live/XXXXX-YYYYY` — standard ingest (passthrough, no transcoding)
- `rtmp://bintu-vtrans.nanocosmos.de/live/XXXXX-YYYYY` — ingest with live transcoding / ABR

Sending an ABR stream to the wrong host is a common failure cause. When in
doubt, take the exact ingest URL for the stream from the Dashboard or the
bintu API instead of constructing it by hand.

# Live Ingest with ffmpeg

Needed: a stream name from the nanocosmos bintu API in the form XXXXX-YYYYY.
If the user hasn't given one, ask for it — never invent a stream name.

## Test stream script (preferred)

`scripts/send_test_stream.sh` sends a live test stream with ffmpeg over RTMP:

```bash
scripts/send_test_stream.sh XXXXX-YYYYY                    # test pattern + beep
scripts/send_test_stream.sh -i cnn -l XXXXX-YYYYY          # CNN news, looped
scripts/send_test_stream.sh -i tagesschau -t 300 XXXXX-YYYYY
scripts/send_test_stream.sh -i ./my-video.mp4 -H stream XXXXX-YYYYY
scripts/send_test_stream.sh -n -i cnn XXXXX-YYYYY          # dry run: print the ffmpeg command
```

Options (`-i` presets for captions and chromakey tests, `-H`, `-u`, size, fps, bitrate, loop,
duration), several test streams at once (`scripts/multi_test_streams.sh 5` creates the streams,
sends to all and opens the multiplayer) and a manual ffmpeg call: `references/ffmpeg.md`.

The script runs until the input ends (or forever with `-l`, or for `-t` seconds); when you start
it from an agent, run it in the background and stop it when done.
`Publishing denyed by notify event handler` from the server means the ingest was rejected for
that stream name (unknown, disabled or already in use): check the stream in the Dashboard or the
bintu API; it is not an ffmpeg problem.

# Browser ingest with nanoStream Webcaster (camera, mic, screen)

The Webcaster sends a camera, microphone, screen or canvas from a web page into nanoStream over
WebRTC. Docs: https://docs.nanocosmos.net/docs/webrtc/nanostream_webrtc_introduction (v6) and
the class reference https://nanocosmos.github.io/webcaster/docs/ — read them before building.
The staged build with code, edge cases and recipes: `references/webcaster.md`. Read it before
building a page.

**Going live from a browser needs no code.** Instant Live Stream in the Builder Hub
(https://builder.nanocosmos.net) does all of it: it creates the stream in bintu, opens the
camera and microphone, sends over WebRTC, plays the stream back next to it, and hands out the
viewer link and an embed code. It works as a guest without an account, or signed in on the
user's own organisation. Point users there first when they only want to go live or test; build
an own Webcaster page only when they need one in their own site or app.

**The stream comes from bintu — don't ask the user for one.** The platform creates it: a page
creates its own stream with `POST /stream` from the browser (an access token, see
`references/webcaster.md`), as Instant Live Stream does on every run; for a test, create one
with `scripts/create_stream.sh` (see "Create a stream"). Ask for a stream name only when the
user wants to send to an existing stream. Never invent one.

**HTTPS only.** Camera, microphone and WebRTC need a secure page: serve it over `https://`, also
for local tests (self-signed recipe in `references/webcaster.md`), and make the page refuse plain
http with a clear message (`if (location.protocol !== "https:") …`, disable Go live).

**SDK.** `<script src="https://nanocosmos.github.io/webcaster/dist/nanostream.webcaster.js">` (always
the latest release; show `WebcasterApiV6.VERSION` on the page), or download
`dist/nanostream.webcaster.js` from https://github.com/nanocosmos/webcaster and put it next to the
page for a fixed version. Copy config field names from the repo's `samples/`, not from
`dist/*.d.ts` (the typings can lag: the SDK reads `inputCfg.mediaStreamCfg` and
`inputCfg.broadcastCfg`, not `upstreamCfg`).

## Building a Webcaster page

Build in four stages, each a working page: 1. simple Webcaster (preview, Go live, Stop, state
line), 2. metrics (RTT, sent bitrate, sent resolution), 3. user-selectable quality, 4. quality
indicators. Deliver stage 1 first and add the next stage only when it is asked for (or when the
user asked for the full page). Test each stage live (Go live, play the stream, Stop) before adding
the next. Code and tables for every stage: `references/webcaster.md`.

**Keep one resolution for the whole stream: 640×480, at most 800 kbit/s.** A browser's WebRTC
encoder changes the sent resolution on its own when bandwidth or CPU runs short, and streams that
keep one resolution transcode and play most reliably. That is the fixed setting of stages 1 and 2
and the default of stage 3.

Rules every stage needs:

- **`connected` is not proof.** It means the browser's upstream is up, not that the stream name
  is valid. Confirm with a player (or the bintu stream `state: live`) before saying it works.
- **409 on `startBroadcast()`**: this stream name is already sending (another tab or encoder, or
  a session that ended without Stop and is still timing out). Say so; stop the other or retry
  shortly. Stop on `pagehide` keeps the name free.
- **Stream with transcoding/ABR:** set `ingestUrl: "rtmp://bintu-vtrans.nanocosmos.de:1935/live"`
  (the default is the passthrough host). Without transcoding, the default ingest works.
- **Camera errors:** tell the user why (blocked / none found / busy) — mapping in
  `references/webcaster.md`.
- **Safari + a player on the same page:** see `references/webcaster.md` (audio session).

# Live Playback with nanoStream Player

You always need a stream ID or group ID (UUID) from the bintu API, or a stream name like
XXXXX-YYYYY (the **playout** name, see "nanoStream Bintu API").

**A) nanoPlayer over WebSocket or QUIC (MOQ)**, the normal way: a JavaScript snippet (see
"Embedding the player in a custom page") or an iframe
(https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_embed_detailed).

**B) Emulated MP4 / M3U8 over https**, for players that take a URL. These are not fully standard
URLs and not compatible with all players, and there is no buffer or latency control as in the
JavaScript player.

Without a token:

- Low-Latency MP4 (all platforms except iOS/iPadOS):
  `https://bintu-play.nanocosmos.de/h5live/http/stream.mp4?url=rtmp://localhost/play&stream=[streamname]`
- Low-Latency M3U8 HLS (iOS/iPadOS):
  `https://bintu-play.nanocosmos.de/h5live/http/playlist.m3u8?url=rtmp://localhost/play&stream=[streamname]`
- Test stream: `…&stream=CD6oL-2kE1g` on either URL.

Token-secure (only for organisations with token security; always needs a JSON Web Token, JWT):

- MP4: `https://bintu-splay.nanocosmos.de/h5live/authhttp/stream.mp4?url=rtmp://localhost/splay&stream=[streamname]&jwtoken=[securetoken]`
- M3U8: `https://bintu-splay.nanocosmos.de/h5live/authhttp/playlist.m3u8?url=rtmp://localhost/splay&stream=[streamname]&jwtoken=[securetoken]`

The `bintu-splay` host and the `/authhttp/` path belong to these URLs only. The JavaScript player
keeps `bintu-play` and takes the token in `security.jwtoken`. STS tokens are deprecated: use JWT,
and for a legacy STS integration refer to https://docs.nanocosmos.net instead of scaffolding it.

Example (JWT), the documented demo token for stream `nNCcf-nMhQY`:

https://bintu-splay.nanocosmos.de/h5live/authhttp/stream.mp4?url=rtmp://localhost/splay&stream=nNCcf-nMhQY&jwtoken=eyJhbGciOiJFZERTQSIsImtpZCI6Im5hbm9feDI1NTE5IiwidHlwIjoiSldUIn0.eyJhdWQiOiJzcGxheSIsImV4cCI6MTc5NDM1ODkzNCwiZm9yY2VEaXNjb25uZWN0IjpmYWxzZSwiaWF0IjoxNzg3NDQzNTExLCJpc3MiOiJuYW5vY29zbW9zIiwianRpIjoiRWRia3pCb04iLCJuYmYiOjE3ODc0NDM1MTEsInN0cmVhbXMiOlsibk5DY2Ytbk1oUVkiLCJuTkNjZi12eWZYOSJdLCJzdWIiOiI1ODg2MjUxYy0yZjNlLTRkN2EtYWFkOC1kN2FlNWQwYTU3YTAifQ.piyi_caYzZJMmn_0ckE95VJPsEkVrnJDwaLmMwCP7xFJ8VEuTW-iUa67tC1s44wPNv5G5kA6g8ZxF16dzMIkCA

NOTE: playback JWTs in examples and test pages may be expired — that is
acceptable for playback tokens (unlike API keys / bintu tokens, the risk is
low). Before using one, decode it and check the `exp` claim — the
nanostream-diagnostics skill has scripts/check_jwt_token.sh and
scripts/check_jwt_token.py for exactly this (prints claims + VALID/EXPIRED
verdict, no key needed). If it is expired, tell the user and mint a fresh
token (see scripts/get_jwt_token.sh in the nanostream-diagnostics skill).

Use the token URLs only when there is a JWT; without one, use the public URLs.

# Playing a stream on the desktop

**Default to the browser demo player** when asked to "play" a stream: open the hosted demo URL
(see "Online demo player" below) with the OS `open` command. After opening it, also **offer the
ffplay desktop options** and ask if they'd prefer one of those instead:

1. Browser demo player (default, already opened)
2. ffplay over **HTTPS** (emulated Low-Latency MP4)
3. ffplay over **RTMP** pull (`rtmp://bintu-play.nanocosmos.de/play/STREAMNAME`)

Commands and low-delay flags for 2 and 3: `references/ffmpeg.md`. Use `ffplay`, not `ffmpeg`, to
open a window. Never pull from `bintu-vtrans` (that is the ingest host). For **several streams**
(2–10), use the multiplayer page (below).

# Reference player

## Online demo player (preferred for quick playback)

To quickly play a stream, use the hosted nanoplayer demo:

```
https://demo.nanocosmos.de/nanoplayer/release/nanoplayer.html?group.id=XXXXX-YYYYY
```

- Use `group.id=` for the stream name / group ID.
- Open this URL in the browser (e.g. `open "https://demo.nanocosmos.de/nanoplayer/release/nanoplayer.html?group.id=HX26g-YVe8D"`) whenever the user asks to "play" a stream.

### Secure (JWT) playback on the demo player — MATCH THE TOKEN PARAM TO THE SOURCE FORM

For a token-secured stream the demo player needs the JWT, and the query-param name **must match the source form** — this is the #1 mistake:

- Source is `group.id=` → token param is **`group.security.jwtoken=`**
  ```
  https://demo.nanocosmos.de/nanoplayer/release/nanoplayer.html?group.id=XXXXX-YYYYY&group.security.jwtoken=<JWT>
  ```
- Source is a single stream/entry → token param is `entry.security.jwtoken=` (or `security.jwtoken=` on a lone entry).

If you use the wrong prefix (e.g. `security.jwtoken=` with a `group.id=` source), the player **silently ignores the token** and connects unauthenticated → the secure stream fails/hangs. The token itself may be perfectly valid; check the param name first. Note: `group.security.jwtoken` is a **demo-player URL parameter**, distinct from the JS-player config path `source.group.security.jwtoken` — both target the same thing but only the URL form uses the dotted query key.

## Multiple streams (multiplayer page)

When asked to play **more than one** stream at once (2–10), use the multiplayer
page instead of the single demo player:

```
https://web.pages.gitlab.nanocosmos.cloud/multiplayer/multiplayer.html?streams=STREAM1,STREAM2,STREAM3&env=prod
```

- `streams=` is a comma-separated list of stream names (**1–10** streams).
  Replace `STREAM1,STREAM2,…` with the actual stream name(s).
- `env=prod` selects the **production** environment (the default to use).
- Open it in the browser with the OS `open` command, e.g.:
  `open "https://web.pages.gitlab.nanocosmos.cloud/multiplayer/multiplayer.html?streams=yPleE-bqGBO,yPleE-qsp6X,yPleE-a9F4U&env=prod"`
- All live streams of an organisation (player key, tags, layout) and the page's other options:
  `references/player-pages.md`.

## Local reference player (for scaffolding / customization)

The local nanoPlayer reference page is `player/player.html` (in this skill directory's `player/` subfolder, alongside `player-test.html`, `player-demo.html`, and `player/README.md`). Use it as the starting template when scaffolding a new player page — copy it, then strip or extend metrics/events/style as needed. Query strings work for both `file://` and `http(s)://` URLs.

**Opening a player page for a stream means opening it WITH that stream.** When asked to open a
player page (from this skill, a repo or the user's files) for a stream, the page must load and
play that stream — not open empty or on its default stream. Pass the stream in the page's own
URL parameter (`?stream=`, `?streamname=`, `?group.id=` — read the page to find which one).
Do NOT rely on `open "file:///…/page.html?stream=…"` on macOS: `open` can drop the query string
of a `file://` URL, and the page then opens without the stream. Serve the page over HTTP instead
(`python3 -m http.server <free port> --bind 127.0.0.1` in its folder, run in the background; a
page that contains a Webcaster must be served over HTTPS instead, see "Browser ingest with
nanoStream Webcaster") and
open `http://127.0.0.1:<port>/page.html?stream=…`. Check that the page actually picked the stream
up (its stream field / log shows the name) before reporting it as open, and check that the
stream is live (bintu `state`) so "nothing plays" isn't mistaken for a page bug.

`player/player.html` is the minimal scaffold, `player/player-demo.html` the styled demo player
(Dark Neutral Studio look, control rail, status strip; see `player/README.md`), and
`player/player-test.html` a static index of links for several streams. URL parameters
(`?stream=` name or UUID, `?token=` / `?jwtoken=`): `references/player-pages.md`.

## Embedding the player in a custom page (config reference)

When scaffolding a custom/styled player page (not just using the hosted demo), COPY this config — do not hand-author connection URLs from memory.

Hard rules (these are the mistakes to avoid):

- ALWAYS load **`nanoplayer.5.min.js`**, never `nanoplayer.4...`. Player 5 is current.
  `<script src="https://demo.nanocosmos.de/nanoplayer/api/release/nanoplayer.5.min.js"></script>`
  This applies to **existing** player pages too, not only to ones you scaffold: before opening,
  using or recommending any player page from a repo or the user's files, grep it for
  `nanoplayer.4` (or any other non-5 player script) and switch it to `nanoplayer.5.min.js` first.
  Do not open a page that loads player 4 and only mention it afterwards.
  Watch the closing `>` — `<script src="…"</script>` (missing `>`) silently breaks the page; nothing loads and `NanoPlayer` is undefined.
- **Size the player's own element, not only a `<video>`.** Over MoQ, nanoPlayer 5 draws into a
  `<canvas id="h5live-player">` at the stream's size (e.g. 960×540) inside the player div. CSS
  that only targets `video` leaves that canvas at its native width: fine on a wide desktop box,
  **cropped on a phone**. Scale both:
  `#playerDiv canvas, #playerDiv video { width: 100%; height: 100%; object-fit: contain; }`.
  Check pages at phone width (about 390 px) before calling the layout done.
- Use the **bintu service form**: `defaults.service: "bintu"` + `general.serverDomain` for a single stream (by name), or `source.group` for an ABR group (by UUID). The player derives the connection URLs itself — do NOT hand-paste or invent connection paths. (An explicit `server.{websocket,hls,progressive}` form exists in the API but isn't needed for standard bintu playback.)
- Security is **auto-detected from the token**: add `security: { jwtoken }` only when a JWT is present, otherwise `security: {}` for public. Don't build a separate secure/public mode switch.
- The stream name goes in **`source.entries[].h5live.rtmp.streamname`** — not `params.stream.name`.
- Public play domain is **`bintu-play.nanocosmos.de`** (same domain used by the emulated MP4/M3U8 URLs above). Token-secure playback adds `security: { jwtoken }` to the entry/group — do NOT swap the domain to `bintu-splay`; that secure-host form belongs to the emulated MP4/M3U8 method, not the JS player.
- **Don't duplicate the source object** for the name-vs-ID branches. Build a single base (`defaults`, `general`) and then attach either `source.entries = [...]` or `source.group = {...}` from a small `if` block. See `player/player.html` for the pattern.
- **Never put `source.startIndex` or `source.options.adaption` next to `source.group`.** After resolving the group the player rebuilds `entries` and **overwrites `startIndex`** from `group.startQuality` (default: lowest rendition), and it **forces `adaption.rule: "deviationOfMean2"`** unless the rule is explicitly `none`/`deviationOfMean`. Both fields are dead weight there and mislead whoever reads the config. Set the starting rendition with `group.startQuality` (`high` | `medium-high` | `medium` | `medium-low` | `low`) and keep group configs to `group: { id, apiurl, security, startQuality }`.- **Don't reference array indices that don't exist** — `entries: [ {…streamNames[0]}, {…streamNames[1]}, {…streamNames[2]} ]` with a single-element array makes the player request `undefined`. Build entries with `.map(...)` over the actual stream list.
- **`startIndex` (entries only) must be a valid index** into `entries`. Unset or out of range, the player starts on the **lowest** rendition (`entries.length - 1`; out-of-range also logs a config warning). Index `0` is the highest quality; for a multi-entry ABR list prefer a middle index.
- **Don't ship placeholder metrics credentials** (`accountKey: "q3jhriuw…"` etc.) in a generated page — either omit the `metrics` block entirely or fill in real values. Bogus metrics don't block playback but **without it, the player never sends a single H5Live analytics beacon** — `world/playtime`, `h5live/bufferingratio`, `h5live/views/browser` and similar routes stay permanently empty no matter how much real playback happens (see `nanostream-analytics`'s "Metrics depend on client-side reporting"). The `accountId: "nanocosmos"` / `accountKey: "q3jhriuw32hitufw32"` pair shipped in `player/player.html` is the nanocosmos-wide reporting key, not a per-customer secret — the correct organization is resolved server-side from the stream name itself, so this literal value is safe and correct to reuse as-is (not a placeholder to swap out).

Canonical minimal config (matches `player/player.html`):

```js
const jwtoken = "";                                  // pass a real JWT for secure playback
const security = jwtoken ? { jwtoken } : {};

const source = {
  defaults: { service: "bintu" },
  general: { serverDomain: "bintu-play.nanocosmos.de" },
};

// stream name (XXXXX-YYYYY) — direct h5live edge playback
source.entries = [{ h5live: { rtmp: { streamname: "XXXXX-YYYYY" }, security } }];

// OR — group / stream ID (UUID) — resolved via the bintu API
// source.group = { id: "b6638d50-3581-4349-8fb2-59b3406c2dde", apiurl: "https://bintu.nanostream.cloud", security, startQuality: "medium" };

const player = new NanoPlayer("playerDiv");
player.setup({
  source,
  playback: {
    autoplay: true, automute: true, muted: true,
    faststart: true, metadata: true,
    enableMediaOverQuic: true,                       // opt-in MOQ transport
    latencyControlMode: "balancedadaptive"           // see modes below — NOT a latency-in-seconds value
  },
  style: { scaling: "fill", width: "100%", height: "100%", view: true, controls: false }
});
```

Status comes from events: `onReady`, `onStreamInfo`, `onPlay`, `onPause`, `onError`. Live metrics come from the `onStats` event (`e.data.stats`), not from a polling method.

**Before going beyond this config, read `references/player-config.md`.** What it settles:

- `latencyControlMode` has exactly three values: `balancedadaptive` (default), `fastadaptive`,
  `classic`. It is not a latency in seconds; never invent labels like "Ultra-Low (~1s)".
- `source.options.adaption.rule` is how the player switches renditions, not an ABR on/off switch.
- **Pass events in the `events: {...}` key of `setup()`, never with `player.on(...)` inside
  `setup().then()`**: early events are missed and the status label stays on "connecting".
- **There is no `stop()` method. `destroy()` is the stop.** `pause()` keeps the connection, so a
  paused viewer still counts as connected in analytics.
- To play another stream, use `updateSource(source)` (one argument) instead of destroying the
  player; `switchStream(index)` only switches renditions of the current source.
- JWT in the JavaScript player: add `security: { jwtoken }`, keep `serverDomain`.
- An ABR group: `source.group` with `id` (UUID or the passthrough stream name), nothing else in
  `source`. Creating, listing or extending ABR streams: `references/abr-stream-groups.md`.
- Timecode and timed metadata: `playback.metadata: true` and `onMetaData`; `&metadata=1` on the
  demo player URL for a check without code.

# nanoStream Bintu API

Backend for stream management.
Idea: create a stream, get an ingest url and stream name, ingest with a live encoder like OBS, play back with the dashboard, demo player or sample code on your own homepage.

Docs: https://docs.nanocosmos.net/docs/cloud/cloud_introduction and https://docs.nanocosmos.net/docs/cloud/bintu_api

Bintu API Docs: https://api.nanostream.cloud/docs/bintu/

## Create a stream

You need a stream before anything can be sent or played. If the user has none, create one —
never make up a stream name.

**Dashboard (no code):** https://dashboard.nanostream.cloud → create a new stream → copy the
stream name and ingest URL. Guide: https://docs.nanocosmos.net/docs/cloud/cloud_getting_started

**Script:** `scripts/create_stream.sh` creates a stream with an expiring access token
(`NANO_API_TOKEN`, preferred when both are set) or your organisation's API key (`BINTU_API_KEY`,
Dashboard → Organisation), read from the
environment or `.env` (`~/.config/nanocosmos/.env`). An account on another API host (white-label
domain, dedicated setup) sets `BINTU_API_URL` the same way; `scripts/send_test_stream.sh` takes
`BINTU_INGEST_URL` (RTMP ingest base URL) or `-u` with the full ingest URL:

```bash
scripts/create_stream.sh                          # passthrough stream
scripts/create_stream.sh -T webcaster -T test     # with tags
scripts/create_stream.sh -p vtrans2-852x480x800x25 -p vtrans2-640x360x400x25   # ABR
scripts/create_stream.sh -n                       # dry run: show the request
scripts/create_stream.sh -j                       # full JSON response
```

Add `-P replay,rec` for live processing (HLS replay + MP4 recording, no duration limit; body
`"processing": [{"id": "replay", "duration": null}, {"id": "rec", "duration": null}]`).
It prints the stream ID, the ingest URL + name, the playout name and a demo-player link. Creating
a stream is a write to the user's organisation: do it when the user asked for a stream (or for a
setup that needs one), and report the new stream name.

**API:** `POST https://bintu.nanostream.cloud/stream` with header `x-bintu-apikey` (or
`x-bintu-token` for an access token); body fields `tags`, `transcodes`, `processing` are optional.
The response is the stream record. Body, curl example and record fields:
`references/bintu-streams.md`.

## Stream record: use the PLAYOUT name for playback

Read `references/bintu-streams.md` before writing code that reads stream records. The rules:

- **For playback, always read `playout.rtmp[0].streamname`**, never `ingest.rtmp.streamname`.
  The two can differ; a player given the ingest name may play nothing.
- A read of `GET /stream/<id-or-name>` without a key returns no `ingest` object, no `tags` and
  no `transcoding`; only the stream's own organisation key adds them.
- **Polling whether a stream is live:** `GET https://bintu.nanostream.cloud/stream/<id-or-name>?profile=player`
  with no API key or token header, read `state` (`live`, `created`, `ended`). Every 4 s (never
  under 2 s), one request at a time, 10 s limit per request, not while the tab is hidden; after
  3 failed requests the state is stale (say so, keep polling); stop on 404.
- An unknown but well-formed name or UUID answers 404; only a malformed name answers 403.

## API authentication (bintu + metrics)

Read `references/api-authentication.md` before answering any question about API keys, tokens for
services, CI or dashboards, or credential handling. In short: the recommended credential for all
API access is an **expiring access token** (`x-bintu-token` for bintu, `x-access-token` for
metrics) instead of the never-expiring organisation API key. Access tokens are NOT playback
tokens: playback never needs API authentication; it is open, or gated by a JWT playback token.

# Getting more help: support tickets

This skill is self-serve and covers the public API and player surface. Some questions need
account-side or platform-side information only nanocosmos can see.

Always offer a nanocosmos support ticket for support-type questions —
nanocosmos support can go deeper than this skill (account-side checks,
platform-side monitoring history). Point to
https://www.nanocosmos.net/support or support@nanocosmos.net, and prefill
the form by adding URL parameters to `https://www.nanocosmos.net/support/`:
`subject` and `message` from the user's actual question plus what was
already checked; `fullname`/`email`/`phone` from how the user identified
themselves; `stream`; `time` (UTC `YYYY-MM-DD HH:MM`); `weburl`;
`location`; `severity` (one of `General help`, `Feature request`,
`System impaired`, `Production system impaired`, `Production system down`);
and `bintu.*` account facts established this session (`bintu.name`,
`bintu.id`, `bintu.hash`, `bintu.secure`, `bintu.transcoding`,
`bintu.metrics`, ...). URL-encode all values, include only what is actually
known — never invent values, never put credentials in a URL. Full parameter
reference: the repo's `skills/nanocosmos/README.md`.
