# getMonitoringIngestTimeRatio — Ingest stream time ratio of the last minute, no unit

`GET https://metrics-api.nanostream.cloud/v2/monitoring/ingest/timeRatio/timeseries` · Monitoring · customer

## Answers

What was the stream time ratio of each stream in the most recent completed minute?
Asked as: current stream time ratio, time ratio now, ingest stability last minute

## Use instead

| Need | Route |
|---|---|
| the video max frame delay of the same window | `getMonitoringIngestMaxFrameDelay` /v2/monitoring/ingest/maxFrameDelay/timeseries |
| the newest sample of one stream without a window | `getMonitoringIngestRtmpLatestMetrics` /v2/monitoring/ingest/rtmp/latestMetrics |
| a time range of up to 31 days with up to 50 streams | `getRtmpStreamTimeRatio` /v2/rtmp/streamTimeRatio/timeseries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Window | 1 minute, the previous full UTC minute before the call, set at call time | `from`, `to` and `interval` are ignored. The window starts at the start of the previous minute (inclusive) and ends at the start of the current minute (exclusive). |
| Filter values | 1 to 50 in `streams` | Without `streams` the route gives 400 (E1002), with more than 50 names 400 (E1005). `tags` gives 400 (E1005). An unknown stream gives 404 (E3001). |
| Delay | about 45 seconds | A call early in the minute can miss the last sample of the window. |

### Metric

- The stream time ratio is the relation between the elapsed real time and the stream time in a window of 15 seconds. It has no unit.
- The ideal value is a constant ratio of 1, a small fluctuation is normal. A big fluctuation or deviation from 1 shows problems on the ingest side, for example a limited bandwidth or a high CPU load.
- The higher the deviation from 1, the higher the probability of an increased latency on the playback side.
- `timeRatio` is the stream time ratio of one sample, rounded to 2 decimals.
- `standardDeviation` is the standard deviation of `timeRatio` from the ideal ratio 1 over the samples of the window (sample formula, n - 1), rounded to 2 decimals. 0 when the stream has fewer than two values.
- `timestamp` is the time of the sample as Unix time in seconds, UTC; `timestampAsString` is the same time in ISO 8601 with milliseconds.

### Entries

- One value is one sample of the ingest server, about every 15 seconds per RTMP connection: only samples of an active connection, only the applications `live` and `rec`. This includes an ingest that another stream sends (relay). It does not include the copy of the stream on another server or a transcoded stream. Two encoders on one stream give the samples of both connections in one list.
- Usually the answer holds four samples per stream. Depending on the time of the request, the answer holds fewer samples, because not all samples are available at that time.
- Values are sorted by time, oldest first.
- `data` holds one entry per requested stream, in the order of `streams`.

### Filters

- `streams` combines its values with OR.
- `countries` filters on the location of the sample. Ingest samples carry no location, so a value gives 2000.

### Without data

- The status is 2000, `data` holds one entry per stream with `standardDeviation: 0` and an empty `values` list, and `streamsWithoutData` lists all requested streams.
- The status is 1000 when at least one requested stream has a sample. `streamsWithoutData` then lists only the streams without a sample, and is missing when every stream has a sample.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `streams` | query | yes | array of string | min 1; max 50 items | 1 to 50 stream names. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
streamsWithoutData?: array of string — The requested streams without data in the time range.
data: array of object — One entry per requested stream, in the order of `streams`.
  streamname: string
  standardDeviation: number — The standard deviation of `timeRatio` from the ideal ratio 1 over the samples of the window (sample formula, n - 1), rounded to 2 decimals. 0 with fewer than two samples.
  values: array of object — The samples of the window, oldest first.
    timestamp: integer — The time of the sample as Unix time in seconds, UTC.
    timestampAsString: string (date-time) — The time of the sample in ISO 8601 with milliseconds, UTC, for example `2026-01-01T00:00:15.000Z`.
    timeRatio: number — The stream time ratio of the sample, rounded to 2 decimals, no unit. 1 is the ideal value.
```

### Examples

`withData` — Two samples of one stream:

```json
{
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "standardDeviation": 0.01,
   "values": [
    {
     "timestamp": 1767225600,
     "timestampAsString": "2026-01-01T00:00:00.000Z",
     "timeRatio": 0.99
    },
    {
     "timestamp": 1767225615,
     "timestampAsString": "2026-01-01T00:00:15.000Z",
     "timeRatio": 1.01
    }
   ]
  }
 ]
}
```

`noData` — No sample in the window:

```json
{
 "streamsWithoutData": [
  "FoBar-SzB0r"
 ],
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "standardDeviation": 0,
   "values": []
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `streams` is missing. | Add 1 to 50 stream names. |
| 400 | 101005 (E1005) | more than 50 stream names (key `streams`), or `tags` is given (key `tags`). | Send fewer streams and remove `tags`. |
| 400 | 101004 (E1004) | a stream name does not start with 5 characters and a dash (key `streams`). | Correct the stream name. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 404 | 103001 (E3001) | the stream in `streams` does not exist; `userInfo.stream` names it. | Correct the stream name. |
| 404 | 103001 (E3001) | the stream in `streams` belongs to another organization; `userInfo.reason` and `userInfo.stream` tell it. | Send a stream of your organization. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
