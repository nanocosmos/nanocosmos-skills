# getPlaybackStartErrorsWorld — Playback start errors per country, error code and message

`GET https://metrics-api.nanostream.cloud/v2/playback/start/errors/world` · Playback start errors · customer

## Answers

Which playback start errors did each country of the world have in a time range, per error code and error message?
Asked as: start errors per country, failed starts worldwide, start errors map, playback failure percentage

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the errors of each country per stream, city or another term | `getPlaybackStartErrorsPerCountryBreakdown` /v2/playback/start/errors/countries/breakdown/{breakdownTerm} |
| the success ratio per country | `getPlaybackStartSuccessRatioWorld` /v2/playback/start/success/ratio/world |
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

- A playback start error is an error in the first 10 seconds after the initialization of the playback. The route counts all these errors.
- `errorCode` is an error code of the H5Live player. At the playback start these codes occur: `1008, 2001, 2002, 2003, 3002, 3003, 4001, 4006, 4106, 5103`.
- `count` is the playbacks that stopped with this error code. `errorMessages` holds the messages of the code, each with its `count`, highest first.
- `error.count` of an entry is the sum of `count` over its error codes.
- A playback start fails, for example, when the connection of the viewer is poor and the player cannot load enough data. Other causes: a wrong player configuration, a stream without ingest, an initial ABR profile that needs more throughput than the viewer has.
- You cannot compare these errors with `/v2/monitoring/playout/errorcodes` (`getMonitoringPlayoutErrorCodes`): this route counts only errors at the playback start and applies more filters.
- Standard: CTA-2066 Playback Failure Percentage. Difference: the route counts the failures per error code, not the percentage; a failure is a stop with an error in the first 10 seconds after the initialization, a later failure does not count.

### Entries

- One entry per country. The entry `US` holds the whole United States, also the US playbacks without a location.
- With `usRegions=true`, seven US regions replace the entry `US`; they stand in the list when `countries` is absent or holds `US`, another `countries` value leaves them out. A US playback without a location is then in no entry. The parameter `usRegions` gives the region codes and their rectangles.
- `values` holds the error codes of the country, highest `count` first.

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
  error?: object
    count: integer — The playbacks of the country that stopped with an error at the start.
  values: array of object — One entry per error code, highest `count` first.
    errorCode: integer — The error code of the H5Live player.
    count: integer — The playbacks that stopped with this error code at the start.
    errorMessages: array of object — One entry per error message of the code, highest `count` first.
      message: string — The error message of the H5Live player.
      count: integer — The playbacks that stopped with this error message.
```

### Examples

`withData` — Start errors per country:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "error": {
    "count": 34
   },
   "values": [
    {
     "errorCode": 4001,
     "count": 34,
     "errorMessages": [
      {
       "message": "Could not open connection. Timeout reached.",
       "count": 34
      }
     ]
    }
   ]
  },
  {
   "country": "United States",
   "alpha2": "US",
   "error": {
    "count": 12
   },
   "values": [
    {
     "errorCode": 4001,
     "count": 12,
     "errorMessages": [
      {
       "message": "Could not open connection. Timeout reached.",
       "count": 12
      }
     ]
    }
   ]
  }
 ]
}
```

`withUsRegions` — Start errors per country and US region, with `usRegions=true`:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "error": {
    "count": 34
   },
   "values": [
    {
     "errorCode": 4001,
     "count": 34,
     "errorMessages": [
      {
       "message": "Could not open connection. Timeout reached.",
       "count": 34
      }
     ]
    }
   ]
  },
  {
   "country": "South of US Interior",
   "alpha2": "US_IS",
   "error": {
    "count": 3
   },
   "values": [
    {
     "errorCode": 4001,
     "count": 3,
     "errorMessages": [
      {
       "message": "Could not open connection. Timeout reached.",
       "count": 3
      }
     ]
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
