# getSecurePlaybackToken — One-hour H5Live playback token for one stream

`GET https://metrics-api.nanostream.cloud/v2/playback/token` · Playback tokens · internal

## Answers

Which playback token (JWT) lets the H5Live player play one stream of your organization with secure playback?
Asked as: playback token for player, secure playback jwt, one hour player token

For a playback token without this API, use `POST /api/v1/splay` of the nanocosmos Cloud Token Service. This route has no official support.

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Filter values | exactly one in `streams` | Without `streams`, the route gives 400 (E1002). More names or `tags` give 400 (E1005). An unknown stream gives 404 (E3001). |

- The token is valid for 1 hour from the time of the request.

### Metric

- The API gets the token from the Cloud Token Service with the API key of your organization.
- Each request makes a new token. The API does not keep the token.
- The API sends the stream name as the group ID (`groupid`) of the token.
- The token has these properties:
- `revocable` is `true`. To revoke the token, send it as `token` to `/v2/playback/token/revoke` (`revokePlaybackToken`).
- `forceDisconnect` is `true`. The token service stops an active playback when the token expires.
- The API makes sure that the stream exists and belongs to your organization before it asks for the token.

### Entries

- The answer has no `statusCode`, `statusInfo` or `data`. It has only `token` and `stream`.
- Put the token into the player configuration as `source.entries[].h5live.security.jwtoken`.

### Without data

- When your organization does not use secure playback, the status is 200 and `token` is `null`. The player then needs no token.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |

## Response 200

Shape of the answer (`?` = optional); the answer has no envelope keys.

```
token: string, nullable — The playback token (JWT), valid for 1 hour.
stream: string — The stream name from `streams`.
```

### Examples

`securedOrganization` — Organization with secure playback:

```json
{
 "token": "<playback-jwt>",
 "stream": "FoBar-SzB0r"
}
```

`notSecured` — Organization without secure playback:

```json
{
 "token": null,
 "stream": "FoBar-SzB0r"
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `streams` is missing. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | `streams` has more than one stream name. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | the request has `tags`. | This route does not take tags. `userInfo` key: `tags`. |
| 400 | 101004 (E1004) | the stream name does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 400 | 104053 (E4053) | the token service answers that the stream does not belong to your organization. | `error.userInfo.issue` has its message. |
| 400 | (other) | the token service rejects the request with its own code, for example `101004` (E1004) or `104058` (E4058); `error.userInfo.issue` has its message. |  |
| 401 | 105011 (E5011) | the access token is invalid, expired or missing; no `userInfo`. | Get a new token from `/authenticate`. |
| 401 | 105012 (E5012) | the access token is invalid, expired or missing; no `userInfo`. | Get a new token from `/authenticate`. |
| 401 | 102021 (E2021) | the token service rejects the API key of your organization; `error.userInfo.issue` has its message. | A new access token does not solve this. Contact nanocosmos. |
| 404 | 103001 (E3001) | the stream belongs to another organization. | `error.userInfo` has `reason` and `stream`. |
| 404 | 103001 (E3001) | the stream does not exist. | `error.userInfo.stream` has the stream name. |
| 404 | 102011 (E2011) | the organization of the stream does not exist. |  |
| 500 | 104051 (E4051) | the token service cannot make the token. | `error.userInfo.issue` has its message. |
| 500 | 104001 (E4001) | the token service did not answer correctly. | Send the request again later. |
| 500 | 104041 (E4041) | the stream check did not get a correct answer. | Send the request again later. |
| 500 | 104042 (E4042) | the stream check did not get a correct answer. | Send the request again later. |

Also 403, 429: see "Shared errors" in the catalog header.
