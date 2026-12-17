# getMoqStartupTime — Mean and median startup time of MoQ playbacks in seconds

`GET https://metrics-api.nanostream.cloud/v2/moq/startuptime/timeseries` · MoQ metrics · customer

## Answers

What were the mean and the median startup time in seconds of MoQ playbacks per time bucket?
Asked as: moq startup time, moq first frame time, moq join time, moq initial startup time

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data.

## Use instead

| Need | Route |
|---|---|
| H5Live playbacks that do not play back over MoQ | `getH5liveStartupTime` /v2/h5live/startuptime/timeseries |
| one stream only | `getMoqStartupTimePerStream` /v2/moq/startuptime/streams/timeseries |
| the median startup time per stream, country or another term | `getMoqStartupTimeZoom` /v2/moq/startuptime/{breakdownTerm}/zoom |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `from` and `to` take ISO 8601 or Unix time in seconds; the backend applies a time zone offset such as `+02:00`.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One value is `play_start_time_total` of one PLAY event, converted from milliseconds to seconds.
- A playback gives one value per PLAY event, also after a pause or a reconnect.
- The route uses only the values from 0 to 60 seconds.
- `average.seconds` is the mean of these values in the bucket. `median.seconds` is the 50th percentile, an approximate value.
- Both values are in seconds, rounded to 2 decimals.
- Standard: CTA-2066 Average Initial Startup Time. Difference: one value per PLAY event, also after a pause or a reconnect, not one per session; values above 60 seconds are left out; the median is the value to read.

### Buckets

- One entry per `interval`, oldest first. Every bucket of the time range is present, also a bucket without events.
- Player events arrive within about one minute. The current bucket is not complete and fills later.

### Filters

- `countries` takes alpha-2 country codes.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown event gives status 2000. An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002).

### Without data

- The status is 2000 and `data` holds every bucket with `average.seconds: 0` and `median.seconds: 0`.
- A bucket without PLAY events and a measured startup time of 0 both give 0.
- The status is 1000 when the time range has at least one matching PLAY event.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The maximum time range depends on the value: `minute` 12 hours, `hour` 7 days; for the other values, `Limits:` of the route gives the maximum. The backend rounds `from` down and `to` up to the full minute. A `week` starts on Monday. All buckets are in UTC. |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:00.000Z`.
  average: object
    seconds: number — The mean of the values in the bucket, in seconds, rounded to 2 decimals. 0 when the bucket has no event.
  median: object
    seconds: number — The median (50th percentile) of the values in the bucket, in seconds, rounded to 2 decimals.
```

### Examples

`withData` — One bucket with data:

```json
{
 "data": [
  {
   "timestamp": 1767225600,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "average": {
    "seconds": 1.86
   },
   "median": {
    "seconds": 1.42
   }
  }
 ]
}
```

`noData` — No data in the time range:

```json
{
 "data": [
  {
   "timestamp": 1767225600,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "average": {
    "seconds": 0
   },
   "median": {
    "seconds": 0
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
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it does not belong to your organization. | `error.userInfo.stream` names it. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
