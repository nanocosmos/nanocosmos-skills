# getWebcasterVideoBitrateZoom — Webcaster video bitrate per term in kbit/s

`GET https://metrics-api.nanostream.cloud/v2/webrtc/bitrate/video/{breakdownTerm}/zoom` · Webcaster metrics · customer

## Answers

What was the video bitrate of the Webcaster per stream, country or other term, as median and mean in kbit/s?
Asked as: webcaster bitrate per stream, webcaster video by country

Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the video bitrate over time | `getWebcasterVideoBitrateTimeseries` /v2/webrtc/bitrate/video/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days |  |
| Maximum entries | 10 |  |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The Webcaster sends a stats event (`RECEIVED_WEB_RTC_STATS`) at regular intervals while it sends the stream. Each event holds the mean video bitrate since the last event.
- The route gives the median and the mean of these event values. The unit is kilobits per second (kbit/s). The median is approximate.
- Known issue: `totalBroadcastTime` is not the publish length. It is the sum of the running publish length of all stats events, so it grows with each event. Do not use it. For the publish length, use `total` of `/v2/webrtc/ingesttime/{breakdownTerm}/zoom` (`getWebcasterIngestTimeZoom`).
- The data comes from the events of the nanoStream Webcaster client, versions 5 and 6.

### Entries

- A zoom breaks down one metric by the path parameter `breakdownTerm`. `key` in an entry is a value of this term, for example a stream name or an alpha-2 country code. This zoom has no `zoomMetric`.
- The answer holds the 10 values of `breakdownTerm` with the highest median, highest median first.

### Filters

- `countries` is the country of the Webcaster as alpha-2 code. Upper and lower case are the same: `de` is `DE`.
- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without data, the status is 2000 and `values` is an empty list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `breakdownTerm` | path | yes | string | `ip`, `os`, `stream`, `playerversion`, `browser`, `city`, `country`, `referrer` | The breakdown term. Each entry of `values` has one value of this term as `key`; `stream`: the stream name; `country`: the alpha-2 country code of the Webcaster IP address; `city`: the city name of the Webcaster IP address; `ip`: the IP address of the Webcaster; `browser`: the browser name. Without a name, the key is `Unknown`; `os`: the operating system name. Without a name, the key is `Unknown`; `playerversion`: the Webcaster client version, for example `6.2.3`; `referrer`: the referrer of the web page that runs the Webcaster. For the other terms, an event without a value is not in the answer. Example: `"country"` |
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | No route lists the values. | Keeps only the events with one of these event IDs (OR). |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry.
  breakdownBy: string ["ip","os","stream","playerversion","browser","city","country","referrer"] — The value of `breakdownTerm`.
  metricName: string — A label of the metric for display.
  values: array of object — Up to 10 entries, highest median first.
    key: string — One value of `breakdownTerm`, see the parameter `breakdownTerm`.
    median: object
      kbps: number — The median video bitrate in kbit/s, rounded to 2 decimals.
    average: object
      kbps: number — The mean video bitrate in kbit/s, rounded to 2 decimals.
    totalBroadcastTime: object
      seconds: number — Known issue: the sum of the running publish length of all stats events in seconds.
```

### Examples

`countries` — Video bitrate per country:

```json
{
 "data": [
  {
   "breakdownBy": "country",
   "metricName": "Video bitrate metrics",
   "values": [
    {
     "key": "AT",
     "median": {
      "kbps": 1467.6
     },
     "average": {
      "kbps": 1260.69
     },
     "totalBroadcastTime": {
      "seconds": 932190.42
     }
    },
    {
     "key": "NL",
     "median": {
      "kbps": 997.36
     },
     "average": {
      "kbps": 1116.97
     },
     "totalBroadcastTime": {
      "seconds": 342316.09
     }
    }
   ]
  }
 ]
}
```

`noData` — No event for the selection:

```json
{
 "data": [
  {
   "breakdownBy": "country",
   "metricName": "Video bitrate metrics",
   "values": []
  }
 ]
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than 31 days. |  |
| 400 | 101004 (E1004) | `breakdownTerm` has a value that is not in the list. | `userInfo` key: `invalidTerm`. |
| 400 | 101004 (E1004) | a name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
