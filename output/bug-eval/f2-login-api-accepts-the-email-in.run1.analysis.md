# Bug analysis: f2-login-api-accepts-the-email-in

**login API: returns 500 internal server error when email contains uppercase letters**

The login API accepts an email address with uppercase letters (e.g., User@Example.com) and results in a 500 Internal Server Error due to a TypeError trying to read 'passwordHash' of undefined.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | major - An important authentication feature returns a 500 error and fails when email case differs from registration, though likely a workaround exists by using lowercase. |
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
- What is the exact frequency of this issue?
- Was the user registered with lowercase or mixed case email?

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| The database lookup for the user is case-sensitive, returning undefined when mixed case is provided, which causes a TypeError when accessing properties on the undefined user object. | high | Error: {"error":"TypeError: Cannot read properties of undefined (reading 'passwordHash')"} | yes |

## Regression test ideas
- Verify login API returns 200 or 400 when email contains uppercase letters
- Verify login API handles case-insensitive email matching correctly without throwing 500 errors

## Tags
`login`, `api`, `case-sensitivity`, `500-error`, `authentication`

## Run info
- Attempts: 1 | Time: 1669 ms
