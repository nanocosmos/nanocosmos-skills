# checkPlaybackTokenListRevoked — Revocation state of up to 100 playback tokens

`POST https://metrics-api.nanostream.cloud/v2/playback/token/revoked/check` · Playback tokens · internal

## Answers

Did your organization revoke up to 100 playback tokens, by their JWT ID (`jti`), through this API?
Asked as: check many tokens revoked, revocation state list, bulk token check

For one token, use `GET /v2/playback/token/revoked/check/{jti}` (`checkPlaybackTokenRevoked`).

## Use instead

| Need | Route |
|---|---|
| Before: get the `jti` of a token in `tokenPayload.jti` | `getTokenPlaybackDetails` /v2/usage/token/playback/details |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum entries | 100 in `jtis` | More give 400 (E1005). |

- `jtis` is a list of objects with a string `jti`. Another shape gives 400 (E1004). A body that is not valid JSON gives 400 (E1006).
- The route does not change data. It uses `POST` only to take the list in the body.

### Metric

- `revoked` is `true` only for a token that your organization revoked with `/v2/playback/token/revoke` (`revokePlaybackToken`) in the last 14 days.
- After 14 days, and for a token that was revoked in a different way, `revoked` is `false`.

### Entries

- `data` has one entry per entry of `jtis`, in the order of the request, with `jti` and `revoked`.

### Without data

- The status is always 1000. An empty `jtis` list gives an empty `data` list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `jtis[]` | body | yes | array of object |  | The tokens to check. Each entry is an object with the JWT ID of one token in `jti`. A plain string is not a valid entry. |
| `jtis[].jti` | body | yes | string | e.g. `token-id-12345` | The JWT ID (`jti` claim) of the playback token. |

Example body:

```json
{
 "jtis": [
  {
   "jti": "token-id-12345"
  },
  {
   "jti": "token-id-67890"
  }
 ]
}
```

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per entry of `jtis`, in the order of the request.
  jti: string — The JWT ID from the request.
  revoked: boolean — `true` when your organization revoked the token with `/v2/playback/token/revoke` (`revokePlaybackToken`) in the last 14 days.
```

### Examples

`twoTokens` — One revoked token, one token that is not revoked:

```json
{
 "data": [
  {
   "jti": "token-id-12345",
   "revoked": true
  },
  {
   "jti": "token-id-67890",
   "revoked": false
  }
 ]
}
```

`empty` — Empty jtis list:

```json
{
 "data": []
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101004 (E1004) | `jtis` is missing or is not a list of objects with a string `jti`. |  |
| 400 | 101005 (E1005) | `jtis` has more than 100 entries. |  |
| 400 | 101006 (E1006) | the body is not valid JSON. | This error has no `userInfo`. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 403, 429: see "Shared errors" in the catalog header.
