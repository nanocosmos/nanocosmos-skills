---
id: custom-domains
audience: customer
category: playback
triggers:
  - custom domain
  - custom domains
  - nanoStream Custom Domains
  - custom-domains.nanostream.cloud
  - which domain should we use
  - current domain
  - active domain
  - domain blocked
  - domain changed
  - domain switched
  - new domain
  - alternative domain
  - backup domain
  - next domain
  - replaces
  - organisation/domains
  - baseDomain
  - player setup page
  - 429 rate_limited
  - insufficient_permissions
---

## nanoStream Custom Domains

### When to Use

The customer plays through a **custom domain** (alternative playback domains for markets where the standard domains are blocked) and asks which domain to use now, why it changed, how to automate the switch, or what to change in the player. Also for sign-in and API errors of the Custom Domains page and API.

### How it works

- Custom domains can get blocked in some countries. When the **active** domain of an organisation is blocked, nanocosmos switches it to a new one.
- The customer does not need to wait for a message: the current domain can be looked up at any time, on the web page or through the API, and their systems can follow the switch by themselves.
- Only the domain in the player settings changes. Streams, stream names, group IDs and tokens stay the same.
- Organisations without a custom domain play through the standard nanocosmos domains (`nanocosmos.de`); the page and the API say so.
- Each organisation sees only its own domains, after signing in with its own credentials. There is no list of domains and no way to see the next domain in advance: follow the active domain.

| Shown | Meaning |
|---|---|
| **Active** | Use it now, for all viewers. |
| **Replaces** | The domain that was blocked most recently. Stop using it. |

### Look it up: the web page

1. Open https://custom-domains.nanostream.cloud
2. Sign in with the nanoStream dashboard account (email and password, a user with at least the nanoUser role) or with the organisation's API key.
3. The page shows the organisation, the active domain (with a copy button), the domain it replaced, and **Show me what to change**: the player setup page with the player config before and after, step by step, with a live preview.
4. The page checks again every minute while it is open. Nothing is stored in the browser; sign out when done.

### Automate it: the API

`GET https://custom-domains.nanostream.cloud/organisation/domains` returns the active domain, its hosts, the player settings and the replaced domain. Interactive documentation: https://custom-domains.nanostream.cloud/api/docs/

```sh
curl -H "X-BINTU-TOKEN: $NANOSTREAM_TOKEN" \
  https://custom-domains.nanostream.cloud/organisation/domains
```

- **Credentials**, server side only, never in a web page or app: preferably a nanoStream token of a user with at least the nanoUser role (`X-BINTU-TOKEN`; tokens expire, at most after a year, so renew in time), or the organisation API key (`X-BINTU-APIKEY`). `Authorization: Bearer <key or token>` works for both. `?apikey=` / `?token=` in the URL exists for a quick look in a browser only. Minting a token: `nanostream-token-generation.md`.
- **How often:** about once a minute. Send the last `ETag` back as `If-None-Match`; while nothing changed the answer is `304 Not Modified` without a body. More than 2 requests a second from one address are refused with `429`.
- **Fields:** `active.domain`, `active.since`, `active.hosts` (`play`, `api`, `telemetry`, `player`), `active.player.baseDomain` and `active.player.scriptUrl`, `active.playerSetupUrl`; `replaces.domain` and `replaces.blockedAt`. `active` and `replaces` can be `null`. For the standard domains (`nanocosmos.de`) there is no `player.baseDomain`: use the `hosts`.

### What to change in the player

- **nanoStream Player 5.1 or newer:** set `source.general.baseDomain` to `active.player.baseDomain` and load the player script from `active.player.scriptUrl`.
- **Older players:** set each host from `active.hosts`.
- Unsure: open the player setup page (**Show me what to change**, or `active.playerSetupUrl`). Field reference: `player-config-reference.md`.

### Errors

Errors come as `{"error": {"code": "…", "message": "…", "traceId": "…"}}`. Quote the `traceId` when contacting support.

| Status | `code` | What to do |
|---|---|---|
| 401 | `unauthorized`, `invalid_token`, `session_expired` | API key or token missing, wrong or expired: check it, or sign in again |
| 403 | `insufficient_permissions`, `forbidden` | the user lacks the nanoUser or nanoAdmin role, or the organisation is disabled: use the organisation API key, or contact support |
| 400 | `invalid_request` | e.g. a token sent as an API key, or both `apikey` and `token` |
| 429 | `rate_limited` | too many requests: wait the `Retry-After` seconds, then check at most once a minute |
| 503 | `state_unavailable`, `bintu_unavailable` | temporary: try again after `Retry-After` |

### Customer Response Guidance

- **Never write a custom domain name into an answer**, not even the customer's own: send them to the page or the API, where they sign in and see their own domains. A message pasted into the wrong conversation must not give anyone another organisation's domains.
- Never say "automatically": say that a blocked active domain is switched to a new one, so they keep checking the active domain and follow it.
- Never promise or reveal the next domain. Customers follow the active domain.
- Viewers in a market can't play although the page shows a new active domain: the player still uses the old domain. Point them to the player setup page.
- Viewers can't play on the domain the page shows as active: escalate (below) with the market, the time (UTC) and the organisation.


### Contact nanocosmos support when

- Viewers in a market can't play on the domain shown as active (it may be blocked and not switched yet)
- The page or the API shows no custom domain for an organisation that was told it has one
- The page or API answers `503` for longer than a few minutes
- The customer wants custom domains for an organisation that has none yet, or for an additional organisation
