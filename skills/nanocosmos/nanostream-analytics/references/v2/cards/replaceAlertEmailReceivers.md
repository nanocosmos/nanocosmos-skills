# replaceAlertEmailReceivers — Replace all email receivers of the alert notifications

`PUT https://metrics-api.nanostream.cloud/v2/alerting/config/email/replaceAll` · Alert Notification Configuration · customer

## Answers

How do you replace all email receivers of the alert notifications of your organization with one list?
Asked as: replace alert emails, set alert recipient list, overwrite alert emails

Your organization needs an Alertmanager configuration. Without one, the route gives 404 (E1014). Ask the nanocosmos support to create one.

## Use instead

| Need | Route |
|---|---|
| add one address | `addAlertEmailReceiver` /v2/alerting/config/email/add |
| remove one address | `removeAlertEmailReceiver` /v2/alerting/config/email/delete |
| replace the webhook receiver | `replaceAlertWebhookReceiver` /v2/alerting/config/webhook/replace |
| Before: get the configured addresses | `getAlertEmailReceivers` /v2/alerting/config/email |

## Limits

| Limit | Value | Consequence |
|---|---|---|
| Access level | `FULL` | A lower access level gives 403 (E5002). |
| Maximum entries | 2 email receivers | More than 2 addresses give 400 (E1013). |

- A missing list, an invalid address or the same address twice gives 400 (E1004), key `requestBody`.
- An empty list removes all email receivers.
- The route changes the receivers of the Alertmanager configuration of your organization.
- A failure of the configuration service gives 500.

### Answer

- The list in the request body replaces all email receivers. An address that is not in the list stops receiving the alert emails.
- An email receiver gets the alert notifications of your organization by email.
- The answer has status 1000 and `configuredEmailReceivers` lists the configured addresses after the change, an empty list after an empty request list.

## Parameters

| Name | In | Required | Type | Values | Meaning |
|---|---|---|---|---|---|
| `emailReceivers[]` | body | yes | array of string |  | The new list of addresses, at most 2. An empty list removes all email receivers. |

## Response 200

Shape of `data` and the other keys (`?` = optional); the answer also carries `statusCode` and `statusInfo`, see "Response envelope" in the catalog header.

```
data: object
  configuredEmailReceivers: array of string — The configured email addresses, at most 2.
```

### Examples

`withData` — Two addresses:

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

`noData` — An empty list removed all addresses:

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
| 400 | 101004 (E1004) | `emailReceivers` is missing or not a list, an address is not valid, or an address is in the list twice. | Send a list of distinct valid addresses. |
| 400 | 101013 (E1013) | more than 2 addresses. | Send at most 2. |
| 404 | 101014 (E1014) | no Alertmanager configuration for your organization; `userInfo.config` says so. | Ask the nanocosmos support to create one. |
| 500 | 104001 (E4001) | internal server error. | Send the request again later. |
| 500 | 1040xx (E40xx) | another internal error. | Send the request again later. |

Also 401, 403, 429: see "Shared errors" in the catalog header.
