# getAbrSwitchCountRatio — ABR playbacks with and without switches over time

`GET https://metrics-api.nanostream.cloud/v2/abr/switchCountRatio/timeseries` · ABR metrics · customer

## Answers

How many playbacks with ABR switched the profile, and how many did not, per time bucket?
Asked as: playbacks with switches, abr switch ratio, switching playbacks over time

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the playbacks with and without ABR | `getAbrUseRatio` /v2/abr/abrUseRatio/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A small `interval` has a shorter limit, see `interval`. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The route returns counts, not a ratio. Divide `withSwitches.count` by `abrActive.count` for the ratio.
- One playback is one player instance (`playerId`).
- `abrActive`: the playbacks that started with an ABR rule other than `none`.
- `withSwitches`: the playbacks for which the player sends one or more switches at their end.
- `zeroSwitches`: `abrActive` minus `withSwitches`, at least 0.
- Each count is approximate: exact up to about 3000 distinct values, above that with an error in the order of 1 %.

### Buckets

- One bucket per `interval`, oldest first. `timestamp` is the start of the bucket, UTC.
- The first bucket starts at the start of the interval that contains `from`. The last bucket is the interval that contains `to`. Each bucket holds only the data from `from` to `to`.
- A bucket without data has 0 in each count.
- Player events arrive with a short delay. The current bucket fills later.

### Filters

- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). An unknown country gives 400 (E1004, key `countryCode`).

### Without data

- Without data, the status is 2000 and each bucket has 0 in each count.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | The length of one time bucket. The maximum time range is 12 hours for `minute`, 7 days for `hour` and 31 days for all other values. `week` starts on Monday. `month` and `year` are calendar months and years. All buckets use UTC. Example: `"hour"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC.
  abrActive: object
    count: integer — The number of playbacks with an active ABR rule.
  withSwitches: object
    count: integer — The number of playbacks with one or more switches.
  zeroSwitches: object
    count: integer — The number of playbacks with an active ABR rule and no switch.
```

### Examples

`buckets` — Two hour buckets:

```json
{
 "data": [
  {
   "timestamp": 1773446400,
   "timestampAsString": "2026-03-14T00:00:00.000Z",
   "abrActive": {
    "count": 2345
   },
   "withSwitches": {
    "count": 1237
   },
   "zeroSwitches": {
    "count": 1108
   }
  },
  {
   "timestamp": 1773450000,
   "timestampAsString": "2026-03-14T01:00:00.000Z",
   "abrActive": {
    "count": 2407
   },
   "withSwitches": {
    "count": 1233
   },
   "zeroSwitches": {
    "count": 1174
   }
  }
 ]
}
```

`noData` — No playback in the time range:

```json
{
 "data": [
  {
   "timestamp": 1773446400,
   "timestampAsString": "2026-03-14T00:00:00.000Z",
   "abrActive": {
    "count": 0
   },
   "withSwitches": {
    "count": 0
   },
   "zeroSwitches": {
    "count": 0
   }
  }
 ]
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is too long (`userInfo.timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list (`userInfo.inValidInterval`), or the time range is too long for the `interval`. |  |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it does not belong to your organization. | `error.userInfo.stream` names it. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
