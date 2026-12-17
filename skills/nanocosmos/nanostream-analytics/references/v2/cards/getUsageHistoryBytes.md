# getUsageHistoryBytes — Playout and ingest bytes over up to 10 years

`GET https://metrics-api.nanostream.cloud/v2/usage/history/bytes/timeseries` · Usage metrics · customer

## Answers

How many playout and ingest bytes did your organization use per day, week, month or year, over up to 10 years?
Asked as: usage history, traffic per month, yearly traffic, long term usage

## Use instead

| Need | Route |
|---|---|
| the last 92 days with a resolution down to one minute | `getUsageBytes` /v2/usage/bytes/timeseries |
| hourly values with `tags` | `getHourlyUsageBytes` /v2/usage/hourly/bytes/timeseries |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 10 years | A small `interval` has a shorter limit, see `interval`. |
| Filter values | at most 50 in `streams` | More give 400 (E1005). |
| Data retention | from 2021 on | The route keeps its data; the answer never carries `dataRetention`. |
| Delay | about 1 minute after the end of the connection | A running connection is in no bucket. A long connection fills only the bucket that holds its end, the buckets before stay 0. |

### Metric

- The route reads the hourly aggregation of the accounting data.
- A connection counts only after it ends. It then counts in full in the bucket that holds its end. For example, a 24-hour ingest is in the answer only after it ends, 24 hours after its start.
- Thus a bucket with 0 can hold running connections. Do not use these values to check that a stream runs.
- `playout.bytes`: the bytes sent to viewers. `ingest.bytes`: the bytes that nanoStream receives.

### Buckets

- One bucket per `interval`, oldest first. `timestamp` is the start of the bucket, UTC.
- The first bucket starts at the start of the interval that contains `from`. Each bucket holds only the data from `from` to `to`.
- The hourly aggregation is about 50 hours late. The route drops each bucket that ends less than 50 hours ago. The bucket end is the earlier of the interval end and `to`.
- Thus with `to` at the current time, the current month is not in `data`. Set `to` to 50 hours ago or earlier to get the current month up to that time.
- A bucket without traffic has 0 bytes.

### Filters

- Without `streams`, the route uses all streams of your organization.
- The route does not take `tags`. A request with `tags` gives status 400.
- `streams` and `countries` each combine their values with OR. The filters combine with AND.
- `countries` takes alpha-2 country codes.
- `countries` uses the country of the viewer for playout and the country from which the stream arrives for ingest.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001).

### Without data

- Without data, the status is 2000 and each bucket has 0 bytes.
- When all buckets end less than 50 hours ago, the status is 2000 and `data` is an empty list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | The length of one time bucket. The maximum time range is 12 hours for `minute`, 7 days for `hour`, 92 days for `day`, 25 weeks for `week`, 53 weeks for `month` and 10 years for `year`. Use `day`, `week`, `month` or `year`. The data has one value per hour, so `minute` puts the bytes of each hour into the last minute of the hour. `week` starts on Monday. `month` and `year` are calendar months and years. All buckets use UTC. Example: `"month"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC.
  playout: object
    bytes: integer — The playout bytes in the bucket.
  ingest: object
    bytes: integer — The ingest bytes in the bucket.
```

### Examples

`buckets` — Two month buckets:

```json
{
 "data": [
  {
   "timestamp": 1769904000,
   "timestampAsString": "2026-02-01T00:00:00.000Z",
   "playout": {
    "bytes": 329156871571863
   },
   "ingest": {
    "bytes": 1389238514943
   }
  },
  {
   "timestamp": 1772323200,
   "timestampAsString": "2026-03-01T00:00:00.000Z",
   "playout": {
    "bytes": 354219494240006
   },
   "ingest": {
    "bytes": 1969447452646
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
   "timestamp": 1769904000,
   "timestampAsString": "2026-02-01T00:00:00.000Z",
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

`tooRecent` — All buckets end less than 50 hours ago:

```json
{
 "data": []
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is too long (`userInfo.timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list (`userInfo.inValidInterval`), or the time range is too long for the `interval`. |  |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101005 (E1005) | the request has `tags`. | Remove `tags`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it does not belong to your organization. | `error.userInfo.stream` names it. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
