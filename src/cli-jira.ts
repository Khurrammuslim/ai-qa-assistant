import { Command } from "commander";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { parseBugAnalysis } from "./bug-schema.js";
import { adfToText } from "./adf.js";
import { JiraClient } from "./jira-client.js";
import { loadJiraConfig, type JiraConfig } from "./jira-config.js";
import {
  createJiraIssue,
  toIssueInput,
  validateIssueInput,
  type IssueInput,
} from "./jira-issue.js";
import { hashContent, loadLedger, saveLedger } from "./jira-ledger.js";

export type JiraCreateOptions = { send: boolean; force: boolean; ledger: string };

export type JiraRow = {
  file: string;
  status: "CREATED" | "DRY-RUN" | "SKIPPED" | "ERROR";
  key?: string;
  url?: string;
  note?: string;
  preview?: string;
};

export type JiraCreateRunner = (files: string[], opts: JiraCreateOptions) => Promise<void>;

function previewOf(input: IssueInput): string {
  return [
    `Summary: ${input.summary}`,
    `Type: ${input.issueType} | Priority: ${input.priority ?? "-"} | Labels: ${input.labels.join(", ")}`,
    "---",
    adfToText(input.description),
  ].join("\n");
}

export async function runJiraCreate(
  files: string[],
  opts: JiraCreateOptions,
  jira?: { client: JiraClient; cfg: JiraConfig },
): Promise<JiraRow[]> {
  const ledger = await loadLedger(opts.ledger);
  const rows: JiraRow[] = [];

  for (const file of files) {
    const name = basename(file);
    try {
      const raw = await readFile(file, "utf-8");
      const analysis = parseBugAnalysis(raw);
      const input = toIssueInput(analysis);
      validateIssueInput(input);

      const id = hashContent(raw);
      const existing = ledger[id];
      if (existing && !opts.force) {
        rows.push({
          file: name,
          status: "SKIPPED",
          key: existing.key,
          url: existing.url,
          note: "pehle se bana hua hai (dobara banane ke liye --force)",
        });
        continue;
      }

      if (!opts.send) {
        rows.push({ file: name, status: "DRY-RUN", note: "Jira mein kuch nahi bheja", preview: previewOf(input) });
        continue;
      }

      if (!jira) throw new Error("Jira connection missing hai.");
      const created = await createJiraIssue(jira.client, jira.cfg, input);
      ledger[id] = {
        key: created.key,
        url: created.url,
        createdAt: new Date().toISOString(),
        source: name,
      };
      await saveLedger(opts.ledger, ledger);

      rows.push({
        file: name,
        status: "CREATED",
        key: created.key,
        url: created.url,
        note: created.prioritySkipped
          ? "priority field Jira project mein nahi hai, description mein likha hai"
          : undefined,
      });
    } catch (e) {
      const note = e instanceof Error ? e.message.split("\n")[0] : String(e);
      rows.push({ file: name, status: "ERROR", note });
    }
  }
  return rows;
}

async function jiraCreateCommand(files: string[], opts: JiraCreateOptions): Promise<void> {
  let jira: { client: JiraClient; cfg: JiraConfig } | undefined;
  if (opts.send) {
    await import("dotenv/config");
    const cfg = loadJiraConfig();
    jira = { cfg, client: new JiraClient(cfg) };
  }

  const rows = await runJiraCreate(files, opts, jira);

  for (const r of rows.filter((x) => x.preview)) {
    console.log(`\n=== ${r.file} ===\n${r.preview}`);
  }
  console.log("");
  console.table(rows.map(({ preview, ...rest }) => rest));
  if (!opts.send) console.log("DRY RUN: Jira mein kuch nahi bheja. Bhejne ke liye --send lagao.");
  if (rows.some((r) => r.status === "ERROR")) process.exitCode = 1;
}

export function registerJiraCreate(
  program: Command,
  runner: JiraCreateRunner = jiraCreateCommand,
): void {
  program
    .command("jira-create")
    .description("Create Jira Bug issues from bug analysis files (dry run unless --send)")
    .argument("<analyses...>", "analysis .json files (made by qagen analyze)")
    .option("--send", "really create the issues in Jira (default is a dry run)", false)
    .option("--force", "create even if this analysis was already sent", false)
    .option("--ledger <path>", "file that remembers which issues were created", "output/jira-created.json")
    .addHelpText(
      "after",
      "\nExamples:\n  $ npm run qagen -- jira-create output/bugs/checkout-500.analysis.json\n  $ npm run qagen -- jira-create output/bugs/*.analysis.json --send\n",
    )
    .action(async (files: string[], opts: JiraCreateOptions) => {
      await runner(files, opts);
    });
}
