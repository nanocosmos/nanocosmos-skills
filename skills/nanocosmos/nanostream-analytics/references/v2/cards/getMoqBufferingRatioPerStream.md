# getMoqBufferingRatioPerStream — Per-stream buffering ratio of MoQ playbacks in percent

`GET https://metrics-api.nanostream.cloud/v2/moq/bufferingratio/streams/timeseries` · MoQ metrics · customer

## Answers

What was the buffering ratio in percent of the MoQ playbacks of one stream per time bucket?
Asked as: moq buffering per stream, moq one stream buffering, moq stalled time percentage

That route divides the buffering time by the bucket length, not by the elapsed time. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data.

## Use instead

| Need | Route |
|---|---|
| H5Live playbacks that do not play back over MoQ | `getH5liveBufferingRatioPerStream` /v2/h5live/bufferingratio/streams/timeseries |
| all streams of your organization | `getMoqBufferingRatio` /v2/moq/bufferingratio/timeseries |
| the buffering ratio per stream, country or another term | `getMoqBufferingRatioZoom` /v2/moq/bufferingratio/{breakdownTerm}/zoom |
| the buffering of one playback per bucket | `getPlaybackBuffering` /v2/playback/{playerId}/buffering/timeseries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Filter values | exactly one in `streams` | Without `streams`, the route gives 400 (E1002). Two values give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `from` and `to` take ISO 8601 or Unix time in seconds; the backend applies a time zone offset such as `+02:00`.
- `streams=a,b` is one unknown stream name and gives 404 (E3001).
- `tags` is not allowed on this route. With `tags`, the route gives 400 (E1005).
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- `percent` is the sum of the buffering time multiplied by 100, divided by the sum of the elapsed time of the PAUSE events in the bucket. Elapsed time is play time plus buffering time.
- One event is one PAUSE event of the H5Live player. A playback counts once per pause.
- The route uses only PAUSE events with an elapsed time of 1 second or more and a buffering time below the elapsed time minus 1 second. A failed start does not count as 100 % buffering.
- `samples.count` is the number of these PAUSE events in the bucket.
- `percent` is rounded to 2 decimals.
- Standard: CTA-2066 Average Stalled Time Percentage. Difference: the divisor is the elapsed time of the PAUSE events, play time plus buffering time, not the watched time of a session set; a failed start does not count.

### Buckets

- One entry per `interval`, oldest first. Every bucket of the time range is present, also a bucket without events.
- Player events arrive within about one minute. The current bucket is not complete and fills later.

### Filters

- `countries` and `events` each combine their values with OR. The filters combine with AND.
- `countries` takes alpha-2 country codes.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown event gives status 2000. An unknown stream gives 404 (E3001).

### Without data

- The status is 2000, `streamsWithoutData` holds the stream, and `data` keeps the stream with every bucket at `percent: 0` and `samples.count: 0`.
- A bucket without PAUSE events and a measured 0 % buffering both give `percent: 0`. `samples.count` above 0 tells a measured 0 apart from no data.
- The status is 1000 when the time range has at least one matching PAUSE event.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The maximum time range depends on the value: `minute` 12 hours, `hour` 7 days; for the other values, `Limits:` of the route gives the maximum. The backend rounds `from` down and `to` up to the full minute. A `week` starts on Monday. All buckets are in UTC. |
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
streamsWithoutData?: array of string — The requested streams without data in the time range.
data: array of object — One entry per requested stream, with its time series of the buffering ratio.
  streamname: string — The stream name from `streams`.
  values: array of object — One entry per time bucket, oldest first.
    timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
    timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:00.000Z`.
    percent: number — The buffering ratio of the bucket in percent: the sum of the buffering time multiplied by 100, divided by the sum of the elapsed time of the PAUSE events in the bucket.
    samples: object
      count: integer — The number of PAUSE events that the ratio uses. 0 when the bucket has no PAUSE event.
```

### Examples

`withData` — One stream with data:

```json
{
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "values": [
    {
     "timestamp": 1767225600,
     "timestampAsString": "2026-01-01T00:00:00.000Z",
     "percent": 0.2,
     "samples": {
      "count": 57
     }
    }
   ]
  }
 ]
}
```

`noData` — The stream has no data in the time range:

```json
{
 "streamsWithoutData": [
  "FoBar-SzB0r"
 ],
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "values": [
    {
     "timestamp": 1767225600,
     "timestampAsString": "2026-01-01T00:00:00.000Z",
     "percent": 0,
     "samples": {
      "count": 0
     }
    }
   ]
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
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it does not belong to your organization. | `error.userInfo.stream` names it. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
