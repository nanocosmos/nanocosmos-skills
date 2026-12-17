# getFilterCountries — Country codes for the countries filter

`GET https://metrics-api.nanostream.cloud/v2/filters/countries` · Filtering · customer

## Answers

Which country codes can you send as the `countries` filter of the metric routes?
Asked as: country codes, available countries, countries filter values

Send the value of `filterValue` as `countries` to a metric route, for example `countries=DE`.

## Use instead

| Need | Route |
|---|---|
| the stream tags | `getStreamTags` /v2/filters/tags |
| the event IDs of the H5Live player | `getFilterEvents` /v2/filters/events |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | The access token needs the `metrics` audience. |

- The route takes no parameters. It ignores `from`, `to` and `format`.
- The Live Captions routes do not take `countries`.

### Entries

- The list is static. It holds every country known to the service and does not depend on your data or on a time range.
- The list has 249 entries.
- The entries are sorted by `countryName` in code-unit order. A name with a special first letter, for example `Åland Islands`, is at the end.
- `filterValue` is the ISO 3166-1 alpha-2 code in upper case. A filter also takes the code in lower case: `de` is `DE`.

### Without data

- The route always has data. The status is always 1000.

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per country, sorted by `countryName` in code-unit order. 248 entries.
  countryName: string — The country name, for example `Germany`.
  filterValue: string — The ISO 3166-1 alpha-2 country code in upper case.
```

### Examples

`withData` — Two of the 249 countries:

```json
{
 "data": [
  {
   "countryName": "Austria",
   "filterValue": "AT"
  },
  {
   "countryName": "Germany",
   "filterValue": "DE"
  }
 ]
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 403 | 105001 (E5001) | the access token (the API token) has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token (the API token) is too low. | This route needs the access level `BASIC` or higher. |

Also 401, 429: see "Shared errors" in the catalog header.
