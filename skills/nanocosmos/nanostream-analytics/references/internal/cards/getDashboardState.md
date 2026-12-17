# getDashboardState — Saved dashboard state of your organization

`GET https://metrics-api.nanostream.cloud/v2/dashboard/state` · Dashboard state · internal

## Answers

Which dashboard state did your organization save, and at which version is it?
Asked as: dashboard state, saved dashboard layout, dashboard tabs and panels

To save a state, use `PUT /v2/dashboard/state` (`saveDashboardState`). This route is for the nanoStream Cloud dashboard and has no official support.

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | A lower access level gives 403 (E5002). |

- One state per organization. The route takes no query parameter and no time range.
- The state store is set per environment. Without a store, the route gives 503 (E4072).
- One request to the store takes at most 2 seconds. A slower store gives 500 (E4071).

### Metric

- The state is one JSON document that the dashboard writes. The API stores `state` as it is and does not read its content.
- `version` counts the saves of your organization. Send it back with the next save.

### Entries

- `data` is one object with `version`, `updatedAt` and `state`.

### Without data

- The status stays 1000. An organization without a saved state has `version` 0, `updatedAt` `null` and an empty `state`.

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  version: integer — The number of saves. 0 without a saved state.
  updatedAt: string (date-time), nullable — The time of the last save, ISO 8601 with milliseconds, UTC.
  state: object — The JSON document of the dashboard, as it was saved.
```

### Examples

`savedState` — A saved state at version 3:

```json
{
 "data": {
  "version": 3,
  "updatedAt": "2026-11-06T09:00:00.000Z",
  "state": {
   "tabs": []
  }
 }
}
```

`noState` — No saved state:

```json
{
 "data": {
  "version": 0,
  "updatedAt": null,
  "state": {}
 }
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 403 | 105001 (E5001) | the access token has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token is too low. | This route needs the access level `BASIC` or higher. |
| 500 | 104071 (E4071) | the state store gave an error, did not answer in 2 seconds, or holds an object that is not a dashboard state. | Send the request again later. |
| 503 | 104072 (E4072) | this environment has no state store. | The answer has a `Retry-After` header (5 to 10 seconds). |

Also 401, 429: see "Shared errors" in the catalog header.
