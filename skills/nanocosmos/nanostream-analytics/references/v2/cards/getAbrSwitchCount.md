# getAbrSwitchCount — Number of ABR switches up and down

`GET https://metrics-api.nanostream.cloud/v2/abr/switches/count` · ABR metrics · customer

## Answers

How many ABR switches up and down did the playbacks make in the time range?
Asked as: abr switches, profile switches up down, quality switches

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the number of successful and failed switch attempts | `getAbrSwitchSuccess` /v2/abr/switches/success |
| the switches broken down by stream, browser or country | `getAbrSwitchCountZoom` /v2/abr/switches/count/{breakdownTerm}/zoom |
| the switches per country | `getWorldAbrSwitches` /v2/world/abr/switches |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days |  |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- At the end of each playback (PAUSE event), the player sends how often it switched up and down. The route adds these numbers of the playbacks with one or more switches.
- A playback counts in the time range in which it ends.
- `up` is a switch to a higher profile, `down` to a lower profile. `total` is `up` plus `down`.
- Only playbacks with an elapsed time (play time plus buffering time) of 1 second or more count.
- `getAbrSwitchSuccess` counts the single switch events. Its numbers are thus different.

### Entries

- `data` is one object for the full time range, not a list.

### Filters

- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). An unknown country gives 400 (E1004, key `countryCode`).

### Without data

- Without switches, the status is 2000 and each count is 0.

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
data: object — One object for the full time range.
  up: object
    count: integer — The number of switches to a higher profile.
  down: object
    count: integer — The number of switches to a lower profile.
  total: object
    count: integer — The sum of `up` and `down`.
```

### Examples

`switches` — Switches in the time range:

```json
{
 "data": {
  "up": {
   "count": 10427
  },
  "down": {
   "count": 5124
  },
  "total": {
   "count": 15551
  }
 }
}
```

`noData` — No switch in the time range:

```json
{
 "data": {
  "up": {
   "count": 0
  },
  "down": {
   "count": 0
  },
  "total": {
   "count": 0
  }
 }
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
