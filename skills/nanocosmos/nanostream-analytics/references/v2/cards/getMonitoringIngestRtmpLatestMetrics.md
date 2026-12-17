# getMonitoringIngestRtmpLatestMetrics — Latest RTMP ingest metrics of one stream (kbit/s, ms, s)

`GET https://metrics-api.nanostream.cloud/v2/monitoring/ingest/rtmp/latestMetrics` · Monitoring · customer

## Answers

Which RTMP ingest metrics did one stream have in its newest sample: bitrate, max frame delay, stream time ratio and elapsed time?
Asked as: latest ingest metrics, rtmp status now, newest sample, is stream ingesting

## Use instead

| Need | Route |
|---|---|
| all video bitrate samples of the last full minute with up to 50 streams | `getMonitoringIngestVideoBitrate` /v2/monitoring/ingest/bitrate/video/timeseries |
| all audio bitrate samples of the last full minute with up to 50 streams | `getMonitoringIngestAudioBitrate` /v2/monitoring/ingest/bitrate/audio/timeseries |
| all audio and video bitrate samples of the last full minute with up to 50 streams | `getMonitoringIngestBitrate` /v2/monitoring/ingest/bitrate/timeseries |
| all stream time ratio samples of the last full minute with up to 50 streams | `getMonitoringIngestTimeRatio` /v2/monitoring/ingest/timeRatio/timeseries |
| all max frame delay samples of the last full minute with up to 50 streams | `getMonitoringIngestMaxFrameDelay` /v2/monitoring/ingest/maxFrameDelay/timeseries |
| the video bitrate over a time range | `getRtmpVideoBitrate` /v2/rtmp/video/bitrate/timeseries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Filter values | exactly one in `streams` | Without `streams` the route gives 400 (E1002), with two or more names 400 (E1005). `tags` gives 400 (E1005). An unknown stream gives 404 (E3001). |
| Window | 3 minutes, the last 3 minutes before the call, set at call time | `from`, `to` and `interval` are ignored. |
| Delay | about 45 seconds | A call early in the minute can miss the last sample of the window. |

### Metric

- `metrics.bitrate.video.kbits` and `metrics.bitrate.audio.kbits` are the video and the audio bitrate of the sample in kbit/s, rounded to 2 decimals.
- `metrics.maxFrameDelay.milliseconds` is the video max frame delay of the sample in whole milliseconds.
- `metrics.streamTimeRatio.ratio` is the stream time ratio of the sample, rounded to 2 decimals, no unit. 1 is the ideal value.
- `metrics.elapsedTime.seconds` is the time since the start of the RTMP connection in whole seconds.
- A metric that the sample does not carry is 0.

### Entries

- The route takes the newest RTMP sample of the ingest of the stream from the last 3 minutes: only the applications `live` and `rec`. This includes an ingest that another stream sends (relay). It does not include the copy of the stream on another server or a transcoded stream.
- The sample can come from an inactive connection (bitrate 0), for example at the end of the ingest. With two encoders on one stream, two calls can answer with different connections.
- `timestamp` is the time of the sample as Unix time in seconds, UTC. `timestampAsString` is the same time in ISO 8601 with milliseconds.

### Without data

- Without a sample in the last 3 minutes, the status is 2000 and the answer has no `data`. Check that the stream is ingesting over RTMP. A transcoded stream has no data in this route.
- The status is 1000 when the stream has a sample in the last 3 minutes.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data?: object — The newest RTMP sample of one stream with its metrics.
  timestamp: integer — The time of the sample as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The time of the sample in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:15.000Z`.
  streamname: string
  metrics: object
    maxFrameDelay: object
      milliseconds: integer — The video max frame delay of the sample in whole milliseconds. 0 when the sample has none.
    streamTimeRatio: object
      ratio: number — The stream time ratio of the sample, rounded to 2 decimals, no unit. 1 is the ideal value.
    elapsedTime: object
      seconds: integer — The time since the start of the RTMP connection in whole seconds.
    bitrate: object
      video: object
        kbits: number — The video bitrate of the sample in kbit/s, rounded to 2 decimals.
      audio: object
        kbits: number — The audio bitrate of the sample in kbit/s, rounded to 2 decimals.
```

### Examples

`withData` — The newest sample:

```json
{
 "data": {
  "streamname": "FoBar-SzB0r",
  "timestampAsString": "2026-01-01T00:00:00.000Z",
  "timestamp": 1767225600,
  "metrics": {
   "maxFrameDelay": {
    "milliseconds": 342
   },
   "streamTimeRatio": {
    "ratio": 1
   },
   "elapsedTime": {
    "seconds": 5383
   },
   "bitrate": {
    "audio": {
     "kbits": 64.7
    },
    "video": {
     "kbits": 2455.12
    }
   }
  }
 }
}
```

`noData` — No sample in the last 3 minutes:

```json
{}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `streams` is missing. | Add one stream name. |
| 400 | 101004 (E1004) | the stream name does not start with 5 characters and a dash (key `streams`). | Correct the stream name. |
| 400 | 101005 (E1005) | more than one stream name (key `streams`), or `tags` is given (key `tags`). | Send one stream name and no `tags`. |
| 404 | 103001 (E3001) | the stream in `streams` does not exist; `userInfo.stream` names it. | Correct the stream name. |
| 404 | 103001 (E3001) | the stream in `streams` belongs to another organization; `userInfo.reason` and `userInfo.stream` tell it. | Send a stream of your organization. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
