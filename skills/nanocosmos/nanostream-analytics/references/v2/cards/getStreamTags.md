# getStreamTags — Stream tags of your organization

`GET https://metrics-api.nanostream.cloud/v2/filters/tags` · Filtering · customer

## Answers

Which stream tags of your organization can you send as the `tags` filter?
Asked as: stream tags, available tags, tags filter values

Send a tag as `tags=fooTag` to a metric route.

## Use instead

| Need | Route |
|---|---|
| the country codes | `getFilterCountries` /v2/filters/countries |
| the event IDs of the H5Live player | `getFilterEvents` /v2/filters/events |
| the playtime of the streams with a tag | `getH5livePlaytime` /v2/h5live/playtime/timeseries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | The access token needs the `metrics` audience. |

- The list holds the tags that were used in the last 90 days.

### Entries

- One entry per tag, sorted alphabetically.

### Without data

- Without a tag, the status is 2000 and `data` is an empty list.

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: array of string — The tag names, sorted alphabetically.
```

### Examples

`tags` — Tags found:

```json
{
 "data": [
  "barTag",
  "fooTag"
 ]
}
```

`noData` — No tag in the last 90 days:

```json
{
 "data": []
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | a required parameter is missing. |  |
| 400 | 101004 (E1004) | a parameter has an invalid value, for example a date that the route cannot read or a time range that is too long. |  |
| 400 | 101005 (E1005) | a parameter is not allowed on this route, or a list has too many entries. |  |
| 403 | 105001 (E5001) | the access token (the API token) has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token (the API token) is too low. | This route needs the access level `BASIC` or higher. |

Also 401, 429: see "Shared errors" in the catalog header.
