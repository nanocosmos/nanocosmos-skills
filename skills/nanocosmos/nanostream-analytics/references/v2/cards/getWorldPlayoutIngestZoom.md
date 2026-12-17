# getWorldPlayoutIngestZoom — Playback and publish count per term in one country

`GET https://metrics-api.nanostream.cloud/v2/world/playoutIngest/{breakdownTerm}/zoom` · World map metrics · customer

## Answers

Which 10 values of a term (stream, city, IP address, referrer) have the most playbacks and publishes in one country or US region?
Asked as: playbacks one country, top streams in country, viewers drilldown country

## Use instead

| Need | Route |
|---|---|
| the counts of all countries | `getWorldPlayoutIngest` /v2/world/playoutIngest |
| the bytes per term in one country | `getWorldUsageZoom` /v2/world/usage/{breakdownTerm}/zoom |
| Before: get the country codes for `zoomMetric` | `getFilterCountries` /v2/filters/countries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). A token without the `metrics` audience gives 403 (E5001). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004), key `timeRange`. |
| Maximum entries | 10 per list |  |
| Data retention | about 65 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute after the end of the connection | A running connection is not in the answer. |

- `from` and `to` take ISO 8601 or Unix time in seconds, UTC. Without `from` or `to`, the route gives 400 (E1002). An invalid date gives 400 (E1004).
- `to` equal to or before `from` gives 400 (E1004), key `timeRange`.
- `zoomMetric` is required. Without it, the route gives 400 (E1002). An unknown code, for example `XX` or `AQ`, gives 400 (E1004).
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The values come from the accounting data. One accounting document is one connection of the nanoStream servers, with the time of its end.
- A connection counts only after it ends. It then counts in full in the time range that holds its end. For example, a 24-hour ingest is in the answer only after it ends, 24 hours after its start. Its accounting document arrives within about one minute of the end.
- Thus the answer leaves out running connections. Do not use these values to check that a stream runs.
- `usage.count` in the list `playout` is the number of playbacks: distinct H5Live players plus distinct MoQ sessions plus RTMP playout connections. A player that connects several times in the time range counts once. HLS playbacks and H5Live playbacks with a pull token do not count.
- `usage.count` in the list `ingest` is the number of publishes: RTMP and WebRTC ingest connections.
- Only connections above 1 second count. Distinct counts are approximate: exact up to about 3000 distinct values, above that with an error in the order of 1 %.

### Entries

- Two lists: `key: playout` with the `metricName` `Playout for <name>`, and `key: ingest` with `Ingest for <name>`. `<name>` is the name of the country or US region.
- `key` of a value is the value of the term `breakdownTerm`: `stream`, `city`, `ip` or `referrer`. `country` is not a term. Another term gives 400 (E1004), key `invalidTerm`.
- Each list holds at most 10 values, sorted by `usage.count`, descending.
- The values are approximate: each protocol gives its top 10, the route adds them by key and keeps the top 10.
- With `breakdownTerm=ip`, only the 1000 IP addresses with the most connections count.

### Filters

- `zoomMetric` selects the country or US region: an alpha-2 country code, for example `DE`, or a US region code. `zoomMetric=US` gives the whole United States.
- The US regions are `US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast, `US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast.
- US traffic without a location counts in the US region of the data center that served it. When that data center is outside the US, the traffic is in no US region.
- `streams` combine their values with OR. `tags` combine with AND. The filters combine with AND.
- A stream name that does not start with 5 characters and a dash gives 400 (E1004). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 2000 when both lists are empty. `data` keeps both lists with `values: []`. Extend the time range or remove a filter.
- The status is 1000 when at least one list has a value.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `breakdownTerm` | path | yes | string | `stream`, `referrer`, `city`, `ip` | The term that breaks down the metric. `key` in each entry of `values` is a value of this term; `stream`: the stream name; `referrer`: the URL of the web page with the player; `city`: the city name; `ip`: the IP address of the viewer for playout, of the encoder or the Webcaster for ingest. Another value gives 400 with E1004, key `invalidTerm`. Example: `"stream"` |
| `zoomMetric` | query | yes | string | pattern `^([A-Za-z]{2}\|[Uu][Ss]_[A-Za-z]{2})$`; Get the values from `/v2/filters/countries` (`getFilterCountries`). | The country or US region to zoom into: an alpha-2 country code, such as `DE`, or one of the US regions `US_EN` (North of US East Coast), `US_EM` (Middle of US East Coast), `US_ES` (South of US East Coast), `US_IS` (South of US Interior), `US_WS` (South of US West Coast), `US_WN` (North of US West Coast) and `US_IN` (North of US Interior). Example: `"DE"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — Always two lists, `playout` and `ingest`.
  key: string ["playout","ingest"] — `playout` for the playbacks, `ingest` for the publishes.
  breakdownBy: string ["ip","stream","city","referrer"] — The `breakdownTerm` of the request.
  metricName: string — `Playout for <name>` or `Ingest for <name>`, with the country or region name, for example `Playout for Germany`.
  values: array of object — At most 10 entries, sorted by `usage.count`, descending.
    key: string — The value of the breakdown term, for example a stream name, a city name or an IP address.
    usage: object
      count: integer — The number of playbacks (list `playout`) or publishes (list `ingest`) of the entry.
```

### Examples

`withData` — Playbacks and publishes per stream in Germany (`breakdownTerm=stream`, `zoomMetric=DE`):

```json
{
 "data": [
  {
   "key": "playout",
   "breakdownBy": "stream",
   "metricName": "Playout for Germany",
   "values": [
    {
     "key": "FoBar-SzB0r",
     "usage": {
      "count": 1250
     }
    },
    {
     "key": "FoBar-Ab1cD",
     "usage": {
      "count": 87
     }
    }
   ]
  },
  {
   "key": "ingest",
   "breakdownBy": "stream",
   "metricName": "Ingest for Germany",
   "values": [
    {
     "key": "FoBar-SzB0r",
     "usage": {
      "count": 4
     }
    },
    {
     "key": "FoBar-Ab1cD",
     "usage": {
      "count": 2
     }
    }
   ]
  }
 ]
}
```

`noData` — No connection in the time range:

```json
{
 "data": [
  {
   "key": "playout",
   "breakdownBy": "stream",
   "metricName": "Playout for Germany",
   "values": []
  },
  {
   "key": "ingest",
   "breakdownBy": "stream",
   "metricName": "Ingest for Germany",
   "values": []
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `zoomMetric` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is not a valid date. | The key is `from` or `to`. Correct the value. |
| 400 | 101004 (E1004) | `to` is not after `from`, or the time range is longer than 31 days. | The key is `timeRange`. Send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101004 (E1004) | `breakdownTerm` is not `stream`, `city`, `ip` or `referrer`. | The key is `invalidTerm`. |
| 400 | 101004 (E1004) | `zoomMetric` is not a known alpha-2 country code or US region code. | The key is `zoomMetric`. Get the country codes from `/v2/filters/countries` (`getFilterCountries`). |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | Send tags that one stream has. This error has no `userInfo`. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
