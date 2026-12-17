# getWebcasterVideoPacketLoss — Mean WebRTC video packet loss of one or more streams in packets/s and percent

`GET https://metrics-api.nanostream.cloud/v2/webrtc/video/packetLoss/timeseries` · Webcaster metrics · customer

## Answers

How many video packets per second, and which percent of the sent packets, did the Webcaster of one or more WebRTC streams lose?
Asked as: webcaster packet loss, webrtc packet loss, lost video packets

Use `start` and `end` of an entry with `protocol` `webrtc` and `webrtcMetricsAvailable` `true` as `from` and `to`. When the publish is longer than 12 hours, use `interval` `hour` (up to 7 days) or `day` (up to 31 days).

## Use instead

| Need | Route |
|---|---|
| Before: get the stream and the time of a publish first | `getPublishes` /v2/publish |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A small `interval` has a shorter limit, see `interval`. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The nanoStream Webcaster version 6 sends a WebRTC stats event about every 10 seconds. Each event holds two values for its event window:
- `packetsPerSecond`: the mean number of lost video packets per second.
- `percent`: the lost video packets in percent of the sent video packets.
- The values of a bucket are the means of all events in the bucket, rounded to 2 decimals.
- When more than one Webcaster sends the stream at the same time, the mean includes the events of all of them.
- With more than one stream, one value is the mean of the samples of all these streams.
- Only Webcaster version 6 sends the number of lost packets. For a stream of Webcaster version 5, the status is 2000.

### Buckets

- One bucket per `interval`, oldest first.
- The first bucket starts at the start of the interval that holds `from`. The answer has a bucket for each interval up to `to`.
- Only events from `from` to `to` count, so the first and the last bucket can be partial.
- An event usually arrives in less than one minute. A bucket near the current time can still change.

### Filters

- `30seconds` takes exactly one stream. Without a stream, the route gives 400 (E1002); more streams or `tags` give 400 (E1005).
- `streams` and `tags` select the streams. `streams` takes at most 50 names; more give 400 (E1005). `tags` takes at most 5 tags; more give 400 (E1005). The streams that a tag resolves to do not count.
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without an event in the time range, the status is 2000 and all values are 0.
- A bucket without an event has the value 0. A measured 0 looks the same.
- The status 2000 tells that no bucket has an event.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-10-07T09:00:00Z"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-10-07T09:10:00Z"` |
| `interval` | query | yes | string | `30seconds`, `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The sample time series take the values of `interval` plus `30seconds`. The value sets the maximum time range; `30seconds`: 30 seconds, time range of at most 12 hours, exactly one stream in `streams` and no `tags`. The route takes `from` and `to` to the second; `minute`: 1 minute, time range of at most 12 hours; `hour`: 1 hour, time range of at most 7 days; `day`, `week`, `month`, `year`: 1 calendar day, week (from Monday), month or year, time range of at most 31 days. With a value other than `30seconds`, the route rounds `from` down and `to` up to the full minute. All buckets are in UTC. Example: `"minute"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO-8601, UTC.
  packetLoss: object
    packetsPerSecond: number — The mean number of lost video packets per second in the bucket, rounded to 2 decimals. 0 when the bucket has no event.
    percent: number — The mean percent of lost video packets of all sent video packets in the bucket, rounded to 2 decimals. 0 when the bucket has no event.
```

### Examples

`samples` — Three 1-minute buckets:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "packetLoss": {
    "packetsPerSecond": 0,
    "percent": 0
   }
  },
  {
   "timestamp": 1791363660,
   "timestampAsString": "2026-10-07T09:01:00.000Z",
   "packetLoss": {
    "packetsPerSecond": 3.17,
    "percent": 1.42
   }
  },
  {
   "timestamp": 1791363720,
   "timestampAsString": "2026-10-07T09:02:00.000Z",
   "packetLoss": {
    "packetsPerSecond": 0.5,
    "percent": 0.21
   }
  }
 ]
}
```

`noData` — No event in the time range, or a stream of Webcaster version 5:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "packetLoss": {
    "packetsPerSecond": 0,
    "percent": 0
   }
  },
  {
   "timestamp": 1791363660,
   "timestampAsString": "2026-10-07T09:01:00.000Z",
   "packetLoss": {
    "packetsPerSecond": 0,
    "percent": 0
   }
  },
  {
   "timestamp": 1791363720,
   "timestampAsString": "2026-10-07T09:02:00.000Z",
   "packetLoss": {
    "packetsPerSecond": 0,
    "percent": 0
   }
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. | `userInfo` key: the missing parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid. | `userInfo` key: `from` or `to`. |
| 400 | 101004 (E1004) | `to` is before or the same as `from`. | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | the time range is longer than the limit of `interval` (12 hours, 7 days with `hour`, 31 days with `day` and longer). | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list. | `userInfo` key: `inValidInterval`. |
| 400 | 101004 (E1004) | the name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101002 (E1002) | `interval` is `30seconds` and the request has no `streams`. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | more than 50 names in `streams`, more than 5 `tags`, or `interval` is `30seconds` with more than one stream or with `tags`. | `userInfo` key: `streams` or `tags`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
