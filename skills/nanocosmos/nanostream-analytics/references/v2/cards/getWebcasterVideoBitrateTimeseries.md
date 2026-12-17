# getWebcasterVideoBitrateTimeseries — Mean and median Webcaster video bitrate in kbit/s

`GET https://metrics-api.nanostream.cloud/v2/webrtc/bitrate/video/timeseries` · Webcaster metrics · customer

## Answers

What was the video bitrate of the Webcaster, as mean and median in kbit/s per time bucket?
Asked as: webcaster video bitrate, webrtc video bitrate, browser ingest video

Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| one mean, median and 95th percentile of the video bitrate over the full time range | `getWebcasterVideoBitrate` /v2/webrtc/bitrate/video |
| the video bitrate per stream, country or other term | `getWebcasterVideoBitrateZoom` /v2/webrtc/bitrate/video/{breakdownTerm}/zoom |
| the audio bitrate | `getWebcasterAudioBitrateTimeseries` /v2/webrtc/bitrate/audio/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A small `interval` has a shorter limit, see `interval`. |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The Webcaster sends a stats event (`RECEIVED_WEB_RTC_STATS`) at regular intervals while it sends the stream. Webcaster version 6 sends the mean since its last stats event. Webcaster version 5 sends one value per event.
- The route takes these event values in each bucket and gives their mean and median. The unit is kilobits per second (kbit/s), as the Webcaster sends it.
- The median is approximate: a percentile is an estimate.
- The data comes from the events of the nanoStream Webcaster client, versions 5 and 6.

### Buckets

- One bucket per `interval`, oldest first.
- The first bucket starts at the start of the interval that holds `from`. The answer has a bucket for each interval.
- Webcaster events arrive within about one minute. The current bucket fills later.

### Filters

- `30seconds` takes exactly one stream in `streams` and no `tags`, for example to look at one publish. Without a stream, the route gives 400 (E1002); more streams or `tags` give 400 (E1005).
- `countries` is the country of the Webcaster as alpha-2 code. Upper and lower case are the same: `de` is `DE`.
- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without data in the time range, the status is 2000 and all values are 0.
- A bucket without a value has `average` and `median` 0. The status 2000 tells that the full time range has no value.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `30seconds`, `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The sample time series take the values of `interval` plus `30seconds`. The value sets the maximum time range; `30seconds`: 30 seconds, time range of at most 12 hours, exactly one stream in `streams` and no `tags`. The route takes `from` and `to` to the second; `minute`: 1 minute, time range of at most 12 hours; `hour`: 1 hour, time range of at most 7 days; `day`, `week`, `month`, `year`: 1 calendar day, week (from Monday), month or year, time range of at most 31 days. With a value other than `30seconds`, the route rounds `from` down and `to` up to the full minute. All buckets are in UTC. Example: `"minute"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | No route lists the values. | Keeps only the events with one of these event IDs (OR). |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO-8601, UTC.
  average: object
    kbps: number — The mean video bitrate in kbit/s, rounded to 2 decimals. 0 when the bucket has no value.
  median: object
    kbps: number — The median video bitrate in kbit/s, rounded to 2 decimals. 0 when the bucket has no value.
```

### Examples

`buckets` — Two hourly buckets:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "average": {
    "kbps": 1006.54
   },
   "median": {
    "kbps": 990.79
   }
  },
  {
   "timestamp": 1791367200,
   "timestampAsString": "2026-10-07T10:00:00.000Z",
   "average": {
    "kbps": 1010.54
   },
   "median": {
    "kbps": 991.28
   }
  }
 ]
}
```

`noData` — No event in the time range:

```json
{
 "data": [
  {
   "timestamp": 1791363600,
   "timestampAsString": "2026-10-07T09:00:00.000Z",
   "average": {
    "kbps": 0
   },
   "median": {
    "kbps": 0
   }
  },
  {
   "timestamp": 1791367200,
   "timestampAsString": "2026-10-07T10:00:00.000Z",
   "average": {
    "kbps": 0
   },
   "median": {
    "kbps": 0
   }
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than 31 days or than the limit of `interval`. |  |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list. |  |
| 400 | 101004 (E1004) | a name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
