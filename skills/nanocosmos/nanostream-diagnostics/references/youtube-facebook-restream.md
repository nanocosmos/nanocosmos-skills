---
id: youtube-facebook-restream
audience: customer
category: setup
triggers:
  - restream to youtube
  - restream to facebook
  - youtube live restreaming
  - facebook live restreaming
  - push url
  - push_url
  - simulcast
  - multistream
  - stream to youtube and facebook
  - youtube live dashboard
  - facebook stream key
  - RTMPS facebook
severity_default: LOW
---

## YouTube and Facebook Live Restreaming (Push URL)

### When to Use
A customer wants to restream their nanoStream broadcast out to YouTube Live and/or Facebook Live, or asks about the bintu "push URL" feature. Full API reference: https://api.nanostream.cloud/docs/bintu/#operation/Set%20Push%20URL

### Core Mechanism
Both platforms use the same bintu API call — set a **push URL** on the stream, and bintu forwards (restreams) the broadcast to that destination:

```bash
curl -H "content-type: application/json" -H "x-bintu-apikey: YOUR_BINTU_API_KEY" -X PUT \
  -d "{\"url\":\"<destination_rtmp_url>\"}" \
  https://bintu.nanostream.cloud/stream/YOUR_BINTU_STREAM_ID/push_url
```

- `YOUR_BINTU_API_KEY` — a bintu API key.
- `YOUR_BINTU_STREAM_ID` — the bintu **stream ID**, not the stream key/stream name. These are frequently confused — the stream ID is what goes in the URL path here; the stream key/name is what the customer's encoder publishes as.

**Which stream gets the push URL:**

- **Single stream:** that stream.
- **ABR stream group (stream with transcoding):** the **main stream** — the passthrough (index 0), the stream name the encoder sends to. The destination then receives the original ingest quality. The transcoded qualities keep running while the push is active.
- In the Dashboard, open the stream, select the main stream in the stream group view, edit **Push URL** and save. The API call above does the same with the main stream's ID.

Use `stream-config-lookup` first if it is unclear whether the stream is `single` or `group`, or which member is index 0.


**Removing a push URL:** call the same route with `null` as the URL: `-d '{"url":null}'`. An empty string is not the documented way. The change applies when the stream is restarted (stop and start the encoder).

Only `<destination_rtmp_url>` differs between YouTube and Facebook — see below.

### A) YouTube
1. On the YouTube Live Dashboard (https://www.youtube.com/live_dashboard), under **Encoder Settings**, copy the **RTMP Server URL** and **Stream Name/Key** separately.
2. Concatenate them into one URL: `<RTMP Server URL>/<Stream Name>` — e.g. `rtmp://a.rtmp.youtube.com/live2` + `aaaa-bbbb-cccc-dddd` → `rtmp://a.rtmp.youtube.com/live2/aaaa-bbbb-cccc-dddd`.
3. Set this as the push URL in the Dashboard or via the API call above, on the stream named in "Which stream gets the push URL".

**Important operational caveat — this is the most common failure mode, not a one-time setup step:** bintu's push URL implementation resolves and stores the destination's **IP address at the time the push URL is set**, not the domain name. YouTube's `a.rtmp.youtube.com` resolves to different IPs frequently, so a push URL that worked initially can silently start failing once YouTube's IP changes. The fix is to **re-set the push URL periodically** (re-resolving the domain fresh each time) rather than setting it once and assuming it stays valid indefinitely. If a customer reports "restreaming to YouTube worked, then stopped," this IP-staleness issue is the first thing to check — not a bug on nanoStream's side.

### B) Facebook Live
Facebook requires RTMPS, and bintu supports this restreaming to Facebook with one specific substitution: replace Facebook's actual RTMPS endpoint `rtmps://live-api-s.facebook.com:443/rtmp/` with `rtmp://127.0.0.1:8443/rtmp/` when constructing the push URL — this loopback address is bintu's internal handler for the RTMPS connection to Facebook, not a literal external address.

```bash
curl -X PUT -H "content-type: application/json" \
  -H "x-bintu-apikey: YOUR_BINTU_API_KEY" \
  -d "{\"url\":\"rtmp://127.0.0.1:8443/rtmp/YOUR_FACEBOOK_STREAM_KEY\"}" \
  https://bintu.nanostream.cloud/stream/YOUR_BINTU_STREAM_ID/push_url
```

`YOUR_FACEBOOK_STREAM_KEY` is obtained from Facebook's own live producer/streaming setup. Set it on the same stream as for YouTube (see "Which stream gets the push URL").

### C) Simultaneous YouTube + Facebook
**Not currently possible.** Each bintu stream supports only **one push URL at a time** — a customer wanting both destinations simultaneously would need to restream to one platform directly via bintu's push URL, and handle the second destination through some other means (e.g. a separate encoder output, or a third-party restreaming/simulcast tool) — this isn't something bintu's push URL feature can do on its own.

### D) Other platforms
The push URL is generic: any `rtmp://` destination outside nanocosmos is accepted (Twitch, a customer's own RTMP server, any other RTMP ingest). Only the `rtmp:` protocol is accepted (an `rtmps://` URL is refused); for Facebook's RTMPS endpoint use the substitution in section B. The destination host is resolved to an IPv4 address when the push URL is set, so the YouTube caveat above applies to every destination whose IP changes: re-set the push URL if restreaming stops after the destination's IP changed.

### Customer Response Guidance
- Always clarify stream ID vs. stream key/name if the customer seems to be mixing them up — it's a frequent point of confusion in this API.
- **If the customer's stream may be an ABR stream group, run `stream-config-lookup` first** and name the main stream (index 0) as the push URL target — don't assume the stream ID they mention is the main stream; it can be one of the transcoded qualities.
- Customers who prefer not to use the API can set the push URL in the Dashboard (stream overview → main stream → Push URL).
- For YouTube setups, proactively mention the IP-staleness caveat rather than waiting for the customer to report an unexplained failure later.
- For Facebook, give the exact `rtmp://127.0.0.1:8443/rtmp/` substitution — don't let a customer try to push directly to Facebook's real RTMPS URL, it won't work through this mechanism.
- If asked for simultaneous multi-platform restreaming, say clearly that it's not supported today rather than implying a workaround exists within bintu.

### Contact nanocosmos support when
- Customer needs simultaneous restreaming to multiple destinations from one stream — not supported, would need a feature request or an external multistreaming solution
- YouTube restreaming fails after initially working and the customer has already re-set the push URL with a fresh resolution — may indicate something else is wrong, worth deeper investigation
- Push URL was set correctly on the main stream (verified via `stream-config-lookup`) but restreaming still doesn't work — needs deeper investigation rather than assuming customer error
