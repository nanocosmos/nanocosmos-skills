---
title: Query semantics and gotchas
audience: customer
---

# Analytics API v2 — query semantics

The route facts live in the generated documentation: the catalog header
(`references/v2/catalog.md`: status codes, time ranges, filters, data
retention, data delay, shared sentences) and each route's card (`Limits`,
`Parameters`, `Response 200`, `Errors`). This page holds what those files
cannot say: how to read a result without drawing the wrong conclusion.

## Resolve a UUID before you filter by stream

nanoPlayer's `source.group.id` carries a group or stream UUID; `streams` takes
stream names. Resolve a UUID to its stream names first via `GET https://bintu.nanostream.cloud/stream/<uuid>` (header
`x-bintu-token`; the analytics access token works when its `aud` includes
`bintu`) and pass the names as `streams`.

## Usage is booked when a session ends, not while it runs

The accounting cards state the rule; this is what it does to a reading.

- **So sum, don't peak.** Totalling a usage timeseries over a range is valid.
  Reading one bucket as throughput-at-that-time is not — a spike marks a stop, not
  a load.
- **"Today so far" under-reports** for as long as sessions are still open, and
  keeps rising afterwards for the same time range.

## Top lists are capped, and not exact

The usage breakdowns are approximate top lists (the card's `Entries` section
says how). A top list is dependable for ranking and for finding candidates,
less so as a source of figures. Two readings do not hold: the sum of a
breakdown compared against a total, and a stream's absence from the list taken
as evidence that it had no traffic.

## Metrics depend on client-side reporting

The H5Live player sends metrics only with a `metrics: {...}` block in its
`setup()` call (`accountId`, `accountKey`, `userId`, `eventId`,
`statsInterval` — see `references/player-config-reference.md` of the
`nanostream-diagnostics` skill). A
player with no `metrics` block plays a stream perfectly while
`playback/start/success`, `world/playtime`, `h5live/bufferingratio` and
`h5live/views/browser` stay empty for the entire session. This is the single
most common reason a custom player page shows live playback but zero
analytics.

## Error codes and stop reasons

Most routes return codes only; the playback start error routes also return the
error message of the player. Resolve a code with the `nanostream-diagnostics` skill
(`references/player-error-codes.md`), and name the source. Two traps:

- Stop reasons are pause reasons (see the card): do not read them as
  stream-ending events. On mobile-heavy audiences, `interactionrequired` can be
  the majority of all pauses. Remedy: muted autoplay (`playback.automute` with
  `autoplay`).
- Playback start error `2001` ("The requested stream can not be found") means
  players request a stream that is not live: usually a page linking to a stream
  that has ended or been renamed. Remedy: only offer streams that are live.

## Country rankings depend on the route

The world routes count different things. The catalog table "Counts, bytes and
time" and the cards define the count fields. The totals,
the number of countries and the rankings differ, so a country can lead one list
and sit far down another. Many short sessions rank first by count, long sessions
first by playback time. Traffic shares can include playout that is not audience,
for example a studio that monitors its own streams from the ingest country.

- Name the route and the count field next to each figure and each share.
- Never mix counts from two routes in one ranking.
- Point out a country whose rank changes strongly between routes.
