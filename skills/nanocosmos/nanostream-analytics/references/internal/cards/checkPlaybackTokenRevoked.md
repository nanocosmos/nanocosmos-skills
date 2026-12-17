# checkPlaybackTokenRevoked — Revocation state of one playback token

`GET https://metrics-api.nanostream.cloud/v2/playback/token/revoked/check/{jti}` · Playback tokens · internal

## Answers

Did your organization revoke one playback token, by its JWT ID (`jti`), through this API?
Asked as: is token revoked, revocation state one token, token check by jti

For up to 100 tokens in one request, use `POST /v2/playback/token/revoked/check` (`checkPlaybackTokenListRevoked`).

## Use instead

| Need | Route |
|---|---|
| Before: get the `jti` of a token in `tokenPayload.jti` | `getTokenPlaybackDetails` /v2/usage/token/playback/details |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |

### Metric

- `revoked` is `true` only for a token that your organization revoked with `/v2/playback/token/revoke` (`revokePlaybackToken`) in the last 14 days.
- After 14 days, and for a token that was revoked in a different way, `revoked` is `false`.
- An unknown `jti` also gives `revoked: false`.

### Entries

- `data` holds `jti` and `revoked` for the one token.

### Without data

- The status is always 1000.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `jti` | path | yes | string |  | The JWT ID (`jti` claim) of the playback token. Example: `"token-id-12345"` |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  jti: string — The JWT ID from the request.
  revoked: boolean — `true` when your organization revoked the token with `/v2/playback/token/revoke` (`revokePlaybackToken`) in the last 14 days.
```

### Examples

`revoked` — Revoked token:

```json
{
 "data": {
  "jti": "token-id-12345",
  "revoked": true
 }
}
```

`notRevoked` — Token that is not revoked:

```json
{
 "data": {
  "jti": "token-id-67890",
  "revoked": false
 }
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 403, 429: see "Shared errors" in the catalog header.
