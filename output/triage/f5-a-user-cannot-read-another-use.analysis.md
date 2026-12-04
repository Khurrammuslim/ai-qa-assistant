# Bug analysis: f5-a-user-cannot-read-another-use

**api: a user can read another user's profile when authorization should restrict it**

A Playwright test (api.spec.ts:14) failed because a request to read another user's profile with token 'tok-1' returned status 200 instead of the expected 403 Forbidden.

| Field | Value |
| --- | --- |
| Category | security |
| Severity | major - An important authorization feature is broken allowing unauthorized data access, though a workaround or fix depends on backend permissions. |
| Priority | P2 |
| Component | api |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send an API request to read another user's profile using Authorization header 'Bearer tok-1'

## Expected vs actual
- Expected: 403
- Actual: 200

## Missing information (ask the reporter)
none

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| The authorization middleware is not checking if the token owner matches the requested user profile ID. | high | Expected: 403 Received: 200 | yes |

## Regression test ideas
- Verify that a standard user cannot access another user's profile endpoint and receives a 403 status code.
- Verify that attempting to fetch another user's profile with a valid token for a different user returns forbidden.

## Tags
`api`, `authorization`, `security`, `profile`, `403`

## Run info
- Attempts: 0 | Time: 0 ms
