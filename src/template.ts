import { readFile } from "node:fs/promises";

export async function loadPrompt(name: string): Promise<string> {
  return readFile(new URL(`../prompts/${name}`, import.meta.url), "utf-8");
}

export function render(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    if (!(key in vars)) throw new Error(`Template variable missing: ${key}`);
    return String(vars[key]);
  });
}
