# removeAlertEmailReceiver — Remove one email receiver of the alert notifications

`DELETE https://metrics-api.nanostream.cloud/v2/alerting/config/email/delete` · Alert Notification Configuration · customer

## Answers

How do you remove one email address from the receivers of the alert notifications of your organization?
Asked as: remove alert email, unsubscribe alerts, delete alert recipient

Your organization needs an Alertmanager configuration. Without one, the route gives 404 (E1014). Ask the nanocosmos support to create one.

## Use instead

| Need | Route |
|---|---|
| add the address again | `addAlertEmailReceiver` /v2/alerting/config/email/add |
| remove the webhook receiver | `removeAlertWebhookReceiver` /v2/alerting/config/webhook/delete |
| Before: get the configured addresses | `getAlertEmailReceivers` /v2/alerting/config/email |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |

- The request is a DELETE with a JSON body. Some HTTP clients drop the body of a DELETE; send it as on a POST.
- An address that is not configured gives 404 (E1011). `userInfo.configuredEmails.emails` lists the configured addresses.
- A missing or invalid `emailReceiver` gives 400 (E1004), key `requestBody`.
- The route changes the receivers of the Alertmanager configuration of your organization.
- A failure of the configuration service gives 500.

### Answer

- The address stops receiving the alert emails.
- An email receiver gets the alert notifications of your organization by email.
- The answer has status 1000 and `configuredEmailReceivers` lists the configured addresses after the change, an empty list after the last one.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `emailReceiver` | body | yes | string (email) | e.g. `alerts@example.com` | The configured address to remove. |

Example body:

```json
{
 "emailReceiver": "alerts@example.com"
}
```

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  configuredEmailReceivers: array of string — The configured email addresses, at most 2.
```

### Examples

`withData` — One address remains:

```json
{
 "data": {
  "configuredEmailReceivers": [
   "ops@example.com"
  ]
 }
}
```

`noData` — The last address was removed:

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
| 400 | 101004 (E1004) | `emailReceiver` is missing or not a valid email address; `userInfo.requestBody` names the problem. | Send `{ "emailReceiver": "<address>" }`. |
| 404 | 101011 (E1011) | the address is not configured. | `userInfo.email` names it, `userInfo.configuredEmails.emails` lists the configured addresses. Send one of them. |
| 404 | 101014 (E1014) | your organization has no Alertmanager configuration. | `userInfo.config` says so. Ask the nanocosmos support to create one. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 403, 429: see "Shared errors" in the catalog header.
