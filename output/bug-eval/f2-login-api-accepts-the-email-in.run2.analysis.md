# Bug analysis: f2-login-api-accepts-the-email-in

**login API: fails with 500 TypeError when email contains uppercase letters**

The login API returns a 500 Internal Server Error with a TypeError when the email is provided with mixed letter cases (e.g., User@Example.com) instead of successfully processing the login.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | major - An important authentication feature is broken resulting in a 500 server error, although a workaround likely exists by strictly using lowercase emails. |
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
- What is the frequency or reproducibility of this issue?
- Are users who register with lowercase emails able to log in successfully?

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| The backend lookup for the user account is case-sensitive, causing it to return undefined when uppercase letters are present in the email, which then throws a TypeError when trying to access 'passwordHash'. | high | Error: {"error":"TypeError: Cannot read properties of undefined (reading 'passwordHash')"} | yes |

## Regression test ideas
- Test login API with mixed-case email and expect a 200 success response.
- Test login API with uppercase email and verify no 500 internal server error occurs.
- Verify user lookup normalizes email case before querying the database.

## Tags
`login`, `api`, `authentication`, `case-sensitivity`, `500-error`

## Run info
- Attempts: 1 | Time: 1671 ms
