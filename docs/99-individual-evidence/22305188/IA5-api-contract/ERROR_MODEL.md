# Error and Failure Model

| Scenario | Status / outcome | Stable error code | User-facing message | Log / recovery expectation |
|---|---|---|---|---|
| Missing or invalid input | 400 Bad Request | INVALID_INPUT | The assessment submission is missing required answers or contains invalid data. | Log validation errors with the request ID and reject the submission without scoring. |
| Authentication failure | 401 Unauthorized | UNAUTHENTICATED | Please sign in to submit your assessment. | Log the missing or invalid token and return a clear auth prompt. |
| Authorization failure | 403 Forbidden | FORBIDDEN | You are not allowed to submit this assessment. | Log the role and resource attempted, and block access without exposing internal details. |
| Conflict / duplicate | 409 Conflict | CONFLICT | This assessment has already been submitted. | Log the duplicate attempt and advise the client to check the prior submission before retrying. |
| Database or external-service failure | 502 Bad Gateway or 503 Service Unavailable | DEPENDENCY_FAILURE | The assessment service is temporarily unavailable. Please try again shortly. | Log the downstream failure, preserve the request ID, and allow safe retry after recovery. |

## Dependency-failure walkthrough
A student sends the assessment payload to the backend. The API first validates the JWT and the request body. If the payload passes validation, the service attempts to persist the submission and calculate scores. If the database or scoring dependency fails, the API returns a controlled failure response with a stable error code, logs the event with the request ID, and asks the client to retry later. The user sees a friendly message explaining that the process could not be completed, while the system preserves enough information for recovery and audit. This is important because the assignment requires the failure model to show controlled degradation and safe recovery rather than an unhandled crash.
