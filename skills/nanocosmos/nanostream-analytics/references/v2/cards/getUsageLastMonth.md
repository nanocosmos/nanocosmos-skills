# getUsageLastMonth — Playout and ingest traffic of the previous month in bytes

`GET https://metrics-api.nanostream.cloud/v2/usage/lastmonth` · Usage metrics · customer

## Answers

How many bytes did the playout and the ingest connections of your streams transfer in the previous calendar month?
Asked as: last month traffic, previous month usage, monthly bill volume

## Use instead

| Need | Route |
|---|---|
| a time range of your choice | `getUsageBytes` /v2/usage/bytes/timeseries |
| another month | `getHourlyUsageBytes` /v2/usage/hourly/bytes/timeseries |
| many months | `getUsageHistoryBytes` /v2/usage/history/bytes/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Data retention | from 2021 on | The route keeps its data; the answer never carries `dataRetention`. |
| Window | 1 month, the previous calendar month in UTC, set by the route | `from`, `to` and `interval` are ignored. |
| Delay | about 1 minute after the end of the connection | A running connection is in no bucket. A long connection fills only the bucket that holds its end, the buckets before stay 0. |

### Metric

- The source is the accounting data of the nanoStream servers. One accounting document is one connection: a playout connection of a viewer (H5Live, MoQ, HLS, RTMP playout) or an ingest connection of an encoder or the Webcaster (RTMP, WebRTC).
- The bytes of a connection are the bytes sent plus the bytes received on it.
- A connection counts only after it ends. It then counts in full in the month that holds its end. For example, a 24-hour ingest is in the answer only after it ends, 24 hours after its start. Its accounting document arrives within about one minute of the end.
- Thus a bucket with 0 can hold running connections. Do not use these values to check that a stream runs.
- `playout.bytes` is the sum over the playout connections of the month. `ingest.bytes` is the sum over the ingest connections of the month. Both are integers.

### Buckets

- `data` holds exactly one bucket: the previous calendar month.
- `timestamp` is the first day of the previous month at 00:00 UTC as Unix time in seconds. `timestampAsString` is the same time in ISO 8601 with milliseconds.
- Example: a call in December 2026 gives `timestamp: 1793491200` and `timestampAsString: "2026-11-01T00:00:00.000Z"`.

### Filters

- `countries` takes alpha-2 country codes.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 2000 and the one bucket has `bytes: 0`. The list is never empty.
- The status is 1000 when the sum of the bucket is above 0.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: array of object — Exactly one bucket, the previous calendar month, UTC.
  timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:00.000Z`.
  playout: object
    bytes: integer — The bytes of the playout connections that ended in the bucket, sent plus received. 0 when the bucket has no connection.
  ingest: object
    bytes: integer — The bytes of the ingest connections that ended in the bucket, sent plus received. 0 when the bucket has no connection.
```

### Examples

`withData` — The previous month with traffic, called in December 2026:

```json
{
 "data": [
  {
   "timestamp": 1793491200,
   "timestampAsString": "2026-11-01T00:00:00.000Z",
   "playout": {
    "bytes": 80113969
   },
   "ingest": {
    "bytes": 8582815766
   }
  }
 ]
}
```

`noData` — No traffic in the previous month:

```json
{
 "data": [
  {
   "timestamp": 1793491200,
   "timestampAsString": "2026-11-01T00:00:00.000Z",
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
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | Send fewer or other tags. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
