import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hashContent, loadLedger, saveLedger } from "./jira-ledger.js";

test("hashContent is stable and sensitive to changes", () => {
  assert.equal(hashContent("abc"), hashContent("abc"));
  assert.notEqual(hashContent("abc"), hashContent("abd"));
});

test("loadLedger returns an empty ledger when the file does not exist", async () => {
  const root = await mkdtemp(join(tmpdir(), "ledger-"));
  assert.deepEqual(await loadLedger(join(root, "none.json")), {});
});

test("saveLedger and loadLedger round-trip, creating folders", async () => {
  const root = await mkdtemp(join(tmpdir(), "ledger-"));
  const path = join(root, "nested", "ledger.json");
  const ledger = { abc: { key: "QAD-1", url: "u", createdAt: "now", source: "x.json" } };
  await saveLedger(path, ledger);
  assert.deepEqual(await loadLedger(path), ledger);
});
