import { TestSuite } from "./testGenerator";

export function toPlaywrightSpec(suite: TestSuite): string {
  const tests = suite.testCases
    .map((tc) => {
      const steps = tc.steps
        .map((s) => `    await test.step(${JSON.stringify(s)}, async () => {\n      // TODO: implement\n    });`)
        .join("\n");
      return `  test(${JSON.stringify(`${tc.id}: ${tc.title}`)}, async ({ page }) => {\n${steps}\n    // Expected: ${tc.expected}\n  });`;
    })
    .join("\n\n");

  return `import { test, expect } from '@playwright/test';\n\ntest.describe(${JSON.stringify(suite.feature)}, () => {\n${tests}\n});\n`;
}