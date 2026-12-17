# getAlertEmailReceivers — Email receivers of the alert notifications

`GET https://metrics-api.nanostream.cloud/v2/alerting/config/email` · Alert Notification Configuration · customer

## Answers

Which email addresses get the alert notifications of your organization?
Asked as: alert email recipients, who gets alerts, notification emails

Your organization needs an Alertmanager configuration. Without one, the route gives 404 (E1014). Ask the nanocosmos support to create one.

## Use instead

| Need | Route |
|---|---|
| add an address | `addAlertEmailReceiver` /v2/alerting/config/email/add |
| remove one | `removeAlertEmailReceiver` /v2/alerting/config/email/delete |
| replace the whole list | `replaceAlertEmailReceivers` /v2/alerting/config/email/replaceAll |
| the webhook receiver | `getAlertWebhookReceiver` /v2/alerting/config/webhook |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum entries | 2 email receivers |  |

- The route reads the receivers of the Alertmanager configuration of your organization. It does not change data.
- A failure of the configuration service gives 500.

### Answer

- An email receiver gets the alert notifications of your organization by email.
- `configuredEmailReceivers` lists the configured addresses.

### Without data

- Without a configured email receiver, the status is 2000 and `configuredEmailReceivers` is an empty list.
- The status is 1000 when at least one address is configured.

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  configuredEmailReceivers: array of string — The configured email addresses, at most 2.
```

### Examples

`withData` — Two configured addresses:

```json
{
 "data": {
  "configuredEmailReceivers": [
   "alerts@example.com",
   "ops@example.com"
  ]
 }
}
```

`noData` — No configured address:

```json
{
 "data": {
  "configuredEmailReceivers": []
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
