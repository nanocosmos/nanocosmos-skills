# getPlaybackStartSuccessRatioPerCountry — Playback start success ratio in percent per country and interval

`GET https://metrics-api.nanostream.cloud/v2/playback/start/success/ratio/countries/timeseries` · Playback start success · customer

## Answers

What was the playback start success ratio in percent of each requested country per time bucket?
Asked as: country start success trend, country start rate, playback failure percentage

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| one value per country of the world | `getPlaybackStartSuccessRatioWorld` /v2/playback/start/success/ratio/world |
| the ratio of each country per stream, city or another term | `getPlaybackStartSuccessRatioPerCountryBreakdown` /v2/playback/start/success/ratio/countries/breakdown/{breakdownTerm} |
| one time series over all countries | `getPlaybackStartSuccessRatio` /v2/playback/start/success/ratio/timeseries |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Data retention | about 90 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | 4 to 5 minutes | The answer has no data for the last 4 to 5 minutes, including the current minute. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- `error.count`: the playbacks that stop with an error in the first 10 seconds after the initialization of the playback. A stop after a pause and a new start does not count.
- `playbackStart.count`: all playbacks of the entry, with or without an error.
- `startSuccessRatio.percent`: `100 * (playbackStart.count - error.count) / playbackStart.count`, rounded to 2 decimals.
- `playbackStartProportion.percent`: the share of `playbackStart.count` in the playback starts of all entries of the answer, in percent. It changes with the time range and the filter.
- A playback start fails, for example, when the connection of the viewer is poor and the player cannot load enough data. Other causes: a wrong player configuration, a stream without ingest, an initial ABR profile that needs more throughput than the viewer has.
- You cannot compare these errors with `/v2/monitoring/playout/errorcodes` (`getMonitoringPlayoutErrorCodes`): this route counts only errors at the playback start and applies more filters.
- Standard: CTA-2066 Playback Failure Percentage. Difference: the route gives the complement, the success ratio; a failure is a stop with an error in the first 10 seconds after the initialization, a later failure does not count.

### Buckets

- One bucket per `interval`, oldest first.

### Filters

- `countries` takes 1 to 5 alpha-2 country codes; the route gives one entry per code. Without `countries`, the route gives 400 (E1002). More than 5 codes give 400 (E1005).
- `countries` is the only filter of this route.
- An unknown country or a US region code gives 400 (E1004, key `countryCode`).

### Without data

- The status is 2000 only when no requested country has data. A requested country without data is in `countriesWithoutData`, as an alpha-2 code.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The maximum time range depends on the value: `minute` 12 hours, `hour` 7 days; for the other values, `Limits:` of the route gives the maximum. The backend rounds `from` down and `to` up to the full minute. A `week` starts on Monday. All buckets are in UTC. |
| `countries` | query | yes | array of string | min 1; max 5 items; Get the values from `/v2/filters/countries` (`getFilterCountries`). | 1 to 5 country codes; the route gives one entry per country. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
countriesWithoutData?: array of string — The requested countries that have no data in the range.
data: array of object — One entry per requested country.
  country: string — The country name.
  alpha2: string — The alpha-2 country code, for example `DE`.
  values: array of object — One bucket per `interval`, oldest first.
    timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
    timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC.
    error: object
      count: integer — The playbacks that stop with an error in the first 10 seconds after the initialization of the playback.
    playbackStart: object
      count: integer — All playbacks of the entry, with or without an error.
    playbackStartProportion: object
      percent: number — The share of `playbackStart.count` in the playback starts of all entries of the answer, in percent, rounded to 2 decimals.
    startSuccessRatio: object
      percent: number — `100 * (playbackStart.count - error.count) / playbackStart.count`, rounded to 2 decimals.
```

### Examples

`example`:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "values": [
    {
     "timestamp": 1707091200,
     "timestampAsString": "2026-02-05T00:00:00.000Z",
     "error": {
      "count": 34
     },
     "playbackStart": {
      "count": 1275
     },
     "playbackStartProportion": {
      "percent": 1.383
     },
     "startSuccessRatio": {
      "percent": 97.3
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
| 400 | 101002 (E1002) | a required parameter is missing. |  |
| 400 | 101004 (E1004) | a parameter has an invalid value, for example a date that the route cannot read or a time range that is too long. |  |
| 400 | 101005 (E1005) | a parameter is not allowed on this route, or a list has too many entries. |  |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
