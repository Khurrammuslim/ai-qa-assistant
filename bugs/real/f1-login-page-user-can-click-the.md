Title: login page: user can click the Log in button

Source: Playwright test "login.spec.ts:3" in project chromium
Environment: Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100
Result: failed after 3105 ms

Failure output:

TimeoutError: locator.click: Timeout 3000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Log in' })


  3 | test("F1: login page: user can click the Log in button", async ({ page }) => {
  4 |   await page.goto("/login");
> 5 |   await page.getByRole("button", { name: "Log in" }).click({ timeout: 3000 });
    |                                                      ^
  6 | });
  7 |
  8 | test("F2: login API accepts the email in any letter case", async ({ request }) => {
    at /Users/khurrammuslim/Downloads/ai-qa-assistant/demo-app/tests/login.spec.ts:5:54
