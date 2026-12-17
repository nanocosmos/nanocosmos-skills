# getMonitoringPlayoutStartupTime — Startup time per stream in seconds, last complete minute

`GET https://metrics-api.nanostream.cloud/v2/monitoring/playout/startuptime` · Monitoring · customer

## Answers

What was the average and median startup time in seconds of each requested stream in the most recent completed minute?
Asked as: startup time now, current startup time, live startup check

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the startup time of H5Live playbacks per time bucket over up to 31 days | `getH5liveStartupTime` /v2/h5live/startuptime/timeseries |
| the startup time of MoQ playbacks per time bucket over up to 31 days | `getMoqStartupTime` /v2/moq/startuptime/timeseries |
| the buffering ratio of the same window | `getMonitoringPlayoutBufferingRatio` /v2/monitoring/playout/bufferingRatio |
| the error codes of the same window | `getMonitoringPlayoutErrorCodes` /v2/monitoring/playout/errorcodes |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Window | 1 minute, the most recent completed UTC minute before the call, set at call time | The route takes no `from`, `to` or `interval`. |
| Delay | about 45 seconds | A call early in the minute can miss the last sample of the window. |
| Filter values | 1 to 50 in `streams` | Without `streams` the route gives 400 (E1002), with more than 50 names 400 (E1005). `tags` gives 400 (E1005). An unknown stream gives 404 (E3001). |

### Metric

- The startup time is the time from the initialization of the player until the playback starts.
- `average.seconds` and `median.seconds` are the average and the median startup time of all playbacks of the stream in that minute. `events.count` is the count of playback start events.

### Entries

- One entry per requested stream with data, with `streamname`, `timestamp`, `timestampAsString`, `events`, `average` and `median`. `timestamp` is the start of the minute as Unix time in seconds, UTC.

### Filters

- `streams` combines its values with OR.
- `countries` takes alpha-2 country codes and filters on the country of the viewer. `events` takes the event IDs of the H5Live player.

### Without data

- A requested stream without data is in `streamsWithoutData`. The status is 2000 only when no requested stream has data.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `streams` | query | yes | array of string | min 1; max 50 items | 1 to 50 stream names. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
streamsWithoutData?: array of string — The requested streams that have no data in the range.
data: array of object — result set
  streamname: string
  timestamp: integer
  timestampAsString: string
  events: object
    count: integer — Count of playback start events.
  average: object
    seconds: number — The average startup time in seconds of all playbacks of the stream in that minute.
  median: object
    seconds: number — The median startup time in seconds of all playbacks of the stream in that minute.
```

### Examples

`example`:

```json
{
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "timestamp": 1671840000,
   "timestampAsString": "2026-01-01T00:00:00Z",
   "events": {
    "count": 22
   },
   "average": {
    "seconds": 2.8
   },
   "median": {
    "seconds": 2.6
   }
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | a required parameter is missing. |  |
| 400 | 101004 (E1004) | a parameter has an invalid value, for example a date that the route cannot read or a time range that is too long. |  |
| 400 | 101005 (E1005) | a parameter is not allowed on this route, or a list has too many entries. |  |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it does not belong to your organization. | `error.userInfo.stream` names it. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
