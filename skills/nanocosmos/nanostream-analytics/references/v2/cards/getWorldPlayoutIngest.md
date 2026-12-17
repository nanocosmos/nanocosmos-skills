# getWorldPlayoutIngest — Number of playbacks and publishes per country

`GET https://metrics-api.nanostream.cloud/v2/world/playoutIngest` · World map metrics · customer

## Answers

How many playbacks and publishes did each country have in the time range?
Asked as: playbacks per country, publishes per country, audience map, viewers by country

## Use instead

| Need | Route |
|---|---|
| the playout and ingest bytes per country | `getWorldUsage` /v2/world/usage |
| the top 10 streams, cities, IP addresses or referrers of one country | `getWorldPlayoutIngestZoom` /v2/world/playoutIngest/{breakdownTerm}/zoom |
| the number of playback starts per time bucket | `getPlaybackStartSuccessRatio` /v2/playback/start/success/ratio/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). A token without the `metrics` audience gives 403 (E5001). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | no cap | The list holds up to about 300 countries. With `usRegions=true`, 7 US regions replace `US`. |
| Data retention | about 65 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute after the end of the connection | A running connection is not in the answer. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The values come from the accounting data of the nanoStream servers. One accounting document is one connection, with the time of its end.
- A connection counts only after it ends. It then counts in full in the time range that holds its end. For example, a 24-hour ingest is in the answer only after it ends, 24 hours after its start. Its accounting document arrives within about one minute of the end.
- Thus the answer leaves out running connections. Do not use these values to check that a stream runs.
- `playout.count` is the number of playbacks: the distinct H5Live players plus the distinct MoQ sessions plus the RTMP playout connections. A player that connects several times in the time range counts once. HLS playbacks and H5Live playbacks with a pull token do not count.
- The number of playbacks is smaller than the number of connections, and the relation differs from country to country.
- Only connections above 1 second count.
- Only connections with a country count.
- `ingest.count` is the number of publishes: the RTMP and WebRTC ingest connections.
- `total.count` is the sum of `playout.count` and `ingest.count`.
- The distinct counts are approximate: exact up to about 3000 distinct values, above that with an error in the order of 1 %.

### Entries

- One entry per country. `country` is the name, `alpha2` is the alpha-2 country code. The entry `US` holds the whole United States, also the US data without a location.
- With `usRegions=true`, seven US regions replace the entry `US`: `US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast, `US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast. `alpha2` is then the region code. The parameter `usRegions` gives the rectangles of the regions.
- With `usRegions=true`, US traffic without a location counts in the region of the data center that served it. When that data center is outside the US, the traffic is in no US region.
- Sorted by `total.count`, descending.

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
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per country or US region, sorted by `total.count`, descending.
  country: string — The country name, for example `Germany`, or the name of a US region, for example `North of US East Coast`.
  alpha2: string — The alpha-2 country code, for example `DE`, or the code of a US region:
`US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast,
`US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast.
  ingest: object
    count: integer — The number of publishes: RTMP and WebRTC ingest connections above 1 second.
  playout: object
    count: integer — The number of playbacks: distinct H5Live players, distinct MoQ sessions and RTMP playout connections, each above 1 second.
  total: object
    count: integer — The sum of `playout.count` and `ingest.count`.
```

### Examples

`withData` — Playbacks and publishes per country:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "ingest": {
    "count": 3
   },
   "playout": {
    "count": 120
   },
   "total": {
    "count": 123
   }
  },
  {
   "country": "United States",
   "alpha2": "US",
   "ingest": {
    "count": 1
   },
   "playout": {
    "count": 45
   },
   "total": {
    "count": 46
   }
  }
 ]
}
```

`withUsRegions` — Playbacks and publishes per country and US region, with `usRegions=true`:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "ingest": {
    "count": 3
   },
   "playout": {
    "count": 120
   },
   "total": {
    "count": 123
   }
  },
  {
   "country": "North of US East Coast",
   "alpha2": "US_EN",
   "ingest": {
    "count": 1
   },
   "playout": {
    "count": 45
   },
   "total": {
    "count": 46
   }
  }
 ]
}
```

`noData` — No connection in the time range:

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
