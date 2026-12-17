# getAlertWebhookReceiver — Webhook receiver of the alert notifications

`GET https://metrics-api.nanostream.cloud/v2/alerting/config/webhook` · Alert Notification Configuration · customer

## Answers

Which webhook URL gets the alert notifications of your organization?
Asked as: alert webhook, configured webhook, webhook receiver

Your organization needs an Alertmanager configuration. Without one, the route gives 404 (E1014). Ask the nanocosmos support to create one.

## Use instead

| Need | Route |
|---|---|
| add a webhook | `addAlertWebhookReceiver` /v2/alerting/config/webhook/add |
| remove it | `removeAlertWebhookReceiver` /v2/alerting/config/webhook/delete |
| replace it | `replaceAlertWebhookReceiver` /v2/alerting/config/webhook/replace |
| the email receivers | `getAlertEmailReceivers` /v2/alerting/config/email |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum entries | 1 webhook receiver |  |

- The route reads the receivers of the Alertmanager configuration of your organization. It does not change data.
- A failure of the configuration service gives 500.

### Answer

- A webhook receiver gets the alert notifications of your organization by an HTTP POST to its URL.
- `configuredWebhookUrl` is the configured URL.

### Without data

- Without a configured webhook, the status is 2000 and `configuredWebhookUrl` is `null`.
- The status is 1000 when a webhook is configured.

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  configuredWebhookUrl: string, nullable — The configured webhook URL, `null` when none is configured.
```

### Examples

`withData` — A configured webhook:

```json
{
 "data": {
  "configuredWebhookUrl": "https://example.com/webhook"
 }
}
```

`noData` — No configured webhook:

```json
{
 "data": {
  "configuredWebhookUrl": null
 }
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 404 | 101014 (E1014) | no Alertmanager configuration for your organization; `userInfo.config` says so. | Ask the nanocosmos support to create one. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 403, 429: see "Shared errors" in the catalog header.
