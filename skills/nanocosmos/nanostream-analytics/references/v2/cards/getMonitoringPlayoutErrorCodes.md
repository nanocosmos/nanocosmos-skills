# getMonitoringPlayoutErrorCodes — Player error code counts per stream, last complete minute

`GET https://metrics-api.nanostream.cloud/v2/monitoring/playout/errorcodes` · Monitoring · customer

## Answers

Which player error codes did each requested stream have in the most recent completed minute, with count and category?
Asked as: player errors now, current error codes, live error check

This route counts both. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the error codes as a time series of H5Live playbacks | `getH5liveErrorCodes` /v2/h5live/errorcodes/timeseries |
| the error codes as a time series of MoQ playbacks | `getMoqErrorCodes` /v2/moq/errorcodes/timeseries |
| the buffering ratio of the same window | `getMonitoringPlayoutBufferingRatio` /v2/monitoring/playout/bufferingRatio |
| the startup time of the same window | `getMonitoringPlayoutStartupTime` /v2/monitoring/playout/startuptime |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Window | 1 minute, the most recent completed UTC minute before the call, set at call time | The route takes no `from`, `to` or `interval`. |
| Delay | about 45 seconds | A call early in the minute can miss the last sample of the window. |
| Filter values | 1 to 50 in `streams` | Without `streams` the route gives 400 (E1002), with more than 50 names 400 (E1005). `tags` gives 400 (E1005). An unknown stream gives 404 (E3001). |

### Metric

- `errors` lists the player error codes of the stream in the minute. `errorCode` is the code, `count` the number of ERROR events with this code.
- `category` is the severity of the code. The categories are the same as on `/v2/h5live/errorcodes/timeseries` (`getH5liveErrorCodes`).

### Entries

- One entry per requested stream with data, with `streamname`, `timestamp`, `timestampAsString` and `errors`. `timestamp` is the start of the minute as Unix time in seconds, UTC.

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
  errors: array of object — error code breakdown
    errorCode: integer
    category: string ["critical","warning","expected","unknown"] — How critical the error code is.
    count: integer
```

### Examples

`example`:

```json
{
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "timestamp": 1671840000,
   "timestampAsString": "2026-12-01T00:00:00Z",
   "errors": [
    {
     "errorCode": 2001,
     "category": "critical",
     "count": 1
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
| 400 | 101002 (E1002) | a required parameter is missing. |  |
| 400 | 101004 (E1004) | a parameter has an invalid value, for example a date that the route cannot read or a time range that is too long. |  |
| 400 | 101005 (E1005) | a parameter is not allowed on this route, or a list has too many entries. |  |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it does not belong to your organization. | `error.userInfo.stream` names it. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
