# getPlayoutPlaytimePerProtocol — Playout connection time per protocol in seconds over time

`GET https://metrics-api.nanostream.cloud/v2/usage/protocol/playout/playtime/timeseries` · Usage metrics · customer

## Answers

How much playout connection time, in seconds, did each streaming protocol use per time bucket?
Asked as: playout hours per protocol, viewing time by protocol, playout split by protocol

A total needs no split by protocol.

## Use instead

| Need | Route |
|---|---|
| the playout bytes per protocol | `getPlayoutBytesPerProtocol` /v2/usage/protocol/playout/bytes/timeseries |
| the playout total without the split by protocol | `getUsagePlaytime` /v2/usage/playtime/timeseries |
| check that a stream runs now | `getMonitoringIngestBitrate` /v2/monitoring/ingest/bitrate/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | Every access token with the claim `metrics` has it. A token without the `metrics` audience gives 403 (E5001). |
| Maximum time range | 92 days | A small `interval` has a shorter limit, see `interval`. |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 65 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute after the end of the connection | A running connection is in no bucket. A long connection fills only the bucket that holds its end, the buckets before stay 0. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The values come from the accounting data of the nanoStream servers.
- A connection counts only after it ends. It then counts in full in the bucket that holds its end. For example, a 24-hour ingest is in the answer only after it ends, 24 hours after its start. Its accounting document arrives within about one minute of the end. The current bucket fills later.
- Thus a bucket with 0 can hold running connections. Do not use these values to check that a stream runs.
- `seconds`: the summed connection time of all viewer connections in seconds. This is not the playtime that the H5Live player measures. For that, use `/v2/h5live/playtime/timeseries` (`getH5livePlaytime`).
- Each bucket has one field per protocol: `rtmpUsage`, `h5liveUsage`, `hlsUsage`, `h5liveTokenUsage`, `moqUsage`.
- `rtmpUsage`: RTMP playout.
- `h5liveUsage`: H5Live playout of the streams of your organization.
- `hlsUsage`: HLS playout.
- `h5liveTokenUsage`: H5Live playout that an H5Live pull token of your organization authorizes.
- `moqUsage`: MoQ (Media over QUIC) playout.

### Buckets

- One bucket per `interval`, oldest first. `timestamp` is the start of the bucket, UTC.
- The first bucket starts at the start of the interval that contains `from`. The last bucket is the interval that contains `to`.
- A bucket without traffic has 0 for each protocol.

### Filters

- `countries` takes alpha-2 country codes.
- `countries` uses the country of the viewer for playout and the country from which the stream arrives for ingest.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without data, the status is 2000 and each bucket has 0 for each protocol.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | The length of one time bucket. The maximum time range is 12 hours for `minute`, 7 days for `hour` and 92 days for all other values. `week` starts on Monday. `month` and `year` are calendar months and years. All buckets use UTC. Example: `"day"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as Unix time in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO 8601 with milliseconds, UTC.
  rtmpUsage: object
    seconds: integer — RTMP playout in the bucket, in connection time in seconds.
  h5liveUsage: object
    seconds: integer — H5Live playout of the streams of your organization in the bucket, in connection time in seconds.
  hlsUsage: object
    seconds: integer — HLS playout in the bucket, in connection time in seconds.
  h5liveTokenUsage: object
    seconds: integer — H5Live playout that an H5Live pull token of your organization authorizes in the bucket, in connection time in seconds.
  moqUsage: object
    seconds: integer — MoQ (Media over QUIC) playout in the bucket, in connection time in seconds.
```

### Examples

`buckets` — One day bucket:

```json
{
 "data": [
  {
   "timestamp": 1773446400,
   "timestampAsString": "2026-03-14T00:00:00.000Z",
   "rtmpUsage": {
    "seconds": 3691
   },
   "h5liveUsage": {
    "seconds": 868110
   },
   "hlsUsage": {
    "seconds": 0
   },
   "h5liveTokenUsage": {
    "seconds": 0
   },
   "moqUsage": {
    "seconds": 125
   }
  }
 ]
}
```

`noData` — No traffic in the time range:

```json
{
 "data": [
  {
   "timestamp": 1773446400,
   "timestampAsString": "2026-03-14T00:00:00.000Z",
   "rtmpUsage": {
    "seconds": 0
   },
   "h5liveUsage": {
    "seconds": 0
   },
   "hlsUsage": {
    "seconds": 0
   },
   "h5liveTokenUsage": {
    "seconds": 0
   },
   "moqUsage": {
    "seconds": 0
   }
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is too long (`userInfo.timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list (`userInfo.inValidInterval`), or the time range is too long for the `interval`. |  |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 403 | 105001 (E5001) | the access token (the API token) has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token (the API token) is too low. | This route needs the access level `BASIC` or higher. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 429, 500, 503, 504: see "Shared errors" in the catalog header.
