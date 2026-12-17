# Analytics API v2 3.0.0 — catalog

How to read: select the operation in the tables below by its summary and the "Asked as" words, then read `cards/<operationId>.md` for its parameters, limits, response and errors. This header holds what every route shares; a card does not repeat it. A shared sentence about `interval`, `format` or `events` applies to a route when the card lists that parameter.

## Status codes

Every answer carries `statusCode` and `statusInfo`:

| Status code | Label | Meaning |
| ----------- | ----- | ------- |
| 1000 | OK | Success, the time range has data. |
| 2000 | NO DATA | Success, but the time range has no data. `statusInfo` is `No data available`. |
| 2001 | NO ALERTS | Success, but no stream has an alert or advice. Only the routes that list alerts give it, in place of 2000. `statusInfo` is `No alerts/advices available`. |

A route that answers per stream, tag or country gives 1000 when at least one requested entry has data, and lists the entries without data in `streamsWithoutData`, `tagsWithoutData` or `countriesWithoutData`. A route that adds all selected streams into one answer has no such list; each route says which applies. The status is 2000 only when no requested entry has data.
An answer without data is HTTP 200 with status 2000, or 2001 on the routes that list alerts. The API never sends 204, and `data` is never `null`.
An error answer carries `error.errorCode`, for example `101004`; the route descriptions write it as E1004. `error.userInfo` names the wrong parameter.

## Time ranges

`from` and `to` take ISO 8601 or Unix time in seconds, UTC; the backend applies an offset such as `+02:00`. `from` is inclusive, `to` is exclusive: the route uses the data before `to`. For a full period, send the start of the next period at 00:00:00 as `to`: the next day, the next Monday, the 1st of the next month, 1 January of the next year. Example: October 2026 is `from=2026-10-01T00:00:00Z` and `to=2026-11-01T00:00:00Z`. `to=2026-10-31T23:59` ends the range at 23:59 and leaves out the last minute of the month.
The backend rounds `from` down and `to` up to the full minute. Only `interval=30seconds` and the routes without `interval` take the values to the second.
`Limits:` of each route gives the maximum time range; the `interval` parameter gives the shorter maximum of a small interval. A longer time range gives 400 (E1004). `to` equal to or before `from` gives 400 (E1004).
A time series has one bucket per `interval`, oldest first. `timestamp` is the start of the bucket as Unix time in seconds, UTC; `timestampAsString` is the same time in ISO 8601 with milliseconds. The error code and stop reason time series of H5Live and MoQ give `timestamp` in milliseconds. The first bucket starts at the calendar interval that contains `from`. A `week` bucket starts on Monday.

## Filters

`streams`, `tags`, `countries` and `events` select the data. Without `streams` and `tags`, the route uses all streams of your organization.
`streams`, `countries` and `events` each combine their values with OR. `tags` combine with AND: the route takes the streams that have all tags. The filters combine with AND.
`streams` takes up to 50 names, `tags` up to 5 tags; more give 400 (E1005). An unknown stream gives 404 (E3001), an unknown tag 404 (E3002), tags without a common stream 404 (E1010).
Get the values from `/v2/filters/tags` (`getStreamTags`), `/v2/filters/countries` (`getFilterCountries`) and `/v2/filters/events` (`getFilterEvents`); the stream names come from the bintu API.
Send a list as a repeated key: `streams=a&streams=b`. Each route says which filters it takes; a filter that the route does not take gives 400 (E1005).
`groupby` and `zoomMetric` take one value; a repeated key gives 400 (E1004). A nested value such as `countries[0][x]=1` gives 400 (E1004).

## Counts, bytes and time

The usage routes, the world routes and the player routes measure different things.

| Group | Value | Counts | Minimum duration | Location |
| ----- | ----- | ------ | ---------------- | -------- |
| Usage routes (`/v2/usage/…`) | bytes or seconds | every connection of every protocol | none | not needed |
| World map, bytes (`/v2/world/usage`) | bytes | every connection of every protocol | none | connections with a country |
| World map, playbacks and publishes (`/v2/world/playoutIngest`) | count | distinct players and sessions, ingest connections | above 1 second | connections with a country |
| Player routes (`/v2/h5live/…`, `/v2/moq/…`, `/v2/abr/…`) | ratios, seconds, counts | events of the player | per route | not needed |

A connection is one accounting document. A playback is one distinct player in the time range.
A player that connects several times is several connections and one playback.

## Data retention

nanoStream keeps the data of each source only for a limited time. The limit depends on the source and moves forward every day.
When the time range of a request starts before the data of its source is complete, the answer contains `dataRetention` after `statusInfo`:

```json
"dataRetention": {
  "completeFrom": "2026-08-08T00:00:00.000Z",
  "possiblyIncompleteRange": { "from": "2026-08-01T00:00:00.000Z", "to": "2026-08-08T00:00:00.000Z" }
}
```

- `completeFrom`: from this time on, the data of the source is complete with respect to the retention.
- `possiblyIncompleteRange`: the part of your time range before `completeFrom`. Values in this part can be missing or too low. They can also be complete, for example after a re-import.
- Without `dataRetention`, the retention does not limit your time range. The concurrent viewer routes and the hourly usage routes keep their data and never send it.
- `dataRetention` does not show an outage of a data source.
- A CSV answer adds the rows `data complete from` and `possibly incomplete from` to its header block.

The sources, the routes that read them and the age from which the data is complete. The value moves forward every day; the route names it in its `Limits:` as `Data retention`.

| Source | Routes | Complete data |
| ------ | ------ | ------------- |
| Player events | H5Live, MoQ, ABR, World map, Playbacks, the event filter | about 45 days |
| Webcaster events | Webcaster | about 45 days |
| RTMP stats of the ingest servers | RTMP ingest, token and user details | about 31 days |
| Accounting | Usage, World map usage and playout/ingest, Publishes | about 65 days |
| Alerts | Alerting history and analysis | about 60 days |
| Playback start, main | Playback start success and errors | about 90 days |
| Playback start, breakdown | the `breakdown` routes of playback start | about 31 days |
| Live Captions | Live Captions | about 60 days |
| Hourly usage | hourly, history and last month usage | from 2021 on, no deletion |
| Concurrent viewers | Viewers | from 2022 on, no deletion |

## Data delay

Each source writes its data with a delay: a raw event arrives seconds after it happened, an aggregated minute some minutes after it ended.
When the time range of a request ends after the last complete minute of its source, the answer contains `dataDelay` after `statusInfo` (and after `dataRetention`):

```json
"dataDelay": { "completeUntil": "2026-10-28T12:30:00.000Z" }
```

- `completeUntil`: data before this time is complete with respect to the delay. A bucket that ends at or before this time is complete; a later bucket can still be empty or too low.
- The time is measured when the answer is built. An answer from the cache keeps the time of its build, so the object always describes the data next to it.
- When the service cannot measure the delay, `completeUntil` is the start of your time range and the answer is not cached. Send the request again a minute later.
- Without `dataDelay`, the delay does not limit your time range.
- A CSV answer adds the row `data complete until` to its header block.

The sources and when a minute of their data is complete. The route names the delay in its `Limits:` as `Delay`.

| Source | Minute complete |
| ------ | --------------- |
| Player, Webcaster and RTMP events, accounting | about 45 seconds after its end |
| Concurrent viewers | about 4 minutes after its start |
| Alerts | about 4.5 minutes after its start |
| Playback start | about 5 minutes after its end |
| Live Captions | at its end |

## Response envelope

The envelope keys are `statusCode` and `statusInfo` (see "Status codes"), and on some routes `dataRetention` and `dataDelay`. Most JSON answers carry the envelope next to `data`; a few have no envelope or no `data`. The section `Response` of each card names the envelope keys of its answer and shows the other keys.

## Shared errors

More than half of the routes share these errors. A card names them in its line `Also …`. A card that lists the same HTTP code in its own `Errors` table uses its own rows for that code.

### 401

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 401 | 105012 (E5012) | the access token is missing. | Send it in the header `x-access-token`. |
| 401 | 105011 (E5011) | the access token is malformed or expired. | Get a new token from `/authenticate` (`authenticateUser`). |

### 403

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 403 | 105001 (E5001) | the access token (the API token) has no `metrics` audience. | Get a token from `/authenticate`. |
| 403 | 105002 (E5002) | the access level of the access token (the API token) is too low. | This route needs the access level `FULL` or higher. |

### 429

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 429 | (gateway) | no API error code; the body is the plain text `Too Many Requests`. | Wait the number of seconds in the `Retry-After` header, then send the request again. Send requests one after another, not in large parallel bursts. |
| 429 | (gateway) | in a browser, the gateway also stops the CORS preflight (`OPTIONS`), each preflight counts, and the answer has no CORS headers. | Browser code sees a network error, not status 429, and cannot read `Retry-After`. |

### 500

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 500 | 104022 (E4022) | the data source sent an error. |  |
| 500 | 104024 (E4024) | the data source could not read all parts of the data. |  |
| 500 | 104025 (E4025) | the data source sent an HTTP error. |  |
| 500 | 1040xx (E40xx) | another internal error, for example `104001` (E4001). | Send the request again later. |

### 503

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 503 | 104027 (E4027) | the data request queue is full. | Wait the number of seconds in the `Retry-After` header (10 to 30), then send the request again. Send requests one after another, not in large parallel bursts. |

### 504

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 504 | 104021 (E4021) | the data request ran into a timeout. | Wait the number of seconds in the `Retry-After` header (30 to 60), then send the request again. |

## Shared sentences

These sentences stand on every route of their kind; the cards leave them out.

Filters:

- Without `streams` and `tags`, the route uses all streams of your organization.
- `streams`, `countries` and `events` each combine their values with OR. `tags` combine with AND. The filters combine with AND.
- `streams` and `countries` each combine their values with OR. `tags` combine with AND. The filters combine with AND.

Time range:

- `from` and `to` take ISO 8601 or Unix time in seconds, UTC. Without `from` or `to`, the route gives 400 (E1002).
- `from` is inclusive, `to` is exclusive: the route uses the data before `to`. The backend rounds `from` down and `to` up to the full minute. For a full period, send the start of the next period at 00:00:00 as `to`: the next day, the next Monday, the 1st of the next month, 1 January of the next year. Example: October 2026 is `from=2026-10-01T00:00:00Z` and `to=2026-11-01T00:00:00Z`. `to=2026-10-31T23:59` ends the range at 23:59 and leaves out the last minute of the month.
- With `30seconds`, the route takes `from` and `to` to the second. With a longer interval, it rounds `from` down and `to` up to the full minute.
- `to` equal to or before `from` gives 400 (E1004).
- `interval` is required. Without it, the route gives 400 (E1002).
- `format=csv` gives the answer as `text/csv`.
- No CSV export: the route has no `format` parameter.

Buckets:

- `timestamp` is the start of the bucket as Unix time in seconds, UTC. `timestampAsString` is the same time in ISO 8601 with milliseconds.
- The first bucket starts at the calendar interval that contains `from`, so it can start before `from`. It holds only the data from `from` on. A `week` bucket starts on Monday.
- All times are UTC.
- Player events arrive within about one minute.

Without data:

- The status is 2000 and `data` is an empty list. Extend the time range or remove a filter.

## Access token

Login with your email and password to get access token

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `authenticateUser` | POST `/authenticate` | Access token for email and password | login, access token, authenticate, get token, token lifetime |

## Filtering

Get lists of available filterings

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getFilterCountries` | GET `/v2/filters/countries` | Country codes for the countries filter | country codes, available countries, countries filter values |
| `getFilterEvents` | GET `/v2/filters/events` | Player event IDs for the events filter | event ids, player events list, events filter values |
| `getStreamTags` | GET `/v2/filters/tags` | Stream tags of your organization | stream tags, available tags, tags filter values |
| `validateStream` | GET `/v2/filters/validate/stream` | Check one stream name against your organization | stream exists, check stream name, stream created date, unknown stream |

## Usage metrics

Bytes and connection time of all connections of your streams, in time buckets or per stream, country, IP address, referrer, token or protocol. Every connection counts. A connection counts in the time bucket of its end, not while it runs. Thus these routes do not show whether a stream runs now. For that, use `/v2/monitoring/ingest/bitrate/timeseries` (`getMonitoringIngestBitrate`) or `/v2/alerting/ingest` (`getIngestAlerts`).

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getUsageBytes` | GET `/v2/usage/bytes/timeseries` | Playout and ingest traffic per time bucket in bytes | traffic over time, playout traffic, ingest traffic, gbytes per day, billing traffic |
| `getUsagePlaytime` | GET `/v2/usage/playtime/timeseries` | Playout and ingest connection time per time bucket in seconds | connection hours over time, playout hours, ingest hours, usage hours, billing hours |
| `getHourlyUsageBytes` | GET `/v2/usage/hourly/bytes/timeseries` | Long-range playout and ingest traffic per time bucket in bytes | traffic older 65 days, long range traffic, hourly usage bytes |
| `getHourlyUsagePlaytime` | GET `/v2/usage/hourly/playtime/timeseries` | Long-range playout and ingest connection time per bucket in seconds | hours older 65 days, long range connection hours, hourly usage playtime |
| `getIngestBytesBreakdown` | GET `/v2/usage/{groupBy}/ingest/bytes` | Ingest bytes per stream, country, city, IP or referrer | ingest traffic per stream, ingest bytes per ip, upload traffic breakdown |
| `getIngestPlaytimeBreakdown` | GET `/v2/usage/{groupBy}/ingest/playtime` | Ingest connection seconds per stream, country, city, IP or referrer | ingest hours per stream, broadcast hours per ip, upload connection time breakdown, streams with ingest |
| `getPlayoutBytesBreakdown` | GET `/v2/usage/{groupBy}/playout/bytes` | Playout bytes per stream, country, city, IP or referrer | playout traffic per stream, delivered bytes per country, download traffic breakdown, gbytes per stream |
| `getPlayoutPlaytimeBreakdown` | GET `/v2/usage/{groupBy}/playout/playtime` | Playout connection seconds per stream, country, city, IP or referrer | playout hours per stream, viewing hours per country, delivery connection time breakdown |
| `getCombinedBytesBreakdown` | GET `/v2/usage/{groupBy}/combined/bytes` | Playout and ingest bytes per stream, country, city, IP, referrer | traffic per stream, bytes country city ip, playout ingest traffic breakdown, gbytes per referrer |
| `getCombinedPlaytimeBreakdown` | GET `/v2/usage/{groupBy}/combined/playtime` | Playout and ingest connection seconds per stream, country, city, IP | connection hours per stream, playout ingest hours breakdown, hours per ip referrer |
| `getUsageLastMonth` | GET `/v2/usage/lastmonth` | Playout and ingest traffic of the previous month in bytes | last month traffic, previous month usage, monthly bill volume |
| `getIpDetails` | POST `/v2/usage/ip/details` | Viewer IP addresses with the most play duration in seconds | top viewer ips, ip addresses most playtime, who watched most, viewer ip details |
| `getTokenPlaybackDetails` | POST `/v2/usage/token/playback/details` | Playback tokens with the most play duration in seconds | top playback tokens, token usage, jwt tokens most playtime, token payload |
| `getUserDetails` | POST `/v2/usage/user/details` | Token users with the most play duration in seconds | top token users, user claim playtime, who watched by user, token users |
| `getUsageHistoryBytes` | GET `/v2/usage/history/bytes/timeseries` | Playout and ingest bytes over up to 10 years | usage history, traffic per month, yearly traffic, long term usage |
| `getPlayoutBytesPerProtocol` | GET `/v2/usage/protocol/playout/bytes/timeseries` | Playout bytes per streaming protocol over time | playout traffic per protocol, h5live moq bytes, delivery bytes by protocol |
| `getPlayoutPlaytimePerProtocol` | GET `/v2/usage/protocol/playout/playtime/timeseries` | Playout connection time per protocol in seconds over time | playout hours per protocol, viewing time by protocol, playout split by protocol |
| `getIngestBytesPerProtocol` | GET `/v2/usage/protocol/ingest/bytes/timeseries` | Ingest bytes per streaming protocol over time | ingest traffic per protocol, rtmp srt webrtc bytes, upload bytes by protocol |
| `getIngestPlaytimePerProtocol` | GET `/v2/usage/protocol/ingest/playtime/timeseries` | Ingest connection time per protocol in seconds over time | ingest hours per protocol, broadcast time by protocol, ingest split by protocol |
| `getPlayoutBytesPerProtocolZoom` | GET `/v2/usage/protocol/{groupBy}/playout/bytes/zoom` | Top playout bytes per protocol by term | top playout per protocol, playout bytes protocol drilldown |
| `getPlayoutPlaytimePerProtocolZoom` | GET `/v2/usage/protocol/{groupBy}/playout/playtime/zoom` | Top playout connection time per protocol by term in seconds | top playout hours protocol, playout time protocol drilldown |
| `getIngestBytesPerProtocolZoom` | GET `/v2/usage/protocol/{groupBy}/ingest/bytes/zoom` | Top ingest bytes per protocol by term | top ingest per protocol, ingest bytes protocol drilldown |
| `getIngestPlaytimePerProtocolZoom` | GET `/v2/usage/protocol/{groupBy}/ingest/playtime/zoom` | Top ingest connection time per protocol by term in seconds | top ingest hours protocol, ingest time protocol drilldown |
| `getUsageBytesZoom` | GET `/v2/usage/{groupBy}/bytes/zoom` | Top playout and ingest bytes by term | top traffic streams, traffic by ip referrer, bytes drilldown |
| `getUsagePlaytimeZoom` | GET `/v2/usage/{groupBy}/playtime/zoom` | Top playout and ingest connection time by term in seconds | top connection time streams, hours by ip referrer, connection time drilldown |

## Viewer metrics

Access your viewer metric data

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getConcurrentViewersTimeseries` | GET `/v2/viewers/concurrent/timeseries` | Maximum concurrent viewers per time bucket | concurrent viewers, peak viewers, ccu, simultaneous viewers, audience size |
| `getConcurrentViewersZoom` | GET `/v2/viewers/concurrent/{breakdownTerm}/zoom` | Maximum and average concurrent viewers by stream or country | concurrent viewers per stream, peak viewers by country, most watched streams |

## World map metrics

Values per country, from the location of the viewer or of the encoder. A connection or event without a location is not in them. See "Counts, bytes and time" in the introduction.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getWorldPlayoutIngest` | GET `/v2/world/playoutIngest` | Number of playbacks and publishes per country | playbacks per country, publishes per country, audience map, viewers by country |
| `getWorldBufferingRatio` | GET `/v2/world/buffering/ratio` | Buffering ratio per country in percent | buffering per country, buffering map, where buffering happens, stalled time percentage |
| `getWorldLatency` | GET `/v2/world/latency` | Mean latency per country in seconds | latency per country, latency map, where latency is high |
| `getWorldPlaytime` | GET `/v2/world/playtime` | Mean playtime per country in seconds | playtime per country, watch time map, where viewers watch longest |
| `getWorldUsage` | GET `/v2/world/usage` | Playout and ingest bytes per country | traffic per country, bytes map, usage per country, bandwidth by country |
| `getWorldAbrPlaytime` | GET `/v2/world/abr/playtime` | Playtime per country, device type and ABR profile in seconds | abr playtime per country, abr profile map, mobile desktop abr playtime |
| `getWorldAbrViewer` | GET `/v2/world/abr/viewer` | Distinct players and mean playtime (seconds) per country and ABR profile | abr viewers per country, distinct players profile map, abr audience map |
| `getWorldAbrSwitches` | GET `/v2/world/abr/switches` | Number of ABR profile switches per country and quality level | abr switches per country, quality switches map, abr switch map |
| `getWorldPlayoutIngestZoom` | GET `/v2/world/playoutIngest/{breakdownTerm}/zoom` | Playback and publish count per term in one country | playbacks one country, top streams in country, viewers drilldown country |
| `getWorldBufferingRatioZoom` | GET `/v2/world/buffering/ratio/{breakdownTerm}/zoom` | Buffering ratio in percent per term in one country | buffering one country, worst buffering in country, stalled time percentage |
| `getWorldLatencyZoom` | GET `/v2/world/latency/{breakdownTerm}/zoom` | Mean latency in seconds per term in one country | latency one country, highest latency in country |
| `getWorldPlaytimeZoom` | GET `/v2/world/playtime/{breakdownTerm}/zoom` | Mean playtime in seconds per term in one country | playtime one country, longest playtime in country |
| `getWorldUsageZoom` | GET `/v2/world/usage/{breakdownTerm}/zoom` | Playout and ingest bytes per term in one country | traffic one country, top traffic in country, usage drilldown country |
| `getWorldAbrPlaytimeZoom` | GET `/v2/world/abr/playtime/{breakdownTerm}/zoom` | ABR profile playtime in seconds per term in one country | abr playtime one country, abr profile drilldown country |
| `getWorldAbrViewerZoom` | GET `/v2/world/abr/viewer/{breakdownTerm}/zoom` | Unique viewers per ABR profile and term in one country | abr viewers one country, unique viewers drilldown country |
| `getWorldAbrSwitchesZoom` | GET `/v2/world/abr/switches/{breakdownTerm}/zoom` | ABR switches per quality level and term in one country | abr switches one country, quality level drilldown country |

## Live Captions metrics

Access your Live Captions usage metric data

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getCaptionsUptimeTimeseries` | GET `/v2/captions/usage/timeseries` | Live Captions uptime per service over time in seconds | captions uptime, live captions usage, subtitles over time, whisper deepgram |
| `getCaptionsUptimePerSourceLanguage` | GET `/v2/captions/usage/language/source` | Live Captions uptime per source language in seconds | captions source languages, uptime per source language, spoken languages |
| `getCaptionsUptimePerTargetLanguage` | GET `/v2/captions/usage/language/target` | Live Captions uptime per target language in seconds | captions target languages, uptime per target language, translation languages |
| `getCaptionsUptimePerStream` | GET `/v2/captions/usage/stream/uptime` | Live Captions uptime per stream in seconds | captions uptime per stream, captions per stream, subtitle usage stream |
| `getCaptionsUptimeZoom` | GET `/v2/captions/usage/timeseries/stream/zoom` | Live Captions uptime per service by stream in seconds | captions per stream service, whisper deepgram per stream |
| `getCaptionsTargetLanguageZoom` | GET `/v2/captions/usage/language/target/stream/zoom` | Live Captions uptime per stream for one target language, seconds | captions stream target language, target language streams |
| `getCaptionsSourceLanguageZoom` | GET `/v2/captions/usage/language/source/stream/zoom` | Live Captions uptime per stream for one source language, seconds | captions stream source language, source language streams |

## H5Live metrics

Access your H5Live metric data

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getH5liveBufferingRatio` | GET `/v2/h5live/bufferingratio/timeseries` | Buffering ratio of H5Live playbacks in percent | buffering ratio, rebuffering, stalls, stalled time percentage |
| `getH5liveBufferingRatioPerStream` | GET `/v2/h5live/bufferingratio/streams/timeseries` | Per-stream buffering ratio of H5Live playbacks in percent | buffering per stream, one stream buffering, stalled time percentage |
| `getH5liveLatency` | GET `/v2/h5live/latency/timeseries` | Mean and median latency of H5Live playbacks in seconds | latency, glass to glass, player delay, end-to-end latency |
| `getH5liveLatencyPerStream` | GET `/v2/h5live/latency/streams/timeseries` | Per-stream mean and median latency of H5Live playbacks in seconds | latency per stream, one stream latency, stream delay |
| `getH5livePlaytime` | GET `/v2/h5live/playtime/timeseries` | Mean and median playtime of H5Live playbacks in seconds | playtime, watch time, viewing duration, session length |
| `getH5livePlaytimePerStream` | GET `/v2/h5live/playtime/streams/timeseries` | Per-stream mean and median playtime of H5Live playbacks in seconds | playtime per stream, one stream playtime, stream watch time |
| `getH5liveStartupTime` | GET `/v2/h5live/startuptime/timeseries` | Mean and median startup time of H5Live playbacks in seconds | startup time, first frame time, join time, initial startup time |
| `getH5liveStartupTimePerStream` | GET `/v2/h5live/startuptime/streams/timeseries` | Per-stream mean and median startup time of H5Live playbacks, seconds | startup per stream, one stream startup, stream join time, initial startup time |
| `getH5liveViewsPerOs` | GET `/v2/h5live/views/os` | Views of H5Live playbacks per operating system | views per os, os breakdown, audience devices |
| `getH5liveViewsPerBrowser` | GET `/v2/h5live/views/browser` | Views of H5Live playbacks per browser | views per browser, browser breakdown, audience browsers |
| `getH5livePlaytimePerOs` | GET `/v2/h5live/playtime/os` | Playtime of H5Live playbacks per operating system in seconds | playtime per os, watch time os, operating system share |
| `getH5livePlaytimePerBrowser` | GET `/v2/h5live/playtime/browser` | Playtime of H5Live playbacks per browser in seconds | playtime per browser, watch time browser, browser share |
| `getH5liveStopReasons` | GET `/v2/h5live/stopReasons/timeseries` | Count of stop reasons of H5Live playbacks per time bucket | stop reasons, why playback stopped, playback ends |
| `getH5liveErrorCodes` | GET `/v2/h5live/errorcodes/timeseries` | Error code counts of H5Live playbacks per time bucket | player errors, errors over time, playback error codes |
| `getH5livePlayerLoadings` | GET `/v2/h5live/playerloadings/timeseries` | H5Live player loadings per country over time | player loadings, loadings per country, player impressions |
| `getH5liveUsedVersions` | GET `/v2/h5live/usedVersions` | H5Live player versions by unique players and percent | player versions, version share, outdated players |
| `getH5liveViewsZoom` | GET `/v2/h5live/views/{breakdownTerm}/zoom` | H5Live player events of one browser or OS per term | views one browser, events by os, views drilldown |
| `getH5liveErrorCodesZoom` | GET `/v2/h5live/errorcodes/{breakdownTerm}/zoom` | H5Live occurrences of one player error code per term | error code streams, errors by country, error drilldown |
| `getH5liveBufferingRatioZoom` | GET `/v2/h5live/bufferingratio/{breakdownTerm}/zoom` | H5Live buffering ratio in percent per term | buffering by country, top buffering streams, buffering drilldown, stalled time percentage |
| `getH5livePlayerLoadingsZoom` | GET `/v2/h5live/playerloadings/{breakdownTerm}/zoom` | H5Live player loadings in one country per term | loadings one country, loadings by browser, loadings drilldown |
| `getH5liveLatencyZoom` | GET `/v2/h5live/latency/{breakdownTerm}/zoom` | H5Live median latency in seconds per term | latency by country, highest latency streams, latency drilldown |
| `getH5livePlaytimeZoom` | GET `/v2/h5live/playtime/{breakdownTerm}/zoom` | H5Live median playtime in seconds per term | playtime by country, longest playtime streams, playtime drilldown |
| `getH5liveStartupTimeZoom` | GET `/v2/h5live/startuptime/{breakdownTerm}/zoom` | H5Live median startup time per term in seconds | startup by country, slowest start streams, startup drilldown, initial startup time |
| `getH5liveStopReasonsZoom` | GET `/v2/h5live/stopReasons/{breakdownTerm}/zoom` | H5Live occurrences of one stop reason per term | stop reason streams, stops by country, stop drilldown |
| `getH5liveUsedVersionsZoom` | GET `/v2/h5live/usedVersions/{breakdownTerm}/zoom` | H5Live playbacks of one player version per term | player version streams, version by country, version drilldown |

## MoQ metrics

Access your MoQ (Media over QUIC) playback metric data

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getMoqBufferingRatio` | GET `/v2/moq/bufferingratio/timeseries` | Buffering ratio of MoQ playbacks in percent | moq buffering ratio, moq rebuffering, moq stalls, moq stalled time percentage |
| `getMoqBufferingRatioPerStream` | GET `/v2/moq/bufferingratio/streams/timeseries` | Per-stream buffering ratio of MoQ playbacks in percent | moq buffering per stream, moq one stream buffering, moq stalled time percentage |
| `getMoqLatency` | GET `/v2/moq/latency/timeseries` | Mean and median latency of MoQ playbacks in seconds | moq latency, moq glass to glass, moq player delay, moq end-to-end latency |
| `getMoqLatencyPerStream` | GET `/v2/moq/latency/streams/timeseries` | Per-stream mean and median latency of MoQ playbacks in seconds | moq latency per stream, moq one stream latency, moq stream delay |
| `getMoqPlaytime` | GET `/v2/moq/playtime/timeseries` | Mean and median playtime of MoQ playbacks in seconds | moq playtime, moq watch time, moq viewing duration, moq session length |
| `getMoqPlaytimePerStream` | GET `/v2/moq/playtime/streams/timeseries` | Per-stream mean and median playtime of MoQ playbacks in seconds | moq playtime per stream, moq one stream playtime, moq stream watch time |
| `getMoqStartupTime` | GET `/v2/moq/startuptime/timeseries` | Mean and median startup time of MoQ playbacks in seconds | moq startup time, moq first frame time, moq join time, moq initial startup time |
| `getMoqStartupTimePerStream` | GET `/v2/moq/startuptime/streams/timeseries` | Per-stream mean and median startup time of MoQ playbacks, seconds | moq startup per stream, moq one stream startup, moq stream join time, moq initial startup time |
| `getMoqViewsPerOs` | GET `/v2/moq/views/os` | Views of MoQ playbacks per operating system | moq views per os, moq os breakdown, moq audience devices |
| `getMoqViewsPerBrowser` | GET `/v2/moq/views/browser` | Views of MoQ playbacks per browser | moq views per browser, moq browser breakdown, moq audience browsers |
| `getMoqPlaytimePerOs` | GET `/v2/moq/playtime/os` | Playtime of MoQ playbacks per operating system in seconds | moq playtime per os, moq watch time os, moq operating system share |
| `getMoqPlaytimePerBrowser` | GET `/v2/moq/playtime/browser` | Playtime of MoQ playbacks per browser in seconds | moq playtime per browser, moq watch time browser, moq browser share |
| `getMoqStopReasons` | GET `/v2/moq/stopReasons/timeseries` | Count of stop reasons of MoQ playbacks per time bucket | moq stop reasons, moq why playback stopped, moq playback ends |
| `getMoqErrorCodes` | GET `/v2/moq/errorcodes/timeseries` | Error code counts of MoQ playbacks per time bucket | moq player errors, moq errors over time, moq playback error codes |
| `getMoqPlayerLoadings` | GET `/v2/moq/playerloadings/timeseries` | MoQ player loadings per country over time | moq player loadings, moq loadings per country, moq player impressions |
| `getMoqUsedVersions` | GET `/v2/moq/usedVersions` | MoQ player versions by unique players and percent | moq player versions, moq version share, moq outdated players |
| `getMoqViewsZoom` | GET `/v2/moq/views/{breakdownTerm}/zoom` | MoQ player events of one browser or OS per term | moq views one browser, moq events by os, moq views drilldown |
| `getMoqErrorCodesZoom` | GET `/v2/moq/errorcodes/{breakdownTerm}/zoom` | MoQ occurrences of one player error code per term | moq error code streams, moq errors by country, moq error drilldown |
| `getMoqBufferingRatioZoom` | GET `/v2/moq/bufferingratio/{breakdownTerm}/zoom` | MoQ buffering ratio in percent per term | moq buffering by country, moq top buffering streams, moq buffering drilldown, moq stalled time percentage |
| `getMoqPlayerLoadingsZoom` | GET `/v2/moq/playerloadings/{breakdownTerm}/zoom` | MoQ player loadings in one country per term | moq loadings one country, moq loadings by browser, moq loadings drilldown |
| `getMoqLatencyZoom` | GET `/v2/moq/latency/{breakdownTerm}/zoom` | MoQ median latency in seconds per term | moq latency by country, moq highest latency streams, moq latency drilldown |
| `getMoqPlaytimeZoom` | GET `/v2/moq/playtime/{breakdownTerm}/zoom` | MoQ median playtime in seconds per term | moq playtime by country, moq longest playtime streams, moq playtime drilldown |
| `getMoqStartupTimeZoom` | GET `/v2/moq/startuptime/{breakdownTerm}/zoom` | MoQ median startup time per term in seconds | moq startup by country, moq slowest start streams, moq startup drilldown, moq initial startup time |
| `getMoqStopReasonsZoom` | GET `/v2/moq/stopReasons/{breakdownTerm}/zoom` | MoQ occurrences of one stop reason per term | moq stop reason streams, moq stops by country, moq stop drilldown |
| `getMoqUsedVersionsZoom` | GET `/v2/moq/usedVersions/{breakdownTerm}/zoom` | MoQ playbacks of one player version per term | moq player version streams, moq version by country, moq version drilldown |

## ABR metrics

Metrics of adaptive bitrate (ABR) playback in the H5Live player: playtime and viewers per profile, profile switches and ABR use.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getAbrPlaytimePerProfile` | GET `/v2/abr/profiles/use/playtime` | Playtime per ABR profile in seconds | playtime per abr profile, abr profile usage, video height playtime |
| `getAbrViewersPerProfile` | GET `/v2/abr/profiles/use/viewers` | Unique viewers per ABR profile | viewers per abr profile, unique viewers per profile, abr profile audience |
| `getAbrSwitchCount` | GET `/v2/abr/switches/count` | Number of ABR switches up and down | abr switches, profile switches up down, quality switches |
| `getAbrSwitchSuccess` | GET `/v2/abr/switches/success` | Number of successful and failed ABR switches | failed abr switches, abr switch success, switch failures |
| `getAbrSwitchCountRatio` | GET `/v2/abr/switchCountRatio/timeseries` | ABR playbacks with and without switches over time | playbacks with switches, abr switch ratio, switching playbacks over time |
| `getAbrUseRatio` | GET `/v2/abr/abrUseRatio/timeseries` | Playbacks with and without ABR over time | abr usage, playbacks using abr, adaptive bitrate share |
| `getAbrProfileZoom` | GET `/v2/abr/profiles/use/{breakdownTerm}/zoom` | Playtime (s), buffering (%) and latency (s) of one ABR profile | top streams abr profile, abr profile by country, abr profile drilldown |
| `getAbrSwitchCountZoom` | GET `/v2/abr/switches/count/{breakdownTerm}/zoom` | ABR switches in one direction by term | top streams abr switches, switches by country, switch direction drilldown |
| `getAbrSwitchSuccessZoom` | GET `/v2/abr/switches/success/{breakdownTerm}/zoom` | Successful or failed ABR switches by term | top streams failed switches, switch success by country |

## Playback start success

Success ratio for playback starts

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getPlaybackStartSuccessRatio` | GET `/v2/playback/start/success/ratio/timeseries` | Playback start success ratio in percent per interval | playback start success, start success rate, successful starts over time, playback failure percentage, playback start count |
| `getPlaybackStartSuccessRatioPerStream` | GET `/v2/playback/start/success/ratio/streams/timeseries` | Playback start success ratio in percent per stream and interval | start success per stream, one stream start rate, stream start success, playback failure percentage |
| `getPlaybackStartSuccessRatioPerTag` | GET `/v2/playback/start/success/ratio/tags/timeseries` | Playback start success ratio in percent per tag and interval | start success per tag, tagged streams start rate, playback failure percentage |
| `getPlaybackStartSuccessRatioPerCountry` | GET `/v2/playback/start/success/ratio/countries/timeseries` | Playback start success ratio in percent per country and interval | country start success trend, country start rate, playback failure percentage |
| `getPlaybackStartSuccessRatioWorld` | GET `/v2/playback/start/success/ratio/world` | Playback start success ratio in percent of all countries | start success per country, start rate worldwide, start success map, playback failure percentage |
| `getPlaybackStartSuccessRatioTop100Streams` | GET `/v2/playback/start/success/ratio/streams/top100` | Playback start success ratio in percent, top 100 streams | lowest start success streams, worst starting streams, top 100 start rate, playback failure percentage |
| `getPlaybackStartSuccessRatioBreakdown` | GET `/v2/playback/start/success/ratio/breakdown/{breakdownTerm}` | Playback start success ratio in percent per breakdown term | start success per browser, start success per city, start success breakdown, playback failure percentage |
| `getPlaybackStartSuccessRatioPerStreamBreakdown` | GET `/v2/playback/start/success/ratio/streams/breakdown/{breakdownTerm}` | Playback start success ratio in percent per stream and term | start success stream breakdown, stream start rate browser, playback failure percentage |
| `getPlaybackStartSuccessRatioPerTagBreakdown` | GET `/v2/playback/start/success/ratio/tags/breakdown/{breakdownTerm}` | Playback start success ratio in percent per tag and term | start success tag breakdown, tag start rate browser, playback failure percentage |
| `getPlaybackStartSuccessRatioPerCountryBreakdown` | GET `/v2/playback/start/success/ratio/countries/breakdown/{breakdownTerm}` | Playback start success ratio in percent per country and term | start success country breakdown, country start rate term, playback failure percentage |

## Playback start errors

Errors for playback starts

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getPlaybackStartErrors` | GET `/v2/playback/start/errors` | Playback start errors per error code and message | playback start errors, failed starts, start error messages, playback failure percentage |
| `getPlaybackStartErrorsPerStream` | GET `/v2/playback/start/errors/streams` | Playback start errors per stream, error code and message | start errors per stream, failed starts one stream, stream start errors, playback failure percentage |
| `getPlaybackStartErrorsPerTag` | GET `/v2/playback/start/errors/tags` | Playback start errors per tag, error code and message | start errors per tag, failed starts tagged streams, playback failure percentage |
| `getPlaybackStartErrorsWorld` | GET `/v2/playback/start/errors/world` | Playback start errors per country, error code and message | start errors per country, failed starts worldwide, start errors map, playback failure percentage |
| `getPlaybackStartErrorsTop100Streams` | GET `/v2/playback/start/errors/streams/top100` | Playback start errors of the top 100 streams per code | most start errors streams, worst streams start errors, top failing streams, playback failure percentage |
| `getPlaybackStartErrorsBreakdown` | GET `/v2/playback/start/errors/breakdown/{breakdownTerm}` | Playback start errors per breakdown term and error code | start errors per browser, start errors per city, start errors breakdown, playback failure percentage |
| `getPlaybackStartErrorsPerStreamBreakdown` | GET `/v2/playback/start/errors/streams/breakdown/{breakdownTerm}` | Playback start errors per stream, term and error code | start errors stream breakdown, stream failed starts browser, playback failure percentage |
| `getPlaybackStartErrorsPerTagBreakdown` | GET `/v2/playback/start/errors/tags/breakdown/{breakdownTerm}` | Playback start errors per tag, term and error code | start errors tag breakdown, tag failed starts browser, playback failure percentage |
| `getPlaybackStartErrorsPerCountryBreakdown` | GET `/v2/playback/start/errors/countries/breakdown/{breakdownTerm}` | Playback start errors per country, term and error code | start errors country breakdown, country failed starts term, playback failure percentage |

## Playbacks

Start here to diagnose the playback of one viewer. Find the playbacks of one viewer, then get the metrics of one playback in the H5Live player, in time buckets: bitrate, buffering and latency. Get the stream name, the `playerId` and the times from `/v2/playback/search` (`searchPlaybacks`). The `playerId` is a path parameter of the metric routes. For the metrics of all viewers of a stream, use the groups "H5Live metrics" and "MoQ metrics".

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `searchPlaybacks` | POST `/v2/playback/search` | Playbacks of one viewer per stream with player events | find viewer playbacks, what did viewer watch, playbacks by ip, player events of viewer |
| `getPlaybackBitrate` | GET `/v2/playback/{playerId}/bitrate/timeseries` | Mean H5Live player bitrate, one playback of one stream, kbit/s | one playback bitrate, single viewer bitrate, player bitrate session, average playback bitrate |
| `getPlaybackBuffering` | GET `/v2/playback/{playerId}/buffering/timeseries` | H5Live player buffering percent, one playback of one stream | one playback buffering, single viewer buffering, session buffering, stalled time percentage |
| `getPlaybackLatency` | GET `/v2/playback/{playerId}/latency/timeseries` | Mean H5Live player latency, one playback of one stream, seconds | one playback latency, single viewer latency, session latency |

## RTMP ingest metrics

Metrics from the RTMP stats of the ingest servers, in time buckets: bitrate, frame rate, frame timing and stream time. One mean over the filtered streams, or one series per stream. The ingest servers write RTMP stats for every publish: RTMP encoders, WebRTC (the Webcaster stream arrives as RTMP), SRT, nanoStudio and pull streams. A transcoded stream has no data in these routes. For the last full minute of up to 50 streams without a time range, use the group "Monitoring".

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getRtmpAudioBitrate` | GET `/v2/rtmp/audio/bitrate/timeseries` | Mean RTMP audio bitrate of one or more streams in kbit/s | rtmp audio bitrate, ingest audio bitrate, audio bitrate over time |
| `getRtmpAudioBitratePerStream` | GET `/v2/rtmp/audio/bitrate/streams/timeseries` | Per-stream mean RTMP audio bitrate in kbit/s | audio bitrate per stream, per stream ingest audio |
| `getRtmpVideoBitrate` | GET `/v2/rtmp/video/bitrate/timeseries` | Mean RTMP video bitrate of one or more streams in kbit/s | rtmp video bitrate, ingest video bitrate, encoder bitrate over time, ingest bitrate |
| `getRtmpVideoBitratePerStream` | GET `/v2/rtmp/video/bitrate/streams/timeseries` | Per-stream mean RTMP video bitrate in kbit/s | video bitrate per stream, per stream ingest video |
| `getRtmpAudioFrameLengthDeviation` | GET `/v2/rtmp/audio/frameLengthDeviation/timeseries` | Mean RTMP audio frame length deviation of one or more streams in ms | audio frame deviation, audio timing jitter, audio frame irregularity |
| `getRtmpAudioFrameLengthDeviationPerStream` | GET `/v2/rtmp/audio/frameLengthDeviation/streams/timeseries` | Per-stream mean RTMP audio frame length deviation in ms | audio deviation per stream, per stream audio jitter |
| `getRtmpVideoFrameLengthDeviation` | GET `/v2/rtmp/video/frameLengthDeviation/timeseries` | Mean RTMP video frame length deviation of one or more streams in ms | video frame deviation, video timing jitter, frame irregularity |
| `getRtmpVideoFrameLengthDeviationPerStream` | GET `/v2/rtmp/video/frameLengthDeviation/streams/timeseries` | Per-stream mean RTMP video frame length deviation in ms | video deviation per stream, per stream video jitter |
| `getRtmpAudioMaxFrameDelay` | GET `/v2/rtmp/audio/maxFrameDelay/timeseries` | Mean RTMP audio max frame delay of one or more streams in ms | audio max frame delay, audio frame gaps, audio ingest delay |
| `getRtmpAudioMaxFrameDelayPerStream` | GET `/v2/rtmp/audio/maxFrameDelay/streams/timeseries` | Per-stream mean RTMP audio max frame delay in ms | audio delay per stream, per stream audio gaps |
| `getRtmpVideoMaxFrameDelay` | GET `/v2/rtmp/video/maxFrameDelay/timeseries` | Mean RTMP video max frame delay of one or more streams in ms | video max frame delay, frame gaps, video ingest delay, choppy ingest |
| `getRtmpVideoMaxFrameDelayPerStream` | GET `/v2/rtmp/video/maxFrameDelay/streams/timeseries` | Per-stream mean RTMP video max frame delay in ms | frame delay per stream, per stream video gaps |
| `getRtmpAudioSampleRateRatio` | GET `/v2/rtmp/audio/sampleRate/ratio/timeseries` | Mean RTMP audio sample rate ratio of one or more streams | audio sample rate ratio, audio sample rate drift, audio clock ratio |
| `getRtmpAudioSampleRateRatioPerStream` | GET `/v2/rtmp/audio/sampleRate/ratio/streams/timeseries` | Per-stream mean RTMP audio sample rate ratio | sample rate per stream, per stream audio drift |
| `getRtmpVideoFrameRateRatio` | GET `/v2/rtmp/video/frameRate/ratio/timeseries` | Mean RTMP video frame rate ratio of one or more streams | video frame rate ratio, frame rate drops, fps ratio |
| `getRtmpVideoFrameRateRatioPerStream` | GET `/v2/rtmp/video/frameRate/ratio/streams/timeseries` | Per-stream mean RTMP video frame rate ratio | fps ratio per stream, per stream fps ratio |
| `getRtmpStreamTimeRatio` | GET `/v2/rtmp/streamTimeRatio/timeseries` | Mean RTMP stream time ratio of one or more streams | stream time ratio, ingest time ratio, encoder realtime ratio, ingest stability |
| `getRtmpStreamTimeRatioPerStream` | GET `/v2/rtmp/streamTimeRatio/streams/timeseries` | Per-stream mean RTMP stream time ratio | time ratio per stream, per stream ingest stability |
| `getRtmpVideoFrameRateRealtime` | GET `/v2/rtmp/video/frameRate/realtime/timeseries` | Mean RTMP real-time video frame rate of one or more streams in fps | ingest frame rate, realtime fps, encoder frame rate |
| `getRtmpVideoFrameRateRealtimePerStream` | GET `/v2/rtmp/video/frameRate/realtime/streams/timeseries` | Per-stream mean RTMP real-time video frame rate in fps | frame rate per stream, per stream fps |

## Webcaster metrics

Metrics of the nanoStream Webcaster client: publishes, bitrate, frame rate, encode time, packet loss, errors, stop reasons and versions. The time series take `30seconds` for one stream, for example to look at one publish. For the samples as the ingest server receives them, use the group "RTMP ingest metrics".

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getWebcasterPublishesPerBrowser` | GET `/v2/webrtc/count/browser` | Number of Webcaster publishes per browser | webcaster browsers, publishes per browser, broadcaster browsers |
| `getWebcasterPublishesPerOs` | GET `/v2/webrtc/count/os` | Number of Webcaster publishes per operating system | webcaster operating systems, publishes per os, broadcaster devices |
| `getWebcasterVideoBitrate` | GET `/v2/webrtc/bitrate/video` | Mean, median and 95th percentile Webcaster video bitrate in kbit/s | webcaster video bitrate summary, webcaster bitrate percentile, p95 webcaster bitrate |
| `getWebcasterIngestCount` | GET `/v2/webrtc/count` | Number of Webcaster publishes per browser or OS | webcaster publishes, webrtc publish count, browser ingest sessions |
| `getWebcasterErrorCodes` | GET `/v2/webrtc/errorcodes/timeseries` | Webcaster error codes per client version over time | webcaster errors, webrtc ingest errors, webcaster errors over time |
| `getWebcasterStopReasons` | GET `/v2/webrtc/stopReasons/timeseries` | Number of Webcaster stops per reason over time | webcaster stop reasons, why broadcast stopped, webrtc disconnects |
| `getWebcasterIngestTime` | GET `/v2/webrtc/ingesttime/timeseries` | Mean and median Webcaster publish length in seconds | webcaster publish length, broadcast duration, webrtc ingest time |
| `getWebcasterVideoBitrateTimeseries` | GET `/v2/webrtc/bitrate/video/timeseries` | Mean and median Webcaster video bitrate in kbit/s | webcaster video bitrate, webrtc video bitrate, browser ingest video |
| `getWebcasterAudioBitrateTimeseries` | GET `/v2/webrtc/bitrate/audio/timeseries` | Mean and median Webcaster audio bitrate in kbit/s | webcaster audio bitrate, webrtc audio bitrate, browser ingest audio |
| `getWebcasterUsedVersions` | GET `/v2/webrtc/usedVersions` | Webcaster client versions by number of unique IP addresses | webcaster versions, webcaster version share, outdated webcaster |
| `getWebcasterIngestCountZoom` | GET `/v2/webrtc/count/{breakdownTerm}/zoom` | Webcaster publishes of one browser or OS per term | webcaster publishes one browser, publishes by country webcaster |
| `getWebcasterErrorCodesZoom` | GET `/v2/webrtc/errorcodes/{breakdownTerm}/zoom` | Occurrences of one Webcaster error code per term | one webcaster error streams, webcaster error by country |
| `getWebcasterStopReasonsZoom` | GET `/v2/webrtc/stopReasons/{breakdownTerm}/zoom` | Occurrences of one Webcaster stop reason per term | webcaster stop reason streams, broadcast stops by country |
| `getWebcasterIngestTimeZoom` | GET `/v2/webrtc/ingesttime/{breakdownTerm}/zoom` | Webcaster publish length per term in seconds | publish length per stream, broadcast duration by country |
| `getWebcasterVideoBitrateZoom` | GET `/v2/webrtc/bitrate/video/{breakdownTerm}/zoom` | Webcaster video bitrate per term in kbit/s | webcaster bitrate per stream, webcaster video by country |
| `getWebcasterAudioBitrateZoom` | GET `/v2/webrtc/bitrate/audio/{breakdownTerm}/zoom` | Webcaster audio bitrate per term in kbit/s | webcaster audio per stream, webcaster audio by country |
| `getWebcasterUsedVersionsZoom` | GET `/v2/webrtc/usedVersions/{breakdownTerm}/zoom` | Webcaster publishes of one client version per term | one webcaster version streams, webcaster version by country |
| `getWebcasterVideoEncodeTimePerSecond` | GET `/v2/webrtc/video/encodeTimePerSecond/timeseries` | Mean WebRTC video encode time per second of one or more streams in ms | webcaster encode time, webrtc encoder load, cpu encoding time |
| `getWebcasterVideoFrameRate` | GET `/v2/webrtc/video/frameRate/timeseries` | Mean WebRTC video frame rate of one or more streams in fps | webcaster frame rate, webrtc fps, browser ingest fps |
| `getWebcasterVideoPacketLoss` | GET `/v2/webrtc/video/packetLoss/timeseries` | Mean WebRTC video packet loss of one or more streams in packets/s and percent | webcaster packet loss, webrtc packet loss, lost video packets |

## Publishes

Start here to diagnose the ingest of one stream. Get the publishes of one stream with their times, protocol and state. The start and end of a publish are the time range for the routes of the groups "RTMP ingest metrics" and "Webcaster metrics".

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getPublishes` | GET `/v2/publish` | Publishes of one stream with status and duration | publishes, when was stream live, stream sessions, publish history, ingest sessions |

## Monitoring

Live metrics of up to 50 streams for the last full minute, without a time range: ingest bitrate, stream time ratio, max frame delay and SRT metrics per sample, and the newest RTMP sample of one stream. This group is the short form of the group "RTMP ingest metrics", which takes a time range and up to 31 days. A transcoded stream has no RTMP metrics.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getMonitoringIngestVideoBitrate` | GET `/v2/monitoring/ingest/bitrate/video/timeseries` | Ingest video bitrate in kbit/s of the last minute | current video bitrate, ingest video now, last minute video |
| `getMonitoringIngestAudioBitrate` | GET `/v2/monitoring/ingest/bitrate/audio/timeseries` | Ingest audio bitrate in kbit/s of the last minute | current audio bitrate, ingest audio now, last minute audio |
| `getMonitoringIngestBitrate` | GET `/v2/monitoring/ingest/bitrate/timeseries` | Ingest audio and video bitrate in kbit/s of the last minute | current ingest bitrate, bitrate right now, last minute bitrate |
| `getMonitoringIngestTimeRatio` | GET `/v2/monitoring/ingest/timeRatio/timeseries` | Ingest stream time ratio of the last minute, no unit | current stream time ratio, time ratio now, ingest stability last minute |
| `getMonitoringIngestMaxFrameDelay` | GET `/v2/monitoring/ingest/maxFrameDelay/timeseries` | Ingest video max frame delay in milliseconds of the last minute | current frame delay, max frame delay now, last minute frame delay |
| `getMonitoringIngestSrtMetrics` | GET `/v2/monitoring/ingest/srt/timeseries` | SRT ingest metrics of the last minute (kbit/s, ms, packets) | srt metrics, srt round trip time, srt packet loss, srt ingest |
| `getMonitoringIngestRtmpLatestMetrics` | GET `/v2/monitoring/ingest/rtmp/latestMetrics` | Latest RTMP ingest metrics of one stream (kbit/s, ms, s) | latest ingest metrics, rtmp status now, newest sample, is stream ingesting |
| `getMonitoringPlayoutBufferingRatio` | GET `/v2/monitoring/playout/bufferingRatio` | Buffering ratio in percent of the second last complete minute | buffering right now, current buffering, live buffering check |
| `getMonitoringPlayoutStartupTime` | GET `/v2/monitoring/playout/startuptime` | Startup time per stream in seconds, last complete minute | startup time now, current startup time, live startup check |
| `getMonitoringPlayoutErrorCodes` | GET `/v2/monitoring/playout/errorcodes` | Player error code counts per stream, last complete minute | player errors now, current error codes, live error check |

## Alerting

Alerts and advices for the ingest of your live streams: the current state of all streams, the history of one stream and the analysis of one alert.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getIngestAlerts` | GET `/v2/alerting/ingest` | Ingest alerts and advices of all live streams now | current alerts, ingest alerts now, streams with problems, live stream health |
| `getIngestAlertsCustom` | POST `/v2/alerting/ingest/custom` | Ingest alerts and advices with excluded or watched streams | alerts excluding streams, watch streams offline, must be online, custom alert list |
| `getIngestAlertHistory` | GET `/v2/alerting/ingest/streams/history` | Ingest alert history of one stream | alert history, past alerts one stream, when did alerts fire |
| `getIngestAlertAnalysis` | GET `/v2/alerting/ingest/streams/details` | Analysis of one ingest alert of a stream | alert details, samples behind alert, restarts inactive connections, analyze alert |

## Alert Notification Configuration

The email and webhook receivers of the alert notifications of your organization: read, add, replace and remove them.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getAlertEmailReceivers` | GET `/v2/alerting/config/email` | Email receivers of the alert notifications | alert email recipients, who gets alerts, notification emails |
| `addAlertEmailReceiver` | POST `/v2/alerting/config/email/add` | Add one email receiver for the alert notifications | add alert email, subscribe email alerts, new alert recipient |
| `removeAlertEmailReceiver` | DELETE `/v2/alerting/config/email/delete` | Remove one email receiver of the alert notifications | remove alert email, unsubscribe alerts, delete alert recipient |
| `replaceAlertEmailReceivers` | PUT `/v2/alerting/config/email/replaceAll` | Replace all email receivers of the alert notifications | replace alert emails, set alert recipient list, overwrite alert emails |
| `getAlertWebhookReceiver` | GET `/v2/alerting/config/webhook` | Webhook receiver of the alert notifications | alert webhook, configured webhook, webhook receiver |
| `addAlertWebhookReceiver` | POST `/v2/alerting/config/webhook/add` | Add the webhook receiver for the alert notifications | add alert webhook, webhook notifications, alert webhook url |
| `removeAlertWebhookReceiver` | DELETE `/v2/alerting/config/webhook/delete` | Remove the webhook receiver of the alert notifications | remove alert webhook, delete webhook, stop webhook notifications |
| `replaceAlertWebhookReceiver` | PUT `/v2/alerting/config/webhook/replace` | Replace or remove the webhook receiver of the alert notifications | replace alert webhook, change webhook url, update webhook receiver |
