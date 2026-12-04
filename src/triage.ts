import { mkdir, readFile, writeFile } from "node:fs/promises";
import { adfToText } from "./adf.js";
import { evidenceFound, type AnalyzeResult } from "./analyzer.js";
import { parseBugAnalysis } from "./bug-schema.js";
import { renderBugReport } from "./bug-report.js";
import type { JiraClient } from "./jira-client.js";
import type { JiraConfig } from "./jira-config.js";
import { createJiraIssue, validateIssueInput, type IssueInput } from "./jira-issue.js";
import { loadLedger, saveLedger } from "./jira-ledger.js";
import { reportToBugs, type CollectedBug, type Env, type PwReport } from "./real-logs.js";
import { extractFailureOutput, toTriageIssueInput } from "./triage-issue.js";

export type TriageOptions = {
  send: boolean;
  force: boolean;
  fresh: boolean;
  only?: string[];
  out: string;
  ledger: string;
  pause: number;
};

export type TriageDeps = {
  loadReport: () => Promise<PwReport>;
  env: Env;
  analyze: (bugMarkdown: string) => Promise<AnalyzeResult>;
  jira?: { client: JiraClient; cfg: JiraConfig };
  sleep?: (ms: number) => Promise<void>;
  now?: () => Date;
};

export type TriageRow = {
  bug: string;
  status: "CREATED" | "DRY-RUN" | "SKIPPED" | "ERROR";
  severity?: string;
  priority?: string;
  ungrounded?: number;
  key?: string;
  url?: string;
  note?: string;
  preview?: string;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function previewOf(input: IssueInput): string {
  return [
    `Summary: ${input.summary}`,
    `Type: ${input.issueType} | Priority: ${input.priority ?? "-"} | Labels: ${input.labels.join(", ")}`,
    "---",
    adfToText(input.description),
  ].join("\n");
}

async function loadCached(out: string, bug: CollectedBug): Promise<AnalyzeResult | undefined> {
  try {
    const savedBug = await readFile(`${out}/${bug.name}.bug.md`, "utf-8");
    if (savedBug !== bug.markdown) return undefined;
    const analysis = parseBugAnalysis(await readFile(`${out}/${bug.name}.analysis.json`, "utf-8"));
    const ungrounded = analysis.hypotheses
      .filter((h) => !evidenceFound(h.evidence, bug.markdown))
      .map((h) => h.cause);
    return { analysis, meta: { attempts: 0, durationMs: 0, ungroundedHypotheses: ungrounded } };
  } catch {
    return undefined;
  }
}

function renderSummary(rows: TriageRow[], send: boolean): string {
  const lines = [
    "# Triage summary",
    "",
    `Mode: ${send ? "SEND (tickets created in Jira)" : "DRY RUN (nothing sent to Jira)"}`,
    "",
    "| Bug | Severity | Priority | Ungrounded | Jira | Note |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const r of rows) {
    const jira = r.key && r.url ? `[${r.key}](${r.url})` : r.status;
    lines.push(
      `| ${r.bug} | ${r.severity ?? "-"} | ${r.priority ?? "-"} | ${r.ungrounded ?? "-"} | ${jira} | ${(r.note ?? "").replace(/\|/g, "\\|")} |`,
    );
  }
  return lines.join("\n") + "\n";
}

export async function runTriage(opts: TriageOptions, deps: TriageDeps): Promise<TriageRow[]> {
  const sleep = deps.sleep ?? defaultSleep;
  const now = deps.now ?? (() => new Date());

  const report = await deps.loadReport();
  let bugs = reportToBugs(report, deps.env);
  if (opts.only && opts.only.length > 0) {
    const ids = opts.only;
    bugs = bugs.filter((b) => ids.some((id) => b.name.startsWith(`${id.toLowerCase()}-`)));
  }
  if (bugs.length === 0) {
    throw new Error("Koi failing test nahi mila (ya --only filter se kuch match nahi hua).");
  }

  await mkdir(opts.out, { recursive: true });
  const ledger = await loadLedger(opts.ledger);
  const rows: TriageRow[] = [];
  let llmCalls = 0;

  for (const bug of bugs) {
    try {
      const existing = ledger[bug.name];
      if (existing && !opts.force) {
        rows.push({
          bug: bug.name,
          status: "SKIPPED",
          key: existing.key,
          url: existing.url,
          note: "is test ka ticket pehle se bana hua hai (dobara banane ke liye --force)",
        });
        continue;
      }

      let result = opts.fresh ? undefined : await loadCached(opts.out, bug);
      const fromCache = result !== undefined;
      if (!result) {
        if (llmCalls > 0 && opts.pause > 0) await sleep(opts.pause * 1000);
        llmCalls++;
        result = await deps.analyze(bug.markdown);
      }

      const a = result.analysis;
      await writeFile(`${opts.out}/${bug.name}.bug.md`, bug.markdown);
      await writeFile(`${opts.out}/${bug.name}.analysis.json`, JSON.stringify(a, null, 2));
      await writeFile(`${opts.out}/${bug.name}.analysis.md`, renderBugReport(bug.name, result));

      const input = toTriageIssueInput(a, bug.name, extractFailureOutput(bug.markdown));
      validateIssueInput(input);

      const base = {
        bug: bug.name,
        severity: a.severity,
        priority: a.priority,
        ungrounded: result.meta.ungroundedHypotheses.length,
      };

      if (!opts.send) {
        rows.push({
          ...base,
          status: "DRY-RUN",
          note: fromCache ? "analysis cache se" : "Jira mein kuch nahi bheja",
          preview: previewOf(input),
        });
        continue;
      }

      if (!deps.jira) throw new Error("Jira connection missing hai.");
      const created = await createJiraIssue(deps.jira.client, deps.jira.cfg, input);
      ledger[bug.name] = {
        key: created.key,
        url: created.url,
        createdAt: now().toISOString(),
        source: bug.name,
      };
      await saveLedger(opts.ledger, ledger);

      const notes = [
        created.prioritySkipped ? "priority field Jira project mein nahi hai, description mein likha hai" : "",
        fromCache ? "analysis cache se (jo preview kiya wahi bheja)" : "",
      ].filter(Boolean);
      rows.push({
        ...base,
        status: "CREATED",
        key: created.key,
        url: created.url,
        note: notes.join("; ") || undefined,
      });
    } catch (e) {
      const note = e instanceof Error ? e.message.split("\n")[0] : String(e);
      rows.push({ bug: bug.name, status: "ERROR", note });
    }
  }

  await writeFile(`${opts.out}/summary.md`, renderSummary(rows, opts.send));
  return rows;
}
