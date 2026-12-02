import { test } from "node:test";
import assert from "node:assert/strict";
import { reportToBugs, type PwReport } from "./real-logs.js";

const env = {
  playwright: "1.99.0",
  node: "v22.0.0",
  os: "Linux 6.1",
  baseUrl: "http://localhost:3100",
};

const report: PwReport = {
  suites: [
    {
      title: "api.spec.ts",
      specs: [
        {
          title: "F3: orders API responds within 3 seconds",
          file: "api.spec.ts",
          line: 3,
          tests: [
            {
              projectName: "chromium",
              status: "unexpected",
              results: [
                {
                  status: "timedOut",
                  duration: 3050,
                  errors: [{ message: "\u001b[31mapiRequestContext.get: Timeout 3000ms exceeded.\u001b[39m" }],
                },
              ],
            },
          ],
        },
        {
          title: "F9: this one passes",
          file: "api.spec.ts",
          line: 9,
          tests: [{ projectName: "chromium", status: "expected", results: [{ status: "passed", duration: 20 }] }],
        },
      ],
      suites: [
        {
          title: "nested",
          specs: [
            {
              title: "F4: cart total adds 20% VAT exactly once",
              file: "api.spec.ts",
              line: 12,
              tests: [
                {
                  projectName: "chromium",
                  status: "unexpected",
                  results: [{ status: "failed", duration: 40, errors: [{ message: "Expected: 36\nReceived: 43.2" }] }],
                },
              ],
            },
            {
              title: "F8: skipped test",
              file: "api.spec.ts",
              line: 20,
              tests: [{ projectName: "chromium", status: "skipped", results: [] }],
            },
          ],
        },
      ],
    },
  ],
};

test("collects only the failing tests, including nested suites", () => {
  const bugs = reportToBugs(report, env);
  assert.equal(bugs.length, 2);
});

test("strips ANSI colour codes from the failure output", () => {
  const bugs = reportToBugs(report, env);
  assert.match(bugs[0].markdown, /Timeout 3000ms exceeded/);
  assert.ok(!bugs[0].markdown.includes("\u001b"));
});

test("names the report by test id and a short slug", () => {
  const bugs = reportToBugs(report, env);
  assert.ok(bugs[0].name.startsWith("f3-orders-api"));
  assert.ok(bugs[1].name.startsWith("f4-cart-total"));
});

test("the report contains the environment but no test id prefix in the title", () => {
  const bugs = reportToBugs(report, env);
  assert.match(bugs[0].markdown, /^Title: orders API responds within 3 seconds/);
  assert.match(bugs[0].markdown, /Playwright 1\.99\.0, Node v22\.0\.0, Linux 6\.1/);
});

test("passed and skipped tests produce no report", () => {
  const bugs = reportToBugs(report, env);
  assert.ok(!bugs.some((b) => b.markdown.includes("F9") || b.markdown.includes("skipped test")));
});
