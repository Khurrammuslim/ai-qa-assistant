import { test, expect } from "@playwright/test";

test("F1: login page: user can click the Log in button", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Log in" }).click({ timeout: 3000 });
});

test("F2: login API accepts the email in any letter case", async ({ request }) => {
  const res = await request.post("/api/login", {
    data: { email: "User@Example.com", password: "Passw0rd!" },
  });
  expect(res.status(), await res.text()).toBe(200);
});
