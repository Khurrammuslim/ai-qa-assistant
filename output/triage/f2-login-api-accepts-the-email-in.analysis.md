# Bug analysis: f2-login-api-accepts-the-email-in

**login API: returns 500 internal server error when email contains uppercase letters**

The login API fails with a 500 Internal Server Error (TypeError: Cannot read properties of undefined (reading 'passwordHash')) when the email submitted in the request contains uppercase letters.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | major - An important authentication feature is broken resulting in server errors for valid inputs with different casing, although a workaround (using lowercase) likely exists. |
| Priority | P2 |
| Component | login API |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a POST request to the login API with data: { email: "User@Example.com", password: "Passw0rd!" }

## Expected vs actual
- Expected: 200
- Actual: 500

## Missing information (ask the reporter)
none

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| The backend lookup for the user record is case-sensitive, causing it to return undefined when uppercase letters are present, leading to a TypeError when trying to read 'passwordHash'. | high | Error: {"error":"TypeError: Cannot read properties of undefined (reading 'passwordHash')"} | yes |

## Regression test ideas
- Verify login API returns 200 when email contains mixed uppercase and lowercase letters
- Verify login API successfully authenticates users regardless of email letter case
- Verify login API handles missing or not-found users gracefully without throwing a 500 TypeError

## Tags
`login`, `api`, `case-sensitivity`, `500-error`, `authentication`

## Run info
- Attempts: 0 | Time: 0 ms
