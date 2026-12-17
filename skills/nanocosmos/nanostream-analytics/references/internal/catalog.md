# Analytics API internal 3.0.0 — catalog

How to read: select the operation in the tables below by its summary and the "Asked as" words, then read `cards/<operationId>.md` for its parameters, limits, response and errors. This header holds what every route shares; a card does not repeat it. A shared sentence about `interval`, `format` or `events` applies to a route when the card lists that parameter.

Internal API: routes for special cases that the customer docs do not promote. Select an internal route only when no route of the `v2` catalog answers the question.

## Status codes

Every answer carries `statusCode` and `statusInfo`:

| Status code | Label | Meaning |
| ----------- | ----- | ------- |
| 1000 | OK | Success, the time range has data. |
| 2000 | NO DATA | Success, but the time range has no data. `statusInfo` is `No data available`. |

An answer without data is HTTP 200 with status 2000. The API never sends 204, and `data` is never `null`.
An error answer carries `error.errorCode`, for example `101004`; the route descriptions write it as E1004. `error.userInfo` names the wrong parameter.

## Time ranges

`from` and `to` take ISO 8601 or Unix time in seconds, UTC; the backend applies an offset such as `+02:00`. `from` is inclusive, `to` is exclusive: the route uses the data before `to`. For a full period, send the start of the next period at 00:00:00 as `to`: the next day, the next Monday, the 1st of the next month, 1 January of the next year. Example: October 2026 is `from=2026-10-01T00:00:00Z` and `to=2026-11-01T00:00:00Z`. `to=2026-10-31T23:59` ends the range at 23:59 and leaves out the last minute of the month.
The backend rounds `from` down and `to` up to the full minute. Only `interval=30seconds` and the routes without `interval` take the values to the second.
`Limits:` of each route gives the maximum time range; the `interval` parameter gives the shorter maximum of a small interval. A longer time range gives 400 (E1004). `to` equal to or before `from` gives 400 (E1004).
A time series has one bucket per `interval`, oldest first. `timestamp` is the start of the bucket as Unix time in seconds, UTC; `timestampAsString` is the same time in ISO 8601 with milliseconds. The first bucket starts at the calendar interval that contains `from`. A `week` bucket starts on Monday.

## Filters

`streams`, `tags`, `countries` and `events` select the data. Without `streams` and `tags`, the route uses all streams of your organization.
`streams`, `countries` and `events` each combine their values with OR. `tags` combine with AND: the route takes the streams that have all tags. The filters combine with AND.
`streams` takes up to 50 names, `tags` up to 5 tags; more give 400 (E1005). An unknown stream gives 404 (E3001), an unknown tag 404 (E3002), tags without a common stream 404 (E1010).
Get the values from `/v2/filters/tags` (`getStreamTags`), `/v2/filters/countries` (`getFilterCountries`) and `/v2/filters/events` (`getFilterEvents`); the stream names come from the bintu API.
Send a list as a repeated key: `streams=a&streams=b`. Each route says which filters it takes; a filter that the route does not take gives 400 (E1005).
`groupby` and `zoomMetric` take one value; a repeated key gives 400 (E1004). A nested value such as `countries[0][x]=1` gives 400 (E1004).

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

### 404

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 404 | 103001 (E3001) | the stream in `streams` does not exist; `userInfo.stream` names it. | Correct the stream name. |
| 404 | 103001 (E3001) | the stream in `streams` belongs to another organization; `userInfo.reason` and `userInfo.stream` tell it. | Send a stream of your organization. |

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

Get an access token with your email and password, or with the single-use token of a dashboard link. Make a dashboard link with a single-use token.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `authenticateSingleUseToken` | GET `/authenticate` | Access token for a single-use token of a dashboard link | single use token login, dashboard link token, exchange single use token |
| `authenticateUser` | POST `/authenticate` | Access token for email and password | login, access token, authenticate, get token, token lifetime |
| `getTroubleshootingLink` | GET `/v2/redirect/troubleshooting` | Dashboard link to the ingest troubleshooting of one stream | troubleshooting link, dashboard deep link, open troubleshooting stream |

## Playbacks

Single samples of one playback in the H5Live player.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getPlaybackBitrateRaw` | GET `/v2/playback/{playerId}/bitrate/raw/timeseries` | H5Live player bitrate samples, one playback of one stream, kbit/s | raw bitrate samples, one playback stats bitrate, unaggregated bitrate |
| `getPlaybackBufferingRaw` | GET `/v2/playback/{playerId}/buffering/raw/timeseries` | H5Live player buffering per second, one playback of one stream | raw buffering per second, one playback buffering samples, second by second buffering |
| `getPlaybackLatencyRaw` | GET `/v2/playback/{playerId}/latency/raw/timeseries` | H5Live player latency samples, one playback of one stream, seconds | raw latency samples, one playback stats latency, unaggregated latency |

## Streams

Find the streams of a stream name or a stream tag. The route reads the streams from the bintu API, the nanoStream stream management service.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `searchStreams` | POST `/v2/stream/search` | Streams of one stream name or tag | resolve stream name, streams of a tag, stream lookup |

## RTMP ingest metrics

Single samples from the RTMP stats of one stream, and the active state of the connection. The ingest servers write RTMP stats for every publish: RTMP encoders, WebRTC (the Webcaster stream arrives as RTMP), SRT, nanoStudio and pull streams. A transcoded stream has no data in these routes.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getRtmpAudioBitrateRaw` | GET `/v2/rtmp/audio/bitrate/raw/timeseries` | RTMP audio bitrate samples of one stream in kbit/s | raw audio bitrate samples, audio bitrate samples |
| `getRtmpVideoBitrateRaw` | GET `/v2/rtmp/video/bitrate/raw/timeseries` | RTMP video bitrate samples of one stream in kbit/s | raw video bitrate samples, video bitrate samples |
| `getRtmpAudioFrameLengthDeviationRaw` | GET `/v2/rtmp/audio/frameLengthDeviation/raw/timeseries` | RTMP audio frame length deviation samples of one stream in ms | raw audio deviation samples, audio jitter samples |
| `getRtmpVideoFrameLengthDeviationRaw` | GET `/v2/rtmp/video/frameLengthDeviation/raw/timeseries` | RTMP video frame length deviation samples of one stream in ms | raw video deviation samples, video jitter samples |
| `getRtmpAudioMaxFrameDelayRaw` | GET `/v2/rtmp/audio/maxFrameDelay/raw/timeseries` | RTMP audio max frame delay samples of one stream in ms | raw audio delay samples, audio delay samples |
| `getRtmpVideoMaxFrameDelayRaw` | GET `/v2/rtmp/video/maxFrameDelay/raw/timeseries` | RTMP video max frame delay samples of one stream in ms | raw video delay samples, frame delay samples |
| `getRtmpAudioSampleRateRatioRaw` | GET `/v2/rtmp/audio/sampleRate/ratio/raw/timeseries` | RTMP audio sample rate ratio entries of one stream | raw sample rate ratio, sample rate entries |
| `getRtmpVideoFrameRateRatioRaw` | GET `/v2/rtmp/video/frameRate/ratio/raw/timeseries` | RTMP video frame rate ratio samples of one stream | raw fps ratio samples, fps ratio samples |
| `getRtmpStreamTimeRatioRaw` | GET `/v2/rtmp/streamTimeRatio/raw/timeseries` | RTMP stream time ratio samples of one stream | raw time ratio samples, time ratio samples |
| `getRtmpVideoFrameRateRealtimeRaw` | GET `/v2/rtmp/video/frameRate/realtime/raw/timeseries` | RTMP real-time video frame rate samples of one stream in fps | raw frame rate samples, fps sample by sample |
| `getRtmpActivityRaw` | GET `/v2/rtmp/activity/raw/timeseries` | RTMP ingest activity samples of one stream, true or false | ingest active samples, rtmp connection activity, was ingest active |

## Webcaster metrics

Single samples that the Webcaster sends for one WebRTC stream.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getWebcasterAudioBitrateRaw` | GET `/v2/webrtc/bitrate/audio/raw/timeseries` | WebRTC audio bitrate samples of one stream in kbit/s | raw webcaster audio bitrate, webcaster audio stats events |
| `getWebcasterVideoBitrateRaw` | GET `/v2/webrtc/bitrate/video/raw/timeseries` | WebRTC video bitrate samples of one stream in kbit/s | raw webcaster video bitrate, webcaster video stats events |
| `getWebcasterVideoEncodeTimePerSecondRaw` | GET `/v2/webrtc/video/encodeTimePerSecond/raw/timeseries` | WebRTC video encode time per second samples of one stream in ms | raw encode time samples, webcaster encoder stats events |
| `getWebcasterVideoFrameRateRaw` | GET `/v2/webrtc/video/frameRate/raw/timeseries` | WebRTC video frame rate samples of one stream in fps | raw webcaster frame rate, webcaster fps stats events |
| `getWebcasterVideoPacketLossRaw` | GET `/v2/webrtc/video/packetLoss/raw/timeseries` | WebRTC video packet loss per stats event of one stream in packets/s and percent | raw webcaster packet loss, packet loss stats events |

## Playback tokens

Get the playback token (JWT) that the H5Live player needs to play one stream of your organization with secure playback. Revoke playback tokens of your organization, check their revocation state and read their payload. These are the playback tokens (JWT) of secure playback, not the access token of this API.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getSecurePlaybackToken` | GET `/v2/playback/token` | One-hour H5Live playback token for one stream | playback token for player, secure playback jwt, one hour player token |
| `checkPlaybackTokenListRevoked` | POST `/v2/playback/token/revoked/check` | Revocation state of up to 100 playback tokens | check many tokens revoked, revocation state list, bulk token check |
| `checkPlaybackTokenRevoked` | GET `/v2/playback/token/revoked/check/{jti}` | Revocation state of one playback token | is token revoked, revocation state one token, token check by jti |
| `getPlaybackTokenByJti` | GET `/v2/playback/token/details/{jti}` | Payload and JWT of one playback token | token payload by jti, full jwt of token, decode playback token |
| `revokePlaybackToken` | POST `/v2/playback/token/revoke` | Revoke one playback token of your organization | revoke token, block playback token, invalidate jwt |

## Dashboard state

Read and save the state of the nanoStream Cloud dashboard, one JSON document per organization.

| operationId | Route | Summary | Asked as |
|---|---|---|---|
| `getDashboardState` | GET `/v2/dashboard/state` | Saved dashboard state of your organization | dashboard state, saved dashboard layout, dashboard tabs and panels |
| `saveDashboardState` | PUT `/v2/dashboard/state` | Save the dashboard state of your organization | save dashboard state, store dashboard layout, update dashboard tabs |
