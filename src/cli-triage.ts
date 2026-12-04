import { Command, InvalidArgumentError } from "commander";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import os from "node:os";
import { analyzeBug } from "./analyzer.js";
import { JiraClient } from "./jira-client.js";
import { loadJiraConfig, type JiraConfig } from "./jira-config.js";
import type { PwReport } from "./real-logs.js";
import { runTriage } from "./triage.js";

export type TriageCliOptions = {
  send: boolean;
  force: boolean;
  fresh: boolean;
  skipTests: boolean;
  only?: string[];
  out: string;
  ledger: string;
  pause: number;
  maxAttempts?: number;
};

export type TriageRunner = (opts: TriageCliOptions) => Promise<void>;

function intBetween(min: number, max: number, hint: string) {
  return (value: string): number => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < min || n > max) throw new InvalidArgumentError(hint);
    return n;
  };
}

function parseOnly(value: string): string[] {
  const ids = value
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (ids.length === 0 || !ids.every((id) => /^f\d+$/.test(id))) {
    throw new InvalidArgumentError("f2,f4 jaisa format do (comma se alag).");
  }
  return ids;
}

async function readResults(): Promise<PwReport> {
  let text: string;
  try {
    text = await readFile("demo-app/results.json", "utf-8");
  } catch {
    throw new Error("demo-app/results.json nahi mili. --skip-tests mat lagao, ya pehle npm run demo:run chalao.");
  }
  if (text.includes("Executable doesn't exist")) {
    throw new Error("Chromium install nahi hai. Chalao: npx playwright install chromium");
  }
  return JSON.parse(text) as PwReport;
}

async function runTestsThenRead(): Promise<PwReport> {
  const res = spawnSync("npx", ["playwright", "test", "-c", "demo-app"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (res.error) throw res.error;
  return readResults();
}

async function triageCommand(opts: TriageCliOptions): Promise<void> {
  await import("dotenv/config");

  let jira: { client: JiraClient; cfg: JiraConfig } | undefined;
  if (opts.send) {
    const cfg = loadJiraConfig();
    jira = { cfg, client: new JiraClient(cfg) };
  }

  const pkg = JSON.parse(await readFile("node_modules/@playwright/test/package.json", "utf-8"));

  const rows = await runTriage(
    {
      send: opts.send,
      force: opts.force,
      fresh: opts.fresh,
      only: opts.only,
      out: opts.out,
      ledger: opts.ledger,
      pause: opts.pause,
    },
    {
      loadReport: opts.skipTests ? readResults : runTestsThenRead,
      env: {
        playwright: pkg.version as string,
        node: process.version,
        os: `${os.type()} ${os.release()}`,
        baseUrl: "http://localhost:3100",
      },
      analyze: (markdown) => analyzeBug(markdown, { maxAttempts: opts.maxAttempts }),
      jira,
    },
  );

  for (const r of rows.filter((x) => x.preview)) {
    console.log(`\n=== ${r.bug} ===\n${r.preview}`);
  }
  console.log("");
  console.table(rows.map(({ preview, ...rest }) => rest));
  console.log(`Summary: ${opts.out}/summary.md`);
  if (!opts.send) console.log("DRY RUN: Jira mein kuch nahi bheja. Bhejne ke liye: --skip-tests --send");
  if (rows.some((r) => r.status === "ERROR")) process.exitCode = 1;
}

export function registerTriage(program: Command, runner: TriageRunner = triageCommand): void {
  program
    .command("triage")
    .description("Full flow: run failing tests -> LLM triage -> Jira tickets (dry run unless --send)")
    .option("--send", "really create the tickets in Jira (default is a dry run)", false)
    .option("--force", "create tickets even if the same test already has one", false)
    .option("--fresh", "ignore cached analyses and call the LLM again", false)
    .option("--skip-tests", "reuse demo-app/results.json instead of running the tests", false)
    .option("--only <ids>", "only these tests, e.g. f2,f4", parseOnly)
    .option("--out <dir>", "folder for reports and cached analyses", "output/triage")
    .option("--ledger <path>", "file that remembers which tests already have a ticket", "output/triage-ledger.json")
    .option("--pause <seconds>", "pause between LLM calls (free tier friendly)", intBetween(0, 60, "seconds 0 se 60 ke beech hone chahiye."), 6)
    .option("--max-attempts <n>", "max LLM attempts per bug (default 3)", intBetween(1, 10, "number 1 se 10 ke beech hona chahiye."))
    .addHelpText(
      "after",
      "\nExamples:\n  $ npm run triage                              # run tests, triage, preview only\n  $ npm run triage -- --skip-tests --send       # send exactly what you previewed\n  $ npm run triage -- --only f2,f4\n",
    )
    .action(async (opts: TriageCliOptions) => {
      await runner(opts);
    });
}
