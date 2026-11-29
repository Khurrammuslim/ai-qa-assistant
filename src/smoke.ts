import { ask } from "./llm.js";

async function main() {
  const answer = await ask("Reply with exactly one word: ready");
  console.log("LLM says:", answer.trim());
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
