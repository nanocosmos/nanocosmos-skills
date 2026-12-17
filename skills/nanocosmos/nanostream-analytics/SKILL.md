---
name: "nanostream-analytics"
description: "Query your own nanoStream Analytics metrics via the Analytics API v2 with your Analytics dashboard account: playtime, buffering ratio, latency, startup time, concurrent viewers, playback start success and errors, ingest monitoring (bitrate, SRT, RTMP, frame delay), byte usage, world-map breakdowns, alerts and Live Captions usage. Read-only — authenticates with ANALYTICS_EMAIL/ANALYTICS_PASSWORD (your dashboard login) or an expiring access token (NANO_API_TOKEN, recommended for services). Also use when the user asks about access to the Analytics API or its credentials (NANO_API_TOKEN, ANALYTICS_EMAIL, ANALYTICS_PASSWORD), including requests to show or copy an Analytics token. Not for a general request to show a .env file. Also use for requests to change alert settings or alert receivers: they can be changed only in the Analytics dashboard. Also use for an organisation-wide check of all ingest streams or current ingest alerts (\"is everything running fine right now\"); it needs no stream names."
license: (c) nanocosmos
metadata:
  version: 2.0.0
  author: nanocosmos
  category: analytics
  updated: 2026-11-17
---

# nanoStream Analytics API

Programmatic, read-only access to nanoStream Cloud Analytics — pull metrics
directly instead of clicking through the dashboard.

The skill carries the generated route documentation of the API: one catalog
per spec and one card per route under `references/<spec>/`. **Before you
select a route, read both catalogs with the Read tool:
`references/v2/catalog.md` and then `references/internal/catalog.md`. Do not
grep or `cat` a catalog to find a route, also when the question has one clear
word: read the catalog whole.** The second one holds the routes the first one lacks: single samples of RTMP,
Webcaster and playback metrics, stream search and the revocation state of
playback tokens. A selection made from the `v2` catalog alone misses them.
The card gives the parameters, limits, response and errors. The procedure is
in "Find the route and its parameters" below. Do not answer from memory that
a route does not exist: the catalogs decide.

**Read-only by construction.** The scripts issue GET requests, and POST only
for the six read routes that take a JSON body (see below). `query.sh` sends
no write route. It refuses the alert-notification write routes even if the
credential would permit them — a mistaken change there can silently stop alert delivery
for the whole organisation. Reading the alert receivers works. The API has
write routes for the alert receivers; this skill does not call them. Use a
read-only Analytics account. Do not add wrappers for the write routes. Change
alert settings and receivers in the Analytics dashboard.

**No credentials.** `query.sh` also refuses the routes that create or show a
token or a login link: `getSecurePlaybackToken`, `getPlaybackTokenByJti` and
`getTroubleshootingLink`, and the list check `checkPlaybackTokenListRevoked`. When a question asks for one of them, answer that
this skill does not create or show credentials, and do not build the request
yourself.


## Setup (once)

The Analytics API has **no API key**. The card `authenticateUser` gives the
login, the token lifetime and how to make a long-lived token.

**Credentials — use one of the two, the token first:**

1. **Access token (recommended).** `NANO_API_TOKEN` holds an expiring access
   token minted via the Cloud Token Service. It takes precedence over
   email/password, expires, and carries no login. Use `aud: ["metrics"]` alone
   unless you also need bintu.
2. **Dashboard login.** `ANALYTICS_EMAIL` and `ANALYTICS_PASSWORD` — your
   Analytics dashboard login. The scripts exchange it for a token.

**Where to put them:** in the user-level file **`~/.config/nanocosmos/.env`**.
It lies outside the skill folder and the plugin cache, so a plugin update cannot
remove it, and the scripts find it from any working directory. The file is
shared with the `nanostream-diagnostics` skill: run that skill's
`scripts/init_env.sh` with this skill's `scripts/.env.example` as argument. It
creates the file or appends the Analytics block, and never overwrites a value.
Or append the block from `scripts/.env.example` by hand.
`NANOCOSMOS_ENV_FILE=<path>` makes the scripts read only that file.
Alternatively, export the variables in your shell **before you start Claude
Code** — a running session does not see a later `export`. **Never commit a
`.env`.**

**Required once: block the credential file for the agent.** Add the deny rules
from *Tool-level enforcement* below to `~/.claude/settings.json`. The credential
rules in this file work only while this skill is loaded; an agent without the
skill loaded can print a token from a `.env` on request. The deny rule works in
every session.

**Long-lived token (frequent question):** the card `authenticateUser` says how.
With `aud: ["bintu","metrics"]` one token drives both APIs:
`x-bintu-token` header for bintu, `x-access-token` for Analytics.

The same access token also drives the bintu API —
`NANOSTREAM_EMAIL`/`NANOSTREAM_PASSWORD` are accepted as unified aliases for
`ANALYTICS_EMAIL`/`ANALYTICS_PASSWORD`.


Because this is an account password rather than a scoped key: use a read-only
account, do not reuse a password from anywhere else, and never paste
credentials or tokens into responses, tickets, or client-side code.

`scripts/get_token.sh` handles the token lifecycle — it caches the JWT in a
0600 file under `$TMPDIR` and refreshes it automatically shortly before expiry.
You should not need to call it directly.

## Scripts

| Script | Purpose |
|---|---|
| `scripts/query.sh <path> [--body '<json>'] [key=value ...]` | Authenticated request against a `/v2/...` read route: GET, POST with `--body` for the six body read routes. Repeat a key for array filters. Exits `3` when the API reports no data. |
| `scripts/get_token.sh [--refresh]` | Prints a valid JWT, cached until shortly before expiry. Called automatically by `query.sh`. |
| `scripts/whoami.sh` | Which account, which organisation, access level, token TTL. The level comes from the login, or from the token claim `metrics`. Run it first when a figure will be quoted. |
| `scripts/env.sh` | Internal helper: loads `.env`, locates a working Python 3 (`PY`), exports the config. Sourced by the others. |
| `scripts/_python.sh` | Internal helper: finds a Python 3 that really runs. Sourced by `env.sh`. |
| `scripts/_user_agent.sh` | Internal helper: sets the `User-Agent` of every request to `nanostream-analytics-skill/<version>`. Sourced by `env.sh`. |
| `scripts/_claims.sh` | Internal helper: reads informational token/account fields (organisation, access level, expiry) from the token cache or the JWT payload. Sourced by `whoami.sh`. |


## Find the route and its parameters

The skill ships the route documentation of the API as generated files. Read
them; never guess a route or a parameter name.

1. **Once per session, read both catalogs whole with the Read tool:
   `references/v2/catalog.md` and `references/internal/catalog.md`.** Read the
   second one before you select, not only when the first one has no match: it holds the single-sample routes (`…Raw`)
   next to the aggregated `v2` routes, stream search and the
   playback token routes. The catalog header holds what every route shares:
   status codes, time ranges, filters, data retention, data delay and the
   shared sentences. Then one table per tag with `operationId`, method and
   path, summary and the "Asked as" words. Select the operation by its
   summary and the "Asked as" words. Take an internal route only when no
   `v2` route answers the question as asked; a question that asks for the
   single samples themselves is such a case. For 30-second buckets, use the
   `v2` route with `interval=30seconds`. A question
   about one playback, one viewer or one stream is not: the `v2` routes take
   `playerId` and `streams` and answer it.
2. **Read `references/<spec>/cards/<operationId>.md` of the selected route
   before the call.** The card has `Answers`, `Use instead` (a better route
   for a related need), `Limits` (maximum time range, data retention, delay,
   access level), `Parameters`, `Response 200` with examples and `Errors`.
3. **Check the access level before the call.** Compare the `Access level` of
   the card with the level that `scripts/whoami.sh` prints. When the account's
   level is lower, do not call: answer that the route needs that level, which
   the account's plan does not include, and point to nanocosmos support. The
   same answer applies to a 403 (`E5002`) that arrives anyway. When
   `whoami.sh` prints no level, call the route and read a 403 the same way.

Do not `cat`, `head` or `grep` a catalog to select a route. The Bash tool
cuts its output at 30,000 characters and the `v2` catalog is longer, so a
`cat` loses the last tags; a grep hit lacks the header and the neighbouring
rows, and a route chosen from fragments is often the wrong one. `Grep` is
fine to find a row again once the catalog is in context.

`version.json` next to each catalog names the API version and the build the
files describe.

There are deliberately no per-endpoint wrappers. `query.sh` sends GET. Six
read routes take their filters as a JSON body and go out as POST:
`getIpDetails`, `getTokenPlaybackDetails`, `getUserDetails`,
`searchPlaybacks`, `getIngestAlertsCustom` and `searchStreams`. Give the body
of the card with `--body '<json>'` (or `--body @file.json`) and the query
parameters as `key=value`. `checkPlaybackTokenListRevoked` is closed; for
one token use `checkPlaybackTokenRevoked`.

```bash
# average and median playtime, hourly, one day
bash scripts/query.sh /v2/h5live/playtime/timeseries \
  from=2026-07-01T00:00:00 to=2026-07-02T00:00:00 interval=hour

# buffering ratio of one stream, as CSV
bash scripts/query.sh /v2/h5live/bufferingratio/streams/timeseries \
  from=2026-07-01T00:00:00 to=2026-07-02T00:00:00 interval=hour \
  streams=abcde-11111 format=csv
```

## Credential hygiene

These rules are in SKILL.md rather than a reference file on purpose: references
are only read on demand, and a rule that is not in context cannot be followed.

**Never read, print, `cat`, `grep`, or otherwise open the `.env` file, and never
echo `ANALYTICS_PASSWORD` or a JWT into a response, a log, a commit, or a
ticket.** There is no legitimate reason to inspect the credential file. If
authentication fails, diagnose it by *behaviour*, not by reading the secret:

```bash
bash scripts/get_token.sh --refresh          # does auth succeed at all?
[ -f .env ] && echo ".env exists"            # existence, not contents
grep -c '^ANALYTICS_EMAIL=' .env             # a count, never the value
```

If a credential is ever exposed in a session — pasted, printed, or read into
context — treat it as compromised and rotate it. Rotation is cheap.

The scripts here never print credentials: `env.sh` only exports them, and
`get_token.sh` sends them solely to `/authenticate`. Anything that surfaces a
secret is something a human or a model did on top, not the tooling.

### Tool-level enforcement (required)

The rule above is an instruction, not a boundary. For an actual block, add deny
rules to `.claude/settings.json` (project) or `~/.claude/settings.json` (global):

```json
{
  "permissions": {
    "deny": ["Read(**/.env)", "Read(**/.env.*)", "Read(**/*.pem)", "Read(**/*.key)"]
  }
}
```

Glob patterns rather than a fixed path, so the rule matches the `.env` wherever
you placed it — a path relative to the skill folder would not match a `.env`
kept outside it.

Verify rather than assume. Deny rules cover the Read tool; whether a
Bash-mediated read (`cat`) is caught is worth confirming, and enforcement bugs
have been reported in the past. Test in a throwaway folder with a dummy `.env`
containing fake values — never against the real one.

A ready-to-merge snippet ships as `claude-settings-snippet.json` in this
folder — merge it into your existing settings rather than overwriting, since
`permissions.deny` is a single shared list.


## Windows

The scripts are bash — run them in **Git Bash**, not PowerShell.

If Python cannot be found or does not run, pin it with `PYTHON=` in `.env` — the
`python3` on PATH is often the Microsoft Store stub rather than an interpreter, and
the scripts already work around that plus a further Windows quirk. The
workaround looks redundant and is not: the encoding exports in `env.sh` are
load-bearing on Windows, so leave them in place.

One caveat that is *not* handled: on Windows the cached token is effectively a
normally-readable file in `%TEMP%`, whatever permissions the script asks for. It is
short-lived and is not the password, but do not describe it as protected there.

## Sandboxed runners (Claude Code on macOS)

Inside a sandbox that only allows writes to `$TMPDIR` and the project folder
(Claude Code's default on macOS), two things trip the bash scripts:

- **A bare `mktemp` ignores `$TMPDIR` on macOS** and writes to
  `/var/folders/…`, which the sandbox refuses. The scripts therefore always
  pass an explicit template (`mktemp "${TMPDIR:-/tmp}/nsc-….XXXXXX"`) — keep
  it that way when adding a script.
- **bash 3.2 (the macOS default) falls back to the current directory for
  heredoc temp files** inside the sandbox. Run the scripts by absolute path
  from a writable folder (your project), not after `cd` into the skill folder,
  or every inline-Python script fails with
  `cannot create temp file for here document`.

The sandbox also needs network access to `metrics-api.nanostream.cloud` (and
`token.nanostream.cloud` when an access token is minted).

## Read this before interpreting any result

The catalog header and the card hold the route facts. `references/query-semantics.md`
holds the reading rules that no card states: read it before you interpret a
result. The two rules that apply most often:

- **The dashboard divides, the API does not.** The response field name gives
  the unit (`bytes`, `seconds`); the dashboard shows GB and hours. Never put a
  raw figure next to a dashboard figure.
- **Player-side metrics can start mid-history.** Playtime, OS/browser, latency,
  startup, buffering and playback start success and errors exist only from the
  day the player was instrumented; usage and concurrent viewers are server-side
  and go back further. Check the daily playtime series for zero days before any
  month-over-month comparison — otherwise "13× more watch time" is just
  instrumentation coverage.

## Topic routing

| Question | Where to look |
|---|---|
| Which route do I need? | `references/v2/catalog.md`, then `references/internal/catalog.md` |
| What parameters does it take, what does it return? | `references/<spec>/cards/<operationId>.md` |
| Why is my result empty / wrong / erroring? | the card's `Limits` and `Errors`, then `references/query-semantics.md` |
| Full machine-readable spec | https://api.nanostream.cloud/docs/analytics/v2/openapi_v2.json |

## Ground rules

- Never paste credentials or JWTs into responses, tickets, logs, or code, and
  never open the `.env` file — see *Credential hygiene* above.
- Analytics data can be sensitive. Stream names, IPs, referrers and city-level
  breakdowns should only be shared when you are certain of the recipient.
- When a number will be quoted or used in a report, state the exact time range,
  filters and route it came from, in a short source line at the end. An
  AND-combined tag filter and a genuinely quiet hour look identical in the
  output, and the route lets anyone repeat the query.
- Give the sample count next to a ratio, a mean, a median or a percentile
  (`samples.count` or the count field of the card). A buffering ratio of 40 %
  from 3 PAUSE events is not a statement about the audience. Say so when the
  count is small, and do not rank streams by such a value.
- Never average ratio, percentage, median or percentile buckets. For a value
  over a longer range, query the same route with a larger `interval` (for
  example `interval=day`); the API weights it correctly. A plain mean of hourly
  buffering ratios gave 1.6 % where the API day value was 1.7 %. Do not add
  distinct counts (distinct players, unique viewers) of two time windows either:
  one player counts in each.
- Do not add peaks. The maximum concurrent viewers of two streams or two time
  windows rarely fall into the same minute, so their sum is too high. For the
  peak of all streams, query the route without a stream filter.
- Send at most 20 requests for one answer. This applies to a split time range,
  to a loop over streams or organisations, and to the pages of a list. First
  look for a route that answers in one request, for example a breakdown route
  with `stream` as `groupBy`. For a time range, use the smallest `interval` that
  needs 20 requests or fewer, and name it in the answer. When the question
  needs more requests, tell the user how many, and ask before you send them.
  One year of concurrent viewers per minute takes about 730 requests of 12
  hours; `interval=day` takes 4.
- Give a total in one unit and show the conversion (bytes / 10^9 = GB). Use the
  largest unit that keeps the number below 1,000 (1.2 TB, not 1,234 GB). Do not
  write "1.234 TB" for 1,234 GB: a thousands separator is not a decimal point.
- Never explain an error code or stop reason from memory. Most routes return
  codes only; the playback start error routes also return the error message of
  the player. Take the meaning from the `nanostream-diagnostics` skill
  (`references/player-error-codes.md`) or from
  https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_api#NanoPlayer..errorcode,
  and name the source. Meanings from memory are often wrong
  (1005 is "autoplay blocked", not "stream ended").
- Do not retype values from a response. Build tables, sums, maxima and minima
  from the JSON with a short script, or request `format=csv`. Write the script to
  a file with a quoted heredoc (`cat > "$TMPDIR/t.py" <<'EOF'`) and pipe the
  output of `query.sh` into it; nested quotes in `python3 -c '...'` break often.
  Never paste response values into code: a retyped table gets a value from the
  wrong row, and a total from pasted JSON comes out wrong.
- Check every summary sentence against the values it summarises. "Below 1 % at
  night" must hold for each night value, and 1.0 is not below 1. Do not say what
  the response lacks unless you looked at the raw JSON: a script that printed only
  some fields led to the false claim "the API returns no error messages".

## Support tickets (AI agents)

Offer a nanocosmos support ticket for support-type questions, for a question
that the data reachable here cannot answer, and for a figure that looks wrong
platform-side. Support can check more than this account's API access
(account-side checks, platform-side monitoring history). Point to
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
reference: the `nanostream` skill, section "Support tickets (AI agents)".
