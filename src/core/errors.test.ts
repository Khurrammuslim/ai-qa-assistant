import { test } from "node:test";
import assert from "node:assert/strict";
import { AppError, describeError } from "./errors.js";
import { handleFatal } from "./run.js";
import { GenerationError } from "./structured.js";

class Plain extends AppError {}

class Hinted extends AppError {
  override readonly hint = "try this";
}

function fakeIo() {
  const lines: string[] = [];
  const state: { code?: number } = {};
  const io = {
    error: (message: string) => {
      lines.push(message);
    },
    exit: (code: number) => {
      state.code = code;
    },
  };
  return { io, lines, state };
}

test("AppError takes its name from the subclass and has no hint by default", () => {
  const e = new Plain("boom");
  assert.equal(e.name, "Plain");
  assert.equal(e.message, "boom");
  assert.equal(e.hint, undefined);
});

test("AppError accepts a hint and a cause", () => {
  const e = new AppError("x", { hint: "h", cause: new Error("c") });
  assert.equal(e.hint, "h");
  assert.ok((e as { cause?: unknown }).cause instanceof Error);
});

test("a subclass can define its own hint", () => {
  assert.equal(new Hinted("x").hint, "try this");
});

test("describeError adds the tip for AppError and only the message for others", () => {
  assert.equal(describeError(new Hinted("boom")), "boom\nTip: try this");
  assert.equal(describeError(new Plain("boom")), "boom");
  assert.equal(describeError(new Error("plain")), "plain");
  assert.equal(describeError("just text"), "just text");
});

test("handleFatal prints message and tip, then exits with 1", () => {
  const { io, lines, state } = fakeIo();
  handleFatal(new Hinted("boom"), io);
  assert.deepEqual(lines, ["boom\nTip: try this"]);
  assert.equal(state.code, 1);
});

test("handleFatal prints the stack only when DEBUG is set", () => {
  const quiet = fakeIo();
  handleFatal(new Error("boom"), quiet.io);
  assert.equal(quiet.lines.length, 1);

  const previous = process.env.DEBUG;
  process.env.DEBUG = "1";
  try {
    const loud = fakeIo();
    handleFatal(new Error("boom"), loud.io);
    assert.ok(loud.lines.length >= 2);
  } finally {
    if (previous === undefined) delete process.env.DEBUG;
    else process.env.DEBUG = previous;
  }
});

test("GenerationError is an AppError with a retry hint and keeps its attempts", () => {
  const e = new GenerationError("failed", 3, "raw output");
  assert.ok(e instanceof AppError);
  assert.equal(e.attempts, 3);
  assert.equal(e.lastOutput, "raw output");
  assert.match(e.hint ?? "", /max-attempts/);
});
