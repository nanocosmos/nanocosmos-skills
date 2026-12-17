# getPlaybackBufferingRaw — H5Live player buffering per second, one playback of one stream

`GET https://metrics-api.nanostream.cloud/v2/playback/{playerId}/buffering/raw/timeseries` · Playbacks · internal

## Answers

Was one playback buffering in each second of the time range, as true or false?
Asked as: raw buffering per second, one playback buffering samples, second by second buffering

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the buffering share in percent per bucket of 30 seconds or 1 minute | `getPlaybackBuffering` /v2/playback/{playerId}/buffering/timeseries |
| the bitrate of the same playback | `getPlaybackBitrateRaw` /v2/playback/{playerId}/bitrate/raw/timeseries |
| the latency of the same playback | `getPlaybackLatencyRaw` /v2/playback/{playerId}/latency/raw/timeseries |
| Before: get `playerId` and its stream name | `searchPlaybacks` /v2/playback/search |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 10 minutes | A longer time range gives 400 (E1004). |
| Maximum entries | 600, one per second of the time range |  |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- Each playback of the nanoStream H5Live player has its own `playerId`. MoQ playbacks are included.
- The player sends a `BUFFERING` event when a buffering period ends. The event gives the length of the period in seconds.
- The period ends at the time of the event and starts that length before it.
- A buffering period counts only when its event time is in the time range. A period that ends after `to`, or that continues now, is missing.

### Entries

- One entry per second of the time range, oldest first.
- An entry is `true` when its second overlaps a buffering period. Else it is `false`.
- The first entry starts at `from`. The last entry is the second before `to`. All times are UTC.
- Player events arrive within about one minute. The newest seconds fill in later.

### Filters

- `streams` takes exactly one stream name. Without `streams`, the route gives 400 (E1002). More names or `tags` give 400 (E1005). The `playerId` is in the path.
- `streams` and `playerId` combine with AND. A `playerId` of another stream gives the status 2000.
- An unknown stream gives 404 (E3001).

### Without data

- When the playback has no event of any type in the time range, the status is 2000 and each entry has `buffering` false.
- A playback that sent events but no `BUFFERING` event played without buffering. Then the status is 1000 and each entry has `buffering` false.
- The status 2000 tells that the playback sent no event in the time range.
- `false` also stands for a second in which the playback did not play.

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
data: array of object — One entry per second of the time range, oldest first.
  timestamp: integer — The start of the second as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The start of the second in ISO-8601, UTC.
  buffering: boolean — true when the second overlaps a buffering period of the playback, else false.
```

### Examples

`seconds` — Four seconds, a buffering period of 2 seconds in the middle:

```json
{
 "data": [
  {
   "timestamp": 1791363609,
   "timestampAsString": "2026-10-07T09:00:09.000Z",
   "buffering": false
  },
  {
   "timestamp": 1791363610,
   "timestampAsString": "2026-10-07T09:00:10.000Z",
   "buffering": true
  },
  {
   "timestamp": 1791363611,
   "timestampAsString": "2026-10-07T09:00:11.000Z",
   "buffering": true
  },
  {
   "timestamp": 1791363612,
   "timestampAsString": "2026-10-07T09:00:12.000Z",
   "buffering": false
  }
 ]
}
```

`noBuffering` — The playback played without buffering, time range of 2 seconds:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "buffering": false
  },
  {
   "timestamp": 1791363601,
   "timestampAsString": "2026-10-07T09:00:01.000Z",
   "buffering": false
  }
 ]
}
```

`noData` — The playback sent no event in a time range of 2 seconds:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "buffering": false
  },
  {
   "timestamp": 1791363601,
   "timestampAsString": "2026-10-07T09:00:01.000Z",
   "buffering": false
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. |  |
| 400 | 101002 (E1002) | `streams` is missing. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than 10 minutes. |  |
| 400 | 101004 (E1004) | the `playerId` in the path contains `*` or starts with `<` or `>`. | `userInfo` key: `playerId`. |
| 400 | 101004 (E1004) | the name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | `streams` has more than one stream name. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | the request has `tags`. | The route does not take `tags`. `userInfo` key: `tags`. |

Also 401, 403, 404, 429, 500, 503, 504: see "Shared errors" in the catalog header.
