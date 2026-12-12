import { askJson } from "./gemini";
import { bugPrompt } from "./prompts";

export interface BugAnalysis {
  summary: string;
  rootCause: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  stepsToReproduce: string[];
  expected: string;
  actual: string;
  suggestedFix: string;
}

export async function analyzeBug(log: string): Promise<BugAnalysis> {
  return askJson<BugAnalysis>(bugPrompt(log));
}