# getH5livePlayerLoadings — H5Live player loadings per country over time

`GET https://metrics-api.nanostream.cloud/v2/h5live/playerloadings/timeseries` · H5Live metrics · customer

## Answers

How many H5Live player loadings happened per country and time bucket, for the 10 countries with the most loadings?
Asked as: player loadings, loadings per country, player impressions

The route counts H5Live playbacks that do not play back over MoQ. Configure the H5Live player to send metrics. Without metrics from the player, the route has no data.

## Use instead

| Need | Route |
|---|---|
| one country broken down by stream, browser or another term | `getH5livePlayerLoadingsZoom` /v2/h5live/playerloadings/{breakdownTerm}/zoom |
| the playbacks that play back over MoQ | `getMoqPlayerLoadings` /v2/moq/playerloadings/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower level gives 403 (E5002). |
| Maximum time range | 31 days | A small `interval` has a shorter limit, see `interval`. |
| Maximum entries | 10 countries per bucket |  |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- A player loading is one `LOADING` event. The player sends it each time it loads.

### Buckets

- One bucket per `interval`, oldest first.
- The first bucket starts at the start of the interval that holds `from`. The answer has a bucket for each interval.
- In each bucket, `countries` is sorted by `playerLoadings.count`, descending. A bucket without loadings has an empty `countries` list.

### Filters

- An unknown country gives 400 (E1004, key `countryCode`). An unknown event gives status 2000. An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002).

### Without data

- Without data, the status is 2000 and `data` holds all buckets with an empty `countries` list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The route maximum is 31 days; a small interval has a shorter maximum; `minute`: 12 hours; `hour`: 7 days; `day`, `week`, `month`, `year`: 31 days. A week starts on Monday. All buckets are in UTC. Example: `"hour"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO-8601, UTC.
  countries: array of object — The countries with the most loadings in the bucket, sorted by `playerLoadings.count`, descending.
    country: string — The English country name.
    alpha2: string — The alpha-2 country code.
    playerLoadings: object
      count: integer — The number of `LOADING` events of the country in the bucket.
```

### Examples

`buckets` — Two hourly buckets:

```json
{
 "data": [
  {
   "timestamp": 1791158400,
   "timestampAsString": "2026-10-05T00:00:00.000Z",
   "countries": [
    {
     "country": "India",
     "alpha2": "IN",
     "playerLoadings": {
      "count": 8475
     }
    },
    {
     "country": "United States",
     "alpha2": "US",
     "playerLoadings": {
      "count": 7436
     }
    }
   ]
  },
  {
   "timestamp": 1791162000,
   "timestampAsString": "2026-10-05T01:00:00.000Z",
   "countries": []
  }
 ]
}
```

`noData` — No loading in the time range:

```json
{
 "data": [
  {
   "timestamp": 1791158400,
   "timestampAsString": "2026-10-05T00:00:00.000Z",
   "countries": []
  },
  {
   "timestamp": 1791162000,
   "timestampAsString": "2026-10-05T01:00:00.000Z",
   "countries": []
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than the limit. |  |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101004 (E1004) | `interval` is not supported. | The key is `inValidInterval`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
