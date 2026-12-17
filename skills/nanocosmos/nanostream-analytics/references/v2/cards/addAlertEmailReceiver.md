# addAlertEmailReceiver — Add one email receiver for the alert notifications

`POST https://metrics-api.nanostream.cloud/v2/alerting/config/email/add` · Alert Notification Configuration · customer

## Answers

How do you add one email address to the receivers of the alert notifications of your organization?
Asked as: add alert email, subscribe email alerts, new alert recipient

Your organization needs an Alertmanager configuration. Without one, the route gives 404 (E1014). Ask the nanocosmos support to create one.

## Use instead

| Need | Route |
|---|---|
| change the whole list | `replaceAlertEmailReceivers` /v2/alerting/config/email/replaceAll |
| remove an address | `removeAlertEmailReceiver` /v2/alerting/config/email/delete |
| add the webhook receiver | `addAlertWebhookReceiver` /v2/alerting/config/webhook/add |
| Before: get the configured addresses | `getAlertEmailReceivers` /v2/alerting/config/email |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum entries | 2 email receivers | With 2 configured addresses, the route gives 400 (E1013) before it checks the address. Remove one first. |

- An address that is configured gives 409 (E1012).
- A missing or invalid `emailReceiver` gives 400 (E1004), key `requestBody`. The address needs a dot in the domain.
- The route changes the receivers of the Alertmanager configuration of your organization.
- A failure of the configuration service gives 500.

### Answer

- An email receiver gets the alert notifications of your organization by email.
- The answer has status 1000 and `configuredEmailReceivers` lists all configured addresses after the change.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `emailReceiver` | body | yes | string (email) | e.g. `alerts@example.com` | The address to add. It needs a dot in the domain. |

Example body:

```json
{
 "emailReceiver": "alerts@example.com"
}
```

## Response 201

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  configuredEmailReceivers: array of string — The configured email addresses, at most 2.
```

### Examples

`withData` — The address was added:

```json
{
 "data": {
  "configuredEmailReceivers": [
   "alerts@example.com"
  ]
 }
}
```

## Errors

| HTTP | Code | Meaning | Fix |
|---|---|---|---|
| 400 | 101004 (E1004) | `emailReceiver` is missing or not a valid email address. | `userInfo.requestBody` names the problem. Send a valid address with a dot in the domain. |
| 400 | 101013 (E1013) | 2 email receivers are configured. | `userInfo.email` names the limit. Remove one with `/v2/alerting/config/email/delete` (`removeAlertEmailReceiver`) first. |
| 404 | 101014 (E1014) | no Alertmanager configuration for your organization; `userInfo.config` says so. | Ask the nanocosmos support to create one. |
| 409 | 101012 (E1012) | the address is configured; `userInfo.email` names it. | No change is needed. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 403, 429: see "Shared errors" in the catalog header.
