# getH5liveStopReasons — Count of stop reasons of H5Live playbacks per time bucket

`GET https://metrics-api.nanostream.cloud/v2/h5live/stopReasons/timeseries` · H5Live metrics · customer

## Answers

How many times did H5Live playbacks stop for each stop reason per time bucket?
Asked as: stop reasons, why playback stopped, playback ends

The route counts H5Live playbacks that do not play back over MoQ. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the streams, countries or another term with the most stops for one reason | `getH5liveStopReasonsZoom` /v2/h5live/stopReasons/{breakdownTerm}/zoom |
| the player error codes per time bucket | `getH5liveErrorCodes` /v2/h5live/errorcodes/timeseries |
| the playbacks that play back over MoQ | `getMoqStopReasons` /v2/moq/stopReasons/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | 50 distinct stop reasons per bucket |  |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- All times are UTC. `from` is inclusive, `to` is exclusive: the route uses the data before `to`. The backend rounds `from` down and `to` up to the full minute. For a full period, send the start of the next period at 00:00:00 as `to`: the next day, the next Monday, the 1st of the next month, 1 January of the next year. Example: October 2026 is `from=2026-10-01T00:00:00Z` and `to=2026-11-01T00:00:00Z`. `to=2026-10-31T23:59` ends the range at 23:59 and leaves out the last minute of the month.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One count is one PAUSE event of the H5Live player with this `pause_reason`. A playback counts once per pause.
- `key` is the stop reason. `category.key` is its severity: `critical`, `warning`, `expected` or `unknown`. `category.code` is the severity rank: 0 `critical`, 1 `warning`, 2 `expected`, 3 `unknown`.
- Every bucket lists the 15 known stop reasons in the fixed order below, also with `count: 0`. A stop reason that is not in the list follows after them with the category `unknown`.
- Stop reasons, in the order of the list:
- `connectionclose` (`critical`): the connection to the server closed.
- `servernotfound` (`critical`): the player did not find the server.
- `playbackerror` (`critical`): the playback stopped with an error.
- `notenoughdata` (`critical`): the player did not receive enough data.
- `buffer` (`warning`): the player stopped because of buffering.
- `streamnotfound` (`warning`): the player did not find the stream.
- `interactionrequired` (`warning`): the browser needs a user interaction before it plays.
- `reconnectionimminent` (`warning`): the player stops before a reconnect.
- `normal` (`expected`): a normal stop.
- `playbacksuspended` (`expected`): the browser suspended the playback.
- `destroy` (`expected`): the page destroyed the player.
- `playbackrestart` (`expected`): the player restarts the playback.
- `visibilityhidden` (`expected`): the page is hidden.
- `sourcestreamstopped` (`expected`): the source stream stopped.
- `medianotavailable` (`critical`): no media is available.

### Buckets

- One bucket per `interval`, oldest first. `timestamp` is the start of the bucket as Unix time in milliseconds, UTC; the other time series of the API give seconds. `timestampAsString` is the same time in ISO 8601 with milliseconds.
- Every bucket of the time range is present, also a bucket without events.
- A bucket without PAUSE events and a reason without events both give `count: 0`. There is no other marker for no data.
- The current bucket is not complete and fills later.

### Filters

- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002).

### Without data

- The status is 2000. Every bucket is present with the 15 known reasons at `count: 0`. Extend the time range or remove a filter.
- The status is 1000 when at least one count in the time range is above 0.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The maximum time range depends on the value: `minute` 12 hours, `hour` 7 days; for the other values, `Limits:` of the route gives the maximum. The backend rounds `from` down and `to` up to the full minute. A `week` starts on Monday. All buckets are in UTC. |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer (int64) — The start of the bucket as Unix time in milliseconds, UTC, for example `1767225600000`.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:00.000Z`.
  values: array of object — The 15 known stop reasons in a fixed order, then the unknown reasons of the bucket.
    key: string — The stop reason, for example `buffer`.
    count: integer — The number of PAUSE events with this stop reason in the bucket. 0 when the bucket has none.
    category: object — The severity of a stop reason or an error code.
      key: string ["critical","warning","expected","unknown"] — The severity: `critical`, `warning`, `expected` or `unknown`.
      code: integer [0,1,2,3] — The severity rank: `critical` 0, `warning` 1, `expected` 2, `unknown` 3.
```

### Examples

`withData` — One day bucket with stops:

```json
{
 "data": [
  {
   "timestamp": 1767225600000,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "values": [
    {
     "key": "connectionclose",
     "count": 5,
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "servernotfound",
     "count": 0,
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "playbackerror",
     "count": 0,
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "notenoughdata",
     "count": 0,
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "buffer",
     "count": 2,
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "streamnotfound",
     "count": 0,
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "interactionrequired",
     "count": 0,
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "reconnectionimminent",
     "count": 0,
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "normal",
     "count": 12,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "playbacksuspended",
     "count": 0,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "destroy",
     "count": 3,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "playbackrestart",
     "count": 0,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "visibilityhidden",
     "count": 1,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "sourcestreamstopped",
     "count": 0,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "medianotavailable",
     "count": 0,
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

`noData` — No PAUSE event in the time range:

```json
{
 "data": [
  {
   "timestamp": 1767225600000,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "values": [
    {
     "key": "connectionclose",
     "count": 0,
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "servernotfound",
     "count": 0,
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "playbackerror",
     "count": 0,
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "notenoughdata",
     "count": 0,
     "category": {
      "key": "critical",
      "code": 0
     }
    },
    {
     "key": "buffer",
     "count": 0,
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "streamnotfound",
     "count": 0,
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "interactionrequired",
     "count": 0,
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "reconnectionimminent",
     "count": 0,
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "key": "normal",
     "count": 0,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "playbacksuspended",
     "count": 0,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "destroy",
     "count": 0,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "playbackrestart",
     "count": 0,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "visibilityhidden",
     "count": 0,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "sourcestreamstopped",
     "count": 0,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "key": "medianotavailable",
     "count": 0,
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
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is not ISO 8601, `to` is not after `from`, or the time range is longer than 31 days. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `interval` is not one of the six values, or the time range is longer than the limit of the `interval`. | The key is `inValidInterval` for a wrong `interval`. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
