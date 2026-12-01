# Test generation report: login

Status: PASS

- Feature: Login
- Test cases: 8 (positive 3, negative 3, edge 2); matches request: yes
- Attempts: 1 | Time: 2822 ms

## Rubric score
- Result: PASS
- Trace: 100% | Coverage: 100%
- Missing: none
- Invented: none
- Assumptions ok: yes

## Requirement traceability
| Criterion | Tests |
| --- | --- |
| Email must be a valid email format. | TC-005 |
| Password must be at least 8 characters. | TC-006, TC-008 |
| Valid credentials redirect the user to /dashboard. | TC-001 |
| Invalid credentials show the error "Invalid email or password" and the user stays on the login page. | TC-004 |
| After 5 failed attempts in a row the account is locked for 15 minutes. | TC-007 |
| A "Show password" toggle reveals and hides the password field. | TC-002, TC-003 |

Uncovered criteria: 0

## Test cases
| ID | Type | Priority | Title |
| --- | --- | --- | --- |
| TC-001 | positive | P1 | Successful login with valid credentials |
| TC-002 | positive | P2 | Reveal password using Show password toggle |
| TC-003 | positive | P2 | Hide password using Show password toggle after revealing |
| TC-004 | negative | P1 | Login failure with invalid credentials |
| TC-005 | negative | P1 | Login failure with invalid email format |
| TC-006 | negative | P1 | Login failure with password under minimum length |
| TC-007 | edge | P1 | Account locks after exactly 5 failed attempts in a row |
| TC-008 | edge | P1 | Password length meets the exact minimum boundary of 8 characters |

## Assumptions
- Assume the login page is accessible at the root URL or a specified login route.
- Assume locked account state prevents login attempts and shows a relevant message or remains locked during the 15-minute window.
- Assume the password field is masked by default.

## Files
- Suite: output/login.suite.json
- Spec: generated/login.spec.ts
