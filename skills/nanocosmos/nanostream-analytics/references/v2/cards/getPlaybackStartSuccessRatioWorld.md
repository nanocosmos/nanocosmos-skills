# getPlaybackStartSuccessRatioWorld — Playback start success ratio in percent of all countries

`GET https://metrics-api.nanostream.cloud/v2/playback/start/success/ratio/world` · Playback start success · customer

## Answers

What was the playback start success ratio in percent of each country of the world in a time range?
Asked as: start success per country, start rate worldwide, start success map, playback failure percentage

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| a time series per selected country | `getPlaybackStartSuccessRatioPerCountry` /v2/playback/start/success/ratio/countries/timeseries |
| the error codes per country | `getPlaybackStartErrorsWorld` /v2/playback/start/errors/world |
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

### Entries

- One entry per country. The entry `US` holds the whole United States, also the US playbacks without a location.
- With `usRegions=true`, seven US regions replace the entry `US`; they stand in the list when `countries` is absent or holds `US`, another `countries` value leaves them out. A US playback without a location is then in no entry. The parameter `usRegions` gives the region codes and their rectangles.

### Filters

- `countries` limits the entries to these countries; the values combine with OR. `countries` is the only filter of this route.
- `countries` takes country codes only. A US region code, for example `US_EN`, gives 400 (E1004, key `countryCode`).

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `usRegions` | query | no | boolean | default `false` | How the answer gives the United States; `false` (default): one entry `US` for the whole United States. Example: `true` |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per country.
  country: string — The country name.
  alpha2: string — The alpha-2 country code, for example `DE`.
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

`withData` — Start success ratio per country:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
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
  },
  {
   "country": "United States",
   "alpha2": "US",
   "error": {
    "count": 51
   },
   "playbackStart": {
    "count": 12582
   },
   "playbackStartProportion": {
    "percent": 13.646
   },
   "startSuccessRatio": {
    "percent": 99.59
   }
  }
 ]
}
```

`withUsRegions` — Start success ratio per country and US region, with `usRegions=true`:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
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
  },
  {
   "country": "South of US Interior",
   "alpha2": "US_IS",
   "error": {
    "count": 9
   },
   "playbackStart": {
    "count": 2410
   },
   "playbackStartProportion": {
    "percent": 2.617
   },
   "startSuccessRatio": {
    "percent": 99.63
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

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
