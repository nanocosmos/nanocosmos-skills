# replaceAlertWebhookReceiver — Replace or remove the webhook receiver of the alert notifications

`PUT https://metrics-api.nanostream.cloud/v2/alerting/config/webhook/replace` · Alert Notification Configuration · customer

## Answers

How do you replace the webhook receiver of the alert notifications of your organization, or remove it?
Asked as: replace alert webhook, change webhook url, update webhook receiver

Your organization needs an Alertmanager configuration. Without one, the route gives 404 (E1014). Ask the nanocosmos support to create one.

## Use instead

| Need | Route |
|---|---|
| add a webhook when none is configured | `addAlertWebhookReceiver` /v2/alerting/config/webhook/add |
| remove it with an error when none is configured | `removeAlertWebhookReceiver` /v2/alerting/config/webhook/delete |
| replace the email receivers | `replaceAlertEmailReceivers` /v2/alerting/config/email/replaceAll |
| Before: get the configured webhook | `getAlertWebhookReceiver` /v2/alerting/config/webhook |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum entries | 1 webhook receiver |  |

- Without a body, without `webhookUrl` or with an empty `webhookUrl`, the route removes the webhook and answers `configuredWebhookUrl: null`.
- The URL must start with `http://` or `https://`. An invalid URL gives 400 (E1004), key `requestBody`.
- A body with an unknown key and no URL gives 400 (E1004), `userInfo.invalidFields` lists the keys. With a URL, unknown keys are ignored.
- The route changes the receivers of the Alertmanager configuration of your organization.
- A failure of the configuration service gives 500.

### Answer

- The URL in the request body replaces the webhook receiver; without a URL, the route removes it. The old URL stops receiving the alert notifications.
- A webhook receiver gets the alert notifications of your organization by an HTTP POST to its URL.
- The answer has status 1000 and `configuredWebhookUrl` is the configured URL after the change, `null` after a removal.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `webhookUrl` | body | no | string (uri) | e.g. `https://example.com/webhook` | The new webhook URL. It must start with `http://` or `https://`. Missing or empty, the route removes the webhook. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  configuredWebhookUrl: string, nullable — The configured webhook URL, `null` when none is configured.
```

### Examples

`withData` — The webhook was replaced:

```json
{
 "data": {
  "configuredWebhookUrl": "https://example.com/webhook"
 }
}
```

`noData` — An empty body removed the webhook:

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
| 400 | 101004 (E1004) | the request body is not valid. `webhookUrl` is not an HTTP or HTTPS URL. `userInfo.requestBody` names the problem. Send a URL that starts with `http://` or `https://`. The body holds an unknown key and no URL. `userInfo.invalidFields` lists the keys. Send `webhookUrl` or an empty body. | `userInfo` names the problem. |
| 404 | 101014 (E1014) | no Alertmanager configuration for your organization; `userInfo.config` says so. | Ask the nanocosmos support to create one. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 403, 429: see "Shared errors" in the catalog header.
