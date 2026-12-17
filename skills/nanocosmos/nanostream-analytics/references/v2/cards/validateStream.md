# validateStream — Check one stream name against your organization

`GET https://metrics-api.nanostream.cloud/v2/filters/validate/stream` · Filtering · customer

## Answers

Is one stream name a known stream of your organization, and when was the stream created?
Asked as: stream exists, check stream name, stream created date, unknown stream

For a metric route with `streams`, you do not need this route: such a route rejects an unknown stream with 404 (E3001).

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | A token without the `metrics` audience gives 403 (E5001). |
| Filter values | exactly one in `stream` | Without `stream`, the route gives 400 (E1002). A second `stream` gives 400 (E1005). A value without the format of a stream name gives 400 (E1004). |

### Metric

- The route asks the stream service at the time of the request. It does not read metric data.
- A stream name starts with the 5-character hash of the organization that owns the stream.
- A stream name with the hash of another organization gets `valid: false` and `reason: NOT_FOUND`. The route does not tell if that stream exists.
- A deleted stream of your organization gets `valid: true`.
- A stream name that your organization sets itself, without a stream in the stream service, gets `valid: true` without `created`.

### Entries

- `data.valid` tells if the stream is a stream of your organization. `data.created` is the creation time, only with `valid: true` and only when the stream service knows the stream. `data.reason` gives the cause of a failed check.

### Without data

- A failed check is not an error. The status is 1000, `data.valid` is `false` and `data.reason` gives the cause.
- The status is never 2000.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `stream` | query | yes | string | pattern `^[0-9a-zA-Z]{5}-[0-9a-zA-Z_]{5,}$` | Exactly one stream name. Example: `"FoBar-SzB0r"` |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object — The result of the check.
  valid: boolean — `true` when the stream name is a stream of your organization.
  created?: string (date-time) — The creation time of the stream, as the stream service gives it.
  reason?: string ["NOT_FOUND","NOT_IN_TIME_RANGE"] — The cause of `valid: false`.
```

### Examples

`valid` — Stream of your organization:

```json
{
 "data": {
  "valid": true,
  "created": "2026-03-14T15:44:00.000Z"
 }
}
```

`notFound` — Unknown stream name:

```json
{
 "data": {
  "valid": false,
  "reason": "NOT_FOUND"
 }
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `stream` is missing or empty. | The key in `userInfo` is `stream`. |
| 400 | 101005 (E1005) | `stream` occurs more than one time. | The key in `userInfo` is `stream`. |
| 400 | 101004 (E1004) | the value of `stream` does not have the format of a stream name. | The key in `userInfo` is `streamName`. |
| 403 | 105001 (E5001) | the token has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the token is too low. | This route needs the access level `BASIC` or higher. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |
| 503 | 104043 (E4043) | the stream check failed twice. | Wait the number of seconds in the `Retry-After` header (10 to 30), then send the request again. A repeated request is cheap: the API keeps the creation date of each found stream for an hour. |

Also 401, 429: see "Shared errors" in the catalog header.
