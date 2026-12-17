# getUsagePlaytimeZoom — Top playout and ingest connection time by term in seconds

`GET https://metrics-api.nanostream.cloud/v2/usage/{groupBy}/playtime/zoom` · Usage metrics · customer

## Answers

Which IP addresses, streams, countries, cities or referrers use the most playout and ingest connection time, in seconds?
Asked as: top connection time streams, hours by ip referrer, connection time drilldown

## Use instead

| Need | Route |
|---|---|
| the top 1000 of the playout direction | `getPlayoutPlaytimeBreakdown` /v2/usage/{groupBy}/playout/playtime |
| the top 1000 of the ingest direction | `getIngestPlaytimeBreakdown` /v2/usage/{groupBy}/ingest/playtime |
| the bytes | `getUsageBytesZoom` /v2/usage/{groupBy}/bytes/zoom |
| one list per protocol of the playout direction | `getPlayoutPlaytimePerProtocolZoom` /v2/usage/protocol/{groupBy}/playout/playtime/zoom |
| one list per protocol of the ingest direction | `getIngestPlaytimePerProtocolZoom` /v2/usage/protocol/{groupBy}/ingest/playtime/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | Every access token with the claim `metrics` has it. A token without the `metrics` audience gives 403 (E5001). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | 10 per list |  |
| Filter values | at most 50 in `streams` and 5 in `tags` | More give 400 (E1005). |
| Data retention | about 65 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute after the end of the connection | A running connection is not in the answer. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The values come from the accounting data of the nanoStream servers.
- A connection counts only after it ends. It then counts in full in the time range that holds its end. For example, a 24-hour ingest is in the answer only after it ends, 24 hours after its start. Its accounting document arrives within about one minute of the end.
- Thus the answer leaves out running connections. Do not use these values to check that a stream runs.
- `seconds`: the summed connection time of all connections in seconds. This is not the playtime that the H5Live player measures. For that, use `/v2/h5live/playtime/timeseries` (`getH5livePlaytime`).
- The playout entries have the field `playouts`, the ingest entries the field `ingests`.
- With `groupBy=ip`, the local traffic of the nanoStream servers (thumbnails, recording, replay, motion clips) is listed under the public IP of the server, not under `127.0.0.1`. IPv6 and private addresses of that local traffic are left out.

### Entries

- A zoom breaks down one metric by the path value `groupBy`, for example by country.
- `data` has two lists in this order: `playout` and `ingest`. The two lists can have different entries.
- Each list is sorted by the value, descending.

### Filters

- `countries` takes alpha-2 country codes.
- `countries` uses the country of the viewer for playout and the country from which the stream arrives for ingest.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- Without data, the status is 2000 and each `values` list is empty.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `groupBy` | path | yes | string | `ip`, `stream`, `country`, `city`, `referrer` | The breakdown term. It names the key of each entry and its value: `stream` the stream name, `country` the alpha-2 country code, `city` the city name, `ip` the IP address, `referrer` the URL of the page with the player. |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — Two lists: `playout` first, `ingest` second.
  key: string ["playout","ingest"] — The direction of the list.
  breakdownBy: string — The `groupBy` of the request.
  metricName: string — A readable name of the list: "Playout usage" or "Ingest usage".
  values: array of variants — At most 10 entries, sorted by the value, descending.
    variant 1: object
      key: string — The value of `groupBy`, for example the country code.
      playouts: object
        seconds: integer — The playout connection time in seconds of the entry.
    variant 2: object
      key: string — The value of `groupBy`, for example the country code.
      ingests: object
        seconds: integer — The ingest connection time in seconds of the entry.
```

### Examples

`lists` — Countries with playout and ingest:

```json
{
 "data": [
  {
   "key": "playout",
   "breakdownBy": "country",
   "metricName": "Playout usage",
   "values": [
    {
     "key": "DE",
     "playouts": {
      "seconds": 6742544
     }
    },
    {
     "key": "US",
     "playouts": {
      "seconds": 4907531
     }
    }
   ]
  },
  {
   "key": "ingest",
   "breakdownBy": "country",
   "metricName": "Ingest usage",
   "values": [
    {
     "key": "DE",
     "ingests": {
      "seconds": 179280
     }
    }
   ]
  }
 ]
}
```

`noData` — No traffic in the time range:

```json
{
 "data": [
  {
   "key": "playout",
   "breakdownBy": "country",
   "metricName": "Playout usage",
   "values": []
  },
  {
   "key": "ingest",
   "breakdownBy": "country",
   "metricName": "Ingest usage",
   "values": []
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, `to` is not after `from`, or the time range is too long (`userInfo.timeRange`). | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `groupBy` has a value that is not in the list (`userInfo.invalidTerm`). |  |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | Correct the stream name. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 403 | 105001 (E5001) | the access token (the API token) has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token (the API token) is too low. | This route needs the access level `BASIC` or higher. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 429, 500, 503, 504: see "Shared errors" in the catalog header.
