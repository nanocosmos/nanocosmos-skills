# getWebcasterErrorCodes — Webcaster error codes per client version over time

`GET https://metrics-api.nanostream.cloud/v2/webrtc/errorcodes/timeseries` · Webcaster metrics · customer

## Answers

How often did each Webcaster error code occur per time bucket and client version?
Asked as: webcaster errors, webrtc ingest errors, webcaster errors over time

Configure the Webcaster to send metrics. Without metrics from the Webcaster, the route has no data.

## Use instead

| Need | Route |
|---|---|
| the breakdown of one error code by stream, country or other term | `getWebcasterErrorCodesZoom` /v2/webrtc/errorcodes/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A small `interval` has a shorter limit, see `interval`. |
| Maximum entries | 20 client versions per bucket and 10 codes per client version, the ones with the most errors |  |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The route counts the error events of the Webcaster: each event with a message that ends in `_ERROR`. The code `8000` is an internal code. The route never returns it.
- The category depends on the major version of `clientVersion`, because version 5 and version 6 use different codes:
- Version 5:
- `critical`: 7000, 9000, 106001, 109000.
- `warning`: 3000, 3001, 3002, 3003, 3004, 4000, 4001, 4002, 4003, 5000, 5001, 5002, 5003, 6000, 6001, 6002, 6003, 6004, 6005, 6006, 6008, 101001, 101002, 101003, 102001, 103000, 103001, 103002, 103004, 104001, 104002, 104003, 107001, 107002.
- `expected`: 1000, 1001, 1002, 1003, 1004, 1005, 1006, 2000.
- Version 6:
- `critical`: 2003, 4003, 5003, 5004, 5005, 5006, 6001, 6003, 10001, 10002, 10003.
- `warning`: 2002, 4000, 4001, 4002, 4004, 5001, 6002, 7000, 8002, 11001, 11002, 11003.
- `expected`: 2001, 5002, 8001, 8003, 8004, 11004.
- Each other code, and each code of another major version, has the category `unknown`.
- The data comes from the events of the nanoStream Webcaster client, versions 5 and 6.

### Buckets

- One bucket per `interval`, oldest first.
- The first bucket starts at the start of the interval that holds `from`. The answer has a bucket for each interval.
- In each bucket, `values` has one entry per pair of client version and error code. The client versions with the most errors come first. Inside one client version, the most frequent code comes first.
- Webcaster events arrive within about one minute. The current bucket fills later.

### Filters

- `countries` is the country of the Webcaster as alpha-2 code. Upper and lower case are the same: `de` is `DE`.
- An unknown country code gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without data in the time range, the status is 2000 and each bucket has an empty `values` list.
- A code without errors in a bucket is not in `values`. A bucket without errors has an empty `values` list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `interval` | query | yes | string | `minute`, `hour`, `day`, `week`, `month`, `year` | Length of one time bucket. The route maximum is 31 days; a small interval has a shorter maximum; `minute`: 12 hours; `hour`: 7 days; `day`, `week`, `month`, `year`: 31 days. A week starts on Monday. All buckets are in UTC. Example: `"hour"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `events` | query | no | array of string | No route lists the values. | Keeps only the events with one of these event IDs (OR). |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per time bucket, oldest first.
  timestamp: integer — The start of the bucket as unix timestamp in seconds, UTC.
  timestampAsString: string (date-time) — The start of the bucket in ISO-8601, UTC.
  values: array of object — One entry per client version and error code with errors in the bucket.
    errorCode: integer — The Webcaster error code.
    occurrences: object
      count: integer — The number of error events with this code and client version in the bucket.
    clientVersion: string — The Webcaster client version that sent the error, for example `6.2.3`.
    category: object — The severity category.
      key: string ["critical","warning","expected","unknown"] — - `critical`: the publish fails or stops.
- `warning`: a problem that the Webcaster can recover from.
- `expected`: a normal event, for example a stop by the user.
- `unknown`: the value is not classified.
      code: integer [0,1,2,3] — The severity rank of `key`: 0 critical, 1 warning, 2 expected, 3 unknown. 0 is the most severe.
```

### Examples

`buckets` — Two hourly buckets:

```json
{
 "data": [
  {
   "timestamp": 1791158400,
   "timestampAsString": "2026-10-05T00:00:00.000Z",
   "values": [
    {
     "errorCode": 11001,
     "occurrences": {
      "count": 11
     },
     "clientVersion": "6.2.3",
     "category": {
      "key": "warning",
      "code": 1
     }
    },
    {
     "errorCode": 5001,
     "occurrences": {
      "count": 8
     },
     "clientVersion": "6.2.3",
     "category": {
      "key": "warning",
      "code": 1
     }
    }
   ]
  },
  {
   "timestamp": 1791162000,
   "timestampAsString": "2026-10-05T01:00:00.000Z",
   "values": [
    {
     "errorCode": 5001,
     "occurrences": {
      "count": 3
     },
     "clientVersion": "6.2.3",
     "category": {
      "key": "warning",
      "code": 1
     }
    }
   ]
  }
 ]
}
```

`noData` — No error in the time range:

```json
{
 "data": [
  {
   "timestamp": 1791158400,
   "timestampAsString": "2026-10-05T00:00:00.000Z",
   "values": []
  },
  {
   "timestamp": 1791162000,
   "timestampAsString": "2026-10-05T01:00:00.000Z",
   "values": []
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from`, `to` or `interval` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or the time range is longer than 31 days or than the limit of `interval`. |  |
| 400 | 101004 (E1004) | `interval` has a value that is not in the list. |  |
| 400 | 101004 (E1004) | a name in `streams` does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
