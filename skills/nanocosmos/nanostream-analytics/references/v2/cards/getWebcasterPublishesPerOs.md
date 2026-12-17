# getWebcasterPublishesPerOs — Number of Webcaster publishes per operating system

`GET https://metrics-api.nanostream.cloud/v2/webrtc/count/os` · Webcaster metrics · customer

## Answers

How many publishes did the Webcaster start per operating system in the time range?
Asked as: webcaster operating systems, publishes per os, broadcaster devices

Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the publishes per browser | `getWebcasterPublishesPerBrowser` /v2/webrtc/count/browser |
| the same numbers with the breakdown selected by `groupby` | `getWebcasterIngestCount` /v2/webrtc/count |
| the publishes of one operating system per stream, country or other term | `getWebcasterIngestCountZoom` /v2/webrtc/count/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004, key `timeRange`). |
| Maximum entries | 10 | Other operating systems are not in the list. |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). The route ignores `interval`. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One publish is one start event of the Webcaster: `BROADCAST_STARTED` (version 6) or `START_BROADCAST_SUCCESS` (version 5). When a publish stops with an error and the Webcaster starts it again, the new start counts as a new publish.
- The route counts the publishes that started in the time range. A publish that started before `from` is not in the answer.
- The operating system comes from the user agent of the Webcaster. A publish without an operating system name counts as `Unknown`.
- The counts are exact for a small number of values. For a large number of values, a count can be a little too low.
- The route adds all selected streams into one answer. The answer has no `streamsWithoutData`.

### Entries

- One entry per operating system: `key` is the operating system name, `count` is the number of publishes.
- The list holds the 10 operating systems with the most publishes, most publishes first.

### Filters

- `countries` is the country of the Webcaster as alpha-2 code. Upper and lower case are the same: `de` is `DE`.
- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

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
data: array of object — The 10 values with the most publishes, most publishes first.
  key: string — The browser or operating system name, or `Unknown` when the Webcaster sent none.
  count: integer — The number of publishes that started in the time range.
```

### Examples

`withData` — Publishes per operating system:

```json
{
 "data": [
  {
   "key": "Windows",
   "count": 20411
  },
  {
   "key": "Mac OS",
   "count": 998
  }
 ]
}
```

`noData` — No publish in the time range:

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
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is longer than 31 days. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
