# getWorldLatency — Mean latency per country in seconds

`GET https://metrics-api.nanostream.cloud/v2/world/latency` · World map metrics · customer

## Answers

What was the mean latency in seconds of H5Live and MoQ playbacks in each country in the time range?
Asked as: latency per country, latency map, where latency is high

This route counts both. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the latency per time bucket of H5Live playbacks | `getH5liveLatency` /v2/h5live/latency/timeseries |
| the latency per time bucket of MoQ playbacks | `getMoqLatency` /v2/moq/latency/timeseries |
| the top 10 streams, cities, IP addresses or another term of one country | `getWorldLatencyZoom` /v2/world/latency/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |
| Before: get the event IDs | `getFilterEvents` /v2/filters/events |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). A token without the `metrics` audience gives 403 (E5001). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | no cap | The list holds up to about 300 countries. With `usRegions=true`, 7 US regions replace `US`. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One value is `stats_buffer_average` of one STATS event: the buffer length of the player in seconds. This value is the latency.
- The value approximates the glass-to-glass latency.
- The H5Live player sends a STATS event about every 10 seconds of playback.
- The route uses only the values from 0 to 10 seconds.
- `latency.seconds` is the mean of these values, rounded to 2 decimals. A playback with more STATS events has more weight.
- `totalUniquePlaybacks.count` is the number of distinct players. Approximate: exact up to about 3000 distinct values, above that with an error in the order of 1 %.
- For a country, `totalUniquePlaybacks.count` counts the players of the PAUSE events. A country with STATS values and without PAUSE events counts the players of its STATS events. For a US region, it counts the players of the STATS events with a value from 0 to 10 seconds.

### Entries

- One entry per country. `country` is the name, `alpha2` is the alpha-2 country code. The entry `US` holds the whole United States, also the US data without a location.
- With `usRegions=true`, seven US regions replace the entry `US`: `US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast, `US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast. `alpha2` is then the region code. The parameter `usRegions` gives the rectangles of the regions.
- With `usRegions=true`, a US event without a location is in no entry.
- A country without STATS values from 0 to 10 seconds is not in the list.
- Sorted by `totalUniquePlaybacks.count`, descending.

### Filters

- `countries` takes alpha-2 country codes. An unknown code, for example `XX` or `AQ`, gives 400 (E1004).
- `usRegions` works with and without `countries`. With `usRegions=true`, the seven US regions stand in the list when `countries` is absent or holds `US`; another `countries` value leaves them out. A US region code in `countries`, for example `US_EN`, gives 400 (E1004).
- A stream name that does not start with 5 characters and a dash gives 400 (E1004).
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 1000 when the route found data.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `usRegions` | query | no | boolean | default `false` | How the answer gives the United States; `false` (default): one entry `US` for the whole United States. Example: `true` |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per country or US region, sorted by `totalUniquePlaybacks.count`, descending.
  country: string — The country name, for example `Germany`, or the name of a US region, for example `North of US East Coast`.
  alpha2: string — The alpha-2 country code, for example `DE`, or the code of a US region:
`US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast,
`US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast.
  latency: object
    seconds: number — The mean of `stats_buffer_average` of the STATS events (the buffer length of the player), in seconds, rounded to 2 decimals.
  totalUniquePlaybacks: object
    count: integer — The number of distinct players.
```

### Examples

`withData` — Mean latency per country:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "latency": {
    "seconds": 1.24
   },
   "totalUniquePlaybacks": {
    "count": 350
   }
  },
  {
   "country": "United States",
   "alpha2": "US",
   "latency": {
    "seconds": 1.87
   },
   "totalUniquePlaybacks": {
    "count": 42
   }
  }
 ]
}
```

`withUsRegions` — Mean latency per country and US region, with `usRegions=true`:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "latency": {
    "seconds": 1.24
   },
   "totalUniquePlaybacks": {
    "count": 350
   }
  },
  {
   "country": "Middle of US East Coast",
   "alpha2": "US_EM",
   "latency": {
    "seconds": 1.87
   },
   "totalUniquePlaybacks": {
    "count": 42
   }
  }
 ]
}
```

`noData` — No STATS event in the time range:

```json
{
 "data": []
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is not a valid date, `to` is not after `from`, or the time range is longer than 31 days. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101004 (E1004) | `countries` holds an unknown alpha-2 code, for example `XX` or `AQ`. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101004 (E1004) | `countries` holds a US region code, for example `US_EN`. | The key is `countryCode`. Send `US` for the United States. |
| 400 | 101004 (E1004) | `usRegions` is not `true` or `false`. | The key is `usRegions`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | Send fewer or other tags. This error has no `userInfo`. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
