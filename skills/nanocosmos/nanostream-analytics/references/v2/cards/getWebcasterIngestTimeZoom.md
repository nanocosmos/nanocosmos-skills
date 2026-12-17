# getWebcasterIngestTimeZoom — Webcaster publish length per term in seconds

`GET https://metrics-api.nanostream.cloud/v2/webrtc/ingesttime/{breakdownTerm}/zoom` · Webcaster metrics · customer

## Answers

How long did Webcaster publishes last per stream, country or other term, as median, mean and total in seconds?
Asked as: publish length per stream, broadcast duration by country

Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the publish length over time | `getWebcasterIngestTime` /v2/webrtc/ingesttime/timeseries |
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

- One value is the length of one publish in seconds. The Webcaster sends it in its stop event: `BROADCAST_STOPPED` (version 6) or `STOP_BROADCAST_SUCCESS` (version 5).
- The route takes only lengths from 1 second to 172800 seconds (2 days).
- A publish counts in the time range of its stop time.
- A publish without a stop event is missing, for example when the user closes the browser window.
- The median is approximate: a percentile is an estimate.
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
      seconds: number — The median publish length in seconds, rounded to 2 decimals.
    average: object
      seconds: number — The mean publish length in seconds, rounded to 2 decimals.
    total: object
      seconds: number — The sum of all publish lengths in seconds, rounded to 2 decimals.
```

### Examples

`os` — Publish length per operating system:

```json
{
 "data": [
  {
   "breakdownBy": "os",
   "metricName": "Broadcast time metrics",
   "values": [
    {
     "key": "Linux",
     "median": {
      "seconds": 354.5
     },
     "average": {
      "seconds": 428.75
     },
     "total": {
      "seconds": 1715
     }
    },
    {
     "key": "Windows",
     "median": {
      "seconds": 42.74
     },
     "average": {
      "seconds": 492.33
     },
     "total": {
      "seconds": 1142690.08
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
   "breakdownBy": "os",
   "metricName": "Broadcast time metrics",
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
