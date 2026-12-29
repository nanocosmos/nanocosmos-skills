# Adaptive Bitrate stream groups in the bintu API

How an Adaptive Bitrate (ABR) stream looks in the bintu API, and the rules for
code that lists, creates, extends or plays one. For "ABR doesn't work" on a
running stream, use `nanostream-diagnostics` (`references/abr-transcoding-troubleshooting.md`).

## One group, several streams

- An ABR stream is a **stream group**: the original (the stream the encoder
  sends to) plus one stream per extra quality, each made by the transcoder.
- **Every quality is a stream of its own** in `GET /stream`, with its own id
  and name, and the group's id in `streamgroup`.
- **The original is the member whose `id` equals its `streamgroup`** (a stream
  without ABR has no `streamgroup`, or its own id there):

  ```js
  const isOriginal = s => s && s.id && (!s.streamgroup || s.streamgroup === s.id);
  ```

- A quality carries the same `updatedAt` as its original, so
  `GET /stream?order=desc` can list a quality before its original. A list
  meant for people ("your streams", "pick a stream") keeps the originals only;
  ask for more than you show, since the qualities take up rows.
- **Never offer a quality as "the stream":**
  - its name is not the ingest stream key; the encoder sends to the original's
    name;
  - stream options such as captions live on the group: read on a quality they
    come back empty, and enabling them there fails with 409 (code 3024) when
    the group already has them.
- To go from a quality to its original, read the stream named in its
  `streamgroup` (`GET /stream/{streamgroup}`).

## Is ABR on for a stream?

- Ask the group: `GET /stream/{id}/group`. Its `playout.h5live` has one entry
  per member, so **members − 1 = extra qualities**. One entry means no ABR.
- Do not decide from the stream's `transcoding` field: it can read `false` on
  a stream whose group has extra qualities.
- Quality labels for a picker come from the same call: each `playout.h5live`
  entry has the member's name (`rtmp.streamname`) and, once it runs, an
  `info` block with `height`, `bitrate` and `fps`.
  - `bitrate` can arrive in bit/s or kbit/s: treat values above 20000 as bit/s.
  - The original often has no bitrate there. Label it "Original" rather than
    guessing.

## Qualities (transcoding profiles)

- `GET /transcoding_profiles` lists what the organisation may use. Each
  profile's `vtrans` object carries `width`, `height`, `bitrate` (kbit/s) and
  `fps`; names follow `vtrans2-<width>x<height>x<kbps>x<fps>`, for example
  `vtrans2-1280x720x2000x30`.
- The list can hold several profiles with the same size and bitrate (older
  `vtrans-` and newer `vtrans2-` names). Show one per label and prefer
  `vtrans2-`.
- Profiles without a size or bitrate are not qualities a viewer can pick; leave
  them out of a picker.
- **At most three extra qualities per stream.**
- Each quality must be below the ingest bitrate and below the quality above
  it, never above the ingest resolution; otherwise that rendition is not
  produced (see `nanostream-diagnostics`).

## Creating an ABR stream

Name the qualities when the stream is created:

```http
POST /stream
{ "tags": ["abr"], "transcodes": [ { "profile": "vtrans2-1280x720x2000x30" },
                                   { "profile": "vtrans2-640x360x400x25" } ] }
```

The encoder sends to the **transcoding ingest** (`bintu-vtrans`), taken from
the created stream's `ingest.rtmp.url`, never to the passthrough host
`bintu-stream`; on the passthrough host no quality is produced.

## Waiting for the encoder

Waiting for an ABR stream to go live is the same as for any stream: poll the
original with the lean, keyless read, `GET /stream/{id}?profile=player` and no
key or token header, and read `state` (see `references/bintu-streams.md`,
"Polling whether a stream is live"). Ask for the group (`GET /stream/{id}/group`) once it is live, to
label the qualities, not on every poll.

## Adding qualities to an existing stream

```http
PUT /stream/{id}/transcode
{ "profile": "vtrans2-640x360x400x25" }
```

- One call per quality; keep the total at three extra.
- **Not while the stream is live.** bintu refuses with "You can't add a
  transcode as long as the stream is live". Read the stream's `state` first;
  when it is `live`, ask the user to stop the encoder, add the qualities, then
  start the encoder again.
- Removing a quality, `DELETE /stream/{id}/transcode/{renditionId}`, is refused
  while live too (code 3014).
- Calls that worked before a refusal stay applied: after a partial failure,
  read the group again and add only what is missing.


## Playing the qualities

- Simplest: `source.group` with the group id; the player reads the qualities
  itself and switches automatically (see `references/player-config.md`, "Playing an ABR group").
- To show and switch qualities yourself, pass the members as `source.entries`,
  original first, then by bitrate, highest first. With 3+ entries the player
  switches automatically (`deviationOfMean2`); with exactly two set the rule
  yourself.
- **Automatic / Manual switch** on one running player, no rebuild:

  ```js
  // Manual: stop automatic switching, then go to the chosen entry.
  player.setAdaption({ rule: "none" });
  player.switchStream(index);              // index into source.entries
  // Automatic again:
  player.setAdaption({ rule: "deviationOfMean2" });
  ```

- Which entry is playing: `onStreamInfo` and `onSwitchStreamSuccess` carry the
  entry. Read `data.entry.index`, and fall back to the stream name
  (`data.entry.h5live.rtmp.streamname`, or `data.streamInfo.rtmp.streamname`)
  when there is no index. Light the matching quality in the UI from these
  events, not from the click, since a switch can fail (`onSwitchStreamFail`).
