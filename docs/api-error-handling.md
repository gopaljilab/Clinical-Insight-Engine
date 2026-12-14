# API errors

Read the HTTP status and the JSON `message` field. Endpoint-specific responses can include validation issues or an application-specific status. The shared [error response schema](../shared/schemas/errorResponse.ts) supports an optional `requestId` for correlating unhandled errors with backend logs.

| HTTP status | Meaning |
| --- | --- |
| `400` | Invalid input or query parameters |
| `401` | Authentication required |
| `403` | Request blocked by permissions, origin checks, or CSRF validation |
| `404` | Record missing or unavailable to the requesting account |
| `409` | Conflicting state, such as an existing portal share |
| `422` | Portal recipient must verify their account first |
| `429` | Rate limit exceeded |
| `500` | Unexpected server error |
| `503` | Required inference unavailable or timed out |

Request body validation can include an `errors` array with a field and message for each invalid value.

```json
{
  "message": "Validation failed.",
  "errors": [
    { "field": "hba1cLevel", "message": "HbA1c must be 15 or below" }
  ]
}
```

Queued requests return an accepted response followed by a job status. Treat a job with `status: "failed"` as a failed operation even when the status endpoint returns HTTP 200. For a support report, capture the status, time, and request ID if available. Use synthetic values and omit credentials from incident examples.
