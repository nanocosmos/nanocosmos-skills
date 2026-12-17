# getRtmpAudioMaxFrameDelay — Mean RTMP audio max frame delay of one or more streams in ms

`GET https://metrics-api.nanostream.cloud/v2/rtmp/audio/maxFrameDelay/timeseries` · RTMP ingest metrics · customer

## Answers

What was the mean audio max frame delay of one or more RTMP streams in milliseconds per time bucket?
Asked as: audio max frame delay, audio frame gaps, audio ingest delay

Get the stream name from the bintu API, the nanoStream stream management service. A publish with `rtmpMetricsAvailable: false` comes from the accounting events (older than about 14 days) and can still have RTMP samples.

## Use instead

| Need | Route |
|---|---|
| one series per stream | `getRtmpAudioMaxFrameDelayPerStream` /v2/rtmp/audio/maxFrameDelay/streams/timeseries |
| Before: get the publish times | `getPublishes` /v2/publish |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A small `interval` has a shorter limit, see `interval`. |
| Data retention | about 31 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- A sample holds the largest delay of a received audio frame in the sample period, in milliseconds.
- The ingest server computes the delay from the arrival times of the frames against their time stamps.
- A high value shows a problem on the ingest side, for example low bandwidth or high CPU load of the encoder.
- A high value increases the latency for the viewers.
- One value is the mean of the samples in the bucket. The ingest server writes one sample about every 15 seconds per RTMP connection.
- With more than one stream, one value is the mean of the samples of all these streams.
- The route uses only samples of an active connection. A connection is active when the encoder sends media data.
- When two encoders publish the stream at the same time, the mean mixes the samples of both connections.
- The route takes only samples of the applications `live` and `rec`. It ignores relayed streams.
- The ingest servers write RTMP stats for every publish: RTMP encoders, WebRTC (the Webcaster stream arrives as RTMP), SRT, nanoStudio and pull streams. A transcoded stream has no data in these routes.
- The monitoring route `/v2/monitoring/ingest/maxFrameDelay/timeseries` (`getMonitoringIngestMaxFrameDelay`) gives only the video max frame delay, not the audio value.

### Buckets

- One bucket per `interval`, oldest first. `timestamp` is the start of the bucket as Unix time in seconds, UTC.
- The first bucket starts at the start of the interval that holds `from`. It holds only the samples from `from` on. The last bucket holds the time just before `to`.
- The answer has a bucket for each interval. A sample arrives some seconds after its time, so the newest bucket can fill later.

### Filters

- `30seconds` takes exactly one stream. Without a stream, the route gives 400 (E1002); more streams or `tags` give 400 (E1005).
- `streams` and `tags` select the streams. Together they give at most 50 streams; more give 400 (E1005).
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without a sample in the time range, the status is 2000 and each bucket has `milliseconds` 0.
- A bucket without a sample has `milliseconds` 0. Thus 0 can also be a missing sample. Status 2000 tells that the full time range has no sample.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-10-07T09:00:00Z"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-10-07T09:10:00Z"` |
| `interval` | query | yes | string | `30seconds`, `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The sample time series take the values of `interval` plus `30seconds`. The value sets the maximum time range; `30seconds`: 30 seconds, time range of at most 12 hours, exactly one stream in `streams` and no `tags`. The route takes `from` and `to` to the second; `minute`: 1 minute, time range of at most 12 hours; `hour`: 1 hour, time range of at most 7 days; `day`, `week`, `month`, `year`: 1 calendar day, week (from Monday), month or year, time range of at most 31 days. With a value other than `30seconds`, the route rounds `from` down and `to` up to the full minute. All buckets are in UTC. Example: `"minute"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names, combined with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO-8601, UTC.
  maxFrameDelay: object
    milliseconds: number — The mean audio max frame delay of the samples in the bucket in milliseconds, rounded to 2 decimals. 0 when the bucket has no sample.
```

### Examples

`buckets` — Two 1-minute buckets:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "maxFrameDelay": {
    "milliseconds": 32
   }
  },
  {
   "timestamp": 1791363660,
   "timestampAsString": "2026-10-07T09:01:00.000Z",
   "maxFrameDelay": {
    "milliseconds": 28
   }
  }
 ]
}
```

`noData` — No sample in the time range:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "maxFrameDelay": {
    "milliseconds": 0
   }
  },
  {
   "timestamp": 1791363660,
   "timestampAsString": "2026-10-07T09:01:00.000Z",
   "maxFrameDelay": {
    "milliseconds": 0
   }
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. | `userInfo` key: `from`, `to` or `interval`. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, or `to` is before or the same as `from`. | `userInfo` key: `from`, `to` or `timeRange`. |
| 400 | 101004 (E1004) | the time range is longer than the limit of `interval` (12 hours, 7 days with `hour`, 31 days with `day` and longer). | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | `interval` is not `30seconds`, `minute`, `hour`, `day`, `week`, `month` or `year`. | `userInfo` key: `inValidInterval`. |
| 400 | 101004 (E1004) | the name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101002 (E1002) | `interval` is `30seconds` and the request has no `streams`. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | `streams` and `tags` give more than 50 streams, or `interval` is `30seconds` with more than one stream or with `tags`. | `userInfo` key: `streams` or `tags`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
