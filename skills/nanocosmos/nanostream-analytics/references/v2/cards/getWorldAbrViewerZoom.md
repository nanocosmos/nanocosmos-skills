# getWorldAbrViewerZoom — Unique viewers per ABR profile and term in one country

`GET https://metrics-api.nanostream.cloud/v2/world/abr/viewer/{breakdownTerm}/zoom` · World map metrics · customer

## Answers

Which 10 values of a term (stream, city, IP, browser ...) have the most unique viewers per ABR profile in one country or US region?
Asked as: abr viewers one country, unique viewers drilldown country

## Use instead

| Need | Route |
|---|---|
| the ABR viewers of all countries | `getWorldAbrViewer` /v2/world/abr/viewer |
| the top 10 without a country | `getAbrProfileZoom` /v2/abr/profiles/use/{breakdownTerm}/zoom |
| Before: get the country codes for `zoomMetric` | `getFilterCountries` /v2/filters/countries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the event IDs | `getFilterEvents` /v2/filters/events |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). A token without the `metrics` audience gives 403 (E5001). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004), key `timeRange`. |
| Maximum entries | 10 per list |  |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `from` and `to` take ISO 8601 or Unix time in seconds, UTC. Without `from` or `to`, the route gives 400 (E1002). An invalid date gives 400 (E1004).
- `to` equal to or before `from` gives 400 (E1004), key `timeRange`.
- `zoomMetric` is required. Without it, the route gives 400 (E1002). An unknown code, for example `XX` or `AQ`, gives 400 (E1004).
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The values come from the PAUSE and SWITCH_STREAM_SUCCESS events of the H5Live player with a video height above 0. MoQ playbacks are included.
- Only events with an elapsed time of 10 seconds or more count. The elapsed time is the play time plus the buffering time since the last play, resume or profile switch.
- One field per ABR profile, named `ABR profile <video height>`, for example `ABR profile 720`. `count` is the number of distinct players of the profile. Approximate: exact up to about 3000 distinct values, above that with an error in the order of 1 %.

### Entries

- One list with the `metricName` `Unique viewers per ABR profile for <name>`. `<name>` is the name of the country or US region.
- `key` of a value is the value of the term `breakdownTerm`: `ip`, `os`, `stream`, `playerversion`, `browser`, `city` or `referrer`. `country` is not a term. Another term gives 400 (E1004), key `invalidTerm`.
- Every value has the same profile fields, ascending by video height. A profile without viewers has `count: 0`.
- The list holds at most 10 values, sorted by their distinct players, descending. The top 10 is approximate.

### Filters

- `zoomMetric` selects the country or US region: an alpha-2 country code, for example `DE`, or a US region code. `zoomMetric=US` gives the whole United States.
- The US regions are `US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast, `US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast.
- `streams` and `events` each combine their values with OR. `tags` combine with AND. The filters combine with AND.
- A stream name that does not start with 5 characters and a dash gives 400 (E1004). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 2000 when the list is empty. `data` keeps the list with `values: []`. Extend the time range or remove a filter.
- The status is 1000 when the list has a value.
- Configure the H5Live player to send metrics. Without them, the route has no data.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `breakdownTerm` | path | yes | string | `stream`, `city`, `ip`, `browser`, `os`, `referrer`, `playerversion` | The term that breaks down the metric. `key` in each entry of `values` is a value of this term; `stream`: the stream name; `city`: the city name of the viewer; `ip`: the IP address of the viewer; `browser`: the browser name, for example `Chrome`; `os`: the operating system name, for example `Android`; `referrer`: the referrer of the web page with the player; `playerversion`: the H5Live player version, for example `5.0.13`. `country` is not a value: the route zooms into one country. Another value gives 400 with E1004, key `invalidTerm`. Example: `"stream"` |
| `zoomMetric` | query | yes | string | pattern `^([A-Za-z]{2}\|[Uu][Ss]_[A-Za-z]{2})$`; Get the values from `/v2/filters/countries` (`getFilterCountries`). | The country or US region to zoom into: an alpha-2 country code, such as `DE`, or one of the US regions `US_EN` (North of US East Coast), `US_EM` (Middle of US East Coast), `US_ES` (South of US East Coast), `US_IS` (South of US Interior), `US_WS` (South of US West Coast), `US_WN` (North of US West Coast) and `US_IN` (North of US Interior). Example: `"DE"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — Always one list.
  breakdownBy: string ["ip","os","stream","playerversion","browser","city","referrer"] — The `breakdownTerm` of the request.
  metricName: string — `Unique viewers per ABR profile for <name>`, with the country or region name.
  values: array of object — At most 10 entries, sorted by their distinct players, descending.
    key: string
    <key>: object
      count: integer — The number of distinct players of this profile.
```

### Examples

`withData` — Unique viewers per ABR profile per city in Germany (`breakdownTerm=city`, `zoomMetric=DE`):

```json
{
 "data": [
  {
   "breakdownBy": "city",
   "metricName": "Unique viewers per ABR profile for Germany",
   "values": [
    {
     "key": "Berlin",
     "ABR profile 360": {
      "count": 12
     },
     "ABR profile 720": {
      "count": 310
     },
     "ABR profile 1080": {
      "count": 95
     }
    },
    {
     "key": "Munich",
     "ABR profile 360": {
      "count": 4
     },
     "ABR profile 720": {
      "count": 58
     },
     "ABR profile 1080": {
      "count": 0
     }
    }
   ]
  }
 ]
}
```

`noData` — No viewer in the time range:

```json
{
 "data": [
  {
   "breakdownBy": "city",
   "metricName": "Unique viewers per ABR profile for Germany",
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
| 400 | 101004 (E1004) | `breakdownTerm` is not `ip`, `os`, `stream`, `playerversion`, `browser`, `city` or `referrer`. | The key is `invalidTerm`. |
| 400 | 101004 (E1004) | `zoomMetric` is not a known alpha-2 country code or US region code. | The key is `zoomMetric`. Get the country codes from `/v2/filters/countries` (`getFilterCountries`). |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | Send tags that one stream has. This error has no `userInfo`. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
