# Bug analysis: login-lockout

**lockout-service: account stays locked after 15 minutes when scheduler lease not acquired**

Accounts remain locked indefinitely past the 15 minute lockout period because the unlock job scheduler fails to acquire a lease.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | major - An important authentication feature is broken and users cannot log in without manual support intervention, though a workaround (support reset) exists. |
| Priority | P2 |
| Component | lockout-service |
| Environment | Chrome 131, macOS 14.5, production, build 2.8.1 |
| Reproducibility | always |

## Steps to reproduce
1. Enter a wrong password 5 times for user qa.user@example.com
2. See the message "Your account is locked for 15 minutes"
3. Wait 20 minutes
4. Enter the correct password

## Expected vs actual
- Expected: Login succeeds after 15 minutes.
- Actual: The message "Your account is locked for 15 minutes" is still shown. The account stays locked until support resets it.

## Missing information (ask the reporter)
none

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| The scheduler lease cannot be acquired due to a distributed lock contention or expired lease mechanism failure. | high | 2026-11-20T10:42:11Z WARN lockout-service: unlock job skipped, scheduler lease not acquired | yes |

## Regression test ideas
- Verify that the unlock job successfully acquires the scheduler lease under normal operating conditions.
- Verify that locked accounts are automatically unlocked after the 15 minute window elapses.
- Verify that failed scheduler lease acquisition triggers an alert or fallback unlocking mechanism.

## Tags
`lockout`, `auth`, `scheduler`, `account-lock`, `lease`

## Run info
- Attempts: 1 | Time: 1492 ms
