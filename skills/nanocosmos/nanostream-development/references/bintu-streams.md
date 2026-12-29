# Creating and reading streams in the bintu API

Details behind `SKILL.md`, "nanoStream Bintu API". Docs:
https://docs.nanocosmos.net/docs/cloud/bintu_api (create, read, states, tags, errors); every
route and response schema: https://api.nanostream.cloud/docs/bintu/. Adaptive Bitrate groups:
`references/abr-stream-groups.md`. Credentials: `references/api-authentication.md`.

## Create a stream with the API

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
