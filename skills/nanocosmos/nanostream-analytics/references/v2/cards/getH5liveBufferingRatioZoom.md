# getH5liveBufferingRatioZoom — H5Live buffering ratio in percent per term

`GET https://metrics-api.nanostream.cloud/v2/h5live/bufferingratio/{breakdownTerm}/zoom` · H5Live metrics · customer

## Answers

Which streams, countries or other values of a term had the most H5Live buffering time, and what was their buffering ratio?
Asked as: buffering by country, top buffering streams, buffering drilldown, stalled time percentage

The route counts H5Live playbacks that do not play back over MoQ. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the buffering ratio over time | `getH5liveBufferingRatio` /v2/h5live/bufferingratio/timeseries |
| the playbacks that play back over MoQ | `getMoqBufferingRatioZoom` /v2/moq/bufferingratio/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | 10 |  |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The route uses the `PAUSE` event at the end of each playback. A playback counts when it is 10 seconds or longer and its buffering time is at least 1 second shorter than the playback.
- `totalPlaytime` is the sum of the playback durations, and it includes the buffering time. `bufferingRatio.percent` is `totalBufferingTime` x 100 / `totalPlaytime`.
- Standard: CTA-2066 Average Stalled Time Percentage. Difference: the divisor is the playback duration including the buffering time, not the watched time of a session set; playbacks under 10 seconds do not count.

### Entries

- A zoom breaks down one metric by the path parameter `breakdownTerm`. `key` in an entry is a value of this term, for example a stream name or an alpha-2 country code.
- The entries are sorted by `totalBufferingTime.seconds`, descending.

### Filters

- An unknown country gives 400 (E1004, key `countryCode`). An unknown event gives status 2000. An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002).

### Without data

- Without data, the status is 2000 and `data` holds one entry with an empty `values` list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `breakdownTerm` | path | yes | string | `ip`, `os`, `stream`, `playerversion`, `browser`, `city`, `country`, `referrer` | The term that breaks down the metric. `key` in each entry of the answer is a value of this term; `stream`: the stream name; `country`: the alpha-2 country code of the viewer, for example `DE`; `city`: the city name of the viewer; `ip`: the IP address of the viewer; `browser`: the browser name, for example `Chrome`; `os`: the operating system name, for example `Android`; `playerversion`: the H5Live player version, for example `5.0.13`; `referrer`: the referrer of the web page with the player. Another value gives 400 with E1004. Example: `"country"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — Always one entry.
  breakdownBy: string ["ip","os","stream","playerversion","browser","city","country","referrer"] — The `breakdownTerm` of the request.
  metricName: string — Always `Buffering ratio metrics`.
  values: array of object — The entries, sorted by `totalBufferingTime.seconds`, descending.
    key: string — The value of the breakdown term, for example a stream name or an alpha-2 country code.
    bufferingRatio: object
      percent: number — The buffering time as percent of the playback time, 2 decimals.
    totalPlaytime: object
      seconds: number — The sum of the playback durations in seconds, buffering included, rounded to whole seconds.
    totalBufferingTime: object
      seconds: number — The sum of the buffering times in seconds, rounded to whole seconds.
    uniquePlayouts: object
      count: integer — The number of playbacks (distinct player IDs) in the entry.
```

### Examples

`withData` — Countries with the most buffering time:

```json
{
 "data": [
  {
   "breakdownBy": "country",
   "metricName": "Buffering ratio metrics",
   "values": [
    {
     "key": "IN",
     "bufferingRatio": {
      "percent": 1.29
     },
     "totalPlaytime": {
      "seconds": 10226748
     },
     "totalBufferingTime": {
      "seconds": 131881
     },
     "uniquePlayouts": {
      "count": 53923
     }
    },
    {
     "key": "DE",
     "bufferingRatio": {
      "percent": 2.19
     },
     "totalPlaytime": {
      "seconds": 5048773
     },
     "totalBufferingTime": {
      "seconds": 110486
     },
     "uniquePlayouts": {
      "count": 21625
     }
    }
   ]
  }
 ]
}
```

`noData` — No data in the time range:

```json
{
 "data": [
  {
   "breakdownBy": "country",
   "metricName": "Buffering ratio metrics",
   "values": []
  }
 ]
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than the limit. |  |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101004 (E1004) | `breakdownTerm` is not one of the supported terms. | The key is `invalidTerm`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
