Title: a user cannot read another user's profile

Source: Playwright test "api.spec.ts:14" in project chromium
Environment: Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100
Result: failed after 156 ms

Failure output:

Error: {"id":2,"email":"bob@example.com","name":"Bob"}

expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 200

  16 |     headers: { Authorization: "Bearer tok-1" },
  17 |   });
> 18 |   expect(res.status(), await res.text()).toBe(403);
     |                                          ^
  19 | });
  20 |
    at /Users/khurrammuslim/Downloads/ai-qa-assistant/demo-app/tests/api.spec.ts:18:42
