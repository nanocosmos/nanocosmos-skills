# getWebcasterVideoBitrate — Mean, median and 95th percentile Webcaster video bitrate in kbit/s

`GET https://metrics-api.nanostream.cloud/v2/webrtc/bitrate/video` · Webcaster metrics · customer

## Answers

What were the mean, the median and the 95th percentile of the Webcaster video bitrate in kbit/s over the full time range?
Asked as: webcaster video bitrate summary, webcaster bitrate percentile, p95 webcaster bitrate

The route has no audio twin. Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the video bitrate per time bucket | `getWebcasterVideoBitrateTimeseries` /v2/webrtc/bitrate/video/timeseries |
| the video bitrate per stream, country or other term | `getWebcasterVideoBitrateZoom` /v2/webrtc/bitrate/video/{breakdownTerm}/zoom |
| the audio bitrate per time bucket | `getWebcasterAudioBitrateTimeseries` /v2/webrtc/bitrate/audio/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004, key `timeRange`). |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). The route ignores `interval`. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The Webcaster sends a stats event (`RECEIVED_WEB_RTC_STATS`) at regular intervals while it sends the stream. Webcaster version 6 sends the mean since its last stats event. Webcaster version 5 sends one value per event.
- `average.kbits` is the mean of all event values in the time range. Each event has the same weight.
- `median.kbits` and `percentile95.kbits` are the 50th and the 95th percentile, approximate values.
- The unit is kilobits per second (kbit/s), as the Webcaster sends it. All three values are rounded to 2 decimals.
- The route adds all selected streams into one answer. The answer has no `streamsWithoutData`.

### Filters

- `countries` is the country of the Webcaster as alpha-2 code. Upper and lower case are the same: `de` is `DE`.
- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without a stats event in the time range, the status is 2000 and all three values are 0. Extend the time range or remove a filter.
- Stats events without a video bitrate give status 1000 with the value 0.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | No route lists the values. | Keeps only the events with one of these event IDs (OR). |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: object — The video bitrate of all Webcaster stats events in the time range.
  average: object — The mean of all event values.
    kbits: number — The bitrate in kbit/s, rounded to 2 decimals. 0 without data.
  percentile95: object — The 95th percentile, an approximate value.
    kbits: number — The bitrate in kbit/s, rounded to 2 decimals. 0 without data.
  median: object — The 50th percentile, an approximate value.
    kbits: number — The bitrate in kbit/s, rounded to 2 decimals. 0 without data.
```

### Examples

`withData` — Video bitrate of the time range:

```json
{
 "data": {
  "average": {
   "kbits": 1025.51
  },
  "percentile95": {
   "kbits": 1918.28
  },
  "median": {
   "kbits": 991.69
  }
 }
}
```

`noData` — No stats event in the time range:

```json
{
 "data": {
  "average": {
   "kbits": 0
  },
  "percentile95": {
   "kbits": 0
  },
  "median": {
   "kbits": 0
  }
 }
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is longer than 31 days. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
