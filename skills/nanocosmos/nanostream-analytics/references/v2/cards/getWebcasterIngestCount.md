# getWebcasterIngestCount — Number of Webcaster publishes per browser or OS

`GET https://metrics-api.nanostream.cloud/v2/webrtc/count` · Webcaster metrics · customer

## Answers

How many publishes did the Webcaster start per browser or per operating system?
Asked as: webcaster publishes, webrtc publish count, browser ingest sessions

Use them for a new integration, because their path names the breakdown. Use this route when one call must select the breakdown with `groupby`. The two answers differ only in the CSV columns. Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the same numbers with a fixed breakdown by browser | `getWebcasterPublishesPerBrowser` /v2/webrtc/count/browser |
| the same numbers with a fixed breakdown by operating system | `getWebcasterPublishesPerOs` /v2/webrtc/count/os |
| the publishes of one browser or operating system per stream, country or other term | `getWebcasterIngestCountZoom` /v2/webrtc/count/{breakdownTerm}/zoom |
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

- The route counts one publish for each start event: `BROADCAST_STARTED` (version 6) or `START_BROADCAST_SUCCESS` (version 5). When a publish stops with an error and the Webcaster starts it again, the new start counts as a new publish.
- The route counts the publishes that started in the time range. A publish without a browser or operating system name counts as `Unknown`.
- The data comes from the events of the nanoStream Webcaster client, versions 5 and 6.

### Entries

- The answer holds the 10 browsers or operating systems with the most publishes, most publishes first.

### Filters

- `countries` is the country of the Webcaster as alpha-2 code. Upper and lower case are the same: `de` is `DE`.
- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `groupby` | query | yes | string | `browser`, `os` | The breakdown of the publishes; `browser`: one entry per browser name, for example `Chrome`; `os`: one entry per operating system name, for example `Windows`. Example: `"browser"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | No route lists the values. | Keeps only the events with one of these event IDs (OR). |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — Up to 10 entries, most publishes first.
  key: string — The browser or operating system name, as selected by `groupby`.
  count: integer — The number of publishes.
```

### Examples

`browsers` — Publishes per browser:

```json
{
 "data": [
  {
   "key": "Chrome",
   "count": 2117
  },
  {
   "key": "Brave",
   "count": 191
  },
  {
   "key": "Firefox",
   "count": 84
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
| 400 | 101002 (E1002) | `from`, `to` or `groupby` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than 31 days. |  |
| 400 | 101004 (E1004) | `groupby` has a value that is not `browser` or `os`. | `userInfo` key: `groupby`. |
| 400 | 101004 (E1004) | a name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
