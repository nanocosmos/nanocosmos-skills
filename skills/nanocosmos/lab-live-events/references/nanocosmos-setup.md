# nanocosmos setup (with the nanocosmos MCP connector)

Everything here runs through the nanocosmos MCP tools (`search`, `describe`, `execute_read`, `execute`).
Always `describe` an operation before the first call; don't guess field names.

## 1. Check the connection and the organisation

```js
// execute_read
const o = await bintu.organisationInfo(); const d = o.data || o;
return { name: d.name, liveCaptioning: d.liveCaptioning, allowedOpcodes: d.allowedOpcodes, secure: d.secure, trial: d.trial };
```

- If the tools are missing or the call fails with a sign-in error: the user has to connect the
  "nanocosmos APIs" connector in their claude.ai connector settings and sign in with their
  nanocosmos account (free account: Builder Hub, https://builder.nanocosmos.net).
- `allowedOpcodes` says which extras the account has: `rec` (recording), `thumbs` (thumbnails).
- `liveCaptioning: true` means captions can be offered. If false, skip the captions question.
- Environment: read the bintu base URL in the connector's server instructions.
  `bintu-staging.nanostream.cloud` means `"env": "staging"`; `bintu.nanocosmos.de` and
  `bintu.nanostream.cloud` mean `"production"`. Write that base URL to `bintuApi` in config.json
  (the pages then call exactly the API the connector uses). The site must use the same environment
  as the stream.

## 2. Create the stream

Create it with recording and thumbnails in one call (only include what `allowedOpcodes` allows):

```js
// execute
const r = await bintu.createStream({ body: { tags: ["<template>"], processing: [{ id: "rec" }, { id: "thumbs", interval: 45 }] } });
const s = r.data || r;
return { id: s.id, streamName: s.ingest.rtmp.streamname, ingestUrl: s.ingest.rtmp.url, opcode: s.opcode };
```

- OBS **Server** = `ingest.rtmp.url` exactly as returned. Never build it by hand: it differs per
  account (seen: `.../live` on one account, `.../rec` on another). Write it to `ingestUrl` in
  config.json: the studio and the OBS import files use it.
- OBS **Stream key** = the stream name (`XXXXX-YYYYY`).
- Keep the stream id for captions.
- Check the viewer page can read it without a key (the page does this every 5 s):
  `GET {bintu}/stream/{streamName}?profile=player` should answer 200 with `state: "created"`.

## 3. Captions (optional, paid add-on)

Set them BEFORE the first go-live; they then start by themselves on every broadcast.

```js
// execute
await bintu.createStreamOptions({ id: STREAM_ID, body: { name: "captions",
  options: { engine: "deepgram", sourceLanguage: "en", targetLanguages: "de,pt" } } });
```

Rules learned the hard way:
- **One captions setting per stream.** A second create fails with 409, code 3024. Change it with
  `modifyStreamOptions({ id, body: { name: "captions", group: "captions-1", options: {...} } })`.
- **Spoken language plus translations in one setting is refused on staging** (400, code 23014),
  although the docs say `targetLanguages: "en,de"` gives both. So offer ONE of:
  - captions in the spoken language only: `targetLanguages` = the source, e.g. `"en"`
  - translations only: `targetLanguages` = other languages, e.g. `"de,pt"`
  Tell the user, and report it to the nanocosmos team if they need both.
- Language codes: en, de, pt, pt-BR, es, fr, it, nl, pl, tr, ja, ko and many more (`describe`
  `bintu.createStreamOptions` lists them all). Source and target must not share a base language.
- The docs say captions need a secure organisation; a non-secure staging org with
  `liveCaptioning: true` accepted the setting. Treat the first live run as the real test.
- Cost: captions are charged per streamed hour (pay as you go). Say so before switching them on.

### How the viewer page shows them

- Script: `https://nmessenger.nanostream.cloud/client/nmessenger.js` (class `NanoMessenger`).
- Server `nmessenger.nanostream.cloud`, port 443, anonymous read-only access.
- One channel per language: `STREAMNAME-SOURCE-TARGET`, e.g. `odog8-6MvO0-en-de`.
- The library writes captions with `innerHTML`; the page subclasses it and shows plain text instead.
- The page's `captions.languages` must list exactly the target languages set on the stream.
- Status: verified end to end on production (Dec 2026): source `de`, translations `en,pl,pt`,
  channels `STREAM-de-en` etc. Messages arrive as `{"user":"bot","text":"...","ts":...}`.
  Check usage with `analytics.captionsUptimePerStream`.
- The caption box must sit on a layer above the player: the nanoPlayer draws its video at
  `z-index:1`. `scripts/check_overlays.py` tests this (captions, greeting banner, waiting screen).

## 4. Recordings

- Each broadcast creates a new file, e.g. `https://bintu-vod-staging.nanocosmos.de/vod/rec/STREAM-1796484473.mp4`
  (the number is the start time in Unix seconds). There can be two files per stream and an alias
  `STREAM.mp4` for the latest; the pages hide duplicates and the alias.
- The studio page lists them from `GET {bintu}/stream/{name}?asset_limit=50` (`playout.web`, type `vod`).
  The host makes each one visible, names it and can set "visible until".
- The viewer page shows only recordings the host made visible.

## 5. Security (what this proof of concept does NOT do)

- The stream key is the stream name: anyone who learns it could stream to it. No ingest webhook here.
- Playback is open: anyone with the stream name can watch.
- For a real launch: a dedicated organisation, a custom ingest webhook (checks a secret in the
  stream key) and secure playback with tokens. Both are organisation-wide settings.

## 6. Guest-code templates (wedding): how private it is

- The guest code keeps strangers away from the page, the guestbook and the program, and the stream name
  is only handed out with the code. But playback itself stays open: a guest who copies the stream name
  could pass it on. For most weddings that is enough; say it once, plainly, if the couple asks how private it is.
- Stronger: secure playback with tokens (organisation-wide setting, `secure: true`, playback tokens
  from CTS). Not built into this version.
