# Changelog

## 2026-12-29 sync

- `nanostream-development` 1.4.9 → 1.5.0 — `SKILL.md` is much shorter: it keeps the
  rules, the canonical player config, the scripts and the list of docs pages.
  Lookup material moved to `references/`: `player-config.md`, `player-pages.md`,
  `ffmpeg.md`, `bintu-streams.md`, and the four Webcaster build stages in
  `webcaster.md`. Docs links follow the restructured docs.nanocosmos.net.
  `switch.fastStart` is deprecated: don't set it. The deprecated STS token URLs
  for emulated MP4/M3U8 playback are removed.
- `nanostream-diagnostics` 2.35.0 → 2.35.1 — `readonly_orgs.sh` follows the host
  settings `BINTU_API_URL` and `CTS_API_URL` like the other scripts.

## 2026-12-22 sync (2)

- `live-events` 1.1.1 → 1.1.2 — the references name the questions they answer,
  so a search for a live-event topic finds the skill.

## 2026-12-22 sync

- New skill `live-events` 1.1.1 — guided setup of a complete interactive live
  event from templates (cooking class, webinar or talk, wedding or family
  celebration), for hosts without a technical background: a viewer page with
  live video, optional captions and translations, polls, questions, countdown
  and recordings with chapters, and a private studio to go live from the
  browser or OBS. Video runs on nanocosmos through the nanocosmos connector;
  the page runs on Cloudflare's free plan, or on your own computer or server.

## 2026-12-18 sync

- `nanostream-diagnostics` 2.34.1 → 2.35.0 — other hosts: an account on
  white-label domains or a dedicated setup sets `BINTU_API_URL`, `CTS_API_URL`,
  `BINTU_INGEST_URL`, `BINTU_PLAY_URL` and `BINTU_SPLAY_URL` in `.env` or in the
  environment, and every script follows. A non-default host is named once on
  stderr. The defaults are listed in `scripts/.env.example`.
- `nanostream-development` 1.4.8 → 1.4.9 — `create_stream.sh` reads
  `BINTU_API_URL` also from `.env`; `send_test_stream.sh` takes
  `BINTU_INGEST_URL`.
- The executable bit is back on five scripts.

## 2026-12-17 sync

- `nanostream-analytics` 1.3.5 → 2.0.0 — **breaking:** the skill follows the
  paths of Analytics API 3.0.0 (`/v2/troubleshooting/*` is `/v2/rtmp/*`,
  `/v2/webrtc/video/*` and `/v2/playback/{playerId}/*`; `usage/history` is
  renamed). It reads the generated route documentation: `catalog.md` and one
  card per route under `references/v2/` and `references/internal/`.
  `references/endpoints.md` and `scripts/describe_endpoint.sh` are removed.
  One answer takes at most 20 requests. `query.sh --body` sends the six read
  routes that take a JSON body, and `query.sh` refuses the routes that create
  or show a credential. Every request names the skill in its `User-Agent`.
  `env.sh` reads a `.env` with Windows line ends and spaces around `=`.
- `nanostream-development` 1.4.0 → 1.4.8 — `multi_test_streams.sh` and
  `multi_test_streams.mjs` send several test streams at once and open the
  multiplayer with them. `create_stream.sh` prefers the access token
  (`NANO_API_TOKEN`) over the API key and takes `-P` for live processing.
  New: timecode and timed metadata (`onMetaData`), the multiplayer link for
  all streams of an organisation, and the rule for polling whether a stream is
  live. An offline or missing stream arrives via `onError`; there is no
  `onStreamInfoError` event. Webcaster pages work with the default ingest;
  only transcoding needs the `bintu-vtrans` host.
- `nanostream-diagnostics` 2.28.2 → 2.34.1 — new `references/custom-domains.md`
  (which domain to use, blocked or switched domains). New scripts:
  `get_multiplayer_url.sh` (multiplayer link for the streams of an
  organisation) and `readonly_orgs.sh` (your organisations at a glance, and
  read-only access tokens for them). `env.sh` works under `set -u` and reads a
  `.env` with Windows line ends. API examples use `bintu.nanostream.cloud`.
- `nanostudio` 1.1.1 → 1.1.3 — overlays apply on every target or on none: an
  overlay set on some targets only is ignored on all of them. API examples use
  `bintu.nanostream.cloud`.

## 2026-11-20 sync

- `nanostream-development` 1.3.7 → 1.4.0 — new section "Browser ingest with
  nanoStream Webcaster" with `references/webcaster.md`; new "Create a stream"
  section with `scripts/create_stream.sh`; new
  `references/abr-stream-groups.md` (ABR stream groups in the bintu API).
- `nanostream-diagnostics` 2.28.1 → 2.28.2 — reading an ABR group right: ABR is
  on when the group has more than one member, each quality is a stream of its
  own, and stream options such as captions belong to the original stream.
- `nanostream-analytics` 1.3.4 → 1.3.5 — docs links point to
  docs.nanocosmos.net.

## 2026-11-11 sync

- `nanostream-development` 1.3.6 → 1.3.7 — a player config with `source.group`
  never carries `source.startIndex` or `source.options.adaption`; group
  examples use `startQuality`.
- `nanostream-diagnostics` 2.28.0 → 2.28.1 — ABR troubleshooting verifies the
  setup with `GET /stream/<name>/group`. Payment-method and invoice questions
  go to sales@nanocosmos.net.
- `nanostudio` 1.1.0 → 1.1.1 — `startIndex` applies to `entries`-based configs
  only.

## 2026-10-29 sync

- `nanostudio` 1.0.3 → 1.1.0 — new `references/chroma-api.md`: automating a
  nanoStudio Chroma setup through the API, in order (ingest stream, one stream
  per brand, background and overlay upload, the `chroma_key` option, live
  tuning, saving and adding or dropping a brand), and how a branded output is
  played: one brand per page and player, by its stream group.
- `nanostream-diagnostics` 2.28.0 — version stamp only.

## 2026-10-26 sync

- `nanostream-analytics` 1.3.3 → 1.3.4 — the OpenAPI spec is no longer bundled.
  `describe_endpoint.sh` fetches the official spec from
  `https://api.nanostream.cloud/docs/analytics/v2/openapi_v2.json` and caches
  it locally, so new routes appear without a skill update.

## 2026-10-24 sync

- Every skill now carries `tests/questions.txt` — example questions with the
  expected answer shape — and `tests/run.sh` at the repo root asks them all
  through `claude -p` and checks the answers ("Try it yourself" in the README).
- All scripts are executable again (the build had dropped the mode bit).
- `dark-neutral-studio` 1.1.1 — no more pointer to a team-only skill.

## 2026-10-23 sync (2)

README: the install section now lists all four routes — Claude Code plugin,
clone into `~/.claude/skills/`, `npx skills` / `gh skill`, and `install.sh` —
with the matching update command for each. `nanostream-development` carries
its changelog in `CHANGELOG.md` instead of `SKILL.md`. The plugin carries a
listing icon in `.claude-plugin/icon.png`.

- `nanostream-analytics` 1.3.2 → 1.3.3 — the duplicate generated code samples
  (`Python + Python3`, `Csharp + Restsharp`) are removed from
  `references/openapi_v2.json`; one sample per language remains.

## 2026-10-23 sync

Public home is now https://github.com/nanocosmos/nanocosmos-skills; the README
was rewritten for an outside audience and the internal review notes removed.

- `nanostream-diagnostics` 2.20.0 → 2.23.0 — credentials can live in the
  user-level `~/.config/nanocosmos/.env` (same path on macOS, Linux and
  Windows; survives plugin updates), created by the new `init_env.sh`;
  `NANOCOSMOS_ENV_FILE` override. `get_stream_config.py`, `env.py` and
  `parse_probe_output.py` split out of the bash scripts. New helpers:
  `record_rtmp_flv.sh` (RTMP pull recording with log), `relay_stream.sh`
  (restream with ffmpeg), `set_stream_captions.sh`, `set_stream_processing.sh`,
  `setup_restream_captions.sh`/`.js` (Live Captions, Live Processing,
  restream setups). Token-generation, security-tokens and check-stream-live
  references updated; keyless `/stream/<id>` route semantics documented.
- `nanostream-analytics` 1.2.0 → 1.3.2 — query-semantics additions, including
  how to read a `101004` error (range limit vs. malformed date); same
  credential-file change as above.
- `nanostream-development` 1.3.3 → 1.3.6 — ingest vs. playout stream names,
  keyless route behaviour, credential-file note in `api-authentication.md`.

## 2026-09-26 sync

Cumulative sync of source changes accumulated since 0.1.0 — the changelog
wasn't updated on every intermediate sync; going forward each sync gets its
own dated entry here.

- `nanostream-diagnostics` 2.10.0 → 2.20.0 — `check_gop_secure.sh` /
  `check_gop_unsecure.sh` renamed to `probe_stream_secure.sh` /
  `probe_stream_unsecure.sh`: now also reports video/audio codec, profile,
  level, chroma subsampling, resolution and bitrate alongside GOP, not just
  the keyframe interval. New `ingest-regional-routing-issues.md` reference
  and `create_access_token.sh` script. Several other reference updates.
- `nanostream-analytics` 1.1.0 → 1.2.0 — unified `NANOSTREAM_EMAIL` /
  `NANOSTREAM_PASSWORD` credential precedence across scripts;
  `NANO_API_TOKEN` accepted as an alternative to email/password login.
- `nanostream-development` 1.2.6 → 1.3.3 — new `api-authentication.md`
  reference and `send_test_stream.sh` script.
- `dark-neutral-studio` 1.0.1 → 1.1.0, `nanostudio` 1.0.0 → 1.0.3 — SKILL.md
  updates (no detailed per-change history recorded for these two before
  this changelog was refreshed).

## 0.1.0 — 2026-08-23

Initial generated release candidate:

- `nanostream-analytics` 1.1.0 — query your own Analytics metrics with your dashboard account (API spec, endpoint map, query semantics, auth/query scripts)
- `nanostream-development` 1.2.6 — player 5 integration, ingest, playback, demo player pages
- `nanostudio` 1.0.0 — the production-tools product line: nanoStudio Chroma (server-side chroma-key / multi-brand compositing) onboarding and troubleshooting
- `nanostream-diagnostics` 2.10.0 — self-serve diagnostics scripts + 36 troubleshooting references (the public tier of nanocosmos's support knowledge base; version tracks that source)
- `dark-neutral-studio` 1.0.1 — portable dark AV-workbench UI design system
