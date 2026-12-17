# getRtmpVideoFrameRateRatioRaw — RTMP video frame rate ratio samples of one stream

`GET https://metrics-api.nanostream.cloud/v2/rtmp/video/frameRate/ratio/raw/timeseries` · RTMP ingest metrics · internal

## Answers

Which video frame rate ratio values did the ingest server measure for one RTMP stream, sample by sample?
Asked as: raw fps ratio samples, fps ratio samples

Get the stream name from the bintu API, the nanoStream stream management service. A publish with `rtmpMetricsAvailable: false` comes from the accounting events (older than about 14 days) and can still have RTMP samples.

## Use instead

| Need | Route |
|---|---|
| the mean per time bucket over up to 31 days, also for up to 50 streams | `getRtmpVideoFrameRateRatio` /v2/rtmp/video/frameRate/ratio/timeseries |
| Before: get the publish times | `getPublishes` /v2/publish |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 2.5 hours |  |
| Maximum entries | 1000 | The answer has no flag for a cut list. With 1000 samples, the newest samples can be missing. Then send the request again with `from` set to the last `timestamp` plus one second. |
| Data retention | about 31 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- A sample holds the real video frame rate divided by the video frame rate from the time stamps.
- For example, the ingest server counts 29.982 frames per second of real time and 30 per second of stream time. The ratio is 0.999. The route rounds the ratio to 2 decimals and returns 1.
- 1 is ideal. A value below 1 shows that the encoder sends video slower than real time. A value above 1 shows that it sends faster.
- The value has no unit.
- One entry is one sample. The ingest server writes one sample about every 15 seconds per RTMP connection. 2.5 hours of one connection give about 600 samples.
- The route uses only samples of an active connection. A connection is active when the encoder sends media data. For the active and inactive samples, use `/v2/rtmp/activity/raw/timeseries` (`getRtmpActivityRaw`).
- When two encoders publish the stream at the same time, the list holds the samples of both connections. Use `extendedDatapoint=true` to get `connectionId`.
- The route takes only samples of the applications `live` and `rec`. It ignores relayed streams.
- The ingest servers write RTMP stats for every publish: RTMP encoders, WebRTC (the Webcaster stream arrives as RTMP), SRT, nanoStudio and pull streams. A transcoded stream has no data in these routes.

### Entries

- One entry per sample, oldest first. `timestamp` is the time of the sample as Unix time in seconds, UTC.
- A sample arrives some seconds after its time.

### Filters

- `streams` takes exactly one stream name. Without `streams`, the route gives 400 (E1002). More names or `tags` give 400 (E1005).
- An unknown stream gives 404 (E3001).

### Without data

- Without a sample in the time range, the status is 2000 and `data` is an empty list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-10-07T09:00:00Z"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-10-07T09:10:00Z"` |
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |
| `extendedDatapoint` | query | no | string | `true` | `true` adds `elapsedTime` and `connectionId` to each sample. Use `connectionId` to tell two connections of the stream apart. Only the value `true` adds the fields. Without `extendedDatapoint` or with another value, a sample has only the time and the value. Example: `"true"` |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per sample, oldest first.
  timestamp: integer — The time of the sample as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The time of the sample in ISO-8601, UTC.
  frameRateRatio: object
    ratio: number — The video frame rate ratio of the sample, rounded to 2 decimals.
  elapsedTime?: integer — Only with `extendedDatapoint=true`.
  connectionId?: string — Only with `extendedDatapoint=true`.
```

### Examples

`samples` — Two samples:

```json
{
 "data": [
  {
   "timestamp": 1791363609,
   "timestampAsString": "2026-10-07T09:00:09.000Z",
   "frameRateRatio": {
    "ratio": 1
   }
  },
  {
   "timestamp": 1791363624,
   "timestampAsString": "2026-10-07T09:00:24.000Z",
   "frameRateRatio": {
    "ratio": 0.97
   }
  }
 ]
}
```

`extendedDatapoint` — Two samples with extendedDatapoint=true:

```json
{
 "data": [
  {
   "timestamp": 1791363609,
   "timestampAsString": "2026-10-07T09:00:09.000Z",
   "frameRateRatio": {
    "ratio": 1
   },
   "elapsedTime": 690,
   "connectionId": "100001"
  },
  {
   "timestamp": 1791363624,
   "timestampAsString": "2026-10-07T09:00:24.000Z",
   "frameRateRatio": {
    "ratio": 0.97
   },
   "elapsedTime": 705,
   "connectionId": "100001"
  }
 ]
}
```

`noData` — No sample in the time range:

```json
{
 "data": []
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `streams` is missing. | `userInfo` key: `from`, `to` or `streams`. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, or `to` is before or the same as `from`. | `userInfo` key: `from`, `to` or `timeRange`. |
| 400 | 101004 (E1004) | the time range is longer than 2.5 hours. | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | the name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | `streams` has more than one name. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | the request has `tags`. | `userInfo` key: `tags`. |

Also 401, 403, 404, 429, 500, 503, 504: see "Shared errors" in the catalog header.
