# Contract Test Plan

| ID | Scenario | Input / setup | Expected status or outcome | Expected response / side effect |
|---|---|---|---|---|
| CT-01 | Valid request | Authenticated student submits a complete assessment with consent confirmed. | 201 Created | Response includes attempt_id, scores, primary_pathway, and secondary_strengths. |
| CT-02 | Missing / invalid field | Student submits with a missing answer or invalid answer type. | 400 Bad Request | Error code INVALID_INPUT and a message explaining the missing field. |
| CT-03 | Unauthenticated caller | Request is sent without a bearer token. | 401 Unauthorized | Error code UNAUTHENTICATED and a sign-in prompt. |
| CT-04 | Unauthorized role | Parent or admin attempts to submit another student’s assessment. | 403 Forbidden | Error code FORBIDDEN and no submission is recorded. |
| CT-05 | Duplicate / conflict | Same assessment is submitted twice by the same student. | 409 Conflict | Error code CONFLICT and the system prevents a duplicate result. |
| CT-06 | Database or external-service failure | The database or scoring service becomes unavailable during submission. | 502 or 503 | Error code DEPENDENCY_FAILURE and a recoverable user message. |
| CT-07 | Response-shape verification | Valid submission is executed and the response body is inspected. | 201 Created | Response payload matches the documented contract fields and types. |
