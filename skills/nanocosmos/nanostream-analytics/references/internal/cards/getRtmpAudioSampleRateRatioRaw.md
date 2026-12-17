# getRtmpAudioSampleRateRatioRaw — RTMP audio sample rate ratio entries of one stream

`GET https://metrics-api.nanostream.cloud/v2/rtmp/audio/sampleRate/ratio/raw/timeseries` · RTMP ingest metrics · internal

## Answers

Which audio sample rate ratio values did the ingest server measure for one RTMP stream, entry by entry?
Asked as: raw sample rate ratio, sample rate entries

Get the stream name from the bintu API, the nanoStream stream management service. A publish with `rtmpMetricsAvailable: false` comes from the accounting events (older than about 14 days) and can still have RTMP samples.

## Use instead

| Need | Route |
|---|---|
| the mean per time bucket over up to 31 days, also for up to 50 streams | `getRtmpAudioSampleRateRatio` /v2/rtmp/audio/sampleRate/ratio/timeseries |
| Before: get the publish times | `getPublishes` /v2/publish |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 2.5 hours |  |
| Maximum entries | 1000 | The answer has no flag for a cut list. With 1000 entries, the newest entries can be missing. Then send the request again with `from` set to the last `timestamp` plus one second. |
| Data retention | about 31 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- An entry holds the real audio sample rate divided by the audio sample rate from the time stamps.
- For example, the real audio sample rate is 47962 Hz, and the audio sample rate from the time stamps is 48004 Hz. The ratio is 0.999. The route rounds the ratio to 2 decimals and returns 1.
- 1 is ideal. A value below 1 shows that the encoder sends audio slower than real time. A value above 1 shows that it sends faster.
- The value has no unit.
- The ingest server writes one entry about every 15 seconds per RTMP connection. 2.5 hours of one connection give about 600 entries.
- The route uses only entries of an active connection. A connection is active when the encoder sends media data. For the active and inactive entries, use `/v2/rtmp/activity/raw/timeseries` (`getRtmpActivityRaw`).
- When two encoders publish the stream at the same time, the list holds the entries of both connections. Use `extendedDatapoint=true` to get `connectionId`.
- The route takes only entries of the applications `live` and `rec`. It ignores relayed streams.
- The ingest servers write RTMP stats for every publish: RTMP encoders, WebRTC (the Webcaster stream arrives as RTMP), SRT, nanoStudio and pull streams. A transcoded stream has no data in these routes.

### Entries

- The entries are sorted by time, oldest first. All times are UTC. `timestamp` is the time of the entry.
- An entry arrives some seconds after its time.

### Filters

- `streams` takes exactly one stream name. Without `streams`, the route gives 400 (E1002). More names or `tags` give 400 (E1005).
- An unknown stream gives 404 (E3001).

### Without data

- Without an entry in the time range, the status is 2000 and `data` is an empty list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-10-07T09:00:00Z"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-10-07T09:10:00Z"` |
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |
| `extendedDatapoint` | query | no | string | `true` | `true` adds `elapsedTime` and `connectionId` to each entry. Use `connectionId` to tell two connections of the stream apart. Only the value `true` adds the fields. Without `extendedDatapoint` or with another value, an entry has only the time and the value. Example: `"true"` |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — The entries, oldest first.
  timestamp: integer — The time of the entry as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The time of the entry in ISO-8601, UTC.
  sampleRateRatio: object
    ratio: number — The audio sample rate ratio of the entry, rounded to 2 decimals.
  elapsedTime?: integer — Only with `extendedDatapoint=true`.
  connectionId?: string — Only with `extendedDatapoint=true`.
```

### Examples

`entries` — Two entries:

```json
{
 "data": [
  {
   "timestamp": 1791363609,
   "timestampAsString": "2026-10-07T09:00:09.000Z",
   "sampleRateRatio": {
    "ratio": 1
   }
  },
  {
   "timestamp": 1791363624,
   "timestampAsString": "2026-10-07T09:00:24.000Z",
   "sampleRateRatio": {
    "ratio": 0.97
   }
  }
 ]
}
```

`extendedDatapoint` — Two entries with extendedDatapoint=true:

```json
{
 "data": [
  {
   "timestamp": 1791363609,
   "timestampAsString": "2026-10-07T09:00:09.000Z",
   "sampleRateRatio": {
    "ratio": 1
   },
   "elapsedTime": 690,
   "connectionId": "100001"
  },
  {
   "timestamp": 1791363624,
   "timestampAsString": "2026-10-07T09:00:24.000Z",
   "sampleRateRatio": {
    "ratio": 0.97
   },
   "elapsedTime": 705,
   "connectionId": "100001"
  }
 ]
}
```

`noData` — No entry in the time range:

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
