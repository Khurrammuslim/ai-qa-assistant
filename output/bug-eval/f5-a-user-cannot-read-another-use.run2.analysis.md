# Bug analysis: f5-a-user-cannot-read-another-use

**api: a user can read another user's profile when attempting unauthorized access**

A Playwright test expecting a 403 Forbidden response when reading another user's profile received a 200 OK status along with the user's data instead.

| Field | Value |
| --- | --- |
| Category | security |
| Severity | major - An authorization boundary is broken allowing unauthorized profile reads, but a complete system block or data loss is not described. |
| Priority | P2 |
| Component | api |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a request to read another user's profile using Authorization header Bearer tok-1

## Expected vs actual
- Expected: 403
- Actual: 200

## Missing information (ask the reporter)
- What specific API endpoint URL was requested during the test?
- Which user ID or profile was requested by Bearer tok-1?

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| Authorization middleware is not checking if the token owner matches the requested user profile resource. | high | Error: {"id":2,"email":"bob@example.com","name":"Bob"} expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 200 | yes |

## Regression test ideas
- Verify that requesting another user's profile returns a 403 status code.
- Verify that requesting one's own profile returns a 200 status code with correct data.

## Tags
`api`, `authorization`, `security`, `profile`, `permissions`

## Run info
- Attempts: 1 | Time: 1576 ms
