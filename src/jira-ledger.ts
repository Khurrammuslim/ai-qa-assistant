import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export type LedgerEntry = { key: string; url: string; createdAt: string; source: string };
export type Ledger = Record<string, LedgerEntry>;

export function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex").slice(0, 16);
}

export async function loadLedger(path: string): Promise<Ledger> {
  try {
    return JSON.parse(await readFile(path, "utf-8")) as Ledger;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw e;
  }
}

export async function saveLedger(path: string, ledger: Ledger): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(ledger, null, 2));
}
