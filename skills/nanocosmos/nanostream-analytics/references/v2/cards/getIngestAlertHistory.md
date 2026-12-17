# getIngestAlertHistory — Ingest alert history of one stream

`GET https://metrics-api.nanostream.cloud/v2/alerting/ingest/streams/history` · Alerting · customer

## Answers

Which ingest alerts did one stream have in the time range, one entry per alert ID, newest first?
Asked as: alert history, past alerts one stream, when did alerts fire

## Use instead

| Need | Route |
|---|---|
| the alerts of all streams in the current detection window | `getIngestAlerts` /v2/alerting/ingest |
| analyze one alert of this list with its `firstDetection`, `lastDetection` and `alerts[].code` | `getIngestAlertAnalysis` /v2/alerting/ingest/streams/details |
| the ingest bitrate behind an alert over a time range | `getRtmpVideoBitrate` /v2/rtmp/video/bitrate/timeseries |
| the newest ingest sample behind an alert | `getMonitoringIngestRtmpLatestMetrics` /v2/monitoring/ingest/rtmp/latestMetrics |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 3 days | A longer time range gives 400 (E1004). |
| Filter values | exactly one in `streams` | An unknown stream gives 404 (E3001). |
| Maximum entries | 1000 alert IDs | When more exist, `truncated` is `true`. Request the older ones with a `to` before the oldest `lastDetection`. |
| Data retention | about 60 days | An older time range has no data (status 2001); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | 4 to 5 minutes | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The route reads the alert events up to `to` plus one second: the end event of an alert carries the timestamp of its last detection minute plus one second.
- All times are UTC. `firstDetection` and `lastDetection` are ISO 8601 without milliseconds.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- Source: the alert index of nanoStream. The detection service of nanoStream writes one document per stream and minute while an alert or advice is active. The thresholds of the detection are not part of this API.
- A document is in the index 3 to 4 minutes after its detection minute. `lastDetection` of an active alert lags behind by this time.
- One ID belongs to one stream and one alert type. While it runs, its name, code and severity can change, for example from 23011 (`moderate`) to 23012 (`critical`). `alerts` lists every name of the ID with its `code`, `severity` and `message`, the name with the most detection minutes first. The entry has no overall severity: take the highest one of `alerts`.
- An alert ID lives at most 24 hours. When the condition lasts longer, the detection service ends the alert and opens a new ID; a long condition shows as consecutive entries with the same type. `elapsedTime` is at most 86400.
- `status` is `active` while the alert runs and `terminated` when it has ended. `undetermined` is reserved.
- `lastDetection` is rounded down to the full minute. `elapsedTime` is the time in whole seconds from the first to the last detection. `highestStreamElapsedTime` is the longest connection time of the stream in whole seconds while the alert ran.

### Entries

- One entry per alert ID, newest `lastDetection` first. At most 1000 entries.
- `servers`, `connectionIds` and `connectionsDetails` describe the ingest connections of the stream while the alert ran. `start` and `end` of a connection are missing when unknown.
- `causes` and `howToFix` are missing when the alert type has none. `isAudioStream` is present only for max frame delay alerts.

### Without data

- The status is 2001 (`No alerts/advices available`) and `data` is an empty list. Extend the time range to at most 3 days or move it.
- The status is 1000 when the time range holds at least one alert ID.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
truncated: boolean — `true` when the time range holds more than 1000 alert IDs.
data: array of object — One entry per alert ID, newest `lastDetection` first.
  streamname: string
  id: string — The ID of the alert.
  status: string ["active","terminated","undetermined"] — `active`: the alert still runs.
  firstDetection: string (date-time) — The first detection of the alert, UTC, without milliseconds.
  lastDetection: string (date-time) — The last detection of the alert, UTC, rounded down to the full minute.
  elapsedTime: integer — The time in whole seconds from the first to the last detection.
  highestStreamElapsedTime: integer — The longest connection time of the stream in whole seconds while the alert ran.
  type: object — The type of an alert or advice.
    name: string — The type name: `duplicatedIngest`, `continuousRestarts`, `inactiveIngest`, `streamTimeRatio`, `maxFrameDelay`, `streamIsOffline` (only on `/v2/alerting/ingest/custom`) or `abrRecommended` (advice).
    label: string — The display name of the type, for example `Continuous restarts`.
  alerts: array of object — Every name of this ID, the name with the most detection minutes first.
    name: string
    code: integer — The alert code, for example `22000`.
    severity: string ["critical","moderate","minor"] — The severity of an alert.
    message: string
  servers: array of string — The ingest servers of the stream while the alert ran.
  connectionIds: array of string — The IDs of the ingest connections of the stream while the alert ran.
  connectionsDetails: array of object
    connectionId: string — The ID of the RTMP connection on the ingest server.
    provider: string — The network provider of the encoder, from its IP address.
    city: string — The city of the encoder, from its IP address.
    countryName: string
    countryCode: string — The alpha-2 country code of the encoder, for example `DE`.
    height: string — The video height in pixels, as a string.
    width: string — The video width in pixels, as a string.
    ip: string — The IP address of the encoder.
    server: string — The ingest server that receives the connection.
    start?: string (date-time) — The start of the connection, UTC.
    end?: string (date-time) — The end of the connection, UTC.
  causes?: array of string — Possible causes of the alert.
  howToFix?: array of string — Steps to fix the alert.
  isAudioStream?: boolean — Only for max frame delay alerts.
```

### Examples

`withData` — One terminated alert:

```json
{
 "truncated": false,
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "id": "347324872847",
   "status": "terminated",
   "firstDetection": "2026-01-01T00:00:00Z",
   "lastDetection": "2026-01-01T00:12:00Z",
   "elapsedTime": 720,
   "highestStreamElapsedTime": 95,
   "type": {
    "name": "continuousRestarts",
    "label": "Continuous restarts"
   },
   "alerts": [
    {
     "name": "CONTINUOUS_RESTARTS",
     "code": 22000,
     "severity": "critical",
     "message": "The ingest stream starts and stops continuously"
    }
   ],
   "servers": [
    "ingest-eu-1"
   ],
   "connectionIds": [
    "362377722",
    "362377723"
   ],
   "connectionsDetails": [
    {
     "connectionId": "362377722",
     "provider": "Foo Bar Telecom",
     "city": "Berlin",
     "countryName": "Germany",
     "countryCode": "DE",
     "height": "720",
     "width": "1280",
     "ip": "203.0.113.10",
     "server": "ingest-eu-1",
     "start": "2025-12-31T23:58:00Z",
     "end": "2026-01-01T00:05:00Z"
    },
    {
     "connectionId": "362377723",
     "provider": "Foo Bar Telecom",
     "city": "Berlin",
     "countryName": "Germany",
     "countryCode": "DE",
     "height": "720",
     "width": "1280",
     "ip": "203.0.113.10",
     "server": "ingest-eu-1",
     "start": "2026-01-01T00:06:00Z"
    }
   ]
  }
 ]
}
```

`noData` — No alert in the time range:

```json
{
 "truncated": false,
 "data": []
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `streams`, `from` or `to` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | a stream name (key `streams`) or a time (key `from`, `to`) is invalid, or `to` is equal to or before `from` or more than 3 days after it (key `timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101005 (E1005) | more than one stream name (key `streams`), or `tags` is given (key `tags`). | Send one stream name and no `tags`. |
| 404 | 103001 (E3001) | the stream in `streams` does not exist; `userInfo.stream` names it. | Correct the stream name. |
| 404 | 103001 (E3001) | the stream in `streams` belongs to another organization; `userInfo.reason` and `userInfo.stream` tell it. | Send a stream of your organization. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
