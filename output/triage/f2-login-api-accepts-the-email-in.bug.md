Title: login API accepts the email in any letter case

Source: Playwright test "login.spec.ts:8" in project chromium
Environment: Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100
Result: failed after 41 ms

Failure output:

Error: {"error":"TypeError: Cannot read properties of undefined (reading 'passwordHash')"}

expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 500

  10 |     data: { email: "User@Example.com", password: "Passw0rd!" },
  11 |   });
> 12 |   expect(res.status(), await res.text()).toBe(200);
     |                                          ^
  13 | });
  14 |
    at /Users/khurrammuslim/Downloads/ai-qa-assistant/demo-app/tests/login.spec.ts:12:42
