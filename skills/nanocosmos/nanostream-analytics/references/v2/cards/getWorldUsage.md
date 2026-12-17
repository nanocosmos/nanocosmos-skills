# getWorldUsage — Playout and ingest bytes per country

`GET https://metrics-api.nanostream.cloud/v2/world/usage` · World map metrics · customer

## Answers

How many playout and ingest bytes did each country transfer in the time range?
Asked as: traffic per country, bytes map, usage per country, bandwidth by country

## Use instead

| Need | Route |
|---|---|
| one entry per country without US regions and a time range up to 92 days with `groupBy=country` | `getCombinedBytesBreakdown` /v2/usage/{groupBy}/combined/bytes |
| the top 10 streams, cities, IP addresses or referrers of one country | `getWorldUsageZoom` /v2/world/usage/{breakdownTerm}/zoom |
| the number of playbacks and publishes per country | `getWorldPlayoutIngest` /v2/world/playoutIngest |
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
- Every connection counts. There is no minimum duration.
- Only connections with a country count.
- The bytes of a connection are the bytes sent plus the bytes received on it.
- `playout.bytes` is the sum of the playout connections: RTMP, H5Live, H5Live with a pull token, HLS and MoQ.
- `ingest.bytes` is the sum of the ingest connections: RTMP and WebRTC.
- `total.bytes` is the sum of `playout.bytes` and `ingest.bytes`.
- The values are approximate: each protocol gives its top 300 countries, and the route adds them. A country outside the top 300 of one protocol lacks the bytes of that protocol.

### Entries

- One entry per country. `country` is the name, `alpha2` is the alpha-2 country code. The entry `US` holds the whole United States, also the US data without a location.
- With `usRegions=true`, seven US regions replace the entry `US`: `US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast, `US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast. `alpha2` is then the region code. The parameter `usRegions` gives the rectangles of the regions.
- With `usRegions=true`, US traffic without a location counts in the region of the data center that served it. When that data center is outside the US, the traffic is in no US region.
- Sorted by `total.bytes`, descending.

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
data: array of object — One entry per country or US region, sorted by `total.bytes`, descending.
  country: string — The country name, for example `Germany`, or the name of a US region, for example `North of US East Coast`.
  alpha2: string — The alpha-2 country code, for example `DE`, or the code of a US region:
`US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast,
`US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast.
  playout: object
    bytes: integer — The bytes sent plus received of the playout connections (RTMP, H5Live, H5Live with a pull token, HLS, MoQ).
  ingest: object
    bytes: integer — The bytes sent plus received of the ingest connections (RTMP, WebRTC).
  total: object
    bytes: integer — The sum of `playout.bytes` and `ingest.bytes`.
```

### Examples

`withData` — Playout and ingest bytes per country:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "playout": {
    "bytes": 715914415646
   },
   "ingest": {
    "bytes": 2147483648
   },
   "total": {
    "bytes": 718061899294
   }
  },
  {
   "country": "United States",
   "alpha2": "US",
   "playout": {
    "bytes": 80113969
   },
   "ingest": {
    "bytes": 10485760
   },
   "total": {
    "bytes": 90599729
   }
  }
 ]
}
```

`withUsRegions` — Playout and ingest bytes per country and US region, with `usRegions=true`:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "playout": {
    "bytes": 715914415646
   },
   "ingest": {
    "bytes": 2147483648
   },
   "total": {
    "bytes": 718061899294
   }
  },
  {
   "country": "South of US Interior",
   "alpha2": "US_IS",
   "playout": {
    "bytes": 80113969
   },
   "ingest": {
    "bytes": 10485760
   },
   "total": {
    "bytes": 90599729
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
