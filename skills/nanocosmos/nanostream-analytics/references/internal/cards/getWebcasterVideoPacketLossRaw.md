# getWebcasterVideoPacketLossRaw — WebRTC video packet loss per stats event of one stream in packets/s and percent

`GET https://metrics-api.nanostream.cloud/v2/webrtc/video/packetLoss/raw/timeseries` · Webcaster metrics · internal

## Answers

How many video packets per second, and which percent of the sent packets, did the Webcaster of one WebRTC stream lose in each stats event?
Asked as: raw webcaster packet loss, packet loss stats events

Use `start` and `end` of an entry with `protocol` `webrtc` and `webrtcMetricsAvailable` `true` as `from` and `to`. When the publish is longer than 2.5 hours, request it in parts.

## Use instead

| Need | Route |
|---|---|
| one value per time bucket over up to 31 days, also for up to 50 streams | `getWebcasterVideoPacketLoss` /v2/webrtc/video/packetLoss/timeseries |
| Before: get the stream and the time of a publish first | `getPublishes` /v2/publish |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 2.5 hours |  |
| Maximum entries | 1000 | One Webcaster sends an event about every 10 seconds, so 2.5 hours hold about 900 events. With 1000 events, the newest events can be missing. Then send the request again with `from` set to the last `timestamp` plus one second. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The nanoStream Webcaster version 6 sends a WebRTC stats event about every 10 seconds. Each event holds two values for its event window:
- `packetsPerSecond`: the mean number of lost video packets per second.
- `percent`: the lost video packets in percent of the sent video packets.
- When more than one Webcaster sends the stream at the same time, their events mix in one list.
- Only Webcaster version 6 sends the number of lost packets. For a stream of Webcaster version 5, the status is 2000 and `data` is an empty list.

### Entries

- One entry is one event that holds the lost packets. The route rounds both values to 2 decimals.
- The entries are in chronological order, oldest first. `timestamp` is the time of the entry as Unix time in seconds, UTC.
- An event usually arrives in less than one minute.

### Filters

- `streams` takes exactly one stream name. Without `streams`, the route gives 400 (E1002). More names or `tags` give 400 (E1005).
- An unknown stream gives 404 (E3001).

### Without data

- Without an event in the time range, the status is 2000 and `data` is an empty list.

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
data: array of object — One entry per stats event of Webcaster version 6, oldest first.
  timestamp: integer — The time of the event as unix timestamp in whole seconds, UTC.
  timestampAsString: string (date-time) — The time of the event in ISO-8601 with milliseconds, UTC.
  packetLoss: object
    packetsPerSecond: number — The mean number of lost video packets per second in the event window, rounded to 2 decimals.
    percent: number — The lost video packets in percent of the sent video packets in the event window, rounded to 2 decimals.
```

### Examples

`samples` — Three events:

```json
{
 "data": [
  {
   "timestamp": 1791363604,
   "timestampAsString": "2026-10-07T09:00:04.512Z",
   "packetLoss": {
    "packetsPerSecond": 0,
    "percent": 0
   }
  },
  {
   "timestamp": 1791363614,
   "timestampAsString": "2026-10-07T09:00:14.498Z",
   "packetLoss": {
    "packetsPerSecond": 4.6,
    "percent": 2.07
   }
  },
  {
   "timestamp": 1791363624,
   "timestampAsString": "2026-10-07T09:00:24.507Z",
   "packetLoss": {
    "packetsPerSecond": 0.3,
    "percent": 0.14
   }
  }
 ]
}
```

`noData` — No event in the time range, or a stream of Webcaster version 5:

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
