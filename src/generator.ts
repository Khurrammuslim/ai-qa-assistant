import { ask } from "./llm.js";
import { loadPrompt, render } from "./template.js";
import { parseSuite, type TestSuite } from "./schema.js";

export type GenerateOptions = {
  positive?: number;
  negative?: number;
  edge?: number;
  focus?: string;
};

export async function generateTestSuite(
  requirement: string,
  opts: GenerateOptions = {},
): Promise<TestSuite> {
  const system = await loadPrompt("test-case.system.md");
  const userTemplate = await loadPrompt("test-case.user.md");

  const prompt = render(userTemplate, {
    requirement,
    positive: opts.positive ?? 3,
    negative: opts.negative ?? 3,
    edge: opts.edge ?? 2,
    focus: opts.focus ?? "functional behaviour",
  });

  const raw = await ask(prompt, { system, json: true });
  return parseSuite(raw);
}
