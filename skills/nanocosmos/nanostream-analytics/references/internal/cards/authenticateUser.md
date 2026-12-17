# authenticateUser — Access token for email and password

`POST https://metrics-api.nanostream.cloud/authenticate` · Access token · internal

## Answers

Which access token belongs to your email and password?
Asked as: login, access token, authenticate, get token, token lifetime

Every other route needs this token: send the `token` of the answer in the header `x-access-token`.

## Limits

- The route needs no access token.
- The email and the password are the login of your nanoStream Cloud account (bintu dashboard).
- The request body needs `email` and `password` as strings that are not empty. A missing or empty value, or a value that is not a string, gives 422 (E1007).
- A request body that is not valid JSON gives 400 (E1006).
- A wrong email or password gives 401 (E2002). A disabled organization gives 404 (E2011).
- A login with the same email and password within 10 minutes returns the same token.

### Answer

- `token` is the access token (JWT). It is valid until `expires` (UTC). Get a new token with a new login when it expires.
- `accessLevel` is the access level of the token: `NONE` 0, `BASIC` 1, `FULL` 2, `PREMIUM` 3, `ADMIN` 4. Each route names the level it needs.
- `aud` lists the audiences of the token. The metric routes need `metrics`.
- `organization` holds the name and the hash of your organization.
- The token expires after 24 hours. For a token that lasts up to 365 days, create it with `POST /bintu/token` of the [nanocosmos Cloud Token Service](https://api.nanostream.cloud/docs/token/#operation/Create%20a%20token%20for%20the%20bintu%20services): put `metrics` in `aud` and the end time in `exp`.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `email` | body | yes | string | e.g. `alerts@example.com` | The email of your account. It must not be empty. |
| `password` | body | yes | string | e.g. `secretFooBar` | The password of your account. It must not be empty. |

## Response 200

Shape of the answer (`?` = optional); the answer has no envelope keys.

```
token: string — The access token (JWT).
expires: string (date-time) — The expiry of the token in ISO 8601, UTC.
isAdmin: boolean
organization: object
  name: string — The organization name.
  hash: string — The organization hash.
accessLevel: object
  name: string ["NONE","BASIC","FULL","PREMIUM","ADMIN"] — The access level name.
  code: integer [0,1,2,3,4] — The access level code: 0 NONE, 1 BASIC, 2 FULL, 3 PREMIUM, 4 ADMIN.
aud: array of string — The audiences of the token.
```

### Examples

`withToken` — Login with the access level FULL:

```json
{
 "token": "eyJhbGciOiJSUzI1NiJ9.eyJoYXNoIjoiRm9CYXIifQ.signature",
 "expires": "2026-01-01T14:14:14.600Z",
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
 ]
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101006 (E1006) | the backend cannot parse the request body. | `error.message` holds the cause from the parser. Send a valid JSON object with `email` and `password`. |
| 401 | 102002 (E2002) | the login service does not accept the email and password. | `error.userInfo.user` can hold the text of the login service. Correct the email or the password. |
| 404 | 102011 (E2011) | the organization is not enabled. | Contact sales@nanocosmos.net. |
| 422 | 101007 (E1007) | the request body is empty. | Summary: "Invalid credentials: A request body with email and password is required." |
| 422 | 101007 (E1007) | `email` is missing or empty. | Summary: "Invalid credentials: A request body with the property 'email' is required." |
| 422 | 101007 (E1007) | `password` is missing or empty. | Summary: "Invalid credentials: A request body with the property 'password' is required." |
| 422 | 101007 (E1007) | `email` or `password` is not a string. | Summary: "Invalid credentials: The properties 'email' and 'password' must be strings." |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 429: see "Shared errors" in the catalog header.
