# getPlaybackBuffering — H5Live player buffering percent, one playback of one stream

`GET https://metrics-api.nanostream.cloud/v2/playback/{playerId}/buffering/timeseries` · Playbacks · customer

## Answers

Which share of each time bucket did one playback spend buffering, in percent?
Asked as: one playback buffering, single viewer buffering, session buffering, stalled time percentage

These routes divide the buffering time by the play time of the playbacks that paused in the bucket. This route divides it by the bucket length. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the bitrate of the same playback | `getPlaybackBitrate` /v2/playback/{playerId}/bitrate/timeseries |
| the latency of the same playback | `getPlaybackLatency` /v2/playback/{playerId}/latency/timeseries |
| the buffering of all H5Live playbacks per bucket | `getH5liveBufferingRatio` /v2/h5live/bufferingratio/timeseries |
| the buffering of all MoQ playbacks per bucket | `getMoqBufferingRatio` /v2/moq/bufferingratio/timeseries |
| Before: get `playerId` and its stream name | `searchPlaybacks` /v2/playback/search |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 31 days | A small `interval` has a shorter limit, see `interval`. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The route takes the events from `from` (inclusive) to `to` (exclusive).
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- Each playback of the nanoStream H5Live player has its own `playerId`. MoQ playbacks are included.
- The player sends a `BUFFERING` event when a buffering period ends. The event gives the length of the period in seconds.
- The period ends at the time of the event and starts that length before it.
- A buffering period counts only when its event time is in the time range. A period that ends after `to`, or that continues now, is missing.
- The value of a bucket is the buffering time in the bucket x 100 / the length of the bucket, rounded to 2 decimals.
- Standard: CTA-2066 Average Stalled Time Percentage. Difference: the divisor is the bucket length, not the watched time, and the value is for one playback.

### Buckets

- One bucket per `interval`, oldest first.
- The first bucket starts at the start of the interval that holds `from`. The answer has a bucket for each interval up to `to`.
- A buffering period that goes over a bucket border counts in each bucket with its part.
- A period that starts before `from` counts with its part in the first bucket. This part can start before `from`.
- The route always divides by the full bucket length. A bucket that `from` or `to` cuts can show a value that is too low.
- Player events arrive within about one minute. The newest bucket fills later.

### Filters

- `streams` takes exactly one stream name. Without `streams`, the route gives 400 (E1002). More names or `tags` give 400 (E1005). The `playerId` is in the path.
- `streams` and `playerId` combine with AND. A `playerId` of another stream gives the status 2000.
- An unknown stream gives 404 (E3001).

### Without data

- When the playback has no event of any type in the time range, the status is 2000 and each bucket has `percent` 0.
- A playback that sent events but no `BUFFERING` event played without buffering. Then the status is 1000 and each bucket has `percent` 0.
- The status 2000 tells that the playback sent no event in the time range.
- 0 tells that the bucket has no buffering, or that the playback did not play in the bucket.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-10-07T09:00:00Z"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-10-07T09:10:00Z"` |
| `interval` | query | yes | string | `30seconds`, `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The sample time series take the values of `interval` plus `30seconds`. The value sets the maximum time range; `30seconds`: 30 seconds, time range of at most 12 hours, exactly one stream in `streams` and no `tags`. The route takes `from` and `to` to the second; `minute`: 1 minute, time range of at most 12 hours; `hour`: 1 hour, time range of at most 7 days; `day`, `week`, `month`, `year`: 1 calendar day, week (from Monday), month or year, time range of at most 31 days. With a value other than `30seconds`, the route rounds `from` down and `to` up to the full minute. All buckets are in UTC. Example: `"minute"` |
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |
| `playerId` | path | yes | string | pattern `^\s*[^\s*<>][^*]*$` | The ID of one playback, an exact value without `*` and without `<` or `>` at the start. Example: `"12345678901"` |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO-8601, UTC.
  bufferingRatio: object
    percent: number — The share of the bucket length that the playback spent buffering, in percent from 0 to 100, rounded to 2 decimals.
```

### Examples

`buckets` — Three buckets of 1 minute, buffering in the first two:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "bufferingRatio": {
    "percent": 12.67
   }
  },
  {
   "timestamp": 1791363660,
   "timestampAsString": "2026-10-07T09:01:00.000Z",
   "bufferingRatio": {
    "percent": 21.15
   }
  },
  {
   "timestamp": 1791363720,
   "timestampAsString": "2026-10-07T09:02:00.000Z",
   "bufferingRatio": {
    "percent": 0
   }
  }
 ]
}
```

`noBuffering` — The playback played without buffering:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "bufferingRatio": {
    "percent": 0
   }
  },
  {
   "timestamp": 1791363660,
   "timestampAsString": "2026-10-07T09:01:00.000Z",
   "bufferingRatio": {
    "percent": 0
   }
  }
 ]
}
```

`noData` — The playback sent no event in the time range:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "bufferingRatio": {
    "percent": 0
   }
  },
  {
   "timestamp": 1791363660,
   "timestampAsString": "2026-10-07T09:01:00.000Z",
   "bufferingRatio": {
    "percent": 0
   }
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. |  |
| 400 | 101002 (E1002) | `streams` is missing. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than the limit of `interval` (12 hours, 7 days with `hour`, 31 days with `day` and longer). |  |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list. |  |
| 400 | 101004 (E1004) | the `playerId` in the path contains `*` or starts with `<` or `>`. | `userInfo` key: `playerId`. |
| 400 | 101004 (E1004) | the name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | `streams` has more than one stream name. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | the request has `tags`. | The route does not take `tags`. `userInfo` key: `tags`. |
| 404 | 103001 (E3001) | the stream in `streams` does not exist; `userInfo.stream` names it. | Correct the stream name. |
| 404 | 103001 (E3001) | the stream in `streams` belongs to another organization; `userInfo.reason` and `userInfo.stream` tell it. | Send a stream of your organization. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
