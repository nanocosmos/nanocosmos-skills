# getAbrViewersPerProfile — Unique viewers per ABR profile

`GET https://metrics-api.nanostream.cloud/v2/abr/profiles/use/viewers` · ABR metrics · customer

## Answers

How many unique viewers played each ABR profile (video height) in the time range?
Asked as: viewers per abr profile, unique viewers per profile, abr profile audience

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the playtime per profile | `getAbrPlaytimePerProfile` /v2/abr/profiles/use/playtime |
| one profile broken down by stream, browser or country | `getAbrProfileZoom` /v2/abr/profiles/use/{breakdownTerm}/zoom |
| the values per country | `getWorldAbrViewer` /v2/world/abr/viewer |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days |  |
| Maximum entries | 50 |  |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One viewer is one player instance (`playerId`). A viewer counts for each profile that it played, so the sum of all profiles is higher than the number of viewers.
- The route uses the events that the player sends at each ABR switch (SWITCH_STREAM_SUCCESS) and at the end of each playback (PAUSE). Only events with an elapsed time (play time plus buffering time) of 1 second or more count.
- The count is approximate: exact up to about 3000 distinct values, above that with an error in the order of 1 %.

### Entries

- `data` has one entry per profile, sorted by video height, ascending. The list has at most 50 profiles.

### Filters

- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). An unknown country gives 400 (E1004, key `countryCode`).

### Without data

- Without data, the status is 2000 and `data` is an empty list.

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
data: array of object — One entry per ABR profile, sorted by video height, ascending.
  key: integer — The video height of the profile in pixels, for example `720`.
  viewers: object
    count: integer — The number of unique viewers that played the profile.
```

### Examples

`profiles` — Three profiles:

```json
{
 "data": [
  {
   "key": 360,
   "viewers": {
    "count": 2062
   }
  },
  {
   "key": 720,
   "viewers": {
    "count": 9097
   }
  },
  {
   "key": 1080,
   "viewers": {
    "count": 5310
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
| 400 | 101002 (E1002) | `from` or `to` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is too long (`userInfo.timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it does not belong to your organization. | `error.userInfo.stream` names it. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
