# getFilterEvents — Player event IDs for the events filter

`GET https://metrics-api.nanostream.cloud/v2/filters/events` · Filtering · customer

## Answers

Which event IDs of the H5Live player can you send as the `events` filter of the metric routes?
Asked as: event ids, player events list, events filter values

Send an event ID as `events` to a metric route, for example `events=fooEvent`. The event ID is the property `eventId` of the [H5Live player configuration](https://docs.nanocosmos.net/docs/nanoplayer/nanoplayer_player_metrics). Set it in the player to get event IDs. An event ID belongs to a player instance, not to a stream. One stream can have several event IDs, and one event ID can cover several streams.

## Use instead

| Need | Route |
|---|---|
| the stream tags | `getStreamTags` /v2/filters/tags |
| the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | The access token needs the `metrics` audience. |
| Maximum time range | 31 days | A longer time range gives 400 (E1004), `userInfo` key `timeRange`. |
| Maximum entries | 1000 event IDs | A list cut at 1000 has no flag. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- `from` and `to` are required. Without one of them, the route gives 400 (E1002).
- The answer is JSON only. The route ignores `format=csv`.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Entries

- The source is the events of the H5Live player, also of MoQ playbacks. The event IDs of the Webcaster are not in this list.
- The list holds the 1000 event IDs with the most player events in the time range.
- The event IDs are free text that the customer sets. Some are long strings, for example a number and a date.
- The list is sorted in code-unit order: digits, then upper case, then lower case.

### Filters

- `streams` combine with OR. `tags` combine with AND. The filters combine with AND.
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- When no event has data in the time range, the status is 2000 and `data` is an empty list. Extend the time range or remove a filter.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of string — The event IDs, sorted in code-unit order.
```

### Examples

`withData` — Three event IDs in code-unit order:

```json
{
 "data": [
  "1767225600-2026-01-01",
  "FooEvent",
  "fooEvent"
 ]
}
```

`noData` — No player event in the time range:

```json
{
 "data": []
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is longer than 31 days. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 403 | 105001 (E5001) | the access token (the API token) has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token (the API token) is too low. | This route needs the access level `BASIC` or higher. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 429, 500, 503, 504: see "Shared errors" in the catalog header.
