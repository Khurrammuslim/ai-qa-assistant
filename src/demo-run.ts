import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";

const EXPECTED_FAILURES = 5;

async function main() {
  const res = spawnSync("npx", ["playwright", "test", "-c", "demo-app"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (res.error) throw res.error;

  const text = await readFile("demo-app/results.json", "utf-8");
  if (text.includes("Executable doesn't exist")) {
    throw new Error("Chromium install nahi hai. Chalao: npx playwright install chromium");
  }

  const stats = (JSON.parse(text) as { stats: { expected: number; unexpected: number } }).stats;
  console.log(`\nPassed: ${stats.expected} | Failed: ${stats.unexpected}`);
  if (stats.unexpected !== EXPECTED_FAILURES) {
    throw new Error(
      `${EXPECTED_FAILURES} planted failures expected the, mile ${stats.unexpected}. Upar ka output dekho.`,
    );
  }
  console.log("OK: paanchon planted bugs ke asli failure logs ban gaye. Ab: npm run collect-logs");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
