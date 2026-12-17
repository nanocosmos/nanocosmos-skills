# getConcurrentViewersTimeseries — Maximum concurrent viewers per time bucket

`GET https://metrics-api.nanostream.cloud/v2/viewers/concurrent/timeseries` · Viewer metrics · customer

## Answers

How many viewers watched at the same time, as the maximum per time bucket?
Asked as: concurrent viewers, peak viewers, ccu, simultaneous viewers, audience size

## Use instead

| Need | Route |
|---|---|
| the streams or countries with the most concurrent viewers, with maximum and average | `getConcurrentViewersZoom` /v2/viewers/concurrent/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 92 days | A longer time range gives 400 (E1004, key `timeRange`). |
| Data retention | from 2022 on | The route keeps its data; the answer never carries `dataRetention`. |
| Delay | about 4 minutes | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `from`, `to` and `interval` are required. Without one of them, the route gives 400 (E1002).
- `countries` needs a `from` on 2023-06-16 or later. An earlier `from` gives 400 (E1004, key `supportedTimeRange`).
- The answer can carry `dataDelay` (end of the complete data), see "Data delay" in the catalog header.

### Metric

- The count is the number of playbacks that run at the end of a minute. The nanoStream servers write a start event and a stop event for each H5Live and MoQ playback.
- A viewer who plays two streams at the same time counts two times.
- The concurrent viewer count is one value per stream and minute.
- For the newest complete value, ask for an older minute: send `from` 4 minutes and `to` 3 minutes before the start of the current minute.
- Without `streams`, `tags` and `countries`, `count` is the highest minute value of your organization in the bucket, the real peak. The minute value of your organization is the sum of the minute values of all its streams.
- With `streams` or `tags`, the route takes the highest minute value of each stream in the bucket and adds them. The streams can have their peaks at different minutes, so `count` can be higher than the real peak. With `interval=minute`, `count` is the real value.
- At most 1000 streams count per bucket.
- With `countries`, the route adds the highest minute value of each stream and country. `count` can also be higher than the real peak.
- The answer has no `streamsWithoutData`.

### Buckets

- One entry per `interval`, oldest first. Every bucket of the time range is present, also a bucket without data.
- The first bucket starts at the calendar interval that holds `from`, but holds only data from `from` on. A `week` bucket starts on Monday.

### Filters

- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 2000 and `data` holds every bucket with `count: 0`. This also applies with the `countries` filter.
- Extend the time range or remove a filter.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | The calendar bucket of the time series: `minute` 12 hours, `hour` 7 days, `day`, `week`, `month` and `year` 92 days. A `week` starts on Monday. Example: `"hour"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per `interval`, oldest first.
  timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:00.000Z`.
  count: integer — The maximum concurrent viewers in the bucket.
```

### Examples

`withData` — Three hourly buckets of the organization:

```json
{
 "data": [
  {
   "timestamp": 1767225600,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "count": 120
  },
  {
   "timestamp": 1767229200,
   "timestampAsString": "2026-01-01T01:00:00.000Z",
   "count": 104
  },
  {
   "timestamp": 1767232800,
   "timestampAsString": "2026-01-01T02:00:00.000Z",
   "count": 86
  }
 ]
}
```

`noData` — No viewer in the time range:

```json
{
 "data": [
  {
   "timestamp": 1767225600,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "count": 0
  },
  {
   "timestamp": 1767229200,
   "timestampAsString": "2026-01-01T01:00:00.000Z",
   "count": 0
  },
  {
   "timestamp": 1767232800,
   "timestampAsString": "2026-01-01T02:00:00.000Z",
   "count": 0
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid (key `from` or `to`), `to` is not after `from`, or the time range is longer than 92 days or than the limit of `interval` (key `timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list. | The key is `inValidInterval`. |
| 400 | 101004 (E1004) | `countries` with a `from` before 2023-06-16. | The key is `supportedTimeRange`. Send a later `from` or remove `countries`. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
