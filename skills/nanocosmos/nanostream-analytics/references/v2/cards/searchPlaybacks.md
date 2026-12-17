# searchPlaybacks — Playbacks of one viewer per stream with player events

`POST https://metrics-api.nanostream.cloud/v2/playback/search` · Playbacks · customer

## Answers

Which streams did one viewer play in a time range, and which player events did each playback have?
Asked as: find viewer playbacks, what did viewer watch, playbacks by ip, player events of viewer

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the bitrate of one playback from this answer | `getPlaybackBitrate` /v2/playback/{playerId}/bitrate/timeseries |
| the buffering of one playback from this answer | `getPlaybackBuffering` /v2/playback/{playerId}/buffering/timeseries |
| the latency of one playback from this answer | `getPlaybackLatency` /v2/playback/{playerId}/latency/timeseries |
| the play time of many viewers from the server data, ranked by IP address | `getIpDetails` /v2/usage/ip/details |
| the play time of many viewers from the server data, ranked by the `user` claim of the playback token | `getUserDetails` /v2/usage/user/details |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). For a viewer with many playbacks, the answer takes a few seconds. |
| Maximum entries | 20 streams with 5 playbacks each | When the viewer played more streams, the top-level `truncated` is `true`. When the stream has more playbacks, `truncated` of the stream is `true`. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- For each stream, the route reads one shared budget of player events, oldest first: 1000 events for each playback of the stream in the answer. Each playback holds at most 1000 events.
- A playback with thousands of events can use the budget of the other playbacks of the same stream. The later events of these playbacks are then missing.
- When `events` misses events of the playback, `truncated` of the playback is `true`. A normal playback has fewer than 30 events. Thousands of events come from an error loop of the player.
- `from` must not be before 00:00 UTC of the day 31 days ago. An earlier `from` gives 400 (E1004).
- The route does not round `from` and `to`.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The route reads data only. It uses `POST` because it takes `userId` and `playerId` in the request body. `from` and `to` are query parameters.
- The route reads the events of the nanoStream H5Live player. MoQ playbacks are included:
- When `userId` is an IPv4 or IPv6 address, the route finds the events from this IP address.
- Each other value is an application user ID that the player sends (`application_user_id`). The value must agree exactly.
- Use a short time range first. Make it longer when the viewer has no playback in it.
- One playback is the set of events with one player ID for one stream. A player ID is new for each player instance.

### Entries

- `start` and `end` are the first and the last event of the playback in the time range. The route cuts them at `from` and `to`.
- The streams are sorted by the number of events, highest first.
- The route takes the 5 playbacks with the newest `start` per stream. It sorts them by `start`, newest first.
- The events of a playback are sorted by time, oldest first. All times are UTC.
- The detail fields (`os`, `browser`, `city` and the others) give the most frequent value of the playback. A field is missing when the player did not send it.
- Next step for one playback: send `streamname` as `streams`, `playerId` in the path, and `start` and `end` as `from` and `to` to a playback metric route. The time series need `interval` and take at most 12 hours, or 7 days with `interval` `hour`.

### Filters

- Do not send `streams` or `tags` in the query. The route rejects them with 400 (E1005).

### Without data

- Without a playback in the time range, the status is 2000 and `data` is an empty list. `truncated` is then `false`.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, as ISO-8601 or unix timestamp in seconds, UTC. Example: `"2026-10-07T09:00:00Z"` |
| `to` | query | yes | string |  | End of the time range, as ISO-8601 or unix timestamp in seconds, UTC. Example: `"2026-10-07T09:55:00Z"` |
| `userId` | body | yes | string |  | One IP address (IPv4 or IPv6) or one exact application user ID of the viewer. No `*`, and no `<` or `>` at the start. The route removes spaces at the start and at the end. |
| `playerId` | body | no | string |  | The player ID of one known playback. This is not a filter. When the limits of 20 streams or 5 playbacks would remove this playback, the route keeps it and its stream in the last place. Without it, the route keeps no special playback. The route ignores a value that is not a string or is empty. No `*`, and no `<` or `>` at the start. The route removes spaces at the start and at the end. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
truncated: boolean — `true` when the viewer played more than 20 streams in the time range.
data: array of object — One entry per stream, at most 20, sorted by the number of events, highest first.
  streamname: string — The stream that the viewer played.
  truncated: boolean — `true` when the stream has more than 5 playbacks of the viewer.
  playouts: array of object — One entry per playback, at most 5, sorted by `start`, newest first.
    playerId: string — The player ID of the playback.
    start: string (date-time) — The first event of the playback in the time range, ISO-8601, UTC.
    end: string (date-time) — The last event of the playback in the time range, ISO-8601, UTC.
    duration: object
      seconds: integer — `end` minus `start` in whole seconds, rounded down.
    os?: string — Operating system of the viewer device.
    osVersion?: string — Version of the operating system.
    referrer?: string — URL of the web page that holds the player.
    deviceType?: string ["Mobile","Desktop","Unknown"] — Device type from `os`.
    playerVersion?: string — Version of the H5Live player.
    browser?: string — Browser of the viewer.
    browserVersion?: string — Version of the browser.
    city?: string — City of the viewer IP address.
    country?: string — Country name of the viewer IP address, in English.
    ip?: string — IP address of the viewer.
    width?: integer — Video width of the played stream in pixels.
    height?: integer — Video height of the played stream in pixels.
    eventId?: string — Application event ID from the player configuration.
    userId?: string — Application user ID from the player configuration.
    customField1?: string — Application custom field 1 from the player configuration.
    truncated: boolean — `true` when `events` misses player events of the playback.
    events: array of object — The player events of the playback, oldest first.
      timestamp: number — Time of the event as Unix time in seconds with milliseconds as fraction, UTC.
      timestampAsString: string (date-time) — Time of the event in ISO-8601 with milliseconds, UTC.
      type: string ["PLAY","PAUSE","ERROR","ABR_SWITCH"] — The player event:
- `PLAY`: the playback started.
      errorCode?: integer — The H5Live player error code.
      startTime?: object — The time from the start request to the playback.
        seconds: number — Time to start in seconds, rounded to 2 decimals.
      pauseReason?: string — The pause reason that the player sent, for example `normal`, `buffer` or `interactionrequired`.
      abrStream?: string — The stream name of the ABR rendition.
```

### Examples

`playouts` — Two streams of one viewer:

```json
{
 "truncated": false,
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "truncated": false,
   "playouts": [
    {
     "playerId": "12345678901",
     "start": "2026-10-07T09:35:52Z",
     "end": "2026-10-07T09:48:17Z",
     "duration": {
      "seconds": 744
     },
     "os": "Mac OS X",
     "osVersion": "10_15_7",
     "referrer": "https://www.example.com/live",
     "deviceType": "Desktop",
     "playerVersion": "3.17.4",
     "browser": "Safari",
     "browserVersion": "26.6.2",
     "city": "Sampletown",
     "country": "United States",
     "ip": "198.51.100.7",
     "width": 1280,
     "height": 720,
     "eventId": "event1",
     "userId": "viewer-1042",
     "customField1": "CustomInfo1",
     "truncated": false,
     "events": [
      {
       "timestamp": 1791365755.123,
       "timestampAsString": "2026-10-07T09:35:55.123Z",
       "type": "ERROR",
       "errorCode": 1005
      },
      {
       "timestamp": 1791365755.481,
       "timestampAsString": "2026-10-07T09:35:55.481Z",
       "type": "PAUSE",
       "pauseReason": "interactionrequired"
      },
      {
       "timestamp": 1791365759.204,
       "timestampAsString": "2026-10-07T09:35:59.204Z",
       "type": "PLAY",
       "startTime": {
        "seconds": 2.99
       }
      },
      {
       "timestamp": 1791366002.037,
       "timestampAsString": "2026-10-07T09:40:02.037Z",
       "type": "ABR_SWITCH",
       "abrStream": "FoBar-SzB0r_2"
      }
     ]
    }
   ]
  },
  {
   "streamname": "FoBar-Xy12Z",
   "truncated": false,
   "playouts": [
    {
     "playerId": "12345678902",
     "start": "2026-10-07T09:24:18Z",
     "end": "2026-10-07T09:27:55Z",
     "duration": {
      "seconds": 216
     },
     "os": "Mac OS X",
     "osVersion": "10_15_7",
     "referrer": "https://www.example.com/live",
     "deviceType": "Desktop",
     "playerVersion": "3.17.4",
     "browser": "Safari",
     "browserVersion": "26.6.2",
     "country": "United States",
     "ip": "198.51.100.7",
     "width": 1280,
     "height": 720,
     "truncated": false,
     "events": [
      {
       "timestamp": 1791365068.652,
       "timestampAsString": "2026-10-07T09:24:28.652Z",
       "type": "PLAY",
       "startTime": {
        "seconds": 3.39
       }
      }
     ]
    }
   ]
  }
 ]
}
```

`truncated` — More than 20 streams, the answer shows 20 (shortened here to one):

```json
{
 "truncated": true,
 "data": [
  {
   "streamname": "FoBar-SzB0r",
   "truncated": true,
   "playouts": [
    {
     "playerId": "12345678901",
     "start": "2026-10-07T09:35:52Z",
     "end": "2026-10-07T09:48:17Z",
     "duration": {
      "seconds": 744
     },
     "ip": "198.51.100.7",
     "truncated": false,
     "events": []
    }
   ]
  }
 ]
}
```

`noData` — No playback of the viewer in the time range:

```json
{
 "truncated": false,
 "data": []
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. |  |
| 400 | 101002 (E1002) | `userId` is missing, empty or not a string. | `userInfo` key: `userId`. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, or `to` is before or the same as `from`. |  |
| 400 | 101004 (E1004) | `from` is before 00:00 UTC of the day 31 days ago. | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | the time range is longer than 31 days. | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | `userId` holds `*` or starts with `<` or `>`. | `userInfo` key: `userId`. |
| 400 | 101004 (E1004) | `playerId` holds `*` or starts with `<` or `>`. | `userInfo` key: `playerId`. |
| 400 | 101005 (E1005) | the query has `streams` (`userInfo` key `streams`) or `tags` (`userInfo` key `tags`). | Send the search value as `userId` in the body. |
| 400 | 101006 (E1006) | the body is not valid JSON. | The answer has no `userInfo`. `error.message` gives the parse error. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
