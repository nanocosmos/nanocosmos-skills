# getCombinedPlaytimeBreakdown — Playout and ingest connection seconds per stream, country, city, IP

`GET https://metrics-api.nanostream.cloud/v2/usage/{groupBy}/combined/playtime` · Usage metrics · customer

## Answers

How long were the playout and ingest connections of your organization connected, in seconds, per stream, country, city, IP address or referrer?
Asked as: connection hours per stream, playout ingest hours breakdown, hours per ip referrer

## Use instead

| Need | Route |
|---|---|
| the playout connection time only | `getPlayoutPlaytimeBreakdown` /v2/usage/{groupBy}/playout/playtime |
| the ingest connection time only | `getIngestPlaytimeBreakdown` /v2/usage/{groupBy}/ingest/playtime |
| the playout and ingest bytes per term | `getCombinedBytesBreakdown` /v2/usage/{groupBy}/combined/bytes |
| the top 10 of both directions | `getUsagePlaytimeZoom` /v2/usage/{groupBy}/playtime/zoom |
| the connection time per time bucket | `getUsagePlaytime` /v2/usage/playtime/timeseries |
| the countries on a map | `getWorldUsage` /v2/world/usage |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `BASIC` | Every access token with the claim `metrics` has it. A token without the `metrics` audience gives 403 (E5001). |
| Maximum time range | 31 days; with `groupBy=country` 92 days | A longer time range gives 400 (E1004). |
| Maximum entries | 1000 | Other values of the term are not in the list. |
| Data retention | about 65 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute after the end of the connection | A running connection is not in the answer. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The values come from the accounting data of the nanoStream servers. One accounting document is one playout connection of a viewer (H5Live, MoQ, HLS or RTMP playout) or one ingest connection of an encoder or the Webcaster (RTMP or WebRTC).
- A connection counts only after it ends. It then counts in full in the time range that holds its end. For example, a 24-hour ingest is in the answer only after it ends, 24 hours after its start. Its accounting document arrives within about one minute of the end.
- Thus the answer leaves out running connections. Do not use these values to check that a stream runs.
- The document carries the time of the end of the connection. A connection counts when it ends in the time range.
- The playtime of a connection is its connection time in seconds. This is not the playtime that the H5Live player measures; for that, use `/v2/h5live/playtime/timeseries` (`getH5livePlaytime`).
- `playout.seconds` and `ingest.seconds` are the sums of these seconds per entry, rounded to whole seconds. A side without traffic has `seconds: 0`.

### Entries

- One entry per value of the term `groupBy`. The key of the entry is named like `groupBy`: `stream` the stream name, `country` the alpha-2 country code, `city` the city name, `ip` the IP address of the viewer, the encoder or the Webcaster, `referrer` the URL of the page with the player.
- Another `groupBy` value gives 400 (E1004).
- Sorted by `playout.seconds` plus `ingest.seconds`, descending.
- The values are approximate: each protocol gives its top 1000 entries, the route adds them and keeps the top 1000. An entry outside the top 1000 of one protocol lacks the seconds of that protocol.
- With `groupBy=ip`, the local traffic of the nanoStream servers (thumbnails, recording, replay, motion clips) is listed under the public IP of the server, not under `127.0.0.1`. IPv6 and private addresses of that local traffic are left out.

### Filters

- `countries` takes alpha-2 country codes.
- An unknown country gives 400 (E1004, key `countryCode`). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 1000 when at least one entry has seconds above 0 on one side.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `groupBy` | path | yes | string | `ip`, `stream`, `country`, `city`, `referrer` | The breakdown term. It names the key of each entry and its value: `stream` the stream name, `country` the alpha-2 country code, `city` the city name, `ip` the IP address, `referrer` the URL of the page with the player. |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per value of `groupBy`, sorted by `playout.seconds` plus `ingest.seconds`, descending.
  stream?: string — The stream name.
  country?: string — The alpha-2 country code, for example `DE`.
  city?: string — The city name.
  ip?: string — The IP address.
  referrer?: string — The URL of the page with the player.
  playout: object
    seconds: integer — The summed connection time of the playout connections of the entry, in whole seconds.
  ingest: object
    seconds: integer — The summed connection time of the ingest connections of the entry, in whole seconds.
```

### Examples

`withData` — Playout and ingest connection time per stream (`groupBy=stream`):

```json
{
 "data": [
  {
   "stream": "FoBar-SzB0r",
   "playout": {
    "seconds": 254880
   },
   "ingest": {
    "seconds": 86400
   }
  },
  {
   "stream": "FoBar-Ab1cD",
   "playout": {
    "seconds": 3600
   },
   "ingest": {
    "seconds": 0
   }
  }
 ]
}
```

`noData` — No connection in the time range:

```json
{
 "data": []
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. | Add the parameter. |
| 400 | 101004 (E1004) | `from` or `to` is not a valid date, `to` is not after `from`, or the time range is longer than 31 days (92 days with `groupBy=country`). | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | `groupBy` is not `ip`, `stream`, `city`, `country` or `referrer`. | The key is `invalidTerm`. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | a code in `countries` is not a known alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 403 | 105001 (E5001) | the access token has no `metrics` audience. | Get a token from `/authenticate`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | Send tags that one stream has. |

Also 401, 429, 500, 503, 504: see "Shared errors" in the catalog header.
