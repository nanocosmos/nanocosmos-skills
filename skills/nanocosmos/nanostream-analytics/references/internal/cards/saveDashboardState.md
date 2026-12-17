# saveDashboardState — Save the dashboard state of your organization

`PUT https://metrics-api.nanostream.cloud/v2/dashboard/state` · Dashboard state · internal

## Answers

How do you save the dashboard state of your organization on top of the version that you read?
Asked as: save dashboard state, store dashboard layout, update dashboard tabs

Get the current version from `GET /v2/dashboard/state` (`getDashboardState`). This route is for the nanoStream Cloud dashboard and has no official support.

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | A lower access level gives 403 (E5002). |

- The route changes data. It replaces the saved state of your organization.
- The body is at most 256 KB as JSON. A larger body gives 413 (E1020).
- `version` in the body is the version that you read. When the saved state has another version, the route gives 409 (E1018) and saves nothing.
- One save per organization at a time. A second save in the same moment gives 409 (E1019) with a `Retry-After` header of 1 second.
- After a failed write, the route refuses each save of your organization for up to 10 seconds with 409 (E1019).
- The state store is set per environment. Without a store or without the lock service, the route gives 503 (E4072).

### Metric

- What changes:
- The route stores `state` as the new state of your organization. The API does not read its content.
- The new version is `version` plus 1. `updatedAt` is the time of the save.
- With 409 (E1018), another client saved first. Get the state again, apply your change and save with the new version.

### Entries

- `data` has the new `version` and `updatedAt`, not the state.

### Without data

- The status is always 1000. A save that the route refuses gives an error, not an empty answer.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `version` | body | yes | integer | e.g. `3` | The version that you read from `GET /v2/dashboard/state`. 0 for the first save. |
| `state` | body | yes | object | e.g. `[object Object]` | The JSON document of the dashboard. An object, not a list. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  version: integer — The new version, the sent `version` plus 1.
  updatedAt: string (date-time) — The time of the save, ISO 8601 with milliseconds, UTC.
```

### Examples

`example`:

```json
{
 "data": {
  "version": 4,
  "updatedAt": "2026-11-06T09:05:00.000Z"
 }
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101004 (E1004) | `version` is not a whole number from 0, or `state` is not an object. | `error.userInfo.body` shows the expected body. |
| 400 | 101006 (E1006) | the body is not valid JSON. |  |
| 403 | 105001 (E5001) | the access token has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token is too low. | This route needs the access level `BASIC` or higher. |
| 409 | 101018 (E1018) | the saved state has another version than `version` in the body. | `error.userInfo.version` names the saved version. Get the state again and save with that version. |
| 409 | 101019 (E1019) | another save of your organization runs, or a write failed in the last 10 seconds. | Wait the number of seconds in the `Retry-After` header, then send the request again. |
| 413 | 101020 (E1020) | the body is larger than 256 KB. | `error.userInfo.body` names the limit. Save a smaller state. |
| 500 | 104071 (E4071) | the state store gave an error or did not answer in 2 seconds. | The write can still arrive. Get the state again before the next save. |
| 503 | 104072 (E4072) | this environment has no state store, or the lock service does not answer. | Wait the number of seconds in the `Retry-After` header (5 to 10), then send the request again. |

Also 401, 429: see "Shared errors" in the catalog header.
