# getH5liveUsedVersions — H5Live player versions by unique players and percent

`GET https://metrics-api.nanostream.cloud/v2/h5live/usedVersions` · H5Live metrics · customer

## Answers

Which released H5Live player versions were used, with how many unique players and which share in percent?
Asked as: player versions, version share, outdated players

The route counts H5Live playbacks that do not play back over MoQ. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data.

## Use instead

| Need | Route |
|---|---|
| one version broken down by stream, country or another term | `getH5liveUsedVersionsZoom` /v2/h5live/usedVersions/{breakdownTerm}/zoom |
| the playbacks that play back over MoQ | `getMoqUsedVersions` /v2/moq/usedVersions |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The route uses the `PAUSE` event at the end of each playback. `uniquePlayers.count` is the number of distinct player IDs with this version. Approximate: exact up to about 3000 distinct values, above that with an error in the order of 1 %.
- `proportion.percent` is the share of the version in the sum of all `uniquePlayers.count` values, 2 decimals.

### Entries

- The list holds only released versions: three numbers with dots, for example `5.0.13`, with an optional suffix that contains a dash. Other version strings are not in the list.
- The list is sorted by version, newest first.

### Filters

- An unknown country gives 400 (E1004, key `countryCode`). An unknown event gives status 2000. An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002).

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per player version, newest version first.
  key: string — The player version.
  uniquePlayers: object
    count: integer — The number of distinct player IDs with this version.
  proportion: object
    percent: number — The share of the version in the sum of all unique players in percent, 2 decimals.
```

### Examples

`versions` — Three player versions:

```json
{
 "data": [
  {
   "key": "5.0.13",
   "uniquePlayers": {
    "count": 3631
   },
   "proportion": {
    "percent": 23.56
   }
  },
  {
   "key": "5.0.12",
   "uniquePlayers": {
    "count": 1873
   },
   "proportion": {
    "percent": 12.15
   }
  },
  {
   "key": "5.0.5",
   "uniquePlayers": {
    "count": 7337
   },
   "proportion": {
    "percent": 47.61
   }
  }
 ]
}
```

`noData` — No playback in the time range:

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
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than the limit. |  |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
