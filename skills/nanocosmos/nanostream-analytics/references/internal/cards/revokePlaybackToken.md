# revokePlaybackToken — Revoke one playback token of your organization

`POST https://metrics-api.nanostream.cloud/v2/playback/token/revoke` · Playback tokens · internal

## Answers

How do you revoke one playback token (JWT) of your organization at the token service?
Asked as: revoke token, block playback token, invalidate jwt

For the revocation state only, use `GET /v2/playback/token/revoked/check/{jti}` (`checkPlaybackTokenRevoked`). For a revocation without this API, use `POST /api/v1/splay/revoke` of the nanocosmos Cloud Token Service. This route has no official support.

## Use instead

| Need | Route |
|---|---|
| Before: get the full token in `data.jwt` | `getPlaybackTokenByJti` /v2/playback/token/details/{jti} |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |

- The route changes data. It revokes the token at the token service.
- One token per request. `token` in the body is the full JWT. A missing or invalid value gives 400 (E1004). A body that is not valid JSON gives 400 (E1006).

### Metric

- What changes:
- The token service revokes the token. This API has no route that cancels a revocation.
- The API then records the `jti` of the token for your organization for 14 days. In this time, `/v2/playback/token/revoked/check` (`checkPlaybackTokenListRevoked`) and `/v2/playback/token/revoked/check/{jti}` (`checkPlaybackTokenRevoked`) give `revoked: true`.
- When the token service accepts a second revocation of the same token, the 14 days do not start again.
- When the token service rejects the token, the API records nothing. The error comes from the token service, and `error.userInfo.issue` has its message.
- With 500 and `104011` (E4011), the token service revoked the token, but the API did not record it. The check routes then give `revoked: false`.

### Entries

- On success, the status is 1000 and the answer has no `data`.

### Without data

- The status is always 1000. A rejected token gives an error, not an empty answer.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `token` | body | yes | string | e.g. `<playback-jwt>` | The full playback token (JWT) to revoke. |

## Response 200

The answer has only `statusCode` and `statusInfo`, no `data`.

### Examples

`example`:

```json
{}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101004 (E1004) | `token` is missing, empty or not a string. | `error.userInfo.token` tells the fix. |
| 400 | 101004 (E1004) | the token is not a JWT or has no `jti` claim. | `error.userInfo.token` is `Could not extract JTI from token.` The API checks this before it calls the token service, so the token is not revoked. |
| 400 | 101006 (E1006) | the body is not valid JSON. |  |
| 400 | 104055 (E4055) | the token service does not accept the token for revocation. |  |
| 400 | 104058 (E4058) | the token service cannot verify the token. |  |
| 400 | 104059 (E4059) | the token service answers that the token is not a valid JWT. |  |
| 400 | 104053 (E4053) | the token service answers that the stream does not belong to your organization. |  |
| 400 | 104057 (E4057) | the token service cannot read the JWT signing key. |  |
| 400 | (other) | the token service rejects the request with its own code, for example `101002` (E1002) or `101005` (E1005); `error.userInfo.issue` has its message. |  |
| 401 | 105011 (E5011) | without `userInfo`, the access token is invalid, expired or missing: get a new token from `/authenticate`. | With `error.userInfo.issue`, the token service rejects a token of the request: get a new access token and send the request again. |
| 401 | 105012 (E5012) | the access token is invalid, expired or missing; no `userInfo`. | Get a new token from `/authenticate`. |
| 401 | 104060 (E4060) | the token service rejects a token of the request; `error.userInfo.issue` has its message. | Get a new access token from `/authenticate` and send the request again. |
| 401 | 104063 (E4063) | the token service rejects a token of the request; `error.userInfo.issue` has its message. | Get a new access token from `/authenticate` and send the request again. |
| 401 | 102021 (E2021) | the token service rejects a token of the request; `error.userInfo.issue` has its message. | Get a new access token from `/authenticate` and send the request again. |
| 403 | 105001 (E5001) | the access token has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token is too low. | This route needs the access level `FULL` or higher. |
| 403 | 104056 (E4056) | the playback token does not belong to your organization. |  |
| 403 | 104054 (E4054) | the audience of the token does not agree with the token service. |  |
| 403 | 104064 (E4064) | the token service answers that your organization does not use secure playback tokens. |  |
| 500 | 104011 (E4011) | the token service revoked the token, but the API did not record the revocation. | `error.userInfo.token` is `Failed to mark token as revoked.` The token stays revoked. A new request can fail at the token service. |
| 500 | 104051 (E4051) | the token service cannot process the token. | `error.userInfo.issue` has its message. |
| 500 | 104001 (E4001) | the token service did not answer correctly. | Only this generic error has no `userInfo`. Send the request again later. |

Also 429: see "Shared errors" in the catalog header.
