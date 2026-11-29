import { z } from "zod";

export const TestCaseSchema = z.object({
  id: z.string().regex(/^TC-\d{3}$/),
  title: z.string().min(5),
  type: z.enum(["positive", "negative", "edge"]),
  priority: z.enum(["P1", "P2", "P3"]),
  preconditions: z.array(z.string()),
  steps: z.array(z.string()).min(1),
  expected: z.string().min(3),
  traceTo: z.string().min(3),
});

export const TestSuiteSchema = z
  .object({
    feature: z.string().min(1),
    assumptions: z.array(z.string()),
    testCases: z.array(TestCaseSchema).min(1),
  })
  .refine((s) => new Set(s.testCases.map((t) => t.id)).size === s.testCases.length, {
    message: "duplicate test case ids",
  });

export type TestSuite = z.infer<typeof TestSuiteSchema>;
export type TestCase = z.infer<typeof TestCaseSchema>;

export function parseSuite(raw: string): TestSuite {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new Error("Output valid JSON nahi hai:\n" + raw.slice(0, 500));
  }
  const result = TestSuiteSchema.safeParse(json);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error("Schema validation fail:\n" + issues);
  }
  return result.data;
}
