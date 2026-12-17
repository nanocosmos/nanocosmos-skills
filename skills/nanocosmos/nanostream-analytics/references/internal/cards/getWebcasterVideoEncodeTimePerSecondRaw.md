# getWebcasterVideoEncodeTimePerSecondRaw — WebRTC video encode time per second samples of one stream in ms

`GET https://metrics-api.nanostream.cloud/v2/webrtc/video/encodeTimePerSecond/raw/timeseries` · Webcaster metrics · internal

## Answers

How many milliseconds did the Webcaster video encoder of one WebRTC stream work per second of video, in each stats event?
Asked as: raw encode time samples, webcaster encoder stats events

Use `start` and `end` of an entry with `protocol` `webrtc` and `webrtcMetricsAvailable` `true` as `from` and `to`. When the publish is longer than 2.5 hours, request it in parts.

## Use instead

| Need | Route |
|---|---|
| one value per time bucket over up to 31 days, also for up to 50 streams | `getWebcasterVideoEncodeTimePerSecond` /v2/webrtc/video/encodeTimePerSecond/timeseries |
| Before: get the stream and the time of a publish first | `getPublishes` /v2/publish |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 2.5 hours |  |
| Maximum entries | 1000 | One Webcaster sends a sample about every 10 seconds, so 2.5 hours hold about 900 samples. The route gives no mark when it cuts the list, and the status stays 1000. With 1000 samples, the newest samples can be missing. Then send the request again with `from` set to the last `timestamp` plus one second. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One sample is the time in milliseconds that the video encoder of the nanoStream Webcaster works per second of video. The value is not a time per frame.
- The value shows the load of the encoder. For example, 160 milliseconds is a load of 16 percent, and 1000 milliseconds is a load of 100 percent.
- The Webcaster sends the value in its WebRTC stats event, about every 10 seconds. The Webcaster sends seconds. The route multiplies them by 1000.
- In the stored data, only Webcaster version 6 sends this value. For a stream of Webcaster version 5, the status is 2000.
- When more than one Webcaster publishes the stream at the same time, their samples mix in one list. The route does not tell them apart.

### Entries

- One entry is one sample. The route rounds the value to 1 decimal.
- The entries are in chronological order, oldest first. `timestamp` is the time of the entry as Unix time in seconds, UTC.
- A sample usually arrives in less than one minute.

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
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per sample, oldest first.
  timestamp: integer — The time of the sample as unix timestamp in whole seconds, UTC.
  timestampAsString: string (date-time) — The time of the sample in ISO-8601 with milliseconds, UTC.
  encodeTimePerSecond: object
    milliseconds: number — The milliseconds that the video encoder works per second of video, rounded to 1 decimal. 160 is a load of 16 percent.
```

### Examples

`samples` — Three samples:

```json
{
 "data": [
  {
   "timestamp": 1791363604,
   "timestampAsString": "2026-10-07T09:00:04.512Z",
   "encodeTimePerSecond": {
    "milliseconds": 162.4
   }
  },
  {
   "timestamp": 1791363614,
   "timestampAsString": "2026-10-07T09:00:14.498Z",
   "encodeTimePerSecond": {
    "milliseconds": 158
   }
  },
  {
   "timestamp": 1791363624,
   "timestampAsString": "2026-10-07T09:00:24.507Z",
   "encodeTimePerSecond": {
    "milliseconds": 171.3
   }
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
| 400 | 101002 (E1002) | `from` or `to` is missing. | `userInfo` key: the missing parameter. |
| 400 | 101002 (E1002) | `streams` is missing. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | `from` or `to` is invalid. | `userInfo` key: `from` or `to`. |
| 400 | 101004 (E1004) | `to` is before or the same as `from`. | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | the time range is longer than 2.5 hours. | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | the name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | `streams` has more than one name. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | the request has `tags`. | This route does not take tags. `userInfo` key: `tags`. |

Also 401, 403, 404, 429, 500, 503, 504: see "Shared errors" in the catalog header.
