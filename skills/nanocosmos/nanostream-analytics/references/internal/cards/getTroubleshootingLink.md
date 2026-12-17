# getTroubleshootingLink — Dashboard link to the ingest troubleshooting of one stream

`GET https://metrics-api.nanostream.cloud/v2/redirect/troubleshooting` · Access token · internal

## Answers

Which link opens the ingest troubleshooting of one stream in the analytics dashboard, without a second login?
Asked as: troubleshooting link, dashboard deep link, open troubleshooting stream

## Use instead

| Need | Route |
|---|---|
| the publishes of the stream in this API | `getPublishes` /v2/publish |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | The access token needs the `metrics` audience. |
| Filter values | exactly one in `streams` | Without `streams`, the route gives 400 (E1002). More names or `tags` give 400 (E1005). An unknown stream gives 404 (E3001). |

- No official support. The route is for the handover from the cloud dashboard to the analytics dashboard.
- `timestamp` is required, a positive integer. Without it, the route gives 400 (E1002). It sets the minute that the troubleshooting shows. The dashboard shows the 15 minutes before this minute in the 24 hours before the next full hour.
- Each request makes a new single-use token. The token stays valid for 5 minutes and works once.

### Entries

- The answer has only `redirectLink`. It opens the login page of the analytics dashboard with the single-use token as `token`. The host of the link is the host of the request.
- The dashboard sends the token to `GET /authenticate` (`authenticateSingleUseToken`). It gets the access token of the user who asked for the link, and the target link.

### Without data

- The route always gives a link. The answer has no `statusCode`.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `streams` | query | yes | array of string | min 1; max 1 items | Exactly one stream name. |
| `timestamp` | query | yes | integer | min 1 | The time to troubleshoot, in Unix seconds. Example: `1761220800` |
| `alertId` | query | no | string |  | The ID of an alert of the stream. Example: `"728643317236"` |

## Response 200

Shape of the answer (`?` = optional); the answer has no envelope keys.

```
redirectLink: string — The login link of the analytics dashboard with the single-use token as `token`.
```

### Examples

`example`:

```json
{
 "redirectLink": "https://metrics.nanostream.cloud/tokenLogin?token=3f9c2a7e5b1d4c8a"
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `streams` is missing. | `userInfo` key: `streams`. |
| 400 | 101002 (E1002) | `timestamp` is missing or is not a positive integer. | `userInfo` key: `timestamp`. |
| 400 | 101005 (E1005) | `streams` has more than one stream name. | `userInfo` key: `streams`. |
| 400 | 101005 (E1005) | the request has `tags`. | This route does not take tags. `userInfo` key: `tags`. |
| 400 | 101004 (E1004) | the stream name does not start with 5 characters and a dash. | `userInfo` key: `streams`. |
| 403 | 105001 (E5001) | the access token (the API token) has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token (the API token) is too low. | This route needs the access level `BASIC` or higher. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 404, 429: see "Shared errors" in the catalog header.
