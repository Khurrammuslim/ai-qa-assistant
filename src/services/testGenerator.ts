import { askJson } from "./gemini";
import { testCasesPrompt } from "./prompts";

export interface TestCase {
  id: string;
  title: string;
  type: string;
  steps: string[];
  expected: string;
}
export interface TestSuite {
  feature: string;
  testCases: TestCase[];
}

export async function generateTestCases(requirement: string): Promise<TestSuite> {
  return askJson<TestSuite>(testCasesPrompt(requirement));
}