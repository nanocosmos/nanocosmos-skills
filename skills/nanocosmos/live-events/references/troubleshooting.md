---
triggers:
  - live event problem
  - event page not working
  - studio not working
  - webinar problem
  - wedding stream problem
  - cooking class problem
  - guest code
  - guestbook
---

# Troubleshooting (things that really happened)

Shared by every template. Each template has its own list too: templates/<template>/troubleshooting.md.

**OBS says "Failed to connect to server"**
Wrong server or key (copy them from the studio page's OBS box), the stream was deleted, or the same
key is already streaming from another computer. The server path differs per account (`.../live` on
one, `.../rec` on another): it must be `ingest.rtmp.url` of the stream, written to `ingestUrl` in
config.json. Old builds without `ingestUrl` showed a guessed `.../live`.

**OBS: imported profile or scenes don't show up**
Importing only adds them. Pick them in OBS's menu bar: Profile > (the event's name) and
Scene Collection > (the event's name). Stop streaming first: OBS can't switch profiles while live.

**OBS: the camera scene is black after the import**
Double-click "Camera" in Sources and pick the camera. The import can't know the device.

**The studio says "Not live yet" although OBS is streaming**
The page checks every 5 s; wait 10 s. Check the stream key is the one on the studio page.

**Recordings disappeared from the viewer page**
The stream record was deleted (bintu answers "Stream not found", code 3001) while
the recording files still play. The viewer page now lists visible recordings from its own saved
list, so they stay. But OBS can no longer stream to that key and the studio's recordings list is
empty. Fix: create a new stream (nanocosmos-setup.md, step 2), rebuild with the new stream name,
redeploy (deploy-cloudflare.md, "Changing the site later").

**The same event shows twice / a recording called just STREAM.mp4**
One event can produce two files plus an alias for the latest. The pages keep one per 10 minutes and
hide the alias.

**Captions: "No captions in this language yet"**
Captions only run while live and appear about 5 to 7 s after speech. Check the language is in the
stream's captions setting (`getStreamOptions`) and in the page's `captions.languages`.

**"Wrong host key"**
The key is the `HOST_KEY` secret in Cloudflare. Cloudflare never shows it again; set a new one under
Worker > Settings > Variables and Secrets. Own computer: `hostKey` in `config.json`.

**The next date doesn't show on the viewer page**
It shows only while the stream is not live and until one hour after its start. Set it in the studio
(Next class / Next webinar / The big day). The page reloads it every 5 minutes and when the tab comes back to the front.

**Cloudflare error 1027**
Free plan daily limit reached (deploy-cloudflare.md, "Limits").

**Captions picked but nothing shows under the video**
In the browser console, look for `[NanoMessenger] Received message`. If lines arrive, it's the page's
display: the caption box must be on a layer above the player (`.cc` has `z-index:5`; run
`scripts/check_overlays.py site`). If nothing arrives, check the stream's captions setting
(`getStreamOptions`) and the captions uptime in Analytics (`analytics.captionsUptimePerStream`).
Captions only run while live and appear about 5 to 7 s after speech.

**The site was updated but the page looks unchanged**
The browser kept the old version. Reload, or add `?fresh=1` to the address.

**Own computer: the public address doesn't open**
Usually a port mismatch: Funnel forwards to a port where nothing runs. See deploy-local.md, step 3
(`tailscale funnel status` must show the port from the start message).

**Own computer: the server doesn't start**
Read the Terminal: "Node.js is not installed / too old" (install the LTS from nodejs.org), or "Port
PORT is already in use" (the live page server is probably already running in another window; close it,
or set another `"port"` in `config.json`).

**Browser go-live: "The camera or microphone is blocked"**
The browser asked and someone clicked Block, or the system blocks it (Mac: System Settings › Privacy
& Security › Camera / Microphone, allow the browser). Then click the camera icon in the address bar,
allow both, and click "Turn on camera" again.

**Browser go-live: "The camera is busy"**
Another app or tab uses the camera (Zoom, Teams, FaceTime, OBS). Close it there and try again.

**Browser go-live: "already live from somewhere else"**
OBS or another tab is sending to the same stream, or a session that wasn't stopped is still
timing out. Stop it there, or wait a minute.

**Browser go-live: "Going live" never turns into "sending" / "Connection lost, reconnecting"**
The network blocks the browser's live connection (common on company or hotel networks and VPNs).
Try another network (phone hotspot), or use OBS, which goes through more networks.
The same happens from a cloud machine with web-only internet access.

**Viewers see the picture sideways, or with black side stripes**
iPhones keep sending upright camera frames after the phone is turned. Browser
go-live therefore turns the picture itself, by the phone's orientation (`window.orientation` /
`screen.orientation.angle`), so the picture is upright in the live player, in recordings and in any
other player. With rotation lock on, the page stays upright, so the studio reads the motion sensor
(iPhone asks once for "Motion & Orientation" access on "Turn on camera") and turns itself and the
picture. The shape follows the phone: sideways 854x480, upright 480x854, always filled edge to edge;
the viewer page reshapes its player box to the picture, so there are no black stripes. Turning the phone
while live changes the stream's shape mid-stream (the recording has both shapes). Still sideways: an older site version (rebuild and update), or OBS / another app.
The nanoPlayer can also turn the picture from a `nanoStreamStatus.VideoRotation` metadata message,
but that turns only the live player, not recordings: not used here.

**Browser go-live: "only works on a secure (https) page"**
The studio must be opened through its https:// address (Cloudflare always is). On the own computer,
http://localhost works on that computer only; from elsewhere use the https tunnel address.

**Viewers hear nothing**
Browsers start videos muted. Viewers tap "Turn sound on".

**The player stays on "… isn't live right now" (each template words it its own way)**
The stream is not live yet, or the page points to another stream. The address can override it:
`?stream=XXXXX-YYYYY`.
