# removeAlertWebhookReceiver — Remove the webhook receiver of the alert notifications

`DELETE https://metrics-api.nanostream.cloud/v2/alerting/config/webhook/delete` · Alert Notification Configuration · customer

## Answers

How do you remove the webhook receiver of the alert notifications of your organization?
Asked as: remove alert webhook, delete webhook, stop webhook notifications

Your organization needs an Alertmanager configuration. Without one, the route gives 404 (E1014). Ask the nanocosmos support to create one.

## Use instead

| Need | Route |
|---|---|
| add a webhook again | `addAlertWebhookReceiver` /v2/alerting/config/webhook/add |
| remove an email receiver | `removeAlertEmailReceiver` /v2/alerting/config/email/delete |
| Before: get the configured webhook | `getAlertWebhookReceiver` /v2/alerting/config/webhook |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |

- The request has no body.
- Without a configured webhook, the route gives 404 (E1016).
- The route changes the receivers of the Alertmanager configuration of your organization.
- A failure of the configuration service gives 500.

### Answer

- The webhook stops receiving the alert notifications.
- A webhook receiver gets the alert notifications of your organization by an HTTP POST to its URL.
- The answer has status 1000 and no `data`.

## Response 200

The answer has only `statusCode` and `statusInfo`, no `data`.

### Examples

`withData` — The webhook was removed:

```json
{}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 404 | 101016 (E1016) | no webhook is configured. | `userInfo.webhook` says so. No change is needed. |
| 404 | 101014 (E1014) | your organization has no Alertmanager configuration. | `userInfo.config` says so. Ask the nanocosmos support to create one. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 403, 429: see "Shared errors" in the catalog header.
