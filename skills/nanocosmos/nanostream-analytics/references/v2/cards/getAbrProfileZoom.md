# getAbrProfileZoom — Playtime (s), buffering (%) and latency (s) of one ABR profile

`GET https://metrics-api.nanostream.cloud/v2/abr/profiles/use/{breakdownTerm}/zoom` · ABR metrics · customer

## Answers

Which streams, browsers, countries or other values have the most playtime in one ABR profile, with their buffering and latency?
Asked as: top streams abr profile, abr profile by country, abr profile drilldown

Its `key` values are the valid `zoomMetric` values. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the playtime of all profiles | `getAbrPlaytimePerProfile` /v2/abr/profiles/use/playtime |
| one country broken down by ABR profile | `getWorldAbrPlaytimeZoom` /v2/world/abr/playtime/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days |  |
| Maximum entries | 10 |  |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- A `zoomMetric` without playback gives status 2000.
- A `zoomMetric` that is not a positive whole number gives 400 (E1004).
- `totalPlaytime`: the sum of the elapsed time (play time plus buffering time) in the profile, rounded to 3 decimals. The route drops the invalid events (see below), so the sum can be lower than in `getAbrPlaytimePerProfile`.
- `bufferingRatio`: the buffering time per elapsed time (play time plus buffering time), in percent, rounded to 3 decimals.
- `averageLatency`: the mean latency of the `key` of the entry in seconds, rounded to 3 decimals. It uses all profiles, not only the selected profile. It uses only the values from 0 to 10 seconds. Without a latency value, it is 0.
- The entries are sorted by `totalPlaytime`, descending.
- Events with an elapsed time below 1 second do not count. Events with a buffering time that is not at least 1 second shorter than the elapsed time do not count.

### Entries

- A zoom breaks down one metric by the path value `breakdownTerm`, for example by browser.
- `data` has one list. The list has at most 10 entries.

### Filters

- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). An unknown country gives 400 (E1004, key `countryCode`).

### Without data

- Without data, the status is 2000 and `values` is an empty list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `breakdownTerm` | path | yes | string | `ip`, `os`, `stream`, `playerversion`, `browser`, `city`, `country`, `referrer` | The term that breaks down the metric. `key` in each entry of the answer is a value of this term; `stream`: the stream name; `country`: the alpha-2 country code of the viewer, for example `DE`; `city`: the city name of the viewer; `ip`: the IP address of the viewer; `browser`: the browser name, for example `Chrome`; `os`: the operating system name, for example `Android`; `playerversion`: the H5Live player version, for example `5.0.13`; `referrer`: the referrer of the web page with the player. Another value gives 400 with E1004. Example: `"country"` |
| `zoomMetric` | query | yes | integer | min 1; Get the values from `/v2/abr/profiles/use/playtime` (`getAbrPlaytimePerProfile`). | The ABR profile: its video height in pixels. Example: `720` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One list.
  breakdownBy: string — The `breakdownTerm` of the request.
  metricName: string — A readable name of the list, for example "ABR playtime metrics for profile 720".
  values: array of object — At most 10 entries, sorted by `totalPlaytime.seconds`, descending.
    key: string — The value of `breakdownTerm`, for example the browser name.
    bufferingRatio: object
      percent: number — The buffering time per elapsed time in percent, 3 decimals.
    totalPlaytime: object
      seconds: number — The elapsed time in the profile in seconds, 3 decimals.
    averageLatency: object
      seconds: number — The mean latency in seconds, 3 decimals. 0 when there is no latency value.
```

### Examples

`withData` — Two browsers for the profile 720:

```json
{
 "data": [
  {
   "breakdownBy": "browser",
   "metricName": "ABR playtime metrics for profile 720",
   "values": [
    {
     "key": "Chrome",
     "bufferingRatio": {
      "percent": 2.15
     },
     "totalPlaytime": {
      "seconds": 464190.49
     },
     "averageLatency": {
      "seconds": 1.123
     }
    },
    {
     "key": "Safari",
     "bufferingRatio": {
      "percent": 1.058
     },
     "totalPlaytime": {
      "seconds": 148179.438
     },
     "averageLatency": {
      "seconds": 0.915
     }
    }
   ]
  }
 ]
}
```

`noData` — No playback in the profile:

```json
{
 "data": [
  {
   "breakdownBy": "browser",
   "metricName": "ABR playtime metrics for profile 999",
   "values": []
  }
 ]
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `zoomMetric` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is too long (`userInfo.timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `breakdownTerm` has a value that is not in the list (`userInfo.invalidTerm`). |  |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101004 (E1004) | `zoomMetric` is not a positive whole number (`userInfo.zoomMetric`). |  |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it does not belong to your organization. | `error.userInfo.stream` names it. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
