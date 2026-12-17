# getIngestAlertsCustom — Ingest alerts and advices with excluded or watched streams

`POST https://metrics-api.nanostream.cloud/v2/alerting/ingest/custom` · Alerting · customer

## Answers

Which live streams of your organization have an ingest alert or advice now, with some streams excluded or some streams watched for an offline state?
Asked as: alerts excluding streams, watch streams offline, must be online, custom alert list

This POST changes no data. Send a JSON body with at least one of the lists `excludedStreams` and `onlineStreams`.

## Use instead

| Need | Route |
|---|---|
| the alerts without the exclusion and watch lists | `getIngestAlerts` /v2/alerting/ingest |
| the alerts of one stream in a time range | `getIngestAlertHistory` /v2/alerting/ingest/streams/history |
| the ingest bitrate behind an alert over a time range | `getRtmpVideoBitrate` /v2/rtmp/video/bitrate/timeseries |
| the newest ingest sample behind an alert | `getMonitoringIngestRtmpLatestMetrics` /v2/monitoring/ingest/rtmp/latestMetrics |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Window | 5 minutes (`alertDetectionIntervalInMinutes`), the detection runs 4 minutes behind the call | `timestamp` is the end of the window, 4 minutes before the call. The data refreshes once per minute. |

- All times are UTC. `timestampAsString` and `firstDetection` are ISO 8601 without milliseconds.

### Metric

- Source: the alert index of nanoStream. The detection service of nanoStream writes one document per stream and minute while an alert or advice is active. The thresholds of the detection are not part of this API.
- An alert ID lives at most 24 hours. When the condition lasts longer, the detection service ends the alert and opens a new ID; `firstDetection` and `elapsedTime` then start again.
- Alert types, `type.name` of each alert, with their codes:
- `duplicatedIngest`: two or more ingests run at the same time for the same stream name. The code says whether they differ in infrastructure, location or IP (codes 24100 to 24103).
- `continuousRestarts`: the stream starts and stops continuously in the last 5 minutes, with or without poor performance (codes 22000, 22001).
- `inactiveIngest`: the stream is connected but sends no data, or mixes inactive and active connections (codes 22010, 22011).
- `streamTimeRatio`: poor or not optimal ingest quality, found with the stream time ratio metric (codes 23001, 23002; see `/v2/monitoring/ingest/timeRatio/timeseries`, `getMonitoringIngestTimeRatio`).
- `maxFrameDelay`: persistent frame delay or repeated stalls on the ingest (codes 23011 to 23013).
- `streamIsOffline`: a stream of `onlineStreams` is not ingesting in the detection window (code 21001). Only this route gives this alert.
- Advice type: `abrRecommended`: a recommendation to use ABR (adaptive bitrate) for a stream without ABR and with a high bitrate (code 29001).
- Severities: `critical`, `moderate`. No alert type uses `minor` today. An advice has no severity.
- An alert or advice is identified by `id`. One alert ID belongs to one stream and one alert type. While the ID runs, `name`, `code` and `severity` can change, for example from 23011 (`moderate`) to 23012 (`critical`). `elapsedTime` and `highestStreamElapsedTime` are whole seconds.
- A `streamIsOffline` alert has no ingest to measure. It carries only `name`, `message`, `severity`, `type` and `code`; `id`, `firstDetection`, `elapsedTime` and `highestStreamElapsedTime` are missing, and the stream has no `connectionsDetails`.
- A `streamIsOffline` alert counts in `alerts`, `streamsWithAlerts` and `streamsWithNotifications`, not in the counters per severity. So `criticalAlerts` + `moderateAlerts` + `minorAlerts` can be lower than `alerts`.

### Entries

- `statistic` holds the counts over all streams of your organization in the detection window, after the lists were applied.
- One entry in `notifications` is one stream with at least one alert or advice. `connectionsDetails` lists the ingest connections of the stream.

### Filters

- `excludedStreams`: a running stream in this list is removed from the answer and from the counts. `streamsOnline` goes down by one per removed stream.
- `onlineStreams`: a stream in this list that is not ingesting in the detection window gets one alert `streamIsOffline` (code 21001). The route checks only the format and the organization prefix of a name, not whether the stream exists. An unknown name counts as offline.
- A name in both lists gives 403 (E1008). A name of another organization gives 403 (E1008). A list entry that is not a string gives 403 (E1008). A name without a 5-character prefix and a dash gives 404 (E3004).
- A key other than the two lists, or a list that is not an array, gives 400 (E1006). Both lists missing or empty gives 422 (E1007). An empty list next to a filled one is ignored. A name twice in one list counts once.

### Without data

- When no stream has a notification, the status is 2001 (`No alerts/advices available`) and `notifications` is an empty list. The answer still contains `statistic`.
- The status is 1000 when at least one stream has an alert or advice.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `excludedStreams[]` | body | no | array of string |  | The streams to remove from the answer and from the counts. A name twice counts once. |
| `onlineStreams[]` | body | no | array of string |  | The streams that must be online. A stream of this list that is not ingesting in the detection window gets the alert `streamIsOffline` (code 21001). An unknown name counts as offline. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
timestamp: integer — The end of the detection window as Unix time in seconds, UTC; 4 minutes before the call.
timestampAsString: string (date-time) — The end of the detection window in ISO 8601, UTC, without milliseconds.
alertDetectionIntervalInMinutes: integer — The length of the detection window in minutes.
data: object — The statistic and the notifications of the detection window after the lists of the request body were applied.
  statistic: object — Counts over all streams of your organization in the detection window.
    streamsOnline: integer — The number of streams with an ingest in the detection window.
    streamsWithNotifications: integer — The number of streams with at least one alert or advice.
    streamsWithAlerts: integer
    streamsWithAdvices: integer
    alerts: integer — The number of alerts over all streams.
    criticalAlerts: integer
    moderateAlerts: integer
    minorAlerts: integer — No alert type uses the severity `minor` today, the value is 0.
    advices: integer — The number of advices over all streams.
  notifications: array of object — One entry per stream with at least one alert or advice.
    streamname: string
    connectionsDetails?: array of object — The ingest connections of the stream in the detection window.
      connectionId: string — The ID of the RTMP connection on the ingest server.
      provider: string — The network provider of the encoder, from its IP address.
      city: string — The city of the encoder, from its IP address.
      countryName: string
      countryCode: string — The alpha-2 country code of the encoder, for example `DE`.
      height: string — The video height in pixels, as a string.
      width: string — The video width in pixels, as a string.
      ip: string — The IP address of the encoder.
      server: string — The ingest server that receives the connection.
    alerts: array of object
      variant 1: object — One alert of a stream in the detection window.
        name: string — The alert name, for example `CONTINUOUS_RESTARTS`.
        message: string — The alert message, for example `The ingest stream starts and stops continuously`.
        severity: string ["critical","moderate","minor"] — The severity of an alert.
        type: object — The type of an alert or advice.
          name: string — The type name: `duplicatedIngest`, `continuousRestarts`, `inactiveIngest`, `streamTimeRatio`, `maxFrameDelay`, `streamIsOffline` (only on `/v2/alerting/ingest/custom`) or `abrRecommended` (advice).
          label: string — The display name of the type, for example `Continuous restarts`.
        code: integer — The alert code: 21001 stream offline (only on `/v2/alerting/ingest/custom`); 22000, 22001 continuous restarts; 22010, 22011 inactive ingests; 23001, 23002 stream time ratio; 23011 to 23013 max frame delay; 24100 to 24103 duplicated ingest.
        id: string — The ID of the alert.
        firstDetection: string (date-time) — The first detection of the alert, UTC, without milliseconds.
        elapsedTime: integer — The time since the first detection in whole seconds.
        highestStreamElapsedTime: integer — The longest connection time of the stream in whole seconds in the detection window.
        causes?: array of string — Possible causes of the alert.
        howToFix?: array of string — Steps to fix the alert.
        isAudioStream?: boolean — Only for max frame delay alerts.
      variant 2: object — The alert `streamIsOffline` (code 21001) that `/v2/alerting/ingest/custom` adds for a stream of `onlineStreams` that is not ingesting.
        name: string — The alert name, for example `CONTINUOUS_RESTARTS`.
        message: string — The alert message, for example `The ingest stream starts and stops continuously`.
        severity: string ["critical","moderate","minor"] — The severity of an alert.
        type: object — The type of an alert or advice.
          name: string — The type name: `duplicatedIngest`, `continuousRestarts`, `inactiveIngest`, `streamTimeRatio`, `maxFrameDelay`, `streamIsOffline` (only on `/v2/alerting/ingest/custom`) or `abrRecommended` (advice).
          label: string — The display name of the type, for example `Continuous restarts`.
        code: integer — The alert code: 21001 stream offline (only on `/v2/alerting/ingest/custom`); 22000, 22001 continuous restarts; 22010, 22011 inactive ingests; 23001, 23002 stream time ratio; 23011 to 23013 max frame delay; 24100 to 24103 duplicated ingest.
    advices: array of object
      name: string — The advice name, for example `ABR_RECOMMENDED`.
      message: string
      type: object — The type of an alert or advice.
        name: string — The type name: `duplicatedIngest`, `continuousRestarts`, `inactiveIngest`, `streamTimeRatio`, `maxFrameDelay`, `streamIsOffline` (only on `/v2/alerting/ingest/custom`) or `abrRecommended` (advice).
        label: string — The display name of the type, for example `Continuous restarts`.
      code: integer — The advice code: 29001 ABR recommended.
      id: string — The ID of the advice.
      firstDetection: string (date-time) — The first detection of the advice, UTC, without milliseconds.
      elapsedTime: integer — The time since the first detection in whole seconds.
      highestStreamElapsedTime: integer — The longest connection time of the stream in whole seconds in the detection window.
```

### Examples

`withData` — One stream with an alert and an advice, one watched stream offline:

```json
{
 "timestamp": 1767225600,
 "timestampAsString": "2026-01-01T00:00:00Z",
 "alertDetectionIntervalInMinutes": 5,
 "data": {
  "statistic": {
   "streamsOnline": 12,
   "streamsWithNotifications": 2,
   "streamsWithAlerts": 2,
   "streamsWithAdvices": 1,
   "alerts": 2,
   "criticalAlerts": 1,
   "moderateAlerts": 0,
   "minorAlerts": 0,
   "advices": 1
  },
  "notifications": [
   {
    "streamname": "FoBar-SzB0r",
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
      "server": "ingest-eu-1"
     }
    ],
    "alerts": [
     {
      "name": "CONTINUOUS_RESTARTS",
      "message": "The ingest stream starts and stops continuously",
      "severity": "critical",
      "type": {
       "name": "continuousRestarts",
       "label": "Continuous restarts"
      },
      "code": 22000,
      "id": "347324872847",
      "firstDetection": "2025-12-31T23:25:00Z",
      "elapsedTime": 2100,
      "highestStreamElapsedTime": 240
     }
    ],
    "advices": [
     {
      "name": "ABR_RECOMMENDED",
      "message": "The ingest stream has a high bitrate. Viewers with poor connection might not be able to play the stream smoothly. Consider to use adaptive bitrate streams.",
      "type": {
       "name": "abrRecommended",
       "label": "Recommendation for ABR"
      },
      "code": 29001,
      "id": "347324872846",
      "firstDetection": "2025-12-31T23:50:00Z",
      "elapsedTime": 600,
      "highestStreamElapsedTime": 240
     }
    ]
   },
   {
    "streamname": "FoBar-SeBws",
    "alerts": [
     {
      "name": "STREAM_OFFLINE",
      "message": "The ingest streaming is offline, but is expected to ingest.",
      "severity": "critical",
      "type": {
       "name": "streamIsOffline",
       "label": "Stream is offline"
      },
      "code": 21001
     }
    ],
    "advices": []
   }
  ]
 }
}
```

`noData` — No stream with an alert or advice:

```json
{
 "timestamp": 1767225600,
 "timestampAsString": "2026-01-01T00:00:00Z",
 "alertDetectionIntervalInMinutes": 5,
 "data": {
  "statistic": {
   "streamsOnline": 11,
   "streamsWithNotifications": 0,
   "streamsWithAlerts": 0,
   "streamsWithAdvices": 0,
   "alerts": 0,
   "criticalAlerts": 0,
   "moderateAlerts": 0,
   "minorAlerts": 0,
   "advices": 0
  },
  "notifications": []
 }
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101006 (E1006) | the body holds a key other than `excludedStreams` and `onlineStreams`, or a list is not an array. | Send only the two lists, each as an array of stream names. |
| 403 | 105001 (E5001) | the access token (the API token) has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token (the API token) is too low. | This route needs the access level `FULL` or higher. |
| 403 | 101008 (E1008) | a stream name belongs to another organization, is in both lists, or is not a string. | `error.userInfo` names the problem. Send only names of your organization, each in one list. |
| 404 | 103004 (E3004) | a stream name does not start with 5 characters and a dash. | `error.userInfo.streamNotFound` names it. Correct the stream name. |
| 422 | 101007 (E1007) | both lists are missing or empty. | `error.userInfo.requiredAtLeastOneOfProps` names them. Send at least one list with one stream name. |

Also 401, 429, 500, 503, 504: see "Shared errors" in the catalog header.
