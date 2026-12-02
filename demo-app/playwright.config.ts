import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";

export default defineConfig({
  testDir: "tests",
  retries: 0,
  workers: 1,
  timeout: 15000,
  reporter: [
    ["list"],
    ["json", { outputFile: fileURLToPath(new URL("./results.json", import.meta.url)) }],
  ],
  use: { baseURL: "http://localhost:3100" },
  webServer: {
    command: "node server.mjs",
    url: "http://localhost:3100/health",
    reuseExistingServer: true,
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
