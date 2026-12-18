---
name: "nanostream-development"
description: "Manage Live Streams for the nanocosmos platform (nanoStream core), including live playback and browser ingest. Use for ANY nanoPlayer / NanoPlayer work: building, editing or opening a player page, test page, statistics or demo page, player config (setup, source, entries, group, jwtoken), embedding the player, playing a stream by name or ID; for nanoStream Webcaster pages that send a camera, microphone or screen from the browser (WebRTC ingest, webcaster/broadcast/go-live pages); for creating streams in bintu (Dashboard or API, scripts/create_stream.sh); test streams with ffmpeg, and the bintu stream API. Always nanoplayer.5.min.js, never player 4; start from the templates in player/. Docs: docs.nanocosmos.net."
license: (c) nanocosmos
metadata:
  version: 1.4.9
  author: nanocosmos
  category: streaming
  updated: 2026-12-18
---

# nanoStream Context

You are an engineer or web developer or marketing person creating web pages for live streaming.

## Documentation: docs.nanocosmos.net — read it before you write code

nanocosmos documentation is at **https://docs.nanocosmos.net**. That is the one docs host to read
and to link. Do not use `docs.nanocosmos.de` (older host name, same content): don't fetch it,
don't link it, and replace it with `docs.nanocosmos.net` when you find it in a page or an answer.

Before you write or change code against a nanocosmos API (player, Webcaster, bintu), fetch the
matching page below and build from what it says, not from memory. If a page doesn't answer the
question, follow its links (Webcaster class reference, GitHub samples, bintu REST reference) before
you guess. The full page list is in `https://docs.nanocosmos.net/sitemap.xml`.

| Topic | Page |
|---|---|
| nanoPlayer JS API (methods, config, events, `onStats`) | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api |
| nanoPlayer errors | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api_errors |
| nanoPlayer iframe embed | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_iframe |
| Webcaster (browser ingest) getting started | https://docs.nanocosmos.net/docs/webrtc/nanostream_webrtc_getting_started |
| Webcaster API overview | https://docs.nanocosmos.net/docs/webrtc/nanostream_webrtc_api |
| Webcaster input sources (camera, screen, own `MediaStream`) | https://docs.nanocosmos.net/docs/webrtc/nanostream_webrtc_input_sources |
| Webcaster quality, device selection, reconnect, stats | `…/docs/webrtc/nanostream_webrtc_quality`, `…_device_selection`, `…_reconnect`, `…_stats_and_metrics` |
| Webcaster class reference (all methods, config types) | https://nanocosmos.github.io/webcaster/docs/ |
| Webcaster SDK + samples (download) | https://github.com/nanocosmos/webcaster |
| Create a stream (Dashboard) | https://docs.nanocosmos.net/docs/dashboard/start_streaming |
| bintu API (create stream, auth header) | https://docs.nanocosmos.net/docs/cloud/bintu_api |
| bintu REST reference (all routes, response schemas) | https://api.nanostream.cloud/docs/bintu/ |
| ABR / transcoding | https://docs.nanocosmos.net/docs/dashboard/abr_transcoding |

`api.nanostream.cloud/docs/bintu/` is a different site (the bintu REST reference) and stays as is.
Webcaster v5 pages live under `/docs/webrtc-v5/`; build new pages on v6 (`/docs/webrtc/`).

**For any doubt or update about player API behavior (method signatures, params, events), check the
official docs page first** — don't rely solely on reverse-engineering `nanoplayer.5.min.js` or
on assumption. The two can disagree: `updateSource` was found in the minified SDK looking like a
`(source, options)` two-argument call, but the official docs show a single-
argument `updateSource(source)` with `options` bundled inside that object — the docs are the
authority when they conflict with what minified code alone suggests. Live-verifying against the SDK
file is still valuable for things the docs don't cover (e.g. exact internal state machine behavior),
but cross-check the docs before writing anything down as fact, and update this skill with whichever
the docs actually say.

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

Options: `-s NAME` stream name (or last argument; asked for interactively when
missing), `-i INPUT` preset / local file / URL (default `testsrc`), `-H vtrans|stream`
ingest host (default `vtrans`), `-u URL` full ingest URL (e.g. from the Dashboard),
`-S 1280x720` size, `-r 30` fps (GOP fixed at 2 s), `-b 1000k` video bitrate,
`-l` loop the input, `-t SECS` duration, `-n` dry run, `-h` help.

Input presets (`-i`):

| Preset | Content | Use for |
|---|---|---|
| `testsrc` | ffmpeg test pattern + 150 Hz beep (no download) | ingest/playback checks |
| `cnn` | CNN news, American English | captioning and translation tests (speaking persons) |
| `tagesschau` | tagesschau24 news, German | captioning and translation tests (speaking persons) |
| `greenscreen` | chromakey green screen | chromakey tests |
| `bluescreen` | chromakey blue screen | chromakey tests |
| `bluescreen-bad` | blue screen, bad lighting | chromakey despill tests |


The script runs until the input ends (or forever with `-l`, or for `-t` seconds);
when you start it from an agent, run it in the background and stop it when done.
`Publishing denyed by notify event handler` from the server means the ingest
was rejected for that stream name (unknown, disabled or already in use) — check
the stream in the Dashboard / bintu API; it is not an ffmpeg problem.

## Several test streams at once, shown in the multiplayer

`scripts/multi_test_streams.sh` (bash) and `scripts/multi_test_streams.mjs` (Node 18+, no
dependencies) do the whole round trip: create the streams in bintu (or take existing names),
start one ffmpeg per stream, poll bintu until every stream is `live`, then open the multiplayer
with all of them. Defaults: 5 streams, test pattern, 320x240, 25 fps, 300 kbit/s, tag
`multi-test`. Ctrl-C stops all ffmpeg processes.

```bash
scripts/multi_test_streams.sh                          # 5 new streams
scripts/multi_test_streams.sh 3                        # 3 new streams
scripts/multi_test_streams.sh -c 3 -t 600              # 3 streams for 10 minutes
scripts/multi_test_streams.sh XXXXX-AAAAA XXXXX-BBBBB  # existing streams, no API key needed
node scripts/multi_test_streams.mjs --count 5 --size 320x240
node scripts/multi_test_streams.mjs --dry-run          # show requests and ffmpeg commands
```

Bash options: `-c` count, `-i` input (presets of `send_test_stream.sh`, a file or URL; looped),
`-S` size, `-r` fps, `-b` bitrate, `-T` tag, `-H stream|vtrans` / `-U` ingest base, `-t` seconds,
`-w` live wait, `-O` don't open the browser, `-n` dry run. The Node script takes the same as long
options (`--count`, `--input`, `--size`, `--fps`, `--bitrate`, `--tag`, `--host`, `--ingest`,
`--duration`, `--wait`, `--no-open`, `--dry-run`). Creating streams needs `BINTU_API_KEY` or
`NANO_API_TOKEN`, the token preferred (same lookup as `create_stream.sh`). From an agent, run it in the background.

## Manual ffmpeg call

Input can be a file or URL, for example the test videos behind the presets:

- CNN News (US English): `https://bintu-vod-eu-02-ak.nanocosmos.de/testvideos/news/cnn-rep-720.mp4`
- tagesschau24 News (German): `https://bintu-vod-eu-02-ak.nanocosmos.de/testvideos/news/tagesschau24.mp4`
- Chromakey green screen: `https://bintu-vod-eu-02-ak.nanocosmos.de/testvideos/chromakey/nano/Foreground/Green_Female_Red_New_Nano_Key1.mp4`
- Chromakey blue screen: `https://bintu-vod-eu-02-ak.nanocosmos.de/testvideos/chromakey/nano/Foreground/Blue_Male_White_New_Nano_Key4.mp4`
- Chromakey blue screen, bad lighting (good test for despill): `https://bintu-vod-eu-02-ak.nanocosmos.de/testvideos/chromakey/nano/Foreground/fg.mp4`

```bash
INPUT="https://bintu-vod-eu-02-ak.nanocosmos.de/testvideos/news/cnn-rep-720.mp4"
VIDEOOPTIONS="-s 640x360 -r 25 -g 50 -b:v 500k"

ffmpeg -hide_banner -y -re -i "$INPUT" \
  $VIDEOOPTIONS -c:v h264 -preset ultrafast -pix_fmt yuv420p -profile:v baseline \
  -c:a aac \
  -f flv "rtmp://bintu-vtrans.nanocosmos.de/live/XXXXX-YYYYY"
```

`$VIDEOOPTIONS` stays unquoted on purpose so it splits into separate arguments
(run this in bash — zsh does not word-split unquoted variables).

For higher quality material like greenscreen/bluescreen, use higher bitrates:

`VIDEOOPTIONS="-s 1280x720 -r 30 -g 60 -b:v 1500k"`

# Browser ingest with nanoStream Webcaster (camera, mic, screen)

The Webcaster sends a camera, microphone, screen or canvas from a web page into nanoStream over
WebRTC. Docs: https://docs.nanocosmos.net/docs/webrtc/nanostream_webrtc_getting_started (v6) and
the class reference https://nanocosmos.github.io/webcaster/docs/ — read them before building.
Details, edge cases and recipes: `references/webcaster.md`.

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

## Build it step by step

Build a Webcaster page in four stages. Each stage is a working page; deliver stage 1 first and add
the next stage only when it is asked for (or when the user asked for the full page). Test each
stage live (Go live, play the stream, Stop) before adding the next.

**Keep one resolution for the whole stream: 640×480, at most 800 kbit/s.** A browser's WebRTC
encoder lowers or raises the sent resolution on its own, in the middle of the stream, when
bandwidth or CPU runs short. Streams that keep one resolution transcode and play most reliably;
640×480 at 800 kbit/s lowers the risk of a switch, it does not rule it out. That is the fixed
setting of stages 1 and 2 and the default of stage 3.

### 1. Simple Webcaster — 640×480, 800 kbit/s

Preview, Go live, Stop, a state line. Stream name from `?stream=` (a stream created in bintu, see
above; or let the page create it, `references/webcaster.md`).

```js
const { Webcaster, HelperUtils } = window.WebcasterApiV6;
const streamName = new URLSearchParams(location.search).get("stream"); // the ingest stream name from bintu

const client = new Webcaster({
  streamName,                                   // required at construction
  inputCfg: {
    mediaStreamCfg: { resolution: [640, 480], maxFramerate: 30 },
    broadcastCfg: {
      maxVideoBitrateBps: HelperUtils.kbps(800),
      maxAudioBitrateBps: HelperUtils.kbps(64),
      maxEncodingFramerate: 30,
    },
  },
  reconnect: true,
  previewVideoElId: "preview",                  // <video id="preview" autoplay muted playsinline>
});
client.onConnectionStateChange = (state) => showState(state);   // "connecting" | "connected" | "failed" …
client.onError = (err) => showError(err);

await client.setup();          // opens the camera; set all handlers before this
await client.startPreview();
// Go live:  await client.startBroadcast();
// Stop:     await client.stopBroadcast();      // takes about a second; disable the button meanwhile
addEventListener("pagehide", () => client.stopBroadcast());
```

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

### 2. Minor metrics — RTT at least

Show RTT, sent bitrate and sent resolution, from `onMetrics` (set before `setup()`):

```js
client.onMetrics = (m) => {
  const s = m.rtcstats;                         // values can be NaN/undefined at first: show "–"
  show("rtt", s.connection.rtt.value, "ms");
  show("bitrate", s.video.bitrate.value, "kbit/s");
  show("res", `${s.video.width.value}×${s.video.height.value}`);
};
```

### 3. User-selectable quality

A dropdown with presets; 640×480 / 800 kbit/s stays the default and first entry:

| Preset | `resolution` | `maxVideoBitrateBps` |
|---|---|---|
| Standard (default) | `[640, 480]` | `kbps(800)` |
| HD 540p | `[960, 540]` | `kbps(1200)` |
| HD 720p | `[1280, 720]` | `kbps(1500)` |

- The config is fixed at construction: a new preset means `dispose(true)` + a new `Webcaster` +
  `setup()` / `startPreview()`. Disable the dropdown while live.
- `resolution` is an *ideal* value — show what the camera really delivers
  (`client.getMediaStreamSettings()`), not only the chosen preset.
- Mark presets above the default as "may change resolution on weak connections" (see above).

### 4. Quality indicators

A traffic light from the stage 2 metrics, thresholds from the docs page "Stats and Metrics"
(the worst value wins):

| | good | medium | bad |
|---|---|---|---|
| RTT (`connection.rtt.value`, ms) | ≤ 150 | 150–250 | > 250 |
| Packet loss (`connection.packetLoss.value`, %) | < 5 | 5–10 | > 10 |

- **Resolution changed:** when `video.width`×`video.height` differs from the chosen preset while
  live, show a warning ("the browser lowered the resolution — connection or CPU too weak") and
  suggest a lower preset.
- `video.sendDelay` (Chromium only) rising = the encoder can't keep up.
- A bitrate well under the maximum is normal (static or dark picture) — don't flag it.

# Live Playback with nanoStream Player

There are different ways to play a live stream:

You always need either a stream ID or group ID (UUID) you get from the nanocosmos bintu API or a stream name like XXXXX-YYYYY

A) Playback over Websocket or QUIC (MOQ):

1) use a javascript code snippet

2) use an HTML IFRAME

B) emulate mp4 / m3u8 over https

2 types or URLs are possible:

1) without JSON Web Token JWT "(unsecure)":

Low-Latency M3U8 HLS stream (for iOS/iPadOS) :
https://bintu-play.nanocosmos.de/h5live/http/playlist.m3u8?url=rtmp://localhost/play&stream=[streamname]

Low-Latency MP4 stream (for all other platforms/os) :
https://bintu-play.nanocosmos.de/h5live/http/stream.mp4?url=rtmp://localhost/play&stream=[streamname]

NOTE: both are not 100% standard URLs and not compatible to all players
NOTE(2): compared to our js player, there is no buffer and latency control

Test Stream Low-Latency MP4:
https://bintu-play.nanocosmos.de/h5live/http/stream.mp4?url=rtmp://localhost/play&stream=CD6oL-2kE1g

Test Stream Low-Latency M3U8 HLS:
https://bintu-play.nanocosmos.de/h5live/http/playlist.m3u8?url=rtmp://localhost/play&stream=CD6oL-2kE1g

Token-secure playback (only for accounts with enabled token security and you always need a JSON Web Token (JWT)

Low-Latency M3U8 HLS:
https://bintu-splay.nanocosmos.de/h5live/authhttp/playlist.m3u8?url=rtmp://localhost/splay&stream=[streamname]&jwtoken=[securetoken]
Low-Latency MP4:
https://bintu-splay.nanocosmos.de/h5live/authhttp/stream.mp4?url=rtmp://localhost/splay&stream=[streamname]&jwtoken=[securetoken]
STS Token (DEPRECATED — use JWT; refer to https://docs.nanocosmos.net for legacy STS details, do not scaffold it)

Low-Latency M3U8 HLS:
https://bintu-splay.nanocosmos.de/h5live/authhttp/playlist.m3u8?url=rtmp://localhost/splay&stream=[streamname]&token=[securetoken]&options=[options]&expires=[expirationtime]&tag=[tag]
Low-Latency MP4:
https://bintu-splay.nanocosmos.de/h5live/authhttp/stream.mp4?url=rtmp://localhost/splay&stream=[streamname]&token=[securetoken]&options=[options]&expires=[expirationtime]&tag=[tag]
Example (JWT):

https://bintu-splay.nanocosmos.de/h5live/authhttp/stream.mp4?url=rtmp://localhost/splay&stream=nNCcf-nMhQY&jwtoken=eyJhbGciOiJFZERTQSIsImtpZCI6Im5hbm9feDI1NTE5IiwidHlwIjoiSldUIn0.eyJhdWQiOiJzcGxheSIsImV4cCI6MTc5NDM1ODkzNCwiZm9yY2VEaXNjb25uZWN0IjpmYWxzZSwiaWF0IjoxNzg3NDQzNTExLCJpc3MiOiJuYW5vY29zbW9zIiwianRpIjoiRWRia3pCb04iLCJuYmYiOjE3ODc0NDM1MTEsInN0cmVhbXMiOlsibk5DY2Ytbk1oUVkiLCJuTkNjZi12eWZYOSJdLCJzdWIiOiI1ODg2MjUxYy0yZjNlLTRkN2EtYWFkOC1kN2FlNWQwYTU3YTAifQ.piyi_caYzZJMmn_0ckE95VJPsEkVrnJDwaLmMwCP7xFJ8VEuTW-iUa67tC1s44wPNv5G5kA6g8ZxF16dzMIkCA

NOTE: playback JWTs in examples and test pages may be expired — that is
acceptable for playback tokens (unlike API keys / bintu tokens, the risk is
low). Before using one, decode it and check the `exp` claim — the
nanostream-diagnostics skill has scripts/check_jwt_token.sh and
scripts/check_jwt_token.py for exactly this (prints claims + VALID/EXPIRED
verdict, no key needed). If it is expired, tell the user and mint a fresh
token (see scripts/get_jwt_token.sh in the nanostream-diagnostics skill).

Use the token based playback only if there is a JSON Web Token JWT, otherwise for single stream names only use XXX

# Desktop playback with ffplay / ffmpeg (low-latency)

**Default to the browser demo player** when asked to "play" a stream — open the
hosted nanoplayer demo URL (see "Online demo player" below) with the OS `open`
command. After opening it, also **offer the ffplay desktop options** and ask if
they'd prefer one of those instead:
  1. Browser demo player (default — already opened)
  2. ffplay over **HTTPS** (emulated Low-Latency MP4 — see command below)
  3. ffplay over **RTMP** pull (see "RTMP playback" below)

For **multiple streams** (2–10), use the multiplayer page instead of the single
demo player — see "Multiple streams (multiplayer page)" below.

To play a stream in a native desktop window on macOS, use **ffplay** — it is the
ffmpeg project's SDL-based renderer. Homebrew's `ffmpeg` binary is built WITHOUT
a display output device (no `sdl`/`opengl` muxer), so plain `ffmpeg` cannot open
a window; use `ffplay` (verify with `ffmpeg -devices | grep -i sdl` → empty).

Point it at the emulated Low-Latency **MP4** URL (section B). Low-delay flags:

```bash
ffplay -hide_banner \
  -fflags nobuffer \
  -flags low_delay \
  -max_delay 0 \
  -window_title "STREAMNAME" \
  "https://bintu-play.nanocosmos.de/h5live/http/stream.mp4?url=rtmp://localhost/play&stream=STREAMNAME"
```

- `-fflags nobuffer` — don't pre-buffer the demuxer.
- `-flags low_delay` — decoder low-delay mode.
- `-max_delay 0` — no reordering/muxing delay.

With the HTTPS MP4 URL, do NOT add `-rtmp_live live`: it is an **RTMP-protocol-only**
option and ffplay rejects it with `Option rtmp_live not found`. Use `-rtmp_live live`
only when the input is an actual `rtmp://` URL (see below).

Note: this emulated-MP4 path has no buffer/latency control (unlike the JS player)
and may be video-only. For tightest latency prefer the JS player with MOQ/WebSocket.

## RTMP playback (pull)

A stream can also be pulled directly over RTMP for desktop playback:

```
rtmp://bintu-play.nanocosmos.de/play/STREAMNAME
```

Here `-rtmp_live live` IS valid and recommended (RTMP is live, not a seekable file):

```bash
ffplay -hide_banner \
  -fflags nobuffer \
  -flags low_delay \
  -max_delay 0 \
  -rtmp_live live \
  -window_title "STREAMNAME" \
  "rtmp://bintu-play.nanocosmos.de/play/STREAMNAME"
```

- Use the **`bintu-play`** host with the **`/play/`** app for pulling. Do NOT use
  `bintu-vtrans` for playback — that is the ingest/transcoder host (publish side).
- The stream arrives as FLV/H.264. `-rtmp_live live` prevents ffplay from treating
  it as a finite recording.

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

### Play ALL streams of an organisation (bintu discovery)

The multiplayer can also discover and play **every live stream of an
organisation** instead of taking an explicit stream list:

```
https://web.pages.gitlab.nanocosmos.cloud/multiplayer/multiplayer.html?bintu.playerkey=XXXXX&jwtoken=YYYYY
```

- **Build the link with the nanostream-diagnostics skill's
  `scripts/get_multiplayer_url.sh`** (`--tags`, `--state`, `--layout`, `--open`):
  it reads the player key and, for a token-secured organisation, adds the JWT.
- **Prefer `bintu.playerkey=`** — the organisation's player key is read-only
  (stream discovery only) and safe to embed in shared URLs. It is the
  `playerKey` field of the org record (`GET https://bintu.nanostream.cloud/organisation`
  with the org API key, or from the Dashboard), a plain string there.
- `bintu.apikey=` works too, but the org API key grants full stream
  management — do NOT put it in shared links; use it only for private tests.
  If both are given, the API key wins (its API response is richer: stream
  tags become the tile labels; player-key results are labelled by stream name).
- For **token-secured orgas** (org record `secure: true`) additionally pass an
  org-wide playback JWT: `jwtoken=YYYYY` (long form `group.security.jwtoken=`).
  Mint one with the nanostream-diagnostics skill's scripts/get_jwt_token.sh, and
  check tokens with its scripts/check_jwt_token.sh before use.
- Optional filters: `bintu.tags=tag1,tag2` and
  `bintu.state=live|created|ended|all` (default `live`).
- ALL matching streams load — no cap. The page scrolls and automatically
  pauses off-screen tiles, so large orgas are fine; `layout=list` gives a
  compact scrolling list with small videos, `layout=tabs` one stream at a time.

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

URL parameters:

| Param      | Value                                  | Effect                                                                         |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------ |
| `stream`   | `XXXXX-YYYYY` (default `CD6oL-2kE1g`)  | Played as a stream name via `source.entries[].h5live.rtmp.streamname`          |
| `stream`   | UUID `xxxxxxxx-xxxx-…`                 | Played as a stream ID or group ID via `source.group.id` (resolved from bintu)  |
| `token`    | JWT string                             | Token-secure playback — slots into `security.jwtoken` on the active source     |
| `jwtoken`  | JWT string (alias for `token`)         | Same as `token`; kept for backward compatibility                               |

UUID auto-detect via regex (`/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`); no separate `?group=` parameter.

Examples:
- `player/player.html` — default test stream
- `player/player.html?stream=ABCDE-12345` — public playback by stream name
- `player/player.html?stream=b6638d50-3581-4349-8fb2-59b3406c2dde` — playback by group/stream ID
- `player/player.html?stream=ABCDE-12345&token=eyJhbGciOi...` — token-secure playback

## Styled demo player (full-featured workbench)

`player/player-demo.html` is a complete, self-contained demo player styled with the **Dark Neutral Studio** look. It builds on the same config patterns as `player/player.html` but adds a control rail: latency-control-mode select, `faststart` / MOQ / autoplay / controls toggles (each restarts the player on change), Stop · Pause·Resume · Load buttons, a live status strip driven by player events + `onStats`, and the full event/error handling (`onStreamInfoError`, `onError` message, empty-input + `NanoPlayer`-undefined guards). Same URL params as `player.html` (`?stream=`, `?token=`/`?jwtoken=`, plus `?server=`). See `player/README.md` for the full rundown. Use it when you want a polished demo page; use `player/player.html` when you want a minimal scaffold.

## Test/index page idiom

For quick manual coverage of multiple streams, keep a tiny static index next to `player.html` (see `player/player-test.html`) — just `<li><a href="player.html?stream=…&token=…">label</a>` entries (relative links, since the index lives in the same `player/` folder). Don't reinvent UI; the player page handles all config.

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

#### `latencyControlMode` — the three valid values

This is **not** an end-to-end latency target in seconds. All three modes are low-latency; the value only controls how tightly the player holds to the live edge vs. how much it favors smooth playback. There are exactly three:

| Value (use the literal) | Behavior |
| --- | --- |
| `fastadaptive` | Tracks the live edge most aggressively — tightest hold on low latency. Use it for pages that show off latency (a broadcaster's own monitor, latency demos). |
| `balancedadaptive` | **Default.** Low latency with smoother playback. |
| `classic` | Buffer-based — favors playback stability over the tightest edge tracking. |

Do NOT invent labels like "Ultra-Low (~1s)" / "Balanced (~3s)" / "Stable (~6s)" — those second values are fictional and misleading. Use the literal mode names. The only other valid playback latency knob is the boolean `faststart`; `enableMediaOverQuic` selects the MOQ transport and is unrelated to latency mode.

#### `source.options.adaption.rule` — ABR switching behavior, NOT on/off

`adaption.rule` controls **how the player switches between ABR renditions**, not whether ABR is enabled. Do not expose it as an "ABR on/off" toggle — that's a misreading. Verified rule values in `nanoplayer.5.min.js`: `deviationOfMean`, `deviationOfMean2`, `none`.

| Value | Meaning |
| --- | --- |
| `deviationOfMean2` | Rendition switching tuned for responsiveness. Default for groups and for 3+ entries. |
| `deviationOfMean` | Earlier switching heuristic. |
| `none` | No rule-driven automatic switching. (This is "no auto-switch rule", not "ABR disabled" — ABR availability is determined by the group/source having multiple renditions.) |

Defaults:
- **`source.group`:** `deviationOfMean2` is applied automatically; only an explicit `none`/`deviationOfMean` overrides it. Don't set `options.adaption` for a group.
- **`source.entries`:** depends on the entry count. 3+ entries → `deviationOfMean2` (`downStep: 2`); **exactly 2 entries → `none`**, so a two-entry list doesn't auto-switch unless you set the rule; 1 entry → nothing to switch, the rule is ignored.

Whether playback is adaptive at all depends on the **source having multiple renditions**, not on this rule.

#### Other `playback` knobs

| Key | Type | Notes |
| --- | --- | --- |
| `faststart` | boolean | Start playback close to the live edge for a faster join. Default `true`. Safe to expose as a toggle. |
| `enableMediaOverQuic` | boolean | Media-over-QUIC (MOQ) transport, **on by default** (player default `true`, every config); set `false` to use WebSocket only. Falls back to WebSocket automatically where MOQ isn't available. Unrelated to `latencyControlMode`. |
| `enableQuicConnectionProbe` | boolean | Probes QUIC connectivity as part of the MOQ setup path. Seen set alongside `enableMediaOverQuic: true` on the hosted release demo's actual config — pair the two rather than setting one without the other. |
| `autoplay` / `automute` / `muted` | boolean | Browser autoplay policies require muted autoplay — keep `automute`/`muted` on with `autoplay`. |
| `metadata` | boolean | Deliver in-band metadata events (`onMetaData`): timecode and timed metadata, see below. |

All of these are **setup-time** — changing them after `setup()` requires a fresh `setup()` (destroy + re-create) to take effect. In a UI, restart the player when any such toggle changes.

#### Timecode and timed metadata (`onMetaData`)

Docs: https://docs.nanocosmos.net/docs/cloud/bintu_stream_tags#timecode-and-timed-metadata

Two ways a stream carries metadata to the player. Neither is a stream tag:

- **Server-side timecode** (a nanocosmos timestamp, no custom data): switched on **per
  stream**: "Add timecode" when creating the stream in the Dashboard, or "Set Timecode" in the
  bintu API. Interval 500 ms to
  3,600,000 ms, default 2,000 ms (1,000 to 5,000 recommended). **Restart the stream after
  enabling it.** RTMP and SRT ingest.
- **Encoder-side metadata** (your own payload): the encoder sends AMF `onFI` messages.
  **RTMP only** (AMF is not part of SRT). Other AMF types such as
  `onTextData` are not delivered; H.264 SEI timecodes are passed through but do not reach the page.

In the player, both arrive the same way:

```js
player.setup({ source, playback: { metadata: true /* , … */ } });
player.on('onMetaData', (event) => {
  console.log(event.data);   // the timecode or your payload; the timecode arrives as handler "onFI"
});
```

Quick check without code: add `&metadata=1` to the demo player URL. A live example that shows each
timecode as it arrives (wallclock date and time, stream time, raw payload):
https://web.pages.gitlab.nanocosmos.cloud/metadata-demo/nanoplayer-metadata-demo.html

#### `source.options.switch` — additional fields beyond `timeout`

A complete `options` object carries more than `switch.timeout` and `adaption.rule`:

```js
options: {
  adaption: { rule: "deviationOfMean2", downStep: 1 },
  switch: { method: "server", pauseOnError: false, forcePlay: true, fastStart: false, timeout: 20 }
}
```

The player sets `adaption.downStep` and `switch.method`, `pauseOnError`, `forcePlay` and `fastStart` itself when they are omitted, so leave them out. A normal scaffolded page (single entry or a group) needs no `source.options` at all — set `options.switch`/`options.adaption` only for a multi-entry `entries` list or when the page calls `switchStream`/`updateSource`. Name these fields when a customer's config contains them; describe what they do only from the nanoPlayer documentation.

#### Events & error handling (use these, don't poll)

Wire these on the top-level `events` object passed to `setup()`:

- `onReady` — config accepted, connecting.
- `onStreamInfo` — stream found, buffering.
- `onPlay` / `onPause` — drive play/pause UI state from these, not from your own click handler optimism.
- `onError` — read `e.data.message` first (human-readable), then fall back to `e.data.code` / `e.data.error`. **Stream not found / offline arrives here** (codes 2001–2003, or 4xxx) — surface it, otherwise an offline stream just hangs on "connecting". There is no `onStreamInfoError` event.
- `onStats` — `e.data.stats` carries live metrics (latency/bitrate/buffer); use this instead of polling a getter.

Also guard setup: check `typeof NanoPlayer !== "undefined"` (CDN/offline) and validate the stream name/ID is non-empty before calling `setup()`.

**Do NOT attach events via `player.on(...)` inside the `.then()` callback of `setup()`.** This is a
race, not a style choice: `setup()` returns a Promise, and the SDK can fire `onReady`/`onStreamInfo`/
`onPlay` while or immediately after that promise resolves — before a `.then()` callback's microtask
gets a chance to run and call `player.on(...)`. When that happens the events are silently missed, the
underlying player and analytics can be working perfectly, but any UI driven off those events (e.g. a
"connecting…" status label) never advances and looks permanently stuck.
Always pass events in the `events: {...}`
key of the object given to `setup()` (as in the canonical config above and in `player/player.html` /
`player-simple.html`), never as a post-hoc `.then(function () { player.on(...) })`.

#### Player lifecycle: play / pause / stop / destroy — and what each does to the backend session

**There is no `stop()` method.** The full public method list (official docs:
`docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api`) is: `setup`, `destroy`, `play`, `pause`, `mute`, `unmute`, `setVolume`, `updateSource`,
`switchStream`, `setAdaption`, `requestFullscreen`, `exitFullscreen`. `stop` is not among them —
calling `player.stop()` throws `TypeError: player.stop is not a function`; if that's wrapped in a
silent `try/catch` (an easy mistake), a "Stop" button will visibly do nothing and look broken with no
error surfaced anywhere. **`destroy()` is the real stop** — same as the reference `player-demo.html`'s
own Stop button (its `unload()` calls `player.destroy()`, nulls the player, and resets UI to idle).
After `destroy()`, the player instance is gone; call `new NanoPlayer(...)` + `setup()` again to restart.

**`pause()` is playback-only — it does not close the connection.** Confirmed by reading the SDK's
internal state machine: `pause()` flips an internal state to `PAUSING`, sets a local "playing" flag to
false, emits local pause events, and halts rendering/decoding — nothing in that path closes the
WebSocket/MOQ connection to the server. Consequence for anything reading the Analytics API: **a paused
viewer still looks like an active, connected viewer to the backend.** Concurrent-viewer counts and
`world/playoutIngest` connection counts do not drop while paused, and no session-end fires — so nothing
books into session-end-only routes like `world/playtime` either (see `nanostream-analytics` for which
routes that affects). Only `destroy()` actually ends the session. Don't assume Pause and Stop are the
same action with different UI labels, or that Pause will make a "live viewer" disappear from analytics.

#### Switching to a different stream without tearing the player down

Don't default to `destroy()` + `new NanoPlayer(...)` + `setup()` when the goal is just to change what's
playing — that fully rebuilds the player (DOM element, connection, event wiring) and causes a visible
black-frame interruption. Two purpose-built methods exist for this, documented at
`docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api`:
- **`player.updateSource(source) ⇒ Promise<config|error>`** — loads a different stream/group into the
  *existing* player instance without a full rebuild. **`source` is a single argument** with the same
  shape as the `source` (plus `options`) passed to `setup()` — `entries`/`group`, `startIndex`,
  `options` all bundled into that one object, not a separate second parameter (an earlier read of the
  minified SDK suggested a `(source, options)` two-arg form — the official docs contradict that;
  trust the docs). Fires `onUpdateSourceInit` / `onUpdateSourceSuccess` / `onUpdateSourceFail` /
  `onUpdateSourceError` / `onUpdateSourceAbort` / `onUpdateSourceTimeout` / `onUpdateSourceInvalid` —
  wire these in `setup()`'s `events{}` block like any other event (see the race warning above), not
  via a post-hoc `.on(...)`.

  ```js
  player.updateSource({
    entries: [{ h5live: { rtmp: { streamname: "NEW-STREAM" }, security: {} } }]
    // or: group: { id: "uuid", apiurl: "https://bintu.nanostream.cloud", security: {} }
  }).then(function (config) {
    console.log("update source ok: " + JSON.stringify(config));
  }, function (error) {
    console.log(error);
  });
  ```

- **`player.switchStream(index) ⇒ Promise<config|error>`** — takes a **number**, the index of a
  stream *already in the current entry/group set* (ABR rendition switching), not a new stream
  config. Don't reach for this to play an unrelated stream — that's what `updateSource` is for.
  Fires `onSwitchStreamInit` / `onSwitchStreamSuccess` / `onSwitchStreamFail` / `onSwitchStreamAbort`.

### Token-secure (JWT) playback in the JS player

For the JS player, secure playback does NOT change `serverDomain` and does NOT use a `bintu-splay` / `/authhttp/` URL — that secure-host/path form belongs to the emulated MP4/M3U8 method (section B), not the player. The only difference from public playback is adding a `security` block to the entry. The player routes to the secure edge automatically when a `jwtoken` is present.

```js
const jwtoken = "eyJhbGciOiJFZERTQSI...";          // server-signed, never minted in the browser
const security = jwtoken ? { jwtoken } : {};        // {} = public playback

entries: [{
  h5live: {
    rtmp: { streamname: "XXXXX-YYYYY" },
    security                                          // { jwtoken } when secure
  }
}]
// serverDomain stays "bintu-play.nanocosmos.de" — do NOT switch it to bintu-splay for the JS player.
```

The JWT is generated server-side with the org's secure key. Decoded claims (from the example token in section B): `aud` = `"splay"` (audience must match the secure play target), `iss` = `"nanocosmos"`, `orgahash` (org hash), `sub` (playout UUID), `iat`/`nbf`/`exp` (lifetime), and optional `tag`/`user` for tracking. The edge validates signature + `exp` + `aud` before serving frames.

> **STS token playback is DEPRECATED** — do not use it in new examples or generated pages. Use JWT. If a legacy STS integration must be supported, refer to the official docs (https://docs.nanocosmos.net) rather than scaffolding it from here.

### Playing an ABR group by group ID (UUID or stream name)

A source can be a single stream (by name) OR an adaptive-bitrate **group** identified either by a UUID (e.g. `b6638d50-3581-4349-8fb2-59b3406c2dde`) or by the group's passthrough stream name in `XXXXX-YYYYY` form. For the auto-detect logic in your own scaffolded pages, keep treating a UUID as the trigger for `source.group` and `XXXXX-YYYYY` as the trigger for `source.entries` (see `player/player.html`'s pattern) — that split is still the right default. But **`source.group.id` itself isn't restricted to UUIDs**: confirmed live against `nanoplayer.5.min.js` on the hosted release demo with a plain stream name as the group id (e.g. `?group.id=HX26g-YVe8D&group.security.jwtoken=...`, not a UUID) — it resolved the group and populated a 3-quality dropdown same as a UUID would. So if you ever have a passthrough name for a known ABR group in hand, passing it directly into `group.id` works too; you don't strictly need the UUID.

For a group, use `source.group` (NOT `entries`) — the player resolves the group's stream set from the bintu API itself:

```js
source: {
  group: {
    id: "b6638d50-3581-4349-8fb2-59b3406c2dde",
    apiurl: "https://bintu.nanocosmos.de",   // default; omit to use it
    security: jwtoken ? { jwtoken } : {},     // same JWT auto-detect as single streams
    startQuality: "medium"                    // optional; default is the lowest rendition
  }
  // nothing else in source: no startIndex (overwritten from startQuality),
  // no options.adaption (deviationOfMean2 is applied automatically)
}
```

`source.group` reads `id`, `apiurl`, `security.jwtoken`, `startQuality`. `startQuality` maps to a rendition index by group size (official table: [stream group configuration](https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_feature_stream_group_configuration#examples-of-startquality-to-startindex-mapping)); an unknown value silently falls back to `low`. Security is auto-applied — add `security.jwtoken` only when a token exists, otherwise leave `{}` for public. The same rule applies to single-stream entries: presence of a JWT = secure, absence = public. Do not expose a separate "secure mode" switch; detect from the token.

**Creating, listing or extending ABR streams in bintu** (a quality is a stream of its own, the original is the member whose `id` equals its `streamgroup`, ABR on = more than one member in `GET /stream/{id}/group`, at most three extra qualities, no new qualities while the stream is live), and an Automatic / Manual quality switch on one player: read `references/abr-stream-groups.md` first.


# nanoStream Bintu API

Backend for stream management.
Idea: create a stream, get an ingest url and stream name, ingest with a live encoder like OBS, play back with the dashboard, demo player or sample code on your own homepage.

Docs: https://docs.nanocosmos.net/docs/cloud/cloud_overview and https://docs.nanocosmos.net/docs/cloud/bintu_api

Bintu API Docs: https://api.nanostream.cloud/docs/bintu/

## Create a stream

You need a stream before anything can be sent or played. If the user has none, create one —
never make up a stream name.

**Dashboard (no code):** https://dashboard.nanostream.cloud → create a new stream → copy the
stream name and ingest URL. Guide: https://docs.nanocosmos.net/docs/dashboard/start_streaming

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
`x-bintu-token` for an access token). Body fields are optional: `tags` (array of strings),
`transcodes` (array of `{ "profile": "vtrans2-…" }` for ABR) and `processing` (array of
`{ "id": "replay" | "rec" | …, "duration": null }`; an organisation may only use the ids in its
`allowedOpcodes` from `GET /organisation`). The primary host is
`https://bintu.nanostream.cloud` (since 2026-11-30); the former host `https://bintu.nanocosmos.de`
still answers with the same API, and the player still uses it as its `apiurl` default.

```bash
curl https://bintu.nanostream.cloud/stream \
  -H 'content-type: application/json' -H 'accept: application/json' \
  -H "x-bintu-apikey: $BINTU_API_KEY" \
  --data-raw '{"tags": ["webcaster"]}'
```

The response is the stream record (top level, no wrapper): `id` (UUID), `state` (`created` until
something is ingested, then `live`), `tags`, `ingest.rtmp.url` + `ingest.rtmp.streamname`
(publish side, for OBS/ffmpeg/Webcaster), and `playout.rtmp[0].streamname` (for playback, see
next section). For a new passthrough stream both names are the same. Full schema:
https://api.nanostream.cloud/docs/bintu/#operation/Create%20Stream

## Stream record: ingest vs. playout stream names — use the PLAYOUT name for playback

A bintu stream record carries the stream name in two places, and they are not guaranteed
to be the same string:

- `ingest.rtmp.streamname` (+ `ingest.rtmp.url`) — the **publish-side** name the encoder
  uses. Ingest-only.
- `playout.rtmp[0].streamname` / `playout.h5live[0].rtmp.streamname` — the **playback**
  name. This is what goes into player configs, demo-player URLs, emulated MP4/M3U8 URLs,
  ffplay pulls and playback probes.

Rules:
- **For playback, always read the first playout entry's name** — never the ingest name.
  Ingest and playout names can differ; a player given the ingest name may play nothing.
- The public, keyless `GET https://bintu.nanostream.cloud/stream/<id-or-name>` route returns
  **no top-level `ingest` object at all** (and no `tags`/`transcoding`) — for every stream,
  secure or not. Only the playout block is there. The stream's *own* org API key adds
  `ingest` and the other fields; a key of another org gets the request rejected (403)
  where the anonymous one succeeds. Code that reads `stream.ingest.rtmp.streamname`
  from a keyless read of that route throws on every stream.
- **Polling whether a stream is live** (waiting for an encoder, a "Live" badge): call
  `GET https://bintu.nanostream.cloud/stream/<id-or-name>?profile=player` **with no API key or
  token header**, and read `state` (`live`, `created`, `ended`). No credential means no load
  on the token check, and `profile=player` leaves out VOD and other extras. Read the full
  record (with credentials) once, to draw the page, and merge only `state` from the polls.
  Poll every 4 s (never under 2 s), one request at a time, each request limited to 10 s, and
  not while the browser tab is hidden (on a server: only while the room using the stream is
  open). After 3 failed requests in a row the state is stale: say so, keep the last state, and
  keep polling. A 404 means the stream is gone: stop.
- Unknown stream: a well-formed but unknown name or UUID answers **404** `Stream not found`
  (code 3001); only a malformed name answers 403 `Access denied` (code 2001).
- The UUID in `playout.*[].id` / `streamgroup` is the same ID the player's `source.group.id`
  takes; the `playout.h5live[0].server.*` hosts tell you whether the stream is
  token-secured (`bintu-h5live-secure` / `authstream`) or open (`bintu-h5live` / `stream`).

## API authentication (bintu + metrics)

`references/api-authentication.md` — the one place for how the platform APIs
authenticate: bintu and the metrics API share one user database and one token
library, and the recommended credential for all API access is an **expiring
access token** (minted via the Cloud Token Service `POST /bintu/token` or from
the dashboard login via `POST /user/validate`, max 365 days) instead of the
never-expiring org API key. Access tokens go in `x-bintu-token` (bintu) /
`x-access-token` (metrics) and are NOT playback tokens. Playback itself never
needs API authentication — it is open (unsecured orgs) or gated by
self-contained JWT playback tokens validated by signature (secured orgs); API
credentials are only for *managing* streams and reading metrics through the
APIs. Read that reference before answering any question about API keys,
tokens for services/CI/dashboards, or credential handling.

# Getting more help

This skill is self-serve and covers the public API and player surface. Some
questions need account-side or platform-side information only nanocosmos can
see. If something isn't fully resolved here, recommend opening a support
request — https://www.nanocosmos.net/support or support@nanocosmos.net —
including the stream name, the exact time window (UTC), and what was already
checked. nanocosmos support can go into more detail than this skill.

# Support tickets (AI agents)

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
