# Player pages: multiplayer, organisation discovery, local templates

Details behind `SKILL.md`, "Reference player". Docs for several players on one page (how many,
tips): https://docs.nanocosmos.net/docs/exp/multi-player. Demo player and iframe URL parameters:
https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_embed_detailed.

## Multiplayer page

`https://web.pages.gitlab.nanocosmos.cloud/multiplayer/multiplayer.html?streams=STREAM1,STREAM2&env=prod`
plays 1–10 named streams (`SKILL.md`). `layout=list` gives a compact scrolling list with small
videos, `layout=tabs` one stream at a time.

## Play ALL streams of an organisation (bintu discovery)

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

## Local reference player: URL parameters

`player/player.html` (minimal scaffold), same parameters on `player/player-demo.html`.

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
