# getWebcasterStopReasons — Number of Webcaster stops per reason over time

`GET https://metrics-api.nanostream.cloud/v2/webrtc/stopReasons/timeseries` · Webcaster metrics · customer

## Answers

How often did Webcaster publishes stop for each stop reason per time bucket?
Asked as: webcaster stop reasons, why broadcast stopped, webrtc disconnects

Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the breakdown of one stop reason by stream, country or other term | `getWebcasterStopReasonsZoom` /v2/webrtc/stopReasons/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A small `interval` has a shorter limit, see `interval`. |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The route counts the stop events of the Webcaster. Each bucket lists all five stop reasons in this order, also with `count` 0:
- `BROADCAST_STOPPED`: the publish stopped normally (version 6). Category `expected`, code 2.
- `STOP_BROADCAST_SUCCESS`: the publish stopped normally (version 5). Category `expected`, code 2.
- `RECONNECT`: the Webcaster reconnected. This can be an intended or an unintended stop. Category `warning`, code 1.
- `BROADCAST_ERROR`: the publish stopped with an error. Category `critical`, code 0.
- `START_BROADCAST_ERROR`: the publish did not start. Category `critical`, code 0.
- The data comes from the events of the nanoStream Webcaster client, versions 5 and 6.

### Buckets

- One bucket per `interval`, oldest first.
- The first bucket starts at the start of the interval that holds `from`. The answer has a bucket for each interval.
- Webcaster events arrive within about one minute. The current bucket fills later.

### Filters

- `countries` is the country of the Webcaster as alpha-2 code. Upper and lower case are the same: `de` is `DE`.
- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without data in the time range, the status is 2000 and all counts are 0.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The route maximum is 31 days; a small interval has a shorter maximum; `minute`: 12 hours; `hour`: 7 days; `day`, `week`, `month`, `year`: 31 days. A week starts on Monday. All buckets are in UTC. Example: `"hour"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | No route lists the values. | Keeps only the events with one of these event IDs (OR). |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO-8601, UTC.
  values: array of object — Always five entries, one per stop reason, in the order of the route description.
    key: string ["BROADCAST_STOPPED","STOP_BROADCAST_SUCCESS","RECONNECT","BROADCAST_ERROR","START_BROADCAST_ERROR"] — The stop reason.
    occurrences: object
      count: integer — The number of events with this stop reason in the bucket. 0 when there is none.
    category: object — The severity category.
      key: string ["critical","warning","expected","unknown"] — - `critical`: the publish fails or stops.
- `warning`: a problem that the Webcaster can recover from.
- `expected`: a normal event, for example a stop by the user.
- `unknown`: the value is not classified.
      code: integer [0,1,2,3] — The severity rank of `key`: 0 critical, 1 warning, 2 expected, 3 unknown. 0 is the most severe.
```

### Examples

`buckets` — One hourly bucket:

```json
{
 "data": [
  {
   "timestamp": 1791158400,
   "timestampAsString": "2026-10-05T00:00:00.000Z",
   "values": [
    {
     "key": "BROADCAST_STOPPED",
     "occurrences": {
      "count": 743
     },
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "STOP_BROADCAST_SUCCESS",
     "occurrences": {
      "count": 0
     },
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "RECONNECT",
     "occurrences": {
      "count": 0
     },
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "BROADCAST_ERROR",
     "occurrences": {
      "count": 0
     },
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "START_BROADCAST_ERROR",
     "occurrences": {
      "count": 18
     },
     "category": {
      "key": "critical",
      "code": 0
     }
    }
   ]
  }
 ]
}
```

`noData` — No stop in the time range:

```json
{
 "data": [
  {
   "timestamp": 1791158400,
   "timestampAsString": "2026-10-05T00:00:00.000Z",
   "values": [
    {
     "key": "BROADCAST_STOPPED",
     "occurrences": {
      "count": 0
     },
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "STOP_BROADCAST_SUCCESS",
     "occurrences": {
      "count": 0
     },
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "RECONNECT",
     "occurrences": {
      "count": 0
     },
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "BROADCAST_ERROR",
     "occurrences": {
      "count": 0
     },
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "START_BROADCAST_ERROR",
     "occurrences": {
      "count": 0
     },
     "category": {
      "key": "critical",
      "code": 0
     }
    }
   ]
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than 31 days or than the limit of `interval`. |  |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list. |  |
| 400 | 101004 (E1004) | a name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
