# getWebcasterUsedVersions — Webcaster client versions by number of unique IP addresses

`GET https://metrics-api.nanostream.cloud/v2/webrtc/usedVersions` · Webcaster metrics · customer

## Answers

Which Webcaster client versions started publishes, and what share of unique IP addresses does each version have?
Asked as: webcaster versions, webcaster version share, outdated webcaster

Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the publishes of one client version per stream, country or other term | `getWebcasterUsedVersionsZoom` /v2/webrtc/usedVersions/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days |  |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The route takes the start events of the publishes: `BROADCAST_STARTED` (version 6) or `START_BROADCAST_SUCCESS` (version 5).
- `uniqueIps.count` is the number of different IP addresses that started a publish with this version. Approximate: exact up to about 3000 distinct values per version, above that with an error in the order of 1 %.
- `proportion.percent` is the share of `uniqueIps.count` in the sum of all versions, rounded to 2 decimals. An IP address with two versions counts in both.
- The data comes from the events of the nanoStream Webcaster client, versions 5 and 6.

### Entries

- The list is sorted by version, newest version first.
- A start event without a client version is not in the list.

### Filters

- `countries` is the country of the Webcaster as alpha-2 code. Upper and lower case are the same: `de` is `DE`.
- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | No route lists the values. | Keeps only the events with one of these event IDs (OR). |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per client version, newest version first.
  key: string — The Webcaster client version, for example `6.2.3`.
  uniqueIps: object
    count: integer — The number of different IP addresses that started a publish with this version.
  proportion: object
    percent: number — The share of `uniqueIps.count` in the sum of all versions, in percent, rounded to 2 decimals.
```

### Examples

`versions` — Two client versions:

```json
{
 "data": [
  {
   "key": "6.2.3",
   "uniqueIps": {
    "count": 248
   },
   "proportion": {
    "percent": 94.3
   }
  },
  {
   "key": "5.13.0",
   "uniqueIps": {
    "count": 15
   },
   "proportion": {
    "percent": 5.7
   }
  }
 ]
}
```

`noData` — No publish start in the time range:

```json
{
 "data": []
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than 31 days. |  |
| 400 | 101004 (E1004) | a name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
