# getCaptionsUptimeTimeseries — Live Captions uptime per service over time in seconds

`GET https://metrics-api.nanostream.cloud/v2/captions/usage/timeseries` · Live Captions metrics · customer

## Answers

How much Live Captions uptime did your streams use per service (Whisper, Deepgram) and time bucket, in seconds?
Asked as: captions uptime, live captions usage, subtitles over time, whisper deepgram

## Use instead

| Need | Route |
|---|---|
| the uptime per stream and service | `getCaptionsUptimeZoom` /v2/captions/usage/timeseries/stream/zoom |
| the uptime per stream of all services together | `getCaptionsUptimePerStream` /v2/captions/usage/stream/uptime |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 92 days | A longer time range gives 400 (E1004), `userInfo` key `timeRange`. |
| Data retention | about 60 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `from`, `to` and `interval` are required. Without one of them, the route gives 400 (E1002).
- `countries` and `events` give 400 (E1005): the captions data has no country and no event.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One value is the uptime of one Live Captions session: its duration in seconds, as the captions service writes it at the stop of the session.
- The whole uptime of a session counts at its stop time. A running session is not in the answer yet. A session of several days counts as one value on its last day.
- The route counts the services `whisper` and `deepgram`.
- `whisper.seconds` and `deepgram.seconds` are the sum of the uptime per service in the bucket, rounded to whole seconds.

### Buckets

- One entry per `interval`, oldest first. Every bucket of the time range is present, also a bucket without data.
- A `week` bucket starts on Monday.
- Each entry has both services, `whisper` and `deepgram`, also with 0.

### Filters

- `streams` combine with OR. `tags` combine with AND. The filters combine with AND.
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).
- The answer has no `streamsWithoutData`.

### Without data

- The status is 2000 and every bucket has `seconds: 0` for both services.
- The status is 1000 when the time range has uptime above 0.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The maximum time range depends on the value: `minute` 12 hours, `hour` 7 days; for the other values, `Limits:` of the route gives the maximum. The backend rounds `from` down and `to` up to the full minute. A `week` starts on Monday. All buckets are in UTC. |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per `interval`, oldest first, also a bucket without data.
  timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:00.000Z`.
  whisper: object
    seconds: integer — The uptime of the Live Captions sessions that stopped in the time range or bucket, in whole seconds.
  deepgram: object
    seconds: integer — The uptime of the Live Captions sessions that stopped in the time range or bucket, in whole seconds.
```

### Examples

`withData` — One day bucket with uptime:

```json
{
 "data": [
  {
   "timestamp": 1767225600,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "whisper": {
    "seconds": 172807
   },
   "deepgram": {
    "seconds": 2097
   }
  }
 ]
}
```

`noData` — No session stopped in the time range:

```json
{
 "data": [
  {
   "timestamp": 1767225600,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "whisper": {
    "seconds": 0
   },
   "deepgram": {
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
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is longer than 92 days or than the limit of `interval`. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list. | Send one of the listed values. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101005 (E1005) | the request has `countries` or `events`. | The captions data has no country and no event. Remove the parameter. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
