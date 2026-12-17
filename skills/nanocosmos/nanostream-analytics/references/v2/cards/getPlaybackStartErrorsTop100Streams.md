# getPlaybackStartErrorsTop100Streams — Playback start errors of the top 100 streams per code

`GET https://metrics-api.nanostream.cloud/v2/playback/start/errors/streams/top100` · Playback start errors · customer

## Answers

Which of your streams had the most playback start errors in a time range, with the error codes of each stream?
Asked as: most start errors streams, worst streams start errors, top failing streams, playback failure percentage

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the errors of selected streams | `getPlaybackStartErrorsPerStream` /v2/playback/start/errors/streams |
| the errors per browser, city or another term | `getPlaybackStartErrorsBreakdown` /v2/playback/start/errors/breakdown/{breakdownTerm} |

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

- The 100 streams with the most playback start errors in the time range, highest error count first. `values` holds the error codes of the stream, highest `count` first.

### Filters

- The route takes no filter. `streams`, `tags` or `countries` give 400 (E1005).
- Playbacks without a stream name are not in the answer, because they have no stream. The routes without `streams` and `tags` count them.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — The 100 streams with the most playback start errors, highest error count first.
  stream: string — The stream name.
  values: array of object — One entry per error code, highest `count` first.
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
   "stream": "FoBar-SzB0r",
   "values": [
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

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
