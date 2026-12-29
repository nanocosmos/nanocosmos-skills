# nanoPlayer config: modes, switching, events, lifecycle, tokens, groups

Details behind `SKILL.md`, "Embedding the player in a custom page". The hard rules and the
canonical minimal config are in `SKILL.md`; this file holds what an integration needs next and
what the docs don't spell out. The docs are the reference for keys, defaults and payloads:

| Topic | Docs page |
|---|---|
| Every config key, type and default; common mistakes | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api |
| Methods, getting started | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_introduction |
| Features in practice (MOQ, autoplay, reconnect, ABR, switching, responsive, metadata) | https://docs.nanocosmos.net/docs/player/features |
| Events, payloads, player states, pause reasons, error codes | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api_errors |
| Latency control modes | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_feature_latency_control_modes |
| Playback tokens (JWT) | https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_token_security |
| Stream groups, `startQuality` | https://docs.nanocosmos.net/docs/cloud/how_to_setup_streamgroups |

## `latencyControlMode` — the three valid values

This is **not** an end-to-end latency target in seconds. All three modes are low-latency; the value only controls how tightly the player holds to the live edge vs. how much it favors smooth playback. There are exactly three:

| Value (use the literal) | Behavior |
| --- | --- |
| `fastadaptive` | Tracks the live edge most aggressively — tightest hold on low latency. Use it for pages that show off latency (a broadcaster's own monitor, latency demos). |
| `balancedadaptive` | **Default.** Low latency with smoother playback. |
| `classic` | Buffer-based — favors playback stability over the tightest edge tracking. |

Do NOT invent labels like "Ultra-Low (~1s)" / "Balanced (~3s)" / "Stable (~6s)" — those second values are fictional and misleading. Use the literal mode names. The only other valid playback latency knob is the boolean `faststart`; `enableMediaOverQuic` selects the MOQ transport and is unrelated to latency mode.

## `source.options.adaption.rule` — ABR switching behavior, NOT on/off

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

## Other `playback` keys

Every key with type and default (`faststart`, `enableMediaOverQuic`, `enableQuicConnectionProbe`,
`autoplay` / `automute` / `muted`, `metadata`, `reconnect.*`, `timeouts.*`) is in the docs:
https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api#playback. Three things to remember:

- MOQ (`enableMediaOverQuic`) is on by default and falls back to WebSocket where it isn't
  available; keep `enableQuicConnectionProbe` paired with it. It is unrelated to
  `latencyControlMode`.
- Browsers autoplay only muted: keep `automute` on with `autoplay`.
- All of these are **setup-time**: changing one after `setup()` needs `destroy()` + a fresh
  `setup()`. In a UI, restart the player when such a toggle changes.

## Timecode and timed metadata (`onMetaData`)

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

## `source.options.switch` — additional fields beyond `timeout`

A complete `options` object carries more than `switch.timeout` and `adaption.rule`:

```js
options: {
  adaption: { rule: "deviationOfMean2", downStep: 1 },
  switch: { method: "server", pauseOnError: false, forcePlay: true, fastStart: false, timeout: 20 }
}
```

The player sets `adaption.downStep` and `switch.method`, `pauseOnError` and `forcePlay` itself when they are omitted, so leave them out; `switch.fastStart` is deprecated, don't set it. Defaults per field: https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api#sourceoptions. A normal scaffolded page (single entry or a group) needs no `source.options` at all — set `options.switch`/`options.adaption` only for a multi-entry `entries` list or when the page calls `switchStream`/`updateSource`. Name these fields when a customer's config contains them; describe what they do only from the nanoPlayer documentation.

## Events & error handling (use these, don't poll)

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
key of the object given to `setup()` (as in the canonical config in `SKILL.md` and in `player/player.html` /
`player-simple.html`), never as a post-hoc `.then(function () { player.on(...) })`.

## Player lifecycle: play / pause / stop / destroy — and what each does to the backend session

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

## Switching to a different stream without tearing the player down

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

## Token-secure (JWT) playback in the JS player

For the JS player, secure playback does NOT change `serverDomain` and does NOT use a `bintu-splay` / `/authhttp/` URL — that secure-host/path form belongs to the emulated MP4/M3U8 method (`SKILL.md`, "Live Playback", B), not the player. The only difference from public playback is adding a `security` block to the entry. The player routes to the secure edge automatically when a `jwtoken` is present.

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

The JWT is generated server-side with the org's secure key. Decoded claims (from the example token in `SKILL.md`, "Live Playback", B): `aud` = `"splay"` (audience must match the secure play target), `iss` = `"nanocosmos"`, `orgahash` (org hash), `sub` (playout UUID), `iat`/`nbf`/`exp` (lifetime), and optional `tag`/`user` for tracking. The edge validates signature + `exp` + `aud` before serving frames.

> **STS token playback is DEPRECATED** — do not use it in new examples or generated pages. Use JWT. If a legacy STS integration must be supported, refer to the official docs (https://docs.nanocosmos.net) rather than scaffolding it from here.

## Playing an ABR group by group ID (UUID or stream name)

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

`source.group` reads `id`, `apiurl`, `security.jwtoken`, `startQuality`. `startQuality` maps to a rendition index by group size (official table: [stream group configuration](https://docs.nanocosmos.net/docs/cloud/how_to_setup_streamgroups#examples-of-startquality-to-startindex-mapping)); an unknown value silently falls back to `low`. Security is auto-applied — add `security.jwtoken` only when a token exists, otherwise leave `{}` for public. The same rule applies to single-stream entries: presence of a JWT = secure, absence = public. Do not expose a separate "secure mode" switch; detect from the token.

**Creating, listing or extending ABR streams in bintu** (a quality is a stream of its own, the original is the member whose `id` equals its `streamgroup`, ABR on = more than one member in `GET /stream/{id}/group`, at most three extra qualities, no new qualities while the stream is live), and an Automatic / Manual quality switch on one player: read `references/abr-stream-groups.md` first.
