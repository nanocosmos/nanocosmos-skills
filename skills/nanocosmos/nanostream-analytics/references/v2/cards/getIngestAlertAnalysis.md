# getIngestAlertAnalysis — Analysis of one ingest alert of a stream

`GET https://metrics-api.nanostream.cloud/v2/alerting/ingest/streams/details` · Alerting · customer

## Answers

What do the ingest samples behind one alert of one stream show: the restarts or the inactive connections?
Asked as: alert details, samples behind alert, restarts inactive connections, analyze alert

Send the stream, the `firstDetection` and `lastDetection` of the alert as `from` and `to`, and its `alerts[].code` as `codes`.

## Use instead

| Need | Route |
|---|---|
| Before: get the alert first | `getIngestAlertHistory` /v2/alerting/ingest/streams/history |
| the ingest bitrate behind an alert over a time range | `getRtmpVideoBitrate` /v2/rtmp/video/bitrate/timeseries |
| the newest ingest sample behind an alert | `getMonitoringIngestRtmpLatestMetrics` /v2/monitoring/ingest/rtmp/latestMetrics |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 3 days | A longer time range gives 400 (E1004). |
| Filter values | exactly one in `streams` | An unknown stream gives 404 (E3001). |
| Data retention | about 60 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | 4 to 5 minutes | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `from` minus 5 minutes must be within the last 14 days.
- All times are UTC. `startAsString`, `endAsString` and `terminatedAtAsString` are ISO 8601 without milliseconds.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- Source: the alert index of nanoStream. The detection service of nanoStream writes one document per stream and minute while an alert or advice is active. The thresholds of the detection are not part of this API.
- An alert ID lives at most 24 hours. When the condition lasts longer, the detection service ends the alert and opens a new ID; a long condition shows as consecutive entries with the same type. `elapsedTime` is at most 86400.
- A document is in the index 3 to 4 minutes after its detection minute.
- The highest code in `codes` selects the analysis.
- `22000` and `22001` (continuous restarts): `analysis.total.count` is the number of restarts, the stream stops in the window. `analysis.intervals` gives the minimum, maximum and average time in whole seconds between two stream stops. The analysis reads the ingest samples from 5 minutes before `from` to `to`.
- `22010` and `22011` (inactive ingests): `analysis.connections` gives the active and inactive blocks of each connection, with `start` and `end` as Unix time in seconds, UTC. `activeConnections` and `inactiveConnections` list the IDs of the connections that sent data or no data. The analysis reads the ingest samples from 5 minutes before `from` to 5 minutes after `to`.
- Every other code has no analysis: `21001`, `23001`, `23002`, `23011` to `23013`, `24100` to `24103` and unknown codes.
- `analyzedSamples.count` is the number of ingest samples that the analysis read.

### Entries

- `data` is one object with `analyzedSamples` and `analysis`. `analysis` has the shape of the selected analysis; no field names the variant.
- `data` is empty for a code without an analysis and for an alert older than 14 days.

### Without data

- Three answers have the status 2000. `statusInfo` gives the reason.
- A code without an analysis, for example `21001`: `data` is empty, `statusInfo` is `No details available for this alert type.`
- An alert older than 14 days: `data` is empty, `statusInfo` is `Details are only available for 14 days.`
- Too few events for an analysis: `data` holds `analyzedSamples` and `analysis` with zero values or empty lists, `statusInfo` is `Too few restarts (1) to measure an interval.` or `No ingest connection in the time range.`
- The status is 1000 when the analysis has a result.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | The `firstDetection` of the alert from `/v2/alerting/ingest/streams/history` (`getIngestAlertHistory`), as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-09-07T11:40:00Z"` |
| `to` | query | yes | string |  | The `lastDetection` of the alert from `/v2/alerting/ingest/streams/history` (`getIngestAlertHistory`), as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-09-07T11:52:00Z"` |
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |
| `codes` | query | yes | array of integer | min 1 | The codes of the alert from `alerts[].code` of the history, comma separated. Example: `[22000,22001]` |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: object — The analysis, all keys are optional.
  analyzedSamples?: object — The number of ingest samples that the analysis read.
    count: integer — 0 without a sample in the window.
  analysis?: one of 2 variants — The shape of the selected analysis.
    variant 1: object — Continuous restarts.
      total: object — The number of restarts, the stream stops in the window.
        count: integer
      intervals: object — The time between two stream stops.
        min: object
          seconds: integer
        max: object
          seconds: integer
        average: object
          seconds: integer — Rounded to whole seconds.
    variant 2: object — Inactive ingests.
      connections: array of object — One entry per ingest connection in the window.
        connectionId: string
        blocks: array of object — Today one block per connection.
          isActive: boolean
          start: integer — The start of the block as Unix time in seconds, UTC.
          startAsString: string (date-time) — The start of the block in ISO 8601, UTC, without milliseconds.
          end: integer — The end of the block as Unix time in seconds, UTC.
          endAsString: string (date-time)
        terminated: boolean — `true` when the connection ended in the window.
        terminatedAt: integer, nullable — The end of the connection as Unix time in seconds, UTC.
        terminatedAtAsString: string (date-time), nullable
      activeConnections: array of string — The IDs of the connections that sent data.
      inactiveConnections: array of string — The IDs of the connections that sent no data.
```

### Examples

`restarts` — Continuous restarts:

```json
{
 "data": {
  "analyzedSamples": {
   "count": 4
  },
  "analysis": {
   "total": {
    "count": 3
   },
   "intervals": {
    "min": {
     "seconds": 60
    },
    "max": {
     "seconds": 120
    },
    "average": {
     "seconds": 90
    }
   }
  }
 }
}
```

`inactiveIngests` — Inactive ingests:

```json
{
 "data": {
  "analyzedSamples": {
   "count": 2
  },
  "analysis": {
   "connections": [
    {
     "connectionId": "362377722",
     "blocks": [
      {
       "isActive": false,
       "start": 1767225600,
       "startAsString": "2026-01-01T00:00:00Z",
       "end": 1767226320,
       "endAsString": "2026-01-01T00:12:00Z"
      }
     ],
     "terminated": true,
     "terminatedAt": 1767226320,
     "terminatedAtAsString": "2026-01-01T00:12:00Z"
    }
   ],
   "activeConnections": [],
   "inactiveConnections": [
    "362377722"
   ]
  }
 }
}
```

`tooFewEvents` — Too few restarts for an analysis:

```json
{
 "data": {
  "analyzedSamples": {
   "count": 2
  },
  "analysis": {
   "total": {
    "count": 1
   },
   "intervals": {
    "min": {
     "seconds": 0
    },
    "max": {
     "seconds": 0
    },
    "average": {
     "seconds": 0
    }
   }
  }
 }
}
```

`noConnection` — No ingest connection for the inactive ingests analysis:

```json
{
 "data": {
  "analyzedSamples": {
   "count": 0
  },
  "analysis": {
   "connections": [],
   "activeConnections": [],
   "inactiveConnections": []
  }
 }
}
```

`noAnalysis` — Code without an analysis:

```json
{
 "data": {}
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `streams`, `codes`, `from` or `to` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `codes` is not a comma separated list of numbers, a stream name or a time is invalid, or `to` is equal to or before `from` or more than 3 days after it (key `timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101005 (E1005) | more than one stream name (key `streams`), or `tags` is given (key `tags`). | Send one stream name and no `tags`. |
| 404 | 103001 (E3001) | the stream in `streams` does not exist; `userInfo.stream` names it. | Correct the stream name. |
| 404 | 103001 (E3001) | the stream in `streams` belongs to another organization; `userInfo.reason` and `userInfo.stream` tell it. | Send a stream of your organization. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
