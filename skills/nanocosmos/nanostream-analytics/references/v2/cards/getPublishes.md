# getPublishes — Publishes of one stream with status and duration

`GET https://metrics-api.nanostream.cloud/v2/publish` · Publishes · customer

## Answers

Which publishes did one stream have in a time range, and did they start, run and stop without errors?
Asked as: publishes, when was stream live, stream sessions, publish history, ingest sessions

Get the stream names of a tag from the bintu API, the nanoStream stream management service.

## Use instead

| Need | Route |
|---|---|
| the streams of your organization with an ingest in a time range | `getIngestPlaytimeBreakdown` /v2/usage/{groupBy}/ingest/playtime |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 3 days | A longer time range gives 400 (E1004). |
| Maximum entries | 5 publishes | When more publishes match, `truncated` is `true`. Make the time range shorter to see the other publishes. |
| Data retention | about 65 days | The route does not reach this limit, because `from` cannot be older than 31 days (see below). |
| Delay | about 1 minute | A publish that ended in the last minute can still be missing; the answer then carries `dataDelay` with `completeUntil`. |

- `from` must not be before 00:00 UTC of the day 31 days ago. An earlier `from` gives 400 (E1004).
- The route does not round `from` and `to`.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One publish is one ingest of the stream: the encoder or the Webcaster connects to an ingest server, sends the stream and disconnects.
- `start` and `end` are the times of the full publish. The route does not cut them at `from` or `to`. Thus `start` can be before `from`, and `end` can be after `to`.
- The route takes these publishes:
- The newest publishes that end in the time range.
- The publish that runs at `to`. When it still runs now, `ongoing` is `true` and `end` is the time of its last sample.
- For WebRTC, an entry with `status` `ingestStartFailed` for each failed start. A failed start has Webcaster error events but no publish on the ingest server. One failed start alone gives an entry. Error events 45 seconds apart or less form one entry.
- The route reads two data sources:
- In the last 14 days and 1 hour, the samples of the ingest servers (RTMP stats). Then `rtmpMetricsAvailable` is `true`. The ingest servers write RTMP stats for every publish: RTMP encoders, WebRTC (the Webcaster stream arrives as RTMP), SRT, nanoStudio and pull streams. A transcoded stream has no data in these routes.
- Before that, the accounting events. Then `rtmpMetricsAvailable` and `ongoing` are `false`, `connectionId` is missing and `drops.data` is always empty. `width`, `height`, `city` and `country` then come only from the Webcaster events. The accounting events never give `rtmpStudio` or `rtmpPull`.
- A time range across this limit uses both sources.
- The RTMP samples stay about 31 days. This route uses them only for the last 14 days and 1 hour.
- From the RTMP stats, the route removes publishes that end less than 5 seconds after their start. WebRTC publishes under 5 seconds stay.
- From the RTMP stats, the route removes publishes with more than one end event, except when the ingest server also sent samples of the running publish.
- From the accounting events, the route removes publishes of 1 second or less.
- When two publishes overlap by more than 1 minute, the route sets `start` of the newer publish to 1 minute before `end` of the older publish.

### Entries

- One entry per publish. The list is sorted by `start`, newest first. All times are UTC.
- Next steps for one publish (send `streams`, and `start` and `end` of the publish as `from` and `to`):
- Use the RTMP metric routes, for example `/v2/rtmp/video/bitrate/timeseries` (`getRtmpVideoBitrate`). This applies to WebRTC publishes too. A publish with `rtmpMetricsAvailable: false` comes from the accounting events (older than about 14 days) and can still have RTMP samples.
- With `webrtcMetricsAvailable` `true`, use the WebRTC metric routes, for example `/v2/webrtc/bitrate/video/timeseries` (`getWebcasterVideoBitrateTimeseries`).
- The time series take at most 12 hours, or 7 days with `interval` `hour`. For a longer publish, select a part of it.
- An `ingestStartFailed` entry has no metrics.

### Filters

- `streams` takes exactly one stream name. Without `streams`, the route gives 400 (E1002). More names or `tags` give 400 (E1005).
- An unknown stream gives 404 (E3001).

### Without data

- Without a publish in the time range, the status is 2000 and `data` is an empty list. `statusInfo` then gives the reason, see the `noData` examples.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, as ISO-8601 or unix timestamp in seconds, UTC. Example: `"2026-10-07T09:00:00Z"` |
| `to` | query | yes | string |  | End of the time range, as ISO-8601 or unix timestamp in seconds, UTC. Example: `"2026-10-07T11:00:00Z"` |
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |
| `publishStart` | query | no | string (date-time) |  | Start of one known publish, in ISO-8601, UTC. Example: `"2026-10-07T09:24:24Z"` |
| `publishEnd` | query | no | string (date-time) |  | End of one known publish, in ISO-8601, UTC, for example `end` from an earlier answer. Example: `"2026-10-07T10:50:48Z"` |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
truncated: boolean — `true` when more than 5 publishes match.
data: array of object — One entry per publish, at most 5, sorted by `start`, newest first.
  start: string (date-time) — Start of the publish in ISO-8601, UTC.
  end: string (date-time) — End of the publish in ISO-8601, UTC.
  ongoing: boolean — `true` when the publish still runs now.
  duration: object
    seconds: integer — `end` minus `start` in whole seconds.
  status?: string ["ok","stoppedOnError","ingestStartFailed"] — The result of a WebRTC publish, from the Webcaster events:
- `ok`: no error event.
- `stoppedOnError`: the Webcaster sent an error during the publish or up to 60 seconds after it.
  protocol: string ["webrtc","rtmp","rtmpVtrans","rtmpAtrans","rtmpStudio","rtmpPull","srt"] — The ingest protocol:
- `webrtc`: WebRTC ingest, for example from the Webcaster.
- `rtmp`: RTMP ingest.
- `rtmpVtrans`, `rtmpAtrans`: RTMP ingest through the transcoding components vTrans or aTrans.
- `rtmpStudio`: a publish from nanoStudio.
- `rtmpPull`: a pull publish.
  dataCenter?: string — Short name of the data center of the ingest server, for example `fsn1`.
  server?: string — Host name of the ingest server.
  ip?: string — IP address of the encoder.
  connectionId?: string — ID of the connection on the ingest server, always as a text of digits.
  width?: integer — Video width in pixels, always an integer.
  height?: integer — Video height in pixels, always an integer.
  city?: string — City of the encoder IP address.
  country?: string — Country name of the encoder IP address, in English.
  os?: string — Operating system of the Webcaster device.
  osVersion?: string — Version of the operating system.
  browser?: string — Browser of the Webcaster.
  browserVersion?: string — Version of the browser.
  deviceType?: string ["Mobile","Desktop"] — Device type from `os`.
  clientVersion?: string — Version of the Webcaster client.
  webcasterId?: string — ID of the Webcaster instance.
  videoDevice?: string — Name of the camera or video source of the Webcaster.
  rtmpMetricsAvailable?: boolean — `true` when the publish comes from the RTMP stats (last 14 days).
  webrtcMetricsAvailable?: boolean — `true` when the Webcaster events hold this publish.
  drops?: object — Disconnects by the ingest server.
    status: boolean — `true` when `data` holds at least one entry.
    data: array of object — One entry per disconnect, oldest first.
      date: string (date-time) — Time of the disconnect in ISO-8601 with milliseconds, UTC.
      type: string ["idle","duplicate"] — - `idle`: the ingest server disconnected the encoder because it sent no data.
- `duplicate`: the ingest server disconnected the encoder because a second encoder used the same stream name.
  logs?: array of object — The Webcaster events for `stoppedOnError` and `ingestStartFailed`, oldest first.
    eventName: string — The Webcaster event, for example `START_BROADCAST_ERROR`, `BROADCAST_ERROR`, `RECONNECT`, `SETUP_ERROR`, `PREVIEW_ERROR`, `START_PREVIEW_ERROR` or `DISPOSE_ERROR`.
    timestamp: string (date-time) — Time of the event in ISO-8601, UTC.
    code?: integer — Error code of the Webcaster.
    message?: string — Error text of the Webcaster.
```

### Examples

`rtmp` — RTMP publishes, more than 5 match (shortened here to two):

```json
{
 "truncated": true,
 "data": [
  {
   "start": "2026-10-07T10:02:16Z",
   "end": "2026-10-07T10:58:40Z",
   "ongoing": false,
   "duration": {
    "seconds": 3384
   },
   "protocol": "rtmp",
   "dataCenter": "fsn1",
   "server": "ingest-eu-example-02",
   "ip": "192.0.2.20",
   "connectionId": "100001",
   "width": 640,
   "height": 360,
   "city": "Sampletown",
   "country": "Germany",
   "rtmpMetricsAvailable": true,
   "drops": {
    "status": true,
    "data": [
     {
      "date": "2026-10-07T10:58:40.000Z",
      "type": "idle"
     }
    ]
   }
  },
  {
   "start": "2026-10-07T09:05:10Z",
   "end": "2026-10-07T10:01:49Z",
   "ongoing": false,
   "duration": {
    "seconds": 3399
   },
   "protocol": "rtmp",
   "dataCenter": "fsn1",
   "server": "ingest-eu-example-01",
   "ip": "192.0.2.20",
   "connectionId": "100002",
   "width": 640,
   "height": 360,
   "city": "Sampletown",
   "country": "Germany",
   "rtmpMetricsAvailable": true,
   "drops": {
    "status": false,
    "data": []
   }
  }
 ]
}
```

`webrtc` — One WebRTC publish and one failed start:

```json
{
 "truncated": false,
 "data": [
  {
   "start": "2026-10-07T10:52:10Z",
   "end": "2026-10-07T10:52:31Z",
   "ongoing": false,
   "duration": {
    "seconds": 0
   },
   "status": "ingestStartFailed",
   "protocol": "webrtc",
   "ip": "198.51.100.14",
   "width": 1280,
   "height": 720,
   "city": "Sampletown",
   "country": "Germany",
   "os": "Windows",
   "osVersion": "10",
   "deviceType": "Desktop",
   "browser": "Chrome",
   "browserVersion": "141.0.0.0",
   "clientVersion": "6.2.0",
   "webcasterId": "1234567890",
   "videoDevice": "USB Camera",
   "logs": [
    {
     "eventName": "SETUP_ERROR",
     "timestamp": "2026-10-07T10:52:10.412Z",
     "code": 4001,
     "message": "Could not get the user media"
    },
    {
     "eventName": "SETUP_ERROR",
     "timestamp": "2026-10-07T10:52:31.087Z",
     "code": 4001,
     "message": "Could not get the user media"
    }
   ]
  },
  {
   "start": "2026-10-07T09:24:24Z",
   "end": "2026-10-07T10:50:48Z",
   "ongoing": false,
   "duration": {
    "seconds": 5184
   },
   "status": "ok",
   "protocol": "webrtc",
   "dataCenter": "fsn1",
   "server": "rtc-eu-example-01",
   "ip": "198.51.100.14",
   "connectionId": "100003",
   "width": 1280,
   "height": 720,
   "city": "Sampletown",
   "country": "Germany",
   "os": "Windows",
   "osVersion": "10",
   "browser": "Chrome",
   "browserVersion": "141.0.0.0",
   "deviceType": "Desktop",
   "clientVersion": "6.2.0",
   "webcasterId": "1234567890",
   "videoDevice": "USB Camera",
   "rtmpMetricsAvailable": true,
   "webrtcMetricsAvailable": true,
   "drops": {
    "status": false,
    "data": []
   }
  }
 ]
}
```

`older` — A publish older than 14 days, from the accounting events:

```json
{
 "truncated": false,
 "data": [
  {
   "start": "2026-09-10T09:12:06Z",
   "end": "2026-09-11T09:06:24Z",
   "ongoing": false,
   "duration": {
    "seconds": 86058
   },
   "protocol": "rtmp",
   "dataCenter": "fsn1",
   "server": "ingest-eu-example-01",
   "ip": "192.0.2.20",
   "rtmpMetricsAvailable": false,
   "drops": {
    "status": false,
    "data": []
   }
  }
 ]
}
```

`noData` — No publish in the time range:

```json
{
 "truncated": false,
 "data": []
}
```

`noDataInvalid` — Only publishes with invalid end events:

```json
{
 "truncated": false,
 "data": []
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. |  |
| 400 | 101002 (E1002) | `streams` is missing. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, or `to` is before or the same as `from`. |  |
| 400 | 101004 (E1004) | the time range is longer than 3 days, or `from` is before 00:00 UTC of the day 31 days ago. | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | the name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | `publishEnd` is set, and `publishEnd` or `publishStart` is missing or not ISO-8601. | `userInfo` key: `publishEnd` or `publishStart`. |
| 400 | 101005 (E1005) | `streams` has more than one name. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | the request has `tags`. | This route does not take tags. `userInfo` key: `tags`. |
| 404 | 103001 (E3001) | the stream in `streams` does not exist; `userInfo.stream` names it. | Correct the stream name. |
| 404 | 103001 (E3001) | the stream in `streams` belongs to another organization; `userInfo.reason` and `userInfo.stream` tell it. | Send a stream of your organization. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
