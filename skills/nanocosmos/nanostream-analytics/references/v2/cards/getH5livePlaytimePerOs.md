# getH5livePlaytimePerOs — Playtime of H5Live playbacks per operating system in seconds

`GET https://metrics-api.nanostream.cloud/v2/h5live/playtime/os` · H5Live metrics · customer

## Answers

How much playtime did H5Live playbacks have per operating system in the time range, in seconds?
Asked as: playtime per os, watch time os, operating system share

The route counts H5Live playbacks that do not play back over MoQ. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the playtime per browser | `getH5livePlaytimePerBrowser` /v2/h5live/playtime/browser |
| the playtime per time bucket | `getH5livePlaytime` /v2/h5live/playtime/timeseries |
| the streams, countries or another term with the most playtime | `getH5livePlaytimeZoom` /v2/h5live/playtime/{breakdownTerm}/zoom |
| the playbacks that play back over MoQ | `getMoqPlaytimePerOs` /v2/moq/playtime/os |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | 10 | Other operating systems are not in the list. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- All times are UTC. `from` is inclusive, `to` is exclusive: the route uses the data before `to`. The backend rounds `from` down and `to` up to the full minute. For a full period, send the start of the next period at 00:00:00 as `to`: the next day, the next Monday, the 1st of the next month, 1 January of the next year. Example: October 2026 is `from=2026-10-01T00:00:00Z` and `to=2026-11-01T00:00:00Z`. `to=2026-10-31T23:59` ends the range at 23:59 and leaves out the last minute of the month.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One value is `time_played_total` of one PAUSE event of the H5Live player: the seconds played since the last play or resume. A playback counts once per pause.
- The route uses only the values from 1 second to 48 hours.
- `total.seconds` is the sum of these values per operating system, as an integer. `average.seconds` is the mean and `median.seconds` the median, both rounded to 2 decimals.
- `median.seconds` is an approximate percentile.
- `proportion.percent` is the share of `total.seconds` among the 10 returned entries, rounded to 2 decimals. The shares add up to 100, apart from rounding.
- The list holds the 10 operating systems with the most total playtime, sorted by `total.seconds`, descending.
- `key` is the operating system name, for example `Windows` or `Android`. `Unknown` is a possible key.

### Filters

- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002).

### Without data

- The status is 1000 when at least one entry has playtime above 0.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per operating system, sorted by `total.seconds`, descending.
  key: string — The value of the breakdown term, for example an operating system or a browser name.
  median: object
    seconds: number — The median (50th percentile) of the playtime values of the entry, in seconds, rounded to 2 decimals.
  average: object
    seconds: number — The mean of the playtime values of the entry, in seconds, rounded to 2 decimals.
  total: object
    seconds: integer — The sum of the playtime values of the entry, in whole seconds.
  proportion: object
    percent: number — The share of `total.seconds` of the entry among the returned entries, in percent, rounded to 2 decimals.
```

### Examples

`withData` — Playtime per operating system:

```json
{
 "data": [
  {
   "key": "Windows",
   "median": {
    "seconds": 67.1
   },
   "average": {
    "seconds": 223.6
   },
   "total": {
    "seconds": 473736574
   },
   "proportion": {
    "percent": 81.9
   }
  },
  {
   "key": "Android",
   "median": {
    "seconds": 44.25
   },
   "average": {
    "seconds": 150.02
   },
   "total": {
    "seconds": 104698410
   },
   "proportion": {
    "percent": 18.1
   }
  }
 ]
}
```

`noData` — No PAUSE event in the time range:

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
| 400 | 101004 (E1004) | `from` or `to` is not ISO 8601, `to` is not after `from`, or the time range is longer than 31 days. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
