# Test streams and desktop playback with ffmpeg / ffplay

Options and recipes behind `SKILL.md`, "Live Ingest with ffmpeg" and "Playing a stream on the
desktop". Encoder settings (codec, keyframes, bitrate by resolution) and OBS setup are in the docs:
https://docs.nanocosmos.net/docs/cloud/live_encoding. SRT ingest:
https://docs.nanocosmos.net/docs/cloud/srt_ingest.

## Test stream script: options and presets

`scripts/send_test_stream.sh` (examples in `SKILL.md`).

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

## Desktop playback with ffplay (low-latency)

To play a stream in a native desktop window on macOS, use **ffplay** — it is the
ffmpeg project's SDL-based renderer. Homebrew's `ffmpeg` binary is built WITHOUT
a display output device (no `sdl`/`opengl` muxer), so plain `ffmpeg` cannot open
a window; use `ffplay` (verify with `ffmpeg -devices | grep -i sdl` → empty).

Point it at the emulated Low-Latency **MP4** URL (`SKILL.md`, "Live Playback", B). Low-delay flags:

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

### RTMP playback (pull)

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
