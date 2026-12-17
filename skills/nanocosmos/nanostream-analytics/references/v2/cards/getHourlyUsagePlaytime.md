# getHourlyUsagePlaytime — Long-range playout and ingest connection time per bucket in seconds

`GET https://metrics-api.nanostream.cloud/v2/usage/hourly/playtime/timeseries` · Usage metrics · customer

## Answers

How many seconds were the playout and the ingest connections connected per time bucket, also for data older than about 65 days?
Asked as: hours older 65 days, long range connection hours, hourly usage playtime

This is not the playtime that the H5Live player measures.

## Use instead

| Need | Route |
|---|---|
| the transferred bytes instead of the connection time | `getHourlyUsageBytes` /v2/usage/hourly/bytes/timeseries |
| the last 65 days with a resolution of a minute | `getUsagePlaytime` /v2/usage/playtime/timeseries |
| monthly byte data over 10 years | `getUsageHistoryBytes` /v2/usage/history/bytes/timeseries |
| check that a stream runs now | `getMonitoringIngestBitrate` /v2/monitoring/ingest/bitrate/timeseries |
| that | `getH5livePlaytime` /v2/h5live/playtime/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | Every access token with the claim `metrics` has it. |
| Maximum time range | 10 years | A small `interval` has a shorter limit, see `interval`. A longer time range gives 400 (E1004). |
| Data retention | from 2021 on | The route keeps its data; the answer never carries `dataRetention`. |
| Delay | about 1 minute after the end of the connection | A running connection is in no bucket. A long connection fills only the bucket that holds its end, the buckets before stay 0. |

- `interval` is required. Without it, the route gives 400 (E1002). `minute` or another value gives 400 (E1004).
- `from` and `to` must point to a full hour, for example `2026-01-14T15:00`. The backend rounds `from` down to the minute first, so `from` with seconds in a full hour passes. `to` rounds up to the next minute, so `to` with seconds gives 400 (E1004).
- `from` is inclusive, `to` is exclusive: the route uses the data before `to`. For a full period, send the start of the next period at 00:00:00 as `to`: the next day, the next Monday, the 1st of the next month, 1 January of the next year. Example: October 2026 is `from=2026-10-01T00:00:00Z` and `to=2026-11-01T00:00:00Z`. `to=2026-10-31T23:59` ends the range at 23:59 and leaves out the last minute of the month.
- `streams` and `tags` work for time ranges from 2023-09-01 on. An earlier `from` with a stream or tag filter gives 400 (E1004).

### Metric

- The source is the accounting data of the nanoStream servers. One accounting document is one connection: a playout connection of a viewer (H5Live, MoQ, HLS, RTMP playout) or an ingest connection of an encoder or the Webcaster (RTMP, WebRTC).
- The hourly aggregate arrives about 48 hours late. The route reads it for the hours older than 50 hours and the accounting data itself for the newer hours. So the current hour holds the connections that ended until now.
- The playtime of a connection is its connection time in seconds.
- A connection counts only after it ends. It then counts in full in the bucket that holds its end. For example, a 24-hour ingest is in the answer only after it ends, 24 hours after its start. Its accounting document arrives within about one minute of the end.
- Thus a bucket with 0 can hold running connections. Do not use these values to check that a stream runs.
- `playout.seconds` is the sum over the playout connections of the bucket. `ingest.seconds` is the sum over the ingest connections of the bucket. Both are integers, rounded to whole seconds.

### Buckets

- One entry per `interval`, oldest first. Every bucket of the time range is present, also a bucket without traffic.
- The first bucket starts at the calendar interval that contains `from`, so it can start before `from`. It holds only the data from `from` on. A `week` bucket starts on Monday. `month` and `year` are calendar months and years, UTC.

### Filters

- `countries` takes alpha-2 country codes.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 2000 and `data` holds every bucket with `seconds: 0`. The list is never empty.
- The status is 1000 when the sum over all buckets is above 0.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, at a full hour, as ISO 8601 or Unix time in seconds, UTC, for example `2026-01-14T15:00`. Example: `"2026-01-14T15:00"` |
| `to` | query | yes | string |  | End of the time range, exclusive, at a full hour, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-01-14T16:00"` |
| `interval` | query | yes | string | `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The maximum time range depends on the value: `hour` 7 days, `day` 92 days, `week` 25 weeks, `month` 53 weeks, `year` 10 years. A longer time range gives 400 (E1004). |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:00.000Z`.
  playout: object
    seconds: integer — The summed connection time of the playout connections that ended in the bucket, in whole seconds. 0 when the bucket has no connection.
  ingest: object
    seconds: integer — The summed connection time of the ingest connections that ended in the bucket, in whole seconds. 0 when the bucket has no connection.
```

### Examples

`withData` — Two day buckets with traffic:

```json
{
 "data": [
  {
   "timestamp": 1767225600,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "playout": {
    "seconds": 254880
   },
   "ingest": {
    "seconds": 86400
   }
  },
  {
   "timestamp": 1767312000,
   "timestampAsString": "2026-01-02T00:00:00.000Z",
   "playout": {
    "seconds": 198360
   },
   "ingest": {
    "seconds": 86400
   }
  }
 ]
}
```

`noData` — No traffic in the time range:

```json
{
 "data": [
  {
   "timestamp": 1767225600,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "playout": {
    "seconds": 0
   },
   "ingest": {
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
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `interval` is `minute` or another unknown value. | The key is `inValidInterval`. Send `hour`, `day`, `week`, `month` or `year`. |
| 400 | 101004 (E1004) | `from` or `to` is not a valid date, or `to` is not after `from`, or the time range is longer than the maximum of the `interval`. | The key is `timeRange` for a time-range error. |
| 400 | 101004 (E1004) | `to` does not point to a full hour. | The key is `to`. For `from`, the key is `from` or `invalidTimeRange`. |
| 400 | 101004 (E1004) | `from` is before 2023-09-01 and the request sets `streams` or `tags`. | The key is `supportedTimeRange`. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 403 | 105001 (E5001) | the access token has no `metrics` audience. | Get a token from `/authenticate`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | Send fewer or other tags. |

Also 401, 429, 500, 503, 504: see "Shared errors" in the catalog header.
