# getH5liveErrorCodes — Error code counts of H5Live playbacks per time bucket

`GET https://metrics-api.nanostream.cloud/v2/h5live/errorcodes/timeseries` · H5Live metrics · customer

## Answers

How many ERROR events did H5Live playbacks send per player error code and time bucket?
Asked as: player errors, errors over time, playback error codes

The route counts H5Live playbacks that do not play back over MoQ. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the streams, countries or another term with the most events of one error code | `getH5liveErrorCodesZoom` /v2/h5live/errorcodes/{breakdownTerm}/zoom |
| the stop reasons per time bucket | `getH5liveStopReasons` /v2/h5live/stopReasons/timeseries |
| the playbacks that play back over MoQ | `getMoqErrorCodes` /v2/moq/errorcodes/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | 50 distinct error codes per bucket |  |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- All times are UTC. `from` is inclusive, `to` is exclusive: the route uses the data before `to`. The backend rounds `from` down and `to` up to the full minute. For a full period, send the start of the next period at 00:00:00 as `to`: the next day, the next Monday, the 1st of the next month, 1 January of the next year. Example: October 2026 is `from=2026-10-01T00:00:00Z` and `to=2026-11-01T00:00:00Z`. `to=2026-10-31T23:59` ends the range at 23:59 and leaves out the last minute of the month.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One count is one ERROR event of the H5Live player with this `errorCode`.
- The route leaves out the codes 0, 11, 18, 22 and 1007.
- `category.key` is the severity of the code: `critical`, `warning`, `expected` or `unknown`. `category.code` is the severity rank: 0 `critical`, 1 `warning`, 2 `expected`, 3 `unknown`.
- `critical`: 1008, 1010, 2001, 2002, 2003, 2004, 2005, 3001, 3002, 3003, 3004, 3005, 3100, 3101, 3200, 3201, 4001, 4002, 4003, 4005, 4006, 4101, 4110, 4201, 4400, 4401, 4403, 4900, 4901, 4903, 4904, 5004, 5103.
- `warning`: 1009, 4102, 4103, 4104, 4105, 4106, 4107, 4108, 4109, 4111, 4115, 4500, 4503, 5101.
- `expected`: 1000, 1001, 1002, 1003, 1004, 1005, 1006, 2011, 2012, 2013, 2014, 4004, 5001, 5002, 5003, 5005, 5006, 5007, 5008, 5009, 5010, 5102, 5201, 5202, 5203, 5204, 5205, 5206, 5207, 5208.
- `unknown`: every other code.
- Every bucket lists the same codes: each code with events anywhere in the time range, ascending by code. A code without events in a bucket has `count: 0`.

### Buckets

- One bucket per `interval`, oldest first. `timestamp` is the start of the bucket as Unix time in milliseconds, UTC; the other time series of the API give seconds. `timestampAsString` is the same time in ISO 8601 with milliseconds.
- Every bucket of the time range is present, also a bucket without events.
- A bucket without ERROR events has `count: 0` for each listed code. When the whole time range has no ERROR event, `values` is empty in every bucket.
- The current bucket is not complete and fills later.

### Filters

- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002).

### Without data

- The status is 2000. Every bucket is present with an empty `values` list. Extend the time range or remove a filter.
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
  values: array of object — The error codes of the time range, ascending by code.
    errorCode: integer — The player error code, for example `1005`.
    count: integer — The number of ERROR events with this code in the bucket. 0 when the code occurs only in another bucket of the time range.
    category: object — The severity of a stop reason or an error code.
      key: string ["critical","warning","expected","unknown"] — The severity: `critical`, `warning`, `expected` or `unknown`.
      code: integer [0,1,2,3] — The severity rank: `critical` 0, `warning` 1, `expected` 2, `unknown` 3.
```

### Examples

`withData` — One day bucket with two error codes:

```json
{
 "data": [
  {
   "timestamp": 1767225600000,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "values": [
    {
     "errorCode": 1001,
     "count": 1,
     "category": {
      "key": "expected",
      "code": 2
     }
    },
    {
     "errorCode": 2001,
     "count": 3,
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

`noData` — No ERROR event in the time range:

```json
{
 "data": [
  {
   "timestamp": 1767225600000,
   "timestampAsString": "2026-01-01T00:00:00.000Z",
   "values": []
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
