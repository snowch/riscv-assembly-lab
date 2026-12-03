// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import test from "node:test";
import { lessonDraftKeys } from "../site/course/draft-keys.js";

test("all current lessons use independent source and undo keys per activity", () => {
  const keys = new Set();
  for (const id of ["add-subtract", "meet-the-machine", "write-your-own-program", "decimal-digit-counter", "hello-world"]) {
    for (const activity of ["explore", "challenge", "broken-sum", "repair", "blank"]) {
      const source = `riscv-assembly-lab:${id}:${activity}:v2`;
      const draft = lessonDraftKeys(id, activity);
      assert.deepEqual(draft, {source, undo: source + ":previous"});
      for (const key of Object.values(draft)) { assert.ok(!keys.has(key)); keys.add(key); }
    }
  }
});
