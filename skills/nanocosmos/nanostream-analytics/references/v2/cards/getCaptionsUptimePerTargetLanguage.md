# getCaptionsUptimePerTargetLanguage — Live Captions uptime per target language in seconds

`GET https://metrics-api.nanostream.cloud/v2/captions/usage/language/target` · Live Captions metrics · customer

## Answers

How much Live Captions uptime did your streams use per target language in the time range, in seconds?
Asked as: captions target languages, uptime per target language, translation languages

## Use instead

| Need | Route |
|---|---|
| the uptime per stream with one target language | `getCaptionsTargetLanguageZoom` /v2/captions/usage/language/target/stream/zoom |
| the uptime per source language | `getCaptionsUptimePerSourceLanguage` /v2/captions/usage/language/source |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 92 days | A longer time range gives 400 (E1004), `userInfo` key `timeRange`. |
| Maximum entries | 1000 | A list cut at 1000 has no flag. |
| Data retention | about 60 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `countries` and `events` give 400 (E1005): the captions data has no country and no event.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One value is the uptime of one Live Captions session: its duration in seconds, as the captions service writes it at the stop of the session.
- The whole uptime of a session counts at its stop time. A running session is not in the answer yet. A session of several days counts as one value on its last day.
- The route counts the services `whisper` and `deepgram` together.
- Only entries with an uptime above 0 are in the list.
- `uptime.seconds` is the sum of the uptime of the sessions per target language, rounded to whole seconds.
- A session can have several target languages (up to 40). The full uptime of the session counts for each of its target languages, so the entries add up to more than the total uptime.
- A session without a target language is not in the list.

### Entries

- One entry per target language, sorted by `uptime.seconds`, descending.
- `targetLanguage` is a BCP 47 tag as the captions service writes it, case-sensitive, for example `en` or `en-AU`.

### Filters

- `streams` combine with OR. `tags` combine with AND. The filters combine with AND.
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).
- The answer has no `streamsWithoutData`.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per target language, sorted by `uptime.seconds`, descending.
  targetLanguage: string — The target language as a BCP 47 tag, as the captions service writes it, case-sensitive, for example `de` or `pt-BR`.
  uptime: object
    seconds: integer — The uptime of the Live Captions sessions that stopped in the time range or bucket, in whole seconds.
```

### Examples

`withData` — Uptime per target language:

```json
{
 "data": [
  {
   "targetLanguage": "de",
   "uptime": {
    "seconds": 959694
   }
  },
  {
   "targetLanguage": "en",
   "uptime": {
    "seconds": 950455
   }
  }
 ]
}
```

`noData` — No session stopped in the time range:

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
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is longer than 92 days. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101005 (E1005) | the request has `countries` or `events`. | The captions data has no country and no event. Remove the parameter. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
