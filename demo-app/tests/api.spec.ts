import { test, expect } from "@playwright/test";

test("F3: orders API responds within 3 seconds", async ({ request }) => {
  const res = await request.get("/api/orders", { timeout: 3000 });
  expect(res.status()).toBe(200);
});

test("F4: cart total adds 20% VAT exactly once", async ({ request }) => {
  const res = await request.get("/api/cart/total?items=10,20");
  const body = await res.json();
  expect(body.total).toBe(36);
});

test("F5: a user cannot read another user's profile", async ({ request }) => {
  const res = await request.get("/api/users/2", {
    headers: { Authorization: "Bearer tok-1" },
  });
  expect(res.status(), await res.text()).toBe(403);
});
