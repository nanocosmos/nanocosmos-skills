# getWebcasterIngestTime — Mean and median Webcaster publish length in seconds

`GET https://metrics-api.nanostream.cloud/v2/webrtc/ingesttime/timeseries` · Webcaster metrics · customer

## Answers

How long did Webcaster publishes last, as mean and median in seconds per time bucket?
Asked as: webcaster publish length, broadcast duration, webrtc ingest time

Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the publish length per stream, country or other term | `getWebcasterIngestTimeZoom` /v2/webrtc/ingesttime/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A small `interval` has a shorter limit, see `interval`. |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One value is the length of one publish in seconds. The Webcaster sends it in its stop event: `BROADCAST_STOPPED` (version 6) or `STOP_BROADCAST_SUCCESS` (version 5).
- The route takes only lengths from 1 second to 172800 seconds (2 days).
- A publish without a stop event is missing, for example when the user closes the browser window.
- The median is approximate: a percentile is an estimate.
- The data comes from the events of the nanoStream Webcaster client, versions 5 and 6.

### Buckets

- One bucket per `interval`, oldest first.
- The first bucket starts at the start of the interval that holds `from`. The answer has a bucket for each interval.
- A publish is in the bucket of its stop time.
- Webcaster events arrive within about one minute. The current bucket fills later.

### Filters

- `countries` is the country of the Webcaster as alpha-2 code. Upper and lower case are the same: `de` is `DE`.
- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without data in the time range, the status is 2000 and all values are 0.
- A bucket without a value has `average` and `median` 0. The status 2000 tells that the full time range has no value.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The route maximum is 31 days; a small interval has a shorter maximum; `minute`: 12 hours; `hour`: 7 days; `day`, `week`, `month`, `year`: 31 days. A week starts on Monday. All buckets are in UTC. Example: `"hour"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | No route lists the values. | Keeps only the events with one of these event IDs (OR). |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO-8601, UTC.
  average: object
    seconds: number — The mean publish length in seconds, rounded to 2 decimals. 0 when the bucket has no value.
  median: object
    seconds: number — The median publish length in seconds, rounded to 2 decimals. 0 when the bucket has no value.
```

### Examples

`buckets` — Two hourly buckets:

```json
{
 "data": [
  {
   "timestamp": 1791158400,
   "timestampAsString": "2026-10-05T00:00:00.000Z",
   "average": {
    "seconds": 587.68
   },
   "median": {
    "seconds": 88
   }
  },
  {
   "timestamp": 1791162000,
   "timestampAsString": "2026-10-05T01:00:00.000Z",
   "average": {
    "seconds": 436.11
   },
   "median": {
    "seconds": 35.01
   }
  }
 ]
}
```

`noData` — No event in the time range:

```json
{
 "data": [
  {
   "timestamp": 1791158400,
   "timestampAsString": "2026-10-05T00:00:00.000Z",
   "average": {
    "seconds": 0
   },
   "median": {
    "seconds": 0
   }
  },
  {
   "timestamp": 1791162000,
   "timestampAsString": "2026-10-05T01:00:00.000Z",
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
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than 31 days or than the limit of `interval`. |  |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list. |  |
| 400 | 101004 (E1004) | a name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
