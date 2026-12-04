# Bug analysis: f2-login-api-accepts-the-email-in

**login API: returns 500 internal server error when email contains uppercase letters**

The login API fails with a 500 error and TypeError when attempting to log in using an email address containing uppercase letters.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | major - Important authentication feature is broken for mixed-case emails, though users with lowercase emails may have a workaround. |
| Priority | P2 |
| Component | login API |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a POST request to the login endpoint with email 'User@Example.com' and password 'Passw0rd!'

## Expected vs actual
- Expected: 200
- Actual: 500

## Missing information (ask the reporter)
none

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| The backend database lookup is case-sensitive for email addresses, causing it to return undefined for the user record, which then throws a TypeError when trying to read 'passwordHash'. | high | Error: {"error":"TypeError: Cannot read properties of undefined (reading 'passwordHash')"} | yes |

## Regression test ideas
- Verify login API returns 200 when email is provided in all uppercase letters.
- Verify login API returns 200 when email is provided in mixed-case letters.
- Verify login API handles non-existent user emails gracefully without throwing a 500 TypeError.

## Tags
`login`, `api`, `case-sensitivity`, `500-error`, `authentication`

## Run info
- Attempts: 1 | Time: 5080 ms
