import { z } from "zod";

export const BugAnalysisSchema = z
  .object({
    title: z.string().min(5),
    summary: z.string().min(10),
    category: z.enum([
      "functional",
      "ui",
      "performance",
      "security",
      "data",
      "integration",
      "configuration",
      "unknown",
    ]),
    severity: z.enum(["blocker", "critical", "major", "minor", "trivial"]),
    severityReason: z.string().min(5),
    priority: z.enum(["P1", "P2", "P3", "P4"]),
    component: z.string().min(1),
    environment: z.string().min(1),
    reproducibility: z.enum(["always", "intermittent", "unknown"]),
    reproSteps: z.array(z.string()),
    expected: z.string().min(1),
    actual: z.string().min(1),
    missingInfo: z.array(z.string()),
    hypotheses: z
      .array(
        z.object({
          cause: z.string().min(5),
          confidence: z.enum(["low", "medium", "high"]),
          evidence: z.string().min(3),
        }),
      )
      .max(3),
    regressionTests: z.array(z.string()).min(1),
    tags: z.array(z.string()),
  })
  .refine((a) => !(a.severity === "blocker" && (a.priority === "P3" || a.priority === "P4")), {
    message: "severity blocker needs priority P1 or P2",
  })
  .refine((a) => !(a.severity === "trivial" && (a.priority === "P1" || a.priority === "P2")), {
    message: "severity trivial needs priority P3 or P4",
  });

export type BugAnalysis = z.infer<typeof BugAnalysisSchema>;

export function parseBugAnalysis(raw: string): BugAnalysis {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new Error("Output valid JSON nahi hai:\n" + raw.slice(0, 500));
  }
  const result = BugAnalysisSchema.safeParse(json);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error("Schema validation fail:\n" + issues);
  }
  return result.data;
}
