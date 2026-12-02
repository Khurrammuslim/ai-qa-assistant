Title: orders API responds within 3 seconds

Source: Playwright test "api.spec.ts:3" in project chromium
Environment: Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100
Result: failed after 3043 ms

Failure output:

TimeoutError: apiRequestContext.get: Timeout 3000ms exceeded.
Call log:
  - → GET http://localhost:3100/api/orders
    - user-agent: Playwright/1.65.1 (arm64; macOS 15.7) node/20.20
    - accept: */*
    - accept-encoding: gzip,deflate,br


  2 |
  3 | test("F3: orders API responds within 3 seconds", async ({ request }) => {
> 4 |   const res = await request.get("/api/orders", { timeout: 3000 });
    |                             ^
  5 |   expect(res.status()).toBe(200);
  6 | });
  7 |
    at /Users/khurrammuslim/Downloads/ai-qa-assistant/demo-app/tests/api.spec.ts:4:29
