# nanoStream Webcaster — details and recipes

Details for building Webcaster (browser ingest) pages. The staged build (simple page → metrics →
quality selection → quality indicators) and the rules every page needs are in `SKILL.md`,
"Browser ingest with nanoStream Webcaster". Docs:
https://docs.nanocosmos.net/docs/webrtc/nanostream_webrtc_getting_started and the class
reference https://nanocosmos.github.io/webcaster/docs/.

## Local HTTPS

A Webcaster page must run over `https://`, also locally (`http://localhost` works in some
browsers, but the page must behave the same locally and in production). Serve the folder with a
self-signed certificate and accept the browser warning once:

```bash
mkdir -p certs && openssl req -x509 -newkey rsa:2048 -nodes -days 825 -sha256 \
  -keyout certs/key.pem -out certs/cert.pem -subj "/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
python3 -c 'import http.server,ssl; s=http.server.ThreadingHTTPServer(("127.0.0.1",8453),http.server.SimpleHTTPRequestHandler); c=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); c.load_cert_chain("certs/cert.pem","certs/key.pem"); s.socket=c.wrap_socket(s.socket,server_side=True); s.serve_forever()'
```

Keep `certs/` out of git. Pick a free port (`lsof -nP -iTCP:<port> -sTCP:LISTEN`).

## API in short

- Methods: `setup`, `startPreview`, `startBroadcast`, `stopBroadcast`, `setMuted({audio, video})`,
  `isMuted`, `getUpstreamStatus`, `getMediaStreamSettings`, `sendMetadata`, `recover`,
  `dispose(stopTracks)`.
- Events (set as properties before `setup()`): `onStateChange`, `onConnectionStateChange`,
  `onReconnectionStateChange`, `onError`, `onMetrics`.
- Bitrates are bits per second: `HelperUtils.kbps(n)`.
- Metrics (`onMetrics(m)`, `m.rtcstats`): `connection.rtt` (ms), `connection.packetLoss` (%),
  `video.bitrate` (kbit/s), `video.width`, `video.height`, `video.framerate`, `video.sendDelay`
  (Chromium only), `audio.bitrate`; each with `.value` (also `.min`, `.max`, `.avg`).
  `m.errorMessage` / `m.errorCode` when a metric reports an error.

## Two orders: stream first or camera first

`new Webcaster(config)` throws without `streamName` ("Either auth or streamName should be
passed"), and its config is fixed at construction:

- **Stream first:** create the `Webcaster` with `mediaStreamCfg`; the SDK opens the camera
  (`setup()` + `startPreview()`). Good when the stream name is known up front, or the page
  creates the stream itself. This is the order of stage 1.
- **Camera first:** open the camera yourself (`getUserMedia` → `<video>.srcObject`) and create
  the `Webcaster` on Go live with `inputCfg.mediaStream`. Good when the user types a stream name
  after the preview is on, and for a screen (`getDisplayMedia`) or canvas source. Constrain
  `getUserMedia` to the same 640×480 as stage 1.

Changing stream name, device or quality means `dispose()` + a new `Webcaster`.

## Camera and microphone

- **Say why the camera failed**, from the `getUserMedia` error name: `NotAllowedError` = blocked
  (unblock the site, then retry), `NotFoundError`/`OverconstrainedError` = none found,
  `NotReadableError`/`AbortError` = busy in another app or tab, no `navigator.mediaDevices` =
  not HTTPS. Watch `navigator.permissions.query({name: "camera"})` to retry when the user
  unblocks.
- **Release the camera.** `dispose()` keeps camera and mic running; `dispose(true)` stops them,
  but only after an awaited network call. On `pagehide` also stop the preview `MediaStream`'s
  tracks yourself, synchronously. While live, a `beforeunload` prompt guards closing or
  reloading the tab.
- **Overlapping device switches.** A slow camera (e.g. OBS Virtual Camera) can still be opening
  when the user switches again. Count the runs and let only the newest attach to the preview; an
  older one that finishes stops its tracks (otherwise: "Preview video-element already has a
  source set").

## Safari audio session

nanoPlayer 5.1+ sets `navigator.audioSession.type = "playback"` when it plays over MoQ — on the
same page or in a same-origin frame — and Safari then refuses capture ("AudioSession category is
not compatible with audio capture"). On a page that captures: set
`navigator.audioSession.type = "play-and-record"` (guarded; only Safari has it) before every
capture (`getUserMedia`, `setup()`, `startBroadcast()`), and give any player on that page
`playback.manageAudioSessionType: false`.

## Player on the same page

For the broadcaster's own monitor: set the player up a few seconds after `connected`, destroy it
on Stop, and add `manageAudioSessionType: false` (see Safari above).

## Creating the stream from the page

The page does not need a stream name from the user: it can create its own stream, as Instant
Live Stream in the Builder Hub does on every run: `POST https://bintu.nanostream.cloud/stream`
from the browser (bintu allows CORS) with an expiring **access token** in `X-BINTU-TOKEN`, never
the organisation API key (see `references/api-authentication.md`). Take
`ingest.rtmp.streamname` for the Webcaster and put it in the address (`?stream=`), so a reload
keeps it. A token in a page is public: mint it short-lived, `aud: ["bintu"]`, for a demo
organisation.

## Player link for a phone

Show the player URL as a QR code next to the link (a small vendored library such as
qrcode-generator, MIT). A `localhost` URL does not open on a phone: say so under the code and
point to the LAN address or the deployed page.
