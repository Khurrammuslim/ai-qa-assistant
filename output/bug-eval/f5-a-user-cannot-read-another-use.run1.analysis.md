# Bug analysis: f5-a-user-cannot-read-another-use

**api: a user can read another user's profile when unauthorized**

A Playwright API test failed because a request using Bearer tok-1 successfully retrieved another user's profile (status 200) instead of receiving a 403 Forbidden response.

| Field | Value |
| --- | --- |
| Category | security |
| Severity | major - An authorization boundary is broken allowing unauthorized data access, but a workaround or fix exists in access control logic. |
| Priority | P2 |
| Component | api |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send an API request to read another user's profile with Authorization header Bearer tok-1

## Expected vs actual
- Expected: 403
- Actual: 200

## Missing information (ask the reporter)
none

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| Authorization check is missing or incorrectly implemented for profile endpoints. | high | Received: 200 | yes |

## Regression test ideas
- Verify that querying another user's profile with a valid token for a different user returns 403.
- Verify that querying one's own profile with a valid token returns 200.

## Tags
`api`, `authorization`, `security`, `profile`, `bearer`

## Run info
- Attempts: 2 | Time: 2691 ms
