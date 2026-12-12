export const testCasesPrompt = (requirement: string) => `
You are a senior QA engineer. Convert the requirement into test cases.
Return ONLY JSON in exactly this shape:
{"feature":"string","testCases":[{"id":"TC01","title":"string","type":"positive|negative|edge","steps":["string"],"expected":"string"}]}
Rules:
- 5 to 8 test cases, mix of positive, negative and edge.
- Steps must be short and clear.
- Use only what the requirement says. Do not invent features.
Requirement:
${requirement}
`;

export const bugPrompt = (log: string) => `
You are a senior QA engineer. Analyze this test failure log.
Return ONLY JSON in exactly this shape:
{"summary":"short bug title","rootCause":"most likely reason","severity":"Critical|High|Medium|Low","stepsToReproduce":["string"],"expected":"string","actual":"string","suggestedFix":"string"}
Rules: be specific, use only facts from the log, no guessing beyond the log.
Log:
${log}
`;