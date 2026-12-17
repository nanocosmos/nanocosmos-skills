# getPlaybackLatencyRaw — H5Live player latency samples, one playback of one stream, seconds

`GET https://metrics-api.nanostream.cloud/v2/playback/{playerId}/latency/raw/timeseries` · Playbacks · internal

## Answers

Which latency in seconds did one playback send in each `STATS` event of the time range?
Asked as: raw latency samples, one playback stats latency, unaggregated latency

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the mean per bucket of 30 seconds or 1 minute | `getPlaybackLatency` /v2/playback/{playerId}/latency/timeseries |
| the bitrate of the same playback | `getPlaybackBitrateRaw` /v2/playback/{playerId}/bitrate/raw/timeseries |
| the buffering of the same playback | `getPlaybackBufferingRaw` /v2/playback/{playerId}/buffering/raw/timeseries |
| Before: get `playerId` and its stream name | `searchPlaybacks` /v2/playback/search |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 2.5 hours | A longer time range gives 400 (E1004). |
| Maximum entries | 1000, one per `STATS` event. 2.5 hours hold about 900 entries | With 1000 samples, the newest samples can be missing. Then send the request again with `from` set to the last `timestamp` plus one second. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The route takes the events from `from` (inclusive) to `to` (exclusive).
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- Each playback of the nanoStream H5Live player has its own `playerId`. MoQ playbacks are included.
- The player sends a `STATS` event about every 10 seconds. The event holds the mean buffer length of the player in that period, in seconds. This buffer length is the latency.
- The value approximates the glass-to-glass latency.
- Unlike `/v2/h5live/latency/timeseries` (`getH5liveLatency`), the route keeps values above 10 seconds.

### Entries

- Each entry is one `STATS` event with a latency value. The value is rounded to 2 decimals.
- The entries are in chronological order, oldest first. `timestamp` is the time of the event as Unix time in seconds, UTC.
- A distance of much more than 10 seconds between two entries is a gap. In a gap, the player sent no `STATS` event, for example during a pause.
- Player events arrive within about one minute. The newest samples fill in later.

### Filters

- `streams` takes exactly one stream name. Without `streams`, the route gives 400 (E1002). More names or `tags` give 400 (E1005). The `playerId` is in the path.
- `streams` and `playerId` combine with AND. A `playerId` of another stream gives the status 2000.
- An unknown stream gives 404 (E3001).

### Without data

- Without a sample in the time range, the status is 2000 and `data` is an empty list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-10-07T09:00:00Z"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-10-07T09:10:00Z"` |
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |
| `playerId` | path | yes | string | pattern `^\s*[^\s*<>][^*]*$` | The ID of one playback, an exact value without `*` and without `<` or `>` at the start. Example: `"12345678901"` |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per `STATS` event with a value, oldest first.
  timestamp: integer — The time of the `STATS` event as unix timestamp in seconds, UTC, rounded to the nearest second.
  timestampAsString: string (date-time) — The time of the `STATS` event in ISO-8601, UTC, as the player metrics store it.
  latency: object
    seconds: number — The mean buffer length (latency) of the `STATS` event in seconds, rounded to 2 decimals.
```

### Examples

`samples` — Two STATS events, 10 seconds apart:

```json
{
 "data": [
  {
   "timestamp": 1791363608,
   "timestampAsString": "2026-10-07T09:00:08.238025238Z",
   "latency": {
    "seconds": 0.83
   }
  },
  {
   "timestamp": 1791363618,
   "timestampAsString": "2026-10-07T09:00:18.240189420Z",
   "latency": {
    "seconds": 3.9
   }
  }
 ]
}
```

`noData` — No STATS event of the playback in the time range:

```json
{
 "data": []
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. |  |
| 400 | 101002 (E1002) | `streams` is missing. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than 2.5 hours. |  |
| 400 | 101004 (E1004) | the `playerId` in the path contains `*` or starts with `<` or `>`. | `userInfo` key: `playerId`. |
| 400 | 101004 (E1004) | the name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | `streams` has more than one stream name. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | the request has `tags`. | The route does not take `tags`. `userInfo` key: `tags`. |

Also 401, 403, 404, 429, 500, 503, 504: see "Shared errors" in the catalog header.
