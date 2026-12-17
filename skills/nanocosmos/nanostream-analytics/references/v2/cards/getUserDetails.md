# getUserDetails — Token users with the most play duration in seconds

`POST https://metrics-api.nanostream.cloud/v2/usage/user/details` · Usage metrics · customer

## Answers

Which `user` claims of playback tokens had the most play duration in the time range, and from where?
Asked as: top token users, user claim playtime, who watched by user, token users

That route reads player events, not the token. The route needs no player configuration.

## Use instead

| Need | Route |
|---|---|
| the viewer IP addresses with the most play duration | `getIpDetails` /v2/usage/ip/details |
| the playback tokens with their payload | `getTokenPlaybackDetails` /v2/usage/token/playback/details |
| the playbacks and player events of one viewer | `searchPlaybacks` /v2/playback/search |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 3 days | A longer time range gives 400 (E1004). |
| Maximum entries | 100 | Other users are not in the list. |
| Data retention | about 31 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- Playbacks from IP addresses that are excluded for your organization, for example your own servers, do not count.
- `concurrency=true` adds `concurrency` to each entry. The request takes longer.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The source is the playback stats of the H5Live player (H5Live and MoQ playbacks) that the nanoStream servers record about every 60 seconds of playback.
- One value is the play duration of one STATS event, in seconds. Only values from 1 to below 90 seconds count.
- `durationSum` is the sum of these values in whole seconds. `durationAvg` is `durationSum` divided by `sessionCount`, rounded to 2 decimals.
- `sessionCount`, `streamCount`, `tokenCount` and `ipCount` are distinct counts: exact up to about 3000 distinct values, above that with an error in the order of 1 %.
- Each `top…` list has at most 10 entries, sorted by the number of events, descending. `topStreams` has at most 10 streams, sorted by `durationSum`, descending.
- `topCountries` holds country names, for example `Germany`. `topTokens` holds the `jti` claims of the playback tokens. `topIPs` holds viewer IP addresses.
- `streamStart` is the time of the first STATS event minus 60 seconds, `streamEnd` the time of the last STATS event. Both are ISO 8601 with milliseconds, UTC. They describe the playbacks, not the stream.
- `concurrency` is present only with `concurrency=true`: the maximum over 10-minute buckets of the play seconds in the bucket divided by the time span that the playbacks cover in the bucket, at most 600 seconds. About the number of playbacks at the same time, rounded to 2 decimals.

### Entries

- One entry per `user` claim of the playback token, per organization, sorted by `durationSum`, descending. At most 100 entries.
- Only playbacks with a token that sets `user` count. `user` is the claim value, `orgaHash` your organization.

### Filters

- The query parameters `streams` and `countries` each combine their values with OR. `tags` combine with AND. The filters combine with AND.
- The query parameter `countries` takes alpha-2 country codes only. An unknown code there gives 400 (E1004). The body filter `countries` takes a code or a country name.
- The request body adds filters by stream, IP, `jti`, referrer, country, provider, user and tag. The values of one body filter combine with OR. A non-empty body `streams` or `tags` replaces the query parameter of the same name. The other body filters combine with the query filters with AND.
- A body filter `ips`, `jtis`, `referrers`, `countries`, `providers` or `users` with a wrong type, or with an entry over 1000 characters, gives 400 (E1006). A body `streams` or `tags` that is not a list of strings gives 400 (E1004). An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 1000 when at least one entry has play duration above 0.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |
| `concurrency` | query | no | boolean |  | Set `true` to add `concurrency` to each entry. Example: `true` |
| `streams[]` | body | no | array of string |  | Stream names. Only playbacks of these streams count. |
| `ips[]` | body | no | array of string |  | Viewer IP addresses. |
| `jtis[]` | body | no | array of string |  | The `jti` claims of playback tokens. |
| `referrers[]` | body | no | array of string |  | URLs of the page with the player. |
| `countries[]` | body | no | array of string |  | Alpha-2 country codes such as `DE` or country names such as `Germany`. |
| `providers[]` | body | no | array of string |  | Internet service provider names, as in `topProviders`. |
| `users[]` | body | no | array of string |  | The `user` claims of playback tokens. |
| `tags[]` | body | no | array of string |  | Stream tags. Only playbacks of streams with all these tags count. Get the tags from `/v2/filters/tags` (`getStreamTags`). |

Example body:

```json
{
 "streams": [
  "FoBar-SzB0r"
 ],
 "users": [
  "viewer-4711"
 ]
}
```

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per `user` claim, sorted by `durationSum`, descending.
  user: string — The `user` claim of the playback token.
  orgaHash: string — The organization of the user.
  durationSum: integer — The summed play duration of the STATS events of the entry, in whole seconds.
  durationAvg: number — `durationSum` divided by `sessionCount`, in seconds, rounded to 2 decimals.
  sessionCount: integer — The number of distinct playbacks of the entry.
  streamCount: integer — The number of distinct streams of the entry.
  topProviders: array of string — The internet service providers with the most STATS events of the entry, at most 10, descending.
  topCountries: array of string — The country names with the most STATS events of the entry, for example `Germany`, at most 10, descending.
  topReferrers: array of string — The URLs of the pages with the player with the most STATS events of the entry, at most 10, descending.
  topAgents: array of string — The user agents with the most STATS events of the entry, at most 10, descending.
  streamStart: string (date-time) — The time of the first STATS event of the entry minus 60 seconds, ISO 8601 with milliseconds, UTC.
  streamEnd: string (date-time) — The time of the last STATS event of the entry, ISO 8601 with milliseconds, UTC.
  concurrency?: number — About the number of playbacks of the entry at the same time, rounded to 2 decimals.
  tokenCount: integer — The number of distinct playback tokens of this user.
  topTokens: array of string — The `jti` claims of the playback tokens with the most STATS events of this user, at most 10, descending.
  ipCount: integer — The number of distinct viewer IP addresses of this user.
  topIPs: array of string — The viewer IP addresses with the most STATS events of this user, at most 10, descending.
  topStreams: array of object — The streams with the most play duration of this user, at most 10, sorted by `durationSum`, descending.
    streamName: string — The stream name.
    durationSum: integer — The summed play duration of the STATS events of the stream, in whole seconds.
    durationAvg: number — `durationSum` divided by `sessionCount`, in seconds, rounded to 2 decimals.
    sessionCount: integer — The number of distinct playbacks of the stream.
    streamStart: string (date-time) — The time of the first STATS event of the stream minus 60 seconds, ISO 8601 with milliseconds, UTC.
    streamEnd: string (date-time) — The time of the last STATS event of the stream, ISO 8601 with milliseconds, UTC.
    tokenCount: integer — The number of distinct playback tokens of the stream.
```

### Examples

`withData` — One user with playbacks of one stream:

```json
{
 "data": [
  {
   "user": "viewer-4711",
   "orgaHash": "FoBar",
   "durationSum": 3764271,
   "durationAvg": 12847.34,
   "sessionCount": 293,
   "streamCount": 1,
   "tokenCount": 14,
   "ipCount": 3,
   "topProviders": [
    "Foo Bar Telecom"
   ],
   "topCountries": [
    "Germany"
   ],
   "topReferrers": [
    "https://www.example.com"
   ],
   "topAgents": [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
   ],
   "topTokens": [
    "a1B2c3D4"
   ],
   "topIPs": [
    "203.0.113.82",
    "203.0.113.83"
   ],
   "streamStart": "2026-01-01T08:00:00.000Z",
   "streamEnd": "2026-01-01T20:30:00.000Z",
   "concurrency": 12.4,
   "topStreams": [
    {
     "streamName": "FoBar-SzB0r",
     "durationSum": 3764271,
     "durationAvg": 12847.34,
     "sessionCount": 293,
     "tokenCount": 14,
     "streamStart": "2026-01-01T08:00:00.000Z",
     "streamEnd": "2026-01-01T20:30:00.000Z"
    }
   ]
  }
 ]
}
```

`noData` — No STATS event with a `user` claim in the time range:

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
| 400 | 101004 (E1004) | `from` or `to` is not a valid date, `to` is not after `from`, or the time range is longer than 3 days. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | the query parameter `countries` holds an unknown alpha-2 code. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101004 (E1004) | the body `streams` or `tags` is not a list of strings. | The key is `streams` or `tags`. Send a list of strings. |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101006 (E1006) | a body filter `ips`, `jtis`, `referrers`, `countries`, `providers` or `users` is not a list of strings, or an entry has more than 1000 characters. | The key is the name of the filter. Send a list of strings. |
| 404 | 103001 (E3001) | a stream in `streams` (query or body) does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` (query or body) does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | Send fewer or other tags. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
