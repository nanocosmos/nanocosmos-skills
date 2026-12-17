# addAlertWebhookReceiver — Add the webhook receiver for the alert notifications

`POST https://metrics-api.nanostream.cloud/v2/alerting/config/webhook/add` · Alert Notification Configuration · customer

## Answers

How do you add one webhook URL as the receiver of the alert notifications of your organization?
Asked as: add alert webhook, webhook notifications, alert webhook url

Your organization needs an Alertmanager configuration. Without one, the route gives 404 (E1014). Ask the nanocosmos support to create one.

## Use instead

| Need | Route |
|---|---|
| change a configured webhook | `replaceAlertWebhookReceiver` /v2/alerting/config/webhook/replace |
| remove it | `removeAlertWebhookReceiver` /v2/alerting/config/webhook/delete |
| add an email receiver | `addAlertEmailReceiver` /v2/alerting/config/email/add |
| Before: get the configured webhook | `getAlertWebhookReceiver` /v2/alerting/config/webhook |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum entries | 1 webhook receiver | With a configured webhook, the route gives 400 (E1017); use `/v2/alerting/config/webhook/replace` (`replaceAlertWebhookReceiver`) to change it. |

- The URL must start with `http://` or `https://`. A missing or invalid `webhookUrl` gives 400 (E1004), key `requestBody`.
- The route changes the receivers of the Alertmanager configuration of your organization.
- A failure of the configuration service gives 500.

### Answer

- A webhook receiver gets the alert notifications of your organization by an HTTP POST to its URL.
- The answer has status 1000 and `configuredWebhookUrl` is the configured URL.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `webhookUrl` | body | yes | string (uri) | e.g. `https://example.com/webhook` | The webhook URL. It must start with `http://` or `https://`. |

Example body:

```json
{
 "webhookUrl": "https://example.com/webhook"
}
```

## Response 201

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  configuredWebhookUrl: string, nullable — The configured webhook URL, `null` when none is configured.
```

### Examples

`withData` — The webhook was added:

```json
{
 "data": {
  "configuredWebhookUrl": "https://example.com/webhook"
 }
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101004 (E1004) | `webhookUrl` is missing or not an HTTP or HTTPS URL. | `userInfo.requestBody` names the problem. Send a URL that starts with `http://` or `https://`. |
| 400 | 101017 (E1017) | a webhook is configured. | `userInfo.webhook` names the limit, `userInfo.configuredWebhookUrl` the configured URL. Use `/v2/alerting/config/webhook/replace` (`replaceAlertWebhookReceiver`) to change it. |
| 404 | 101014 (E1014) | no Alertmanager configuration for your organization; `userInfo.config` says so. | Ask the nanocosmos support to create one. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 403, 429: see "Shared errors" in the catalog header.
