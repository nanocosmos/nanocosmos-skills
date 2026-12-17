# getPlaybackTokenByJti — Payload and JWT of one playback token

`GET https://metrics-api.nanostream.cloud/v2/playback/token/details/{jti}` · Playback tokens · internal

## Answers

Which decoded payload and which full JWT does one playback token have, by its JWT ID (`jti`), from the playbacks in a time range?
Asked as: token payload by jti, full jwt of token, decode playback token

## Use instead

| Need | Route |
|---|---|
| the playback statistics of many tokens | `getTokenPlaybackDetails` /v2/usage/token/playback/details |
| Before: get the `jti` of a token in `tokenPayload.jti` | `getTokenPlaybackDetails` /v2/usage/token/playback/details |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 3 days | A longer time range gives 400 (E1004). |
| Data retention | about 31 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `jti` takes an exact value. `*`, `a*` or a leading `<` or `>` gives 400 (E1004).
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The route looks for H5Live and MoQ playbacks of your organization with this `jti` between `from` and `to`. It takes the payload from the newest playback in the time range.
- The payload fields have a default value when the claim is missing in the token:
- A text field is an empty string, and a list is an empty list.
- `iat`, `exp` and `nbf` are `1970-01-01T00:00:00Z`.
- `forceDisconnect` and `revocable` are `false`.

### Entries

- `data.jwt` is the full token, `data.tokenPayload` the decoded payload.
- To revoke the token, send `data.jwt` as `token` to `/v2/playback/token/revoke` (`revokePlaybackToken`). When `data.jwt` is an empty string, you cannot revoke the token through this API.

### Without data

- Without a playback of the token in the time range, the status is 2000 and `data` is an empty object.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `jti` | path | yes | string |  | The JWT ID (`jti` claim) of the playback token, as an exact value. Example: `"token-id-12345"` |
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: object — All keys are optional.
  jwt?: string — The full playback token (JWT).
  tokenPayload?: object — The decoded payload of the playback token.
    jti: string — The JWT ID of the token.
    sub: string — The subject of the token.
    iat: string (date-time) — The issue time of the token, UTC, without milliseconds.
    exp: string (date-time) — The expiry time of the token, UTC, without milliseconds.
    nbf: string (date-time) — The time from which the token is valid, UTC, without milliseconds.
    aud: array of string — The audiences of the token.
    tag: string — The `tag` claim of the token.
    user: string — The `user` claim of the token.
    domain: string — The domain that the token allows.
    ip: string — The IP address that the token allows.
    streams: array of string — The stream names that the token allows.
    orgahash: string — The organization hash in the token.
    forceDisconnect: boolean — The `forceDisconnect` claim of the token.
    revocable: boolean — The `revocable` claim of the token.
    cust: object — The custom claim of the token.
      raw: string — The value as it is in the token.
      decoded: string — The Base64-decoded value of `raw`, as UTF-8 text.
```

### Examples

`token` — Token found:

```json
{
 "data": {
  "jwt": "<playback-jwt>",
  "tokenPayload": {
   "jti": "token-id-12345",
   "sub": "user123",
   "iat": "2026-03-14T15:00:00Z",
   "exp": "2026-03-14T16:00:00Z",
   "nbf": "2026-03-14T15:00:00Z",
   "aud": [
    "splay"
   ],
   "tag": "fooTag",
   "user": "user123",
   "domain": "example.com",
   "ip": "",
   "streams": [
    "FoBar-SzB0r"
   ],
   "orgahash": "FoBar",
   "forceDisconnect": true,
   "revocable": true,
   "cust": {
    "raw": "dXNlcjEyMw==",
    "decoded": "user123"
   }
  }
 }
}
```

`noData` — No playback of the token in the time range:

```json
{
 "data": {}
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. |  |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is before or the same as `from`, or `to` is more than 3 days after `from`. |  |
| 400 | 101004 (E1004) | `jti` contains `*` or starts with `<` or `>`. | `error.userInfo.jti` names it. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
