// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import test from "node:test";
import { helloDraftKey, lessonDraftKeys } from "../site/course/draft-keys.js";

test("Hello explore uses exact existing raw-source and undo keys, without copying", () => {
  assert.equal(helloDraftKey, "riscv-assembly-lab:hello-source:v1");
  assert.deepEqual(lessonDraftKeys("hello-world", "explore"), {
    source: "riscv-assembly-lab:hello-source:v1",
    undo: "riscv-assembly-lab:hello-source:v1:undo-restore",
  });
});

test("existing chapter and activity keys stay distinct and byte-identical", () => {
  for (const id of ["addition", "meet-the-machine", "write-your-own-program", "decimal-digit-counter", "hello-world"]) {
    for (const activity of ["explore", "challenge", "broken-sum", "repair", "blank"]) {
      if (id === "hello-world" && activity === "explore") continue;
      const source = `riscv-assembly-lab:${id}:${activity}:v2`;
      assert.deepEqual(lessonDraftKeys(id, activity), { source, undo: source + ":previous" });
    }
  }
});
