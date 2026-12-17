# authenticateSingleUseToken — Access token for a single-use token of a dashboard link

`GET https://metrics-api.nanostream.cloud/authenticate` · Access token · internal

## Answers

Which access token belongs to a single-use token that a dashboard link carries?
Asked as: single use token login, dashboard link token, exchange single use token

For a login with email and password, use `POST /authenticate` (`authenticateUser`).

## Limits

- No access token needed. The route is for the handover between nanocosmos dashboards, for example from the cloud dashboard to the analytics dashboard. It has no official support.
- The backend creates a single-use token when a dashboard asks for a link to another dashboard. The token stays valid for 5 minutes.
- A token works once. The backend deletes it after the first successful call.
- An unknown, used or expired token gives 401 (E5011).

### Answer

- The same keys as `POST /authenticate`, plus `link`: the target link that the dashboard opens.
- `token` is the access token of the user who asked for the link.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `singleUseToken` | query | yes | string |  | The single-use token from the dashboard link. Example: `"3f9c2a7e5b1d4c8a"` |

## Response 200

Shape of the answer (`?` = optional); the answer has no envelope keys.

```
token: string — The access token.
expires: string (date-time) — The expiry of the token in ISO 8601, UTC.
isAdmin: boolean
organization: object
  name: string
  hash: string
accessLevel: object
  name: string ["NONE","BASIC","FULL","PREMIUM","ADMIN"]
  code: integer [0,1,2,3,4]
aud: array of string
link: string — The target link that the dashboard opens.
```

### Examples

`example`:

```json
{
 "token": "eyJhbGciOiJSUzI1NiJ9.eyJoYXNoIjoiRm9CYXIifQ.signature",
 "expires": "2026-01-01T14:14:14.000Z",
 "isAdmin": false,
 "organization": {
  "name": "FoBar",
  "hash": "FoBar"
 },
 "accessLevel": {
  "name": "FULL",
  "code": 2
 },
 "aud": [
  "metrics"
 ],
 "link": "https://metrics.nanostream.cloud/troubleshooting?stream=FoBar-SzB0r"
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 401 | 105011 (E5011) | the single-use token is unknown, used or expired. | Ask the dashboard for a new link. |
