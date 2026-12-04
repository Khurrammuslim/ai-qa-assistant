export type AdfNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: AdfNode[];
  text?: string;
  marks?: { type: string }[];
};

export type AdfDoc = { version: 1; type: "doc"; content: AdfNode[] };

export function text(value: string, bold = false): AdfNode {
  return { type: "text", text: value, ...(bold ? { marks: [{ type: "strong" }] } : {}) };
}

export function paragraph(...parts: (string | AdfNode)[]): AdfNode {
  const content = parts
    .map((p) => (typeof p === "string" ? text(p) : p))
    .filter((n) => n.type !== "text" || (n.text ?? "").length > 0);
  return { type: "paragraph", content };
}

export function heading(level: 1 | 2 | 3 | 4 | 5 | 6, value: string): AdfNode {
  return { type: "heading", attrs: { level }, content: [text(value)] };
}

function listItems(items: string[]): AdfNode[] {
  return items.map((item) => ({ type: "listItem", content: [paragraph(item)] }));
}

export function bulletList(items: string[]): AdfNode {
  return { type: "bulletList", content: listItems(items) };
}

export function orderedList(items: string[]): AdfNode {
  return { type: "orderedList", content: listItems(items) };
}

export function doc(...content: AdfNode[]): AdfDoc {
  return { version: 1, type: "doc", content };
}

function inline(n: AdfNode): string {
  return n.type === "text" ? (n.text ?? "") : (n.content ?? []).map(inline).join("");
}

export function adfToText(d: AdfDoc): string {
  const out: string[] = [];
  for (const n of d.content) {
    if (n.type === "heading") {
      out.push(`${"#".repeat(Number(n.attrs?.level ?? 1))} ${inline(n)}`, "");
    } else if (n.type === "paragraph") {
      out.push(inline(n), "");
    } else if (n.type === "bulletList") {
      for (const li of n.content ?? []) out.push(`- ${inline(li)}`);
      out.push("");
    } else if (n.type === "codeBlock") {
      out.push("```", inline(n), "```", "");
    } else if (n.type === "orderedList") {
      (n.content ?? []).forEach((li, i) => out.push(`${i + 1}. ${inline(li)}`));
      out.push("");
    }
  }
  return out.join("\n").trim();
}

export function codeBlock(value: string): AdfNode {
  return { type: "codeBlock", content: [text(value)] };
}
