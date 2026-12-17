# getCaptionsTargetLanguageZoom — Live Captions uptime per stream for one target language, seconds

`GET https://metrics-api.nanostream.cloud/v2/captions/usage/language/target/stream/zoom` · Live Captions metrics · customer

## Answers

How much Live Captions uptime did each stream use with one target language?
Asked as: captions stream target language, target language streams

Its `targetLanguage` values are the valid `zoomMetric` values.

## Use instead

| Need | Route |
|---|---|
| the uptime per target language | `getCaptionsUptimePerTargetLanguage` /v2/captions/usage/language/target |
| the source language | `getCaptionsSourceLanguageZoom` /v2/captions/usage/language/source/stream/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 92 days | A longer time range gives 400 (E1004). |
| Maximum entries | 1000 per list |  |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 60 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The uptime of a Live Captions session counts when the session ends. A running session is not in the answer yet.
- `uptime.seconds` is rounded to whole seconds.
- A session counts for the target language when it translates into that language. A session can have more than one target language. It then counts for each of them.

### Entries

- A zoom breaks down one metric, here by stream.
- `data` has one list.
- Each list is sorted by `uptime.seconds`, descending.

### Filters

- `countries` and `events` give 400 (E1005): the captions data has no country and no event.
- `streams` combine their values with OR. `tags` combine with AND. The filters combine with AND.
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- A `zoomMetric` without session gives status 2000 and an empty `values` list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `zoomMetric` | query | yes | string | pattern `^[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8})*$`; Get the values from `/v2/captions/usage/language/target` (`getCaptionsUptimePerTargetLanguage`). | The target language as BCP 47 language tag, for example `de` or `zh-CN`. Example: `"de"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One list.
  breakdownBy: string ["stream"] — Always `stream`.
  metricName: string — A readable name of the list, for example "Uptime for target language 'de'".
  values: array of object — At most 1000 entries, sorted by `uptime.seconds`, descending.
    key: string — The stream name.
    orga: string — An internal field.
    uptime: object
      seconds: integer — The Live Captions uptime of the stream in seconds, rounded to whole seconds.
```

### Examples

`streams` — One stream with the target language de:

```json
{
 "data": [
  {
   "breakdownBy": "stream",
   "metricName": "Uptime for target language 'de'",
   "values": [
    {
     "key": "FoBar-SzB0r",
     "orga": "",
     "uptime": {
      "seconds": 86404
     }
    }
   ]
  }
 ]
}
```

`noData` — No session with the language:

```json
{
 "data": [
  {
   "breakdownBy": "stream",
   "metricName": "Uptime for target language 'fr'",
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
| 400 | 101004 (E1004) | `zoomMetric` is not a BCP 47 language tag (`userInfo.zoomMetric`). |  |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101005 (E1005) | the request has `countries` or `events`. | The captions data has no country and no event. Remove the parameter. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
