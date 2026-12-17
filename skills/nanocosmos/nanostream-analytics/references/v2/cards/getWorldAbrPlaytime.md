# getWorldAbrPlaytime — Playtime per country, device type and ABR profile in seconds

`GET https://metrics-api.nanostream.cloud/v2/world/abr/playtime` · World map metrics · customer

## Answers

How many seconds did H5Live and MoQ playbacks play on each ABR profile, for mobile and desktop devices, in each country?
Asked as: abr playtime per country, abr profile map, mobile desktop abr playtime

Configure the H5Live player to send metrics. Without metrics from the player, the route has no data. MoQ playbacks are included.

## Use instead

| Need | Route |
|---|---|
| the playtime per ABR profile without countries | `getAbrPlaytimePerProfile` /v2/abr/profiles/use/playtime |
| the top 10 streams, cities, IP addresses or another term of one country | `getWorldAbrPlaytimeZoom` /v2/world/abr/playtime/{breakdownTerm}/zoom |
| Before: get the tag names | `getStreamTags` /v2/filters/tags |
| Before: get the country codes | `getFilterCountries` /v2/filters/countries |
| Before: get the event IDs | `getFilterEvents` /v2/filters/events |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). A token without the `metrics` audience gives 403 (E5001). |
| Maximum time range | 31 days | A longer time range gives 400 (E1004). |
| Maximum entries | no cap | The list holds up to about 300 countries. With `usRegions=true`, 7 US regions replace `US`. |
| Data retention | about 45 days | An older time range has no data (status 2000); the answer then carries `dataRetention` with `completeFrom`. |
| Delay | about 1 minute | The newest buckets can still be empty or too low; the answer then carries `dataDelay` with `completeUntil`. |

- The answer can carry `dataRetention` (start of the complete data) and `dataDelay` (end of the complete data), see "Data retention" and "Data delay" in the catalog header.

### Metric

- One event is a PAUSE or a SWITCH_STREAM_SUCCESS event of the H5Live player with a video height above 0 and an elapsed time of 1 second or more.
- Elapsed time is play time plus buffering time since the last play, resume or profile switch. Thus the segments of a playback add up without double counting.
- `abrProfile` is the video height of the profile in pixels, for example 720.
- `totalPlaybackTime.seconds` of a profile is the sum of the elapsed time of its events, rounded to whole seconds.
- `totalPlaybackTime.seconds` of a device type is the sum of its profiles.
- `mobile` holds the events of the operating systems Android and iOS. `desktop` holds the events of all other operating systems.
- The values are approximate: per profile, only the top 10 operating systems count.

### Entries

- One entry per country. `country` is the name, `alpha2` is the alpha-2 country code. The entry `US` holds the whole United States, also the US data without a location.
- With `usRegions=true`, seven US regions replace the entry `US`: `US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast, `US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast. `alpha2` is then the region code. The parameter `usRegions` gives the rectangles of the regions.
- With `usRegions=true`, a US event without a location is in no entry.
- The profiles are sorted by video height, ascending. Mobile and desktop list the same profiles in the same order.
- A profile without playtime on a device type has `seconds: 0`.
- Sorted by the sum of the mobile total and the desktop total, descending.

### Filters

- `countries` takes alpha-2 country codes. An unknown code, for example `XX` or `AQ`, gives 400 (E1004).
- `usRegions` works with and without `countries`. With `usRegions=true`, the seven US regions stand in the list when `countries` is absent or holds `US`; another `countries` value leaves them out. A US region code in `countries`, for example `US_EN`, gives 400 (E1004).
- A stream name that does not start with 5 characters and a dash gives 400 (E1004).
- An unknown stream gives 404 (E3001). An unknown tag gives 404 (E3002). Tags without a common stream give 404 (E1010).

### Without data

- The status is 1000 when the route found data.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `from` | query | yes | string |  | Start of the time range, inclusive, as ISO 8601 or Unix time in seconds, UTC. Example: `"2026-03-14T15:44"` |
| `to` | query | yes | string |  | End of the time range, exclusive, as ISO 8601 or Unix time in seconds, UTC: the route uses the data before `to`. Example: `"2026-03-14T15:54"` |
| `streams` | query | no | array of string | max 50 items | Up to 50 stream names; the values combine with OR. |
| `countries` | query | no | array of string | Get the values from `/v2/filters/countries` (`getFilterCountries`). | Alpha-2 country codes, for example `DE`; the values combine with OR, without a count limit. |
| `usRegions` | query | no | boolean | default `false` | How the answer gives the United States; `false` (default): one entry `US` for the whole United States. Example: `true` |
| `tags` | query | no | array of string | max 5 items; Get the values from `/v2/filters/tags` (`getStreamTags`). | Up to 5 stream tags; the values combine with AND: the route takes the streams that have all tags. |
| `events` | query | no | array of string | Get the values from `/v2/filters/events` (`getFilterEvents`). | Event IDs of the H5Live player; the values combine with OR, without a count limit. |
| `format` | query | no | string | `csv` | `csv` gives the answer as CSV instead of JSON. Without `format`, or with another value, the answer is JSON. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode`, `statusInfo`, `dataRetention` and `dataDelay`, see "Response envelope" in the catalog header.

```
data: array of object — One entry per country or US region, sorted by the sum of the mobile and desktop totals, descending.
  country: string — The country name, for example `Germany`, or the name of a US region, for example `North of US East Coast`.
  alpha2: string — The alpha-2 country code, for example `DE`, or the code of a US region:
`US_EN` North of US East Coast, `US_EM` Middle of US East Coast, `US_ES` South of US East Coast,
`US_IN` North of US Interior, `US_IS` South of US Interior, `US_WN` North of US West Coast, `US_WS` South of US West Coast.
  deviceTypes: object
    mobile: object
      abrProfiles: array of object — One entry per ABR profile, ascending by video height.
        abrProfile: integer — The video height of the ABR profile in pixels, for example 720.
        totalPlaybackTime: object
          seconds: integer — The sum of the elapsed time (play time plus buffering time) of the events of this profile, in whole seconds. 0 when the device type has no playtime on this profile.
      totalPlaybackTime: object
        seconds: integer — The sum of the profiles of this device type, in whole seconds.
    desktop: object
      abrProfiles: array of object — One entry per ABR profile, ascending by video height.
        abrProfile: integer — The video height of the ABR profile in pixels, for example 720.
        totalPlaybackTime: object
          seconds: integer — The sum of the elapsed time (play time plus buffering time) of the events of this profile, in whole seconds. 0 when the device type has no playtime on this profile.
      totalPlaybackTime: object
        seconds: integer — The sum of the profiles of this device type, in whole seconds.
```

### Examples

`withData` — Playtime per device type and ABR profile per country:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "deviceTypes": {
    "mobile": {
     "abrProfiles": [
      {
       "abrProfile": 360,
       "totalPlaybackTime": {
        "seconds": 1200
       }
      },
      {
       "abrProfile": 720,
       "totalPlaybackTime": {
        "seconds": 3600
       }
      }
     ],
     "totalPlaybackTime": {
      "seconds": 4800
     }
    },
    "desktop": {
     "abrProfiles": [
      {
       "abrProfile": 360,
       "totalPlaybackTime": {
        "seconds": 0
       }
      },
      {
       "abrProfile": 720,
       "totalPlaybackTime": {
        "seconds": 9000
       }
      }
     ],
     "totalPlaybackTime": {
      "seconds": 9000
     }
    }
   }
  },
  {
   "country": "United States",
   "alpha2": "US",
   "deviceTypes": {
    "mobile": {
     "abrProfiles": [
      {
       "abrProfile": 360,
       "totalPlaybackTime": {
        "seconds": 300
       }
      },
      {
       "abrProfile": 720,
       "totalPlaybackTime": {
        "seconds": 0
       }
      }
     ],
     "totalPlaybackTime": {
      "seconds": 300
     }
    },
    "desktop": {
     "abrProfiles": [
      {
       "abrProfile": 360,
       "totalPlaybackTime": {
        "seconds": 600
       }
      },
      {
       "abrProfile": 720,
       "totalPlaybackTime": {
        "seconds": 1500
       }
      }
     ],
     "totalPlaybackTime": {
      "seconds": 2100
     }
    }
   }
  }
 ]
}
```

`withUsRegions` — Playtime per device type and ABR profile per country and US region, with `usRegions=true`:

```json
{
 "data": [
  {
   "country": "Germany",
   "alpha2": "DE",
   "deviceTypes": {
    "mobile": {
     "abrProfiles": [
      {
       "abrProfile": 360,
       "totalPlaybackTime": {
        "seconds": 1200
       }
      },
      {
       "abrProfile": 720,
       "totalPlaybackTime": {
        "seconds": 3600
       }
      }
     ],
     "totalPlaybackTime": {
      "seconds": 4800
     }
    },
    "desktop": {
     "abrProfiles": [
      {
       "abrProfile": 360,
       "totalPlaybackTime": {
        "seconds": 0
       }
      },
      {
       "abrProfile": 720,
       "totalPlaybackTime": {
        "seconds": 9000
       }
      }
     ],
     "totalPlaybackTime": {
      "seconds": 9000
     }
    }
   }
  },
  {
   "country": "North of US West Coast",
   "alpha2": "US_WN",
   "deviceTypes": {
    "mobile": {
     "abrProfiles": [
      {
       "abrProfile": 360,
       "totalPlaybackTime": {
        "seconds": 300
       }
      },
      {
       "abrProfile": 720,
       "totalPlaybackTime": {
        "seconds": 0
       }
      }
     ],
     "totalPlaybackTime": {
      "seconds": 300
     }
    },
    "desktop": {
     "abrProfiles": [
      {
       "abrProfile": 360,
       "totalPlaybackTime": {
        "seconds": 600
       }
      },
      {
       "abrProfile": 720,
       "totalPlaybackTime": {
        "seconds": 1500
       }
      }
     ],
     "totalPlaybackTime": {
      "seconds": 2100
     }
    }
   }
  }
 ]
}
```

`noData` — No matching event in the time range:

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
| 400 | 101004 (E1004) | `from` or `to` is not a valid date, `to` is not after `from`, or the time range is longer than 31 days. | Correct the value or send a shorter time range. |
| 400 | 101004 (E1004) | a stream name in `streams` does not start with 5 characters and a dash. | The key is `streams`. |
| 400 | 101005 (E1005) | more than 50 names in `streams` (key `streams`) or more than 5 `tags` (key `tags`). | Send fewer. |
| 400 | 101004 (E1004) | `countries` holds an unknown alpha-2 code, for example `XX` or `AQ`. | The key is `countryCode`. Get the codes from `/v2/filters/countries` (`getFilterCountries`). |
| 400 | 101004 (E1004) | `countries` holds a US region code, for example `US_EN`. | The key is `countryCode`. Send `US` for the United States. |
| 400 | 101004 (E1004) | `usRegions` is not `true` or `false`. | The key is `usRegions`. |
| 404 | 103001 (E3001) | a stream in `streams` does not exist in your organization. | Correct the stream name. |
| 404 | 103002 (E3002) | a tag in `tags` does not exist in your organization. | Get the tags from `/v2/filters/tags` (`getStreamTags`). |
| 404 | 101010 (E1010) | the tags in `tags` have no common stream. | Send fewer or other tags. This error has no `userInfo`. |

Also 401, 403, 429, 500, 503, 504: see "Shared errors" in the catalog header.
