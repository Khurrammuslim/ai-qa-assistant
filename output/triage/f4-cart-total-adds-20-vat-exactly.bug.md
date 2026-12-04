Title: cart total adds 20% VAT exactly once

Source: Playwright test "api.spec.ts:8" in project chromium
Environment: Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100
Result: failed after 40 ms

Failure output:

Error: expect(received).toBe(expected) // Object.is equality

Expected: 36
Received: 43.2

   9 |   const res = await request.get("/api/cart/total?items=10,20");
  10 |   const body = await res.json();
> 11 |   expect(body.total).toBe(36);
     |                      ^
  12 | });
  13 |
  14 | test("F5: a user cannot read another user's profile", async ({ request }) => {
    at /Users/khurrammuslim/Downloads/ai-qa-assistant/demo-app/tests/api.spec.ts:11:22
