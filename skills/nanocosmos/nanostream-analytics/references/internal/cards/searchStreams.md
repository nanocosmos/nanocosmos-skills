# searchStreams — Streams of one stream name or tag

`POST https://metrics-api.nanostream.cloud/v2/stream/search` · Streams · internal

## Answers

Which streams does a stream name or a stream tag stand for in a time range?
Asked as: resolve stream name, streams of a tag, stream lookup

## Use instead

| Need | Route |
|---|---|
| the publishes of one of these streams | `getPublishes` /v2/publish |
| the streams that one viewer played | `searchPlaybacks` /v2/playback/search |
| the streams of your organization with an ingest in a time range | `getIngestPlaytimeBreakdown` /v2/usage/{groupBy}/ingest/playtime |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). The route uses `to` only to remove streams that were created after `to`. |
| Maximum entries | 25 streams per tag | A tag can hold at most 25 streams that were created before `to`. With more streams, the status is 400 (E1004). |

- `from` must not be before 00:00 UTC of the day 31 days ago. An earlier `from` gives 400 (E1004).
- The tag search reads at most 100 active and 100 deleted streams. When one of these two groups has 100 streams, the status is 400 (E1004).
- The tag search finds the streams that Bintu, the nanoStream stream management service, changed in the last 90 days.
- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- The route reads data only. It uses `POST` because it takes `ingestInput` in the request body. `from` and `to` are query parameters.
- The route reads `ingestInput` as follows:
- A value with 5 letters or digits, a dash and more letters, digits, `_` or `-` is a stream name, for example `FoBar-SzB0r`.
- Each other value is a stream tag.
- A stream name gives one entry or an error. It never gives the status 2000:
- The stream must belong to your organization. An unknown stream or a stream of another organization gives 404 (E3001).
- The stream can be active or deleted.
- A stream name that your organization sets itself, without a stream in the stream service, gives one entry without `created`.
- The stream must be created before `to`. A younger stream gives 404 (E3001), and `userInfo.ingestInput` names its creation date.
- A tag gives the streams of the tag that were created before `to`. A value that is not a stream name and not a tag of your organization gives 404 (E3002).
- A stream without publishes of its own in the time range, for example a transcoded output, is listed as its ingest stream:
- The candidates are the ingest stream of the Bintu stream group and the other streams of the ABR configurations that H5Live players sent in the time range.
- The route takes a candidate only when it is the only one with publishes in the time range. Else the entry keeps the searched name.
- `sourceOf` names the searched transcoded streams that the route translated to this ingest stream. `sourceNote` says the same in one sentence for the user.
- An entry that replaces nothing has neither `sourceOf` nor `sourceNote`.
- A tag with the ingest stream and its outputs gives one entry for the ingest stream.

### Entries

- The list shows the streams that are active in Bintu first, then the deleted streams. Active means not deleted, not that the stream had a publish. Bintu sends each group newest first.
- Next step: send each `data.streams[].streamname` as `streams` to `/v2/publish` (`getPublishes`). That route takes a time range of at most 3 days.

### Filters

- Do not send `streams` or `tags` in the query. The route rejects them with 400 (E1005).

### Without data

- When no stream of the tag was created before `to`, the status is 2000 and `data.streams` is an empty list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, as ISO-8601 or unix timestamp in seconds, UTC. Example: `"2026-10-07T09:00:00Z"` |
| `to` | query | yes | string |  | End of the time range, as ISO-8601 or unix timestamp in seconds, UTC. Example: `"2026-10-07T11:00:00Z"` |
| `ingestInput` | body | yes | string |  | One exact stream name or one exact stream tag. No `*`, and no `<` or `>` at the start. The route removes spaces at the start and at the end. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: object
  inputType: string ["streamname","tag"] — How the route read `ingestInput`:
- `streamname`: as one stream name.
- `tag`: as one stream tag.
  streams: array of object — One entry per stream.
    streamname: string — The stream name.
    created?: string (date-time) — The creation time of the stream in ISO-8601 with milliseconds, UTC, as Bintu sends it.
    sourceOf?: array of string — The searched transcoded streams of an ABR setup that the route translated to this ingest stream, for example a 720p output.
    sourceNote?: string — One sentence for the user: which searched streams are transcoded streams of an ABR setup, that they were translated to this ingest stream, and that their publishes are those of this stream.
```

### Examples

`streamName` — A stream name:

```json
{
 "data": {
  "inputType": "streamname",
  "streams": [
   {
    "streamname": "FoBar-SzB0r",
    "created": "2019-06-06T22:48:48.939Z"
   }
  ]
 }
}
```

`replacedStream` — A transcoded output, replaced by its ingest stream:

```json
{
 "data": {
  "inputType": "streamname",
  "streams": [
   {
    "streamname": "FoBar-T8IlY",
    "created": "2026-06-15T10:57:43.288Z",
    "sourceOf": [
     "FoBar-QnDWM"
    ],
    "sourceNote": "'FoBar-QnDWM' is a transcoded stream of an ABR setup and was translated to its ingest stream 'FoBar-T8IlY'. The publishes are those of 'FoBar-T8IlY'."
   }
  ]
 }
}
```

`tag` — A tag with two streams:

```json
{
 "data": {
  "inputType": "tag",
  "streams": [
   {
    "streamname": "FoBar-Xy12Z",
    "created": "2026-09-02T18:20:55.000Z"
   },
   {
    "streamname": "FoBar-SzB0r",
    "created": "2026-08-19T10:12:33.000Z"
   }
  ]
 }
}
```

`noData` — No stream of the tag was created before `to`:

```json
{
 "data": {
  "inputType": "tag",
  "streams": []
 }
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101002 (E1002) | `from` or `to` is missing. |  |
| 400 | 101002 (E1002) | `ingestInput` is missing, empty or not a string. | `userInfo` key: `ingestInput`. |
| 400 | 101004 (E1004) | `from` or `to` is invalid, or `to` is before or the same as `from`. |  |
| 400 | 101004 (E1004) | `from` is before 00:00 UTC of the day 31 days ago. | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | the time range is longer than 31 days. | `userInfo` key: `timeRange`. |
| 400 | 101004 (E1004) | `ingestInput` holds `*` or starts with `<` or `>`. | `userInfo` key: `ingestInput`. |
| 400 | 101004 (E1004) | the tag holds more than 25 streams that were created before `to`, or the tag search finds 100 active or 100 deleted streams. | Search for one stream name. `userInfo` key: `ingestInput`. |
| 400 | 101005 (E1005) | the query has `streams` (`userInfo` key `streams`) or `tags` (`userInfo` key `tags`). | Send the search value as `ingestInput` in the body. |
| 400 | 101006 (E1006) | the body is not valid JSON. | The answer has no `userInfo`. `error.message` gives the parse error. |
| 404 | 103001 (E3001) | the stream name is not a stream of your organization, or the stream was created after `to`. | `error.userInfo.ingestInput` gives the reason. |
| 404 | 103002 (E3002) | `ingestInput` is not a stream name, and it is not a tag of your organization. | `error.userInfo.tag` names the value. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |
| 503 | 104043 (E4043) | the stream check failed twice. | Wait the number of seconds in the `Retry-After` header (10 to 30), then send the request again. A repeated request is cheap: the API keeps the creation date of each found stream for an hour. |
| 503 | 104027 (E4027) | the data request queue is full. | Wait the number of seconds in the `Retry-After` header (10 to 30), then send the request again. Send requests one after another, not in large parallel bursts. |

Also 401, 403, 429, 504: see "Shared errors" in the catalog header.
