# getPlaybackStartErrors — Playback start errors per error code and message

`GET https://metrics-api.nanostream.cloud/v2/playback/start/errors` · Playback start errors · customer

## Answers

Which playback start errors did the playbacks have, per error code and error message, for all or for selected streams, tags or countries?
Asked as: playback start errors, failed starts, start error messages, playback failure percentage

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the errors per browser, city or another term | `getPlaybackStartErrorsBreakdown` /v2/playback/start/errors/breakdown/{breakdownTerm} |
| one entry per stream | `getPlaybackStartErrorsPerStream` /v2/playback/start/errors/streams |
| one entry per tag | `getPlaybackStartErrorsPerTag` /v2/playback/start/errors/tags |
| one entry per country | `getPlaybackStartErrorsWorld` /v2/playback/start/errors/world |
| the 100 streams with the most errors | `getPlaybackStartErrorsTop100Streams` /v2/playback/start/errors/streams/top100 |
| the success ratio per time bucket | `getPlaybackStartSuccessRatio` /v2/playback/start/success/ratio/timeseries |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Data retention | about 90 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | 4 to 5 minutes | The answer has no data for the last 4 to 5 minutes, including the current minute. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- A playback start error is an error in the first 10 seconds after the initialization of the playback. The route counts all these errors.
- `errorCode` is an error code of the H5Live player. At the playback start these codes occur: `1008, 2001, 2002, 2003, 3002, 3003, 4001, 4006, 4106, 5103`.
- `count` is the playbacks that stopped with this error code. `errorMessages` holds the messages of the code, each with its `count`, highest first.
- A playback start fails, for example, when the connection of the viewer is poor and the player cannot load enough data. Other causes: a wrong player configuration, a stream without ingest, an initial ABR profile that needs more throughput than the viewer has.
- You cannot compare these errors with `/v2/monitoring/playout/errorcodes` (`getMonitoringPlayoutErrorCodes`): this route counts only errors at the playback start and applies more filters.
- Standard: CTA-2066 Playback Failure Percentage. Difference: the route counts the failures per error code, not the percentage; a failure is a stop with an error in the first 10 seconds after the initialization, a later failure does not count.

### Entries

- One entry per error code, highest `count` first.

### Filters

- With `streams` or `tags`, playbacks without a stream name are not in the answer, because they have no stream.
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). An unknown country gives 400 (E1004, key `countryCode`).

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per error code, highest `count` first.
  errorCode: integer — The error code of the H5Live player.
  count: integer — The playbacks that stopped with this error code at the start.
  errorMessages: array of object — One entry per error message of the code, highest `count` first.
    message: string — The error message of the H5Live player.
    count: integer — The playbacks that stopped with this error message.
```

### Examples

`example`:

```json
{
 "data": [
  {
   "errorCode": 4001,
   "count": 34,
   "errorMessages": [
    {
     "message": "Could not open connection. Timeout reached.",
     "count": 34
    }
   ]
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | a required parameter is missing. |  |
| 400 | 101004 (E1004) | a parameter has an invalid value, for example a date that the route cannot read or a time range that is too long. |  |
| 400 | 101005 (E1005) | a parameter is not allowed on this route, or a list has too many entries. |  |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
