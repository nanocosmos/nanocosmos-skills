# getPlaybackStartSuccessRatioTop100Streams — Playback start success ratio in percent, top 100 streams

`GET https://metrics-api.nanostream.cloud/v2/playback/start/success/ratio/streams/top100` · Playback start success · customer

## Answers

Which of the 100 streams with the most playback starts had the lowest playback start success ratio in percent?
Asked as: lowest start success streams, worst starting streams, top 100 start rate, playback failure percentage

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| a time series per selected stream | `getPlaybackStartSuccessRatioPerStream` /v2/playback/start/success/ratio/streams/timeseries |
| the ratio per browser, city or another term | `getPlaybackStartSuccessRatioBreakdown` /v2/playback/start/success/ratio/breakdown/{breakdownTerm} |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Data retention | about 90 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | 4 to 5 minutes | The answer has no data for the last 4 to 5 minutes, including the current minute. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- `error.count`: the playbacks that stop with an error in the first 10 seconds after the initialization of the playback. A stop after a pause and a new start does not count.
- `playbackStart.count`: all playbacks of the entry, with or without an error.
- `startSuccessRatio.percent`: `100 * (playbackStart.count - error.count) / playbackStart.count`, rounded to 2 decimals.
- `playbackStartProportion.percent`: the share of `playbackStart.count` in the playback starts of all entries of the answer, in percent. It changes with the time range and the filter.
- A playback start fails, for example, when the connection of the viewer is poor and the player cannot load enough data. Other causes: a wrong player configuration, a stream without ingest, an initial ABR profile that needs more throughput than the viewer has.
- You cannot compare these errors with `/v2/monitoring/playout/errorcodes` (`getMonitoringPlayoutErrorCodes`): this route counts only errors at the playback start and applies more filters.
- Standard: CTA-2066 Playback Failure Percentage. Difference: the route gives the complement, the success ratio; a failure is a stop with an error in the first 10 seconds after the initialization, a later failure does not count.

### Entries

- The 100 streams with the most playback starts in the time range, lowest `startSuccessRatio.percent` first.

### Filters

- The route takes no filter. `streams`, `tags` or `countries` give 400 (E1005).
- Playbacks without a stream name are not in the answer, because they have no stream. The routes without `streams` and `tags` count them.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — The 100 streams with the most playback starts, lowest `startSuccessRatio.percent` first.
  stream: string — The stream name.
  error: object
    count: integer — The playbacks that stop with an error in the first 10 seconds after the initialization of the playback.
  playbackStart: object
    count: integer — All playbacks of the entry, with or without an error.
  playbackStartProportion: object
    percent: number — The share of `playbackStart.count` in the playback starts of all entries of the answer, in percent, rounded to 2 decimals.
  startSuccessRatio: object
    percent: number — `100 * (playbackStart.count - error.count) / playbackStart.count`, rounded to 2 decimals.
```

### Examples

`example`:

```json
{
 "data": [
  {
   "stream": "FoBar-SzB0r",
   "error": {
    "count": 34
   },
   "playbackStart": {
    "count": 1275
   },
   "playbackStartProportion": {
    "percent": 1.383
   },
   "startSuccessRatio": {
    "percent": 97.3
   }
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | a required parameter is missing. |  |
| 400 | 101004 (E1004) | a parameter has an invalid value, for example a date that the route cannot read or a time range that is too long. |  |
| 400 | 101005 (E1005) | a parameter is not allowed on this route, or a list has too many entries. |  |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
