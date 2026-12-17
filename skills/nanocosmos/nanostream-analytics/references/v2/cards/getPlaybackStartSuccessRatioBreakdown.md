# getPlaybackStartSuccessRatioBreakdown — Playback start success ratio in percent per breakdown term

`GET https://metrics-api.nanostream.cloud/v2/playback/start/success/ratio/breakdown/{breakdownTerm}` · Playback start success · customer

## Answers

What was the playback start success ratio in percent per value of a breakdown term, for example per browser or city?
Asked as: start success per browser, start success per city, start success breakdown, playback failure percentage

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the ratio without a breakdown | `getPlaybackStartSuccessRatio` /v2/playback/start/success/ratio/timeseries |
| the breakdown of each selected stream | `getPlaybackStartSuccessRatioPerStreamBreakdown` /v2/playback/start/success/ratio/streams/breakdown/{breakdownTerm} |
| the error codes per value of the term | `getPlaybackStartErrorsBreakdown` /v2/playback/start/errors/breakdown/{breakdownTerm} |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | 300 for `country`, 100 for `stream`, 100 for `city`, 10 for `browser`, 100 for `browserVersion`, 10 for `os`, 100 for `osVersion`, 50 for `playerVersion`, 100 for `referrer`, 100 for `initialAbrProfile`, 2 for `faststart`, 10 for `mediaPlaybackApi`, 100 for `ip` | The entries are the values with the most playback starts. |
| Data retention | about 31 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | 4 to 5 minutes | The answer has no data for the last 4 to 5 minutes, including the current minute. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- `error.count`: the playbacks that stop with an error in the first 10 seconds after the initialization of the playback. A stop after a pause and a new start does not count.
- `playbackStart.count`: all playbacks of the entry, with or without an error.
- `startSuccessRatio.percent`: `100 * (playbackStart.count - error.count) / playbackStart.count`, rounded to 2 decimals.
- `playbackStartProportion.percent`: the share of `playbackStart.count` in the playback starts of all entries of the answer, in percent. It changes with the time range and the filter.
- A playback start fails, for example, when the connection of the viewer is poor and the player cannot load enough data. Other causes: a wrong player configuration, a stream without ingest, an initial ABR profile that needs more throughput than the viewer has.
- You cannot compare these errors with `/v2/monitoring/playout/errorcodes` (`getMonitoringPlayoutErrorCodes`): this route counts only errors at the playback start and applies more filters.
- Standard: CTA-2066 Playback Failure Percentage. Difference: the route gives the complement, the success ratio; a failure is a stop with an error in the first 10 seconds after the initialization, a later failure does not count.

### Entries

- One entry per value of `breakdownTerm`, in `key`. `breakdownBy` repeats the term.
- `breakdownTerm=country` gives `country` and `alpha2` instead of `key`. `browserVersion` adds `browser`, `osVersion` adds `os`.
- A playback without a value for the term is not in the answer.

### Filters

- `streams` or `tags` together with `countries` give 400 (E1005).
- With `streams` or `tags`, playbacks without a stream name are not in the answer, because they have no stream.
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). An unknown country gives 400 (E1004, key `countryCode`).

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `breakdownTerm` | path | yes | string | `stream`, `country`, `city`, `ip`, `browser`, `browserVersion`, `os`, `osVersion`, `referrer`, `playerVersion`, `initialAbrProfile`, `mediaPlaybackApi`, `faststart` | The term that breaks down the playback starts. `key` in each entry is one value of this term; `stream`: the stream name; `country`: the alpha-2 country code of the viewer in `alpha2` and the country name in `country`, instead of `key`; `city`: the city name of the viewer; `ip`: the IP address of the viewer; `browser`: the browser name, for example `Chrome`; `browserVersion`: the browser version, for example `154.0.0.0`. `browser` gives the browser name; `os`: the operating system name, for example `Android`; `osVersion`: the operating system version, for example `10`. `os` gives the operating system name; `referrer`: the URL of the web page with the player; `playerVersion`: the H5Live player version, for example `5.0.11`; `initialAbrProfile`: the index of the ABR profile that the player started with, `0` for the first profile. Only ABR playbacks have a value; `mediaPlaybackApi`: the playback API of the H5Live player: `mse`, `default`, `moq` or `hls`; `faststart`: `true` or `false`, the fast start setting of the player configuration. Only playbacks with the setting have a value. `country` reads the totals per country. With `countries`, the answer holds only these countries. A playback without a value for the term is not in the answer. Another value gives 400 with E1004. Example: `"browser"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
breakdownBy?: string — The breakdown term of the entries, the value of `breakdownTerm` in the path.
data: array of object — One entry per value of the breakdown term.
  key?: one of 3 variants — The value of the breakdown term, for example `Chrome` for `breakdownTerm=browser`.
    variant 1: string
    variant 2: number
    variant 3: boolean
  browser?: string — The browser of the version in `key`.
  os?: string — The operating system of the version in `key`.
  country?: string — The country name.
  alpha2?: string — The alpha-2 country code.
  error: object
    count: integer — The playbacks that stop with an error in the first 10 seconds after the initialization of the playback.
  playbackStart: object
    count: integer — All playbacks of the entry, with or without an error.
  playbackStartProportion: object
    percent: number — The share of `playbackStart.count` in the playback starts of all entries of the answer, in percent, rounded to 2 decimals.
  startSuccessRatio: object
    percent: number — `100 * (playbackStart.count - error.count) / playbackStart.count`, rounded to 2 decimals.
```

### Examples

`example`:

```json
{
 "breakdownBy": "browser",
 "data": [
  {
   "key": "Chrome",
   "error": {
    "count": 34
   },
   "playbackStart": {
    "count": 1275
   },
   "playbackStartProportion": {
    "percent": 1.383
   },
   "startSuccessRatio": {
    "percent": 97.3
   }
  }
 ]
}
```

With `format=csv` the answer is `text/csv`.

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | a required parameter is missing. |  |
| 400 | 101004 (E1004) | a parameter has an invalid value, for example a date that the route cannot read or a time range that is too long. |  |
| 400 | 101005 (E1005) | a parameter is not allowed on this route, or a list has too many entries. |  |
| 404 | 103001 (E3001) | a stream in `streams` does not exist, or it belongs to another organization. | `userInfo.stream` names it, `userInfo.reason` is set for another organization. Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | `userInfo.tag` names it. Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | The answer has no `userInfo`. Send tags that one stream has. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
