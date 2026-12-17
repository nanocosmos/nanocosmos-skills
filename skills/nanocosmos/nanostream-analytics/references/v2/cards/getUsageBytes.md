# getUsageBytes — Playout and ingest traffic per time bucket in bytes

`GET https://metrics-api.nanostream.cloud/v2/usage/bytes/timeseries` · Usage metrics · customer

## Answers

How many bytes did the playout and the ingest connections of your streams transfer per time bucket, as two values, `playout.bytes` and `ingest.bytes`?
Asked as: traffic over time, playout traffic, ingest traffic, gbytes per day, billing traffic

For the playout total or the ingest total alone, this route is enough: its answer carries both values.

## Use instead

| Need | Route |
|---|---|
| the connection time in seconds instead of bytes | `getUsagePlaytime` /v2/usage/playtime/timeseries |
| data older than about 65 days or a time range above 92 days | `getHourlyUsageBytes` /v2/usage/hourly/bytes/timeseries |
| the playout bytes split by streaming protocol | `getPlayoutBytesPerProtocol` /v2/usage/protocol/playout/bytes/timeseries |
| the ingest bytes split by streaming protocol | `getIngestBytesPerProtocol` /v2/usage/protocol/ingest/bytes/timeseries |
| the streams, countries or another term with the most bytes | `getUsageBytesZoom` /v2/usage/{groupBy}/bytes/zoom |
| the previous calendar month | `getUsageLastMonth` /v2/usage/lastmonth |
| up to 10 years from monthly data | `getUsageHistoryBytes` /v2/usage/history/bytes/timeseries |
| check that a stream runs now | `getMonitoringIngestBitrate` /v2/monitoring/ingest/bitrate/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | Every access token with the claim `metrics` has it. |
| Maximum time range | 92 days | A longer time range gives 400 (E1004). |
| Data retention | about 65 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute after the end of the connection | A running connection is in no bucket. A long connection fills only the bucket that holds its end, the buckets before stay 0. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The source is the accounting data of the nanoStream servers. One accounting document is one connection: a playout connection of a viewer (H5Live, MoQ, HLS, RTMP playout) or an ingest connection of an encoder or the Webcaster (RTMP, WebRTC).
- A connection counts only after it ends. It then counts in full in the bucket that holds its end. For example, a 24-hour ingest is in the answer only after it ends, 24 hours after its start. Its accounting document arrives within about one minute of the end. The current bucket fills later.
- Thus a bucket with 0 can hold running connections. Do not use these values to check that a stream runs.
- The bytes of a connection are the bytes sent plus the bytes received on it.
- `playout.bytes` is the sum over the playout connections of the bucket. `ingest.bytes` is the sum over the ingest connections of the bucket. Both are integers.
- Every connection counts, also a short connection and a connection without a country. For the number of playbacks per country, use `/v2/world/playoutIngest` (`getWorldPlayoutIngest`).

### Buckets

- One entry per `interval`, oldest first. Every bucket of the time range is present, also a bucket without traffic.
- The first bucket starts at the calendar interval that contains `from`, so it can start before `from`. It holds only the data from `from` on. A `week` bucket starts on Monday. `month` and `year` are calendar months and years, UTC.

### Filters

- `countries` takes alpha-2 country codes.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 2000 and `data` holds every bucket with `bytes: 0`. The list is never empty.
- The status is 1000 when the sum over all buckets is above 0.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The maximum time range depends on the value: `minute` 12 hours, `hour` 7 days; for the other values, `Limits:` of the route gives the maximum. The backend rounds `from` down and `to` up to the full minute. A `week` starts on Monday. All buckets are in UTC. |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:00.000Z`.
  playout: object
    bytes: integer — The bytes of the playout connections that ended in the bucket, sent plus received. 0 when the bucket has no connection.
  ingest: object
    bytes: integer — The bytes of the ingest connections that ended in the bucket, sent plus received. 0 when the bucket has no connection.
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
    "bytes": 80113969
   },
   "ingest": {
    "bytes": 8582815766
   }
  },
  {
   "timestamp": 1767312000,
   "timestampAsString": "2026-01-02T00:00:00.000Z",
   "playout": {
    "bytes": 61201842
   },
   "ingest": {
    "bytes": 7925113804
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
    "bytes": 0
   },
   "ingest": {
    "bytes": 0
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
| 400 | 101004 (E1004) | `from` or `to` is not a valid date, `to` is not after `from`, or the time range is longer than the maximum of the `interval`. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 403 | 105001 (E5001) | the access token has no `metrics` audience. | Get a token from `/authenticate`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | Send fewer or other tags. |

Also 401, 429, 500, 503, 504: see "Shared errors" in the catalog header.
