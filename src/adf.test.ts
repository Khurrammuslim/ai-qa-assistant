import { test } from "node:test";
import assert from "node:assert/strict";
import { adfToText, bulletList, doc, heading, orderedList, paragraph } from "./adf.js";

test("doc has the ADF envelope", () => {
  const d = doc(paragraph("hi"));
  assert.equal(d.version, 1);
  assert.equal(d.type, "doc");
  assert.equal(d.content.length, 1);
});

test("paragraph drops empty text nodes", () => {
  const p = paragraph("", "x");
  assert.equal(p.content?.length, 1);
  assert.equal(p.content?.[0].text, "x");
});

test("bulletList builds listItem nodes that contain paragraphs", () => {
  const l = bulletList(["a", "b"]);
  assert.equal(l.content?.length, 2);
  assert.equal(l.content?.[0].type, "listItem");
  assert.equal(l.content?.[0].content?.[0].type, "paragraph");
});

test("adfToText renders headings, paragraphs and lists", () => {
  const out = adfToText(
    doc(heading(3, "Steps"), orderedList(["one", "two"]), bulletList(["x"]), paragraph("end")),
  );
  assert.match(out, /### Steps/);
  assert.match(out, /1\. one/);
  assert.match(out, /2\. two/);
  assert.match(out, /- x/);
  assert.match(out, /end/);
});
