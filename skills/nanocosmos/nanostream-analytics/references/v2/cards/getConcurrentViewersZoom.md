# getConcurrentViewersZoom — Maximum and average concurrent viewers by stream or country

`GET https://metrics-api.nanostream.cloud/v2/viewers/concurrent/{breakdownTerm}/zoom` · Viewer metrics · customer

## Answers

Which streams or countries had the most concurrent viewers in the time range, with their maximum and average?
Asked as: concurrent viewers per stream, peak viewers by country, most watched streams

## Use instead

| Need | Route |
|---|---|
| the maximum concurrent viewers over time | `getConcurrentViewersTimeseries` /v2/viewers/concurrent/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | 10 |  |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | from 2022 on | The route keeps its data; the answer never carries `dataRetention`. |
| Delay | about 4 minutes | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `breakdownTerm=country` and the `countries` filter need a `from` on 2023-06-16 or later. An earlier `from` gives status 400.
- The answer can carry `dataDelay` (end of the complete data), see "Data delay" in the catalog header.

### Metric

- The concurrent viewer count is one value per stream and minute.
- `breakdownTerm=stream` without `countries`: `maximum` is the highest minute value of the stream. `average` is the mean of its minute values. The entries are sorted by `maximum`, descending.
- `breakdownTerm=country`: per country, the route takes the highest minute value of each stream and adds them. The streams can have their peaks at different times, so `maximum` can be higher than the real peak. `average` is the mean of the stream averages.
- `breakdownTerm=stream` with `countries`: per stream, the route adds the highest minute value of each selected country. `average` is the mean of the country averages.
- With `breakdownTerm=country` or with `countries`, the entries are the 10 values with the most minute values. They are sorted by that number, not by `maximum`.
- `average` is rounded to a whole number.

### Entries

- A zoom breaks down one metric by the path value `breakdownTerm`.
- `data` has one list.

### Filters

- `countries` takes alpha-2 country codes.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without data, the status is 2000 and `values` is an empty list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `breakdownTerm` | path | yes | string | `stream`, `country` | The term that the zoom breaks the metric down by; `stream`: stream name; `country`: alpha-2 country code of the viewer. Example: `"stream"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One list.
  breakdownBy: string — The `breakdownTerm` of the request.
  metricName: string — Always "Maximum concurrent viewers".
  values: array of object — At most 10 entries.
    key: string — The stream name or the alpha-2 country code.
    maximum: object
      count: integer — The maximum concurrent viewers.
    average: object
      count: integer — The average concurrent viewers, rounded to a whole number.
```

### Examples

`streams` — Two streams:

```json
{
 "data": [
  {
   "breakdownBy": "stream",
   "metricName": "Maximum concurrent viewers",
   "values": [
    {
     "key": "FoBar-SzB0r",
     "maximum": {
      "count": 1708
     },
     "average": {
      "count": 850
     }
    },
    {
     "key": "FoBar-k3Lm9",
     "maximum": {
      "count": 1376
     },
     "average": {
      "count": 526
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
   "breakdownBy": "stream",
   "metricName": "Maximum concurrent viewers",
   "values": []
  }
 ]
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is too long (`userInfo.timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `breakdownTerm` has a value that is not in the list (`userInfo.invalidTerm`). |  |
| 400 | 101004 (E1004) | `breakdownTerm=country` or `countries` with a `from` before 2023-06-16 (`userInfo.supportedTimeRange`). | Send a later `from`. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
