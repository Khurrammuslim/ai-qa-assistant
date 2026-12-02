Title: Account stays locked after 15 minutes

Environment: Chrome 131, macOS 14.5, production, build 2.8.1

Steps:
1. Enter a wrong password 5 times for user qa.user@example.com
2. See the message "Your account is locked for 15 minutes"
3. Wait 20 minutes
4. Enter the correct password

Expected: Login succeeds after 15 minutes.
Actual: The message "Your account is locked for 15 minutes" is still shown. The account stays locked until support resets it. Happens every time.

Log line from the auth service:
2026-11-20T10:42:11Z WARN lockout-service: unlock job skipped, scheduler lease not acquired
