# getMonitoringIngestSrtMetrics — SRT ingest metrics of the last minute (kbit/s, ms, packets)

`GET https://metrics-api.nanostream.cloud/v2/monitoring/ingest/srt/timeseries` · Monitoring · customer

## Answers

Which SRT ingest metrics did each stream have in the last full minute: bitrate, round trip time, lost and dropped packets?
Asked as: srt metrics, srt round trip time, srt packet loss, srt ingest

There is no SRT route for a time range. An SRT publish also writes RTMP samples.

## Use instead

| Need | Route |
|---|---|
| the video bitrate of an SRT publish over a time range | `getRtmpVideoBitrate` /v2/rtmp/video/bitrate/timeseries |
| the newest RTMP sample of one stream without a window | `getMonitoringIngestRtmpLatestMetrics` /v2/monitoring/ingest/rtmp/latestMetrics |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Filter values | 1 to 50 in `streams` | Without `streams` the route gives 400 (E1002), with more than 50 names 400 (E1005). `tags` gives 400 (E1005). An unknown stream gives 404 (E3001). |
| Window | 1 minute, the previous full UTC minute before the call, set at call time | `from`, `to` and `interval` are ignored. The window starts at the start of the previous minute (inclusive) and ends at the start of the current minute (exclusive). |
| Delay | about 45 seconds | A call early in the minute can miss the last sample of the window. |

### Metric

- `bitrate.kbits` is the combined audio and video bitrate of the sample in whole kbit/s. 0 means an active ingest source without audio and video data.
- `roundTripTime.milliseconds` is the round trip time of the sample in whole milliseconds.
- `packetsLost.count` is the number of lost packets in the sample period, requested for retransmission.
- `packetsDropped.count` is the number of packets in the sample period finally dropped and missing in the stream.
- The values are per sample, not cumulative.

### Entries

- One value is one sample of the ingest server for an SRT connection, about every 15 seconds.
- A stream published with RTMP or WebRTC has no SRT sample and is in `streamsWithoutData`.
- `values` are sorted by time, oldest first. `timestamp` is the time of the sample as Unix time in seconds, UTC. `timestampAsString` is the same time in ISO 8601 with milliseconds.

### Filters

- `streams` combine with OR. One entry in `data` per requested stream, in the order of `streams`.
- `countries` filters on the location of the sample. Ingest samples carry no location, so a value gives 2000.

### Without data

- The status is 2000, `data` holds one entry per stream with an empty `values` list and `streamsWithoutData` lists all requested streams. Check that the streams are ingesting over SRT.
- The status is 1000 when at least one requested stream has a sample. `streamsWithoutData` then lists the streams without a sample and is missing when every stream has one.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `streams` | query | yes | array of string | min 1; max 50 items | 1 to 50 stream names. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
streamsWithoutData?: array of string — The requested streams without data in the time range.
data: array of object — One entry per requested stream, in the order of `streams`.
  streamname: string
  values: array of object — The samples of the window, oldest first.
    timestamp: integer — The time of the sample as Unix time in seconds, UTC.
    timestampAsString: string (date-time) — The time of the sample in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:15.000Z`.
    bitrate: object
      kbits: integer — The combined audio and video bitrate in the sample in whole kbit/s. 0 when the connection sends no data.
    roundTripTime: object
      milliseconds: integer — The round trip time of the sample in whole milliseconds.
    packetsLost: object
      count: integer — The number of lost packets in the sample period, requested for retransmission.
    packetsDropped: object
      count: integer — The number of packets in the sample period finally dropped and missing in the stream.
```

### Examples

`withData` — Two samples of one stream:

```json
{
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "values": [
    {
     "timestamp": 1767225600,
     "timestampAsString": "2026-01-01T00:00:00.000Z",
     "bitrate": {
      "kbits": 1281
     },
     "roundTripTime": {
      "milliseconds": 24
     },
     "packetsLost": {
      "count": 34
     },
     "packetsDropped": {
      "count": 32
     }
    },
    {
     "timestamp": 1767225615,
     "timestampAsString": "2026-01-01T00:00:15.000Z",
     "bitrate": {
      "kbits": 1275
     },
     "roundTripTime": {
      "milliseconds": 25
     },
     "packetsLost": {
      "count": 12
     },
     "packetsDropped": {
      "count": 0
     }
    }
   ]
  }
 ]
}
```

`noData` — No SRT sample in the last full minute:

```json
{
 "streamsWithoutData": [
  "FoBar-SzB0r"
 ],
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "values": []
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `streams` is missing. | Add 1 to 50 stream names. |
| 400 | 101004 (E1004) | a stream name does not start with 5 characters and a dash (key `streams`). | Correct the stream name. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 stream names (key `streams`), or `tags` is given (key `tags`). | Send at most 50 stream names and no `tags`. |
| 404 | 103001 (E3001) | the stream in `streams` does not exist; `userInfo.stream` names it. | Correct the stream name. |
| 404 | 103001 (E3001) | the stream in `streams` belongs to another organization; `userInfo.reason` and `userInfo.stream` tell it. | Send a stream of your organization. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
