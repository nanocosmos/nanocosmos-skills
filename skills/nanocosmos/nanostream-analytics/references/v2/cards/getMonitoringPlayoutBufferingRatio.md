# getMonitoringPlayoutBufferingRatio — Buffering ratio in percent of the second last complete minute

`GET https://metrics-api.nanostream.cloud/v2/monitoring/playout/bufferingRatio` · Monitoring · customer

## Answers

What was the average buffering ratio in percent of all playbacks of the requested streams in the second last complete minute?
Asked as: buffering right now, current buffering, live buffering check

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the buffering ratio of H5Live playbacks per time bucket over up to 31 days | `getH5liveBufferingRatio` /v2/h5live/bufferingratio/timeseries |
| the buffering ratio of MoQ playbacks per time bucket over up to 31 days | `getMoqBufferingRatio` /v2/moq/bufferingratio/timeseries |
| the startup time of the same window | `getMonitoringPlayoutStartupTime` /v2/monitoring/playout/startuptime |
| the error codes of the same window | `getMonitoringPlayoutErrorCodes` /v2/monitoring/playout/errorcodes |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Window | 1 minute, the second last complete UTC minute before the call, set at call time | That minute starts 120 seconds before the start of the current UTC minute. It ends 60 seconds before the start of the current UTC minute. The route takes no `from`, `to` or `interval`. |
| Delay | about 60 seconds | The route calculates the buffering ratio about 60 seconds after the end of a minute. Thus the most recent value is for the second last complete minute. |
| Filter values | 1 to 50 in `streams` | Without `streams` the route gives 400 (E1002), with more than 50 names 400 (E1005). `tags` gives 400 (E1005). An unknown stream gives 404 (E3001). |

### Metric

- `bufferingRatio.percent` is the ratio in percent of buffering time and play time, as an average of all active playbacks of the requested streams in that minute, rounded to 2 decimals.
- `bufferingEvents.count` is the count of buffering events in that minute.
- Playback without buffering gives a measured `0` percent and the status 1000.

### Entries

- `data` holds one object for all requested streams together. `timestamp` is the start of the minute as Unix time in seconds, UTC. `timestampAsString` is the same time in ISO 8601 with milliseconds.

### Filters

- `streams` combines its values with OR.
- `countries` takes alpha-2 country codes and filters on the country of the viewer.

### Without data

- The status is 2000 (`No data available`) when no requested stream has player metrics in the minute.
- The status is also 2000 when the minute has buffering but no measured play time. `data` then still holds the timestamp of the minute, `percent: 0` and `count: 0`.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `streams` | query | yes | array of string | min 1; max 50 items | 1 to 50 stream names. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  timestamp: integer — The unix timestamp of the minute start in seconds.
  timestampAsString: string — The minute start in UTC, format `YYYY-MM-DDTHH:mm:ss.SSSZ`.
  bufferingRatio: object
    percent: number — The ratio in percent of buffering time and play time as an average of all active playbacks in that minute, rounded to two decimal places.
  bufferingEvents: object
    count: integer — The count of buffering events in that minute.
```

### Examples

`example`:

```json
{
 "data": {
  "timestamp": 1767225600,
  "timestampAsString": "2026-01-01T00:00:00.000Z",
  "bufferingRatio": {
   "percent": 1.23
  },
  "bufferingEvents": {
   "count": 34
  }
 }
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
