// Copyright © 2026 Christopher Snow
// QEMU executes the same teaching body with an explicit Linux test epilogue.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "./course-runner.js";
import { resolveBreakpoints } from "../site/course/debugging.js";
import { encodingSourceLine, linkedEncoding } from "../site/course/encoding-observation.js";
import {
  addWord, branchWord, lesson, repaired, sourceFor, worked,
} from "../tests/fixtures/fetch-next-pc-cases.js";

const directory = await mkdtemp(join(tmpdir(), "riscv-fetch-next-pc-"));
const file = join(directory, "step-reference.elf");
const xv6Exit = "    addi a0,x0,0\n    addi a7,x0,2\n    ecall\n";
let count = 0;

async function check(input, branch, exitStatus) {
  const source = sourceFor(input, branch);
  const guards = Object.entries({ t0: input.a, t1: input.b, t2: input.sum, t3: input.compare, zero: 0 })
    .map(([reg, value]) => `    li a4,${value}\n    bne ${reg},a4,bad_state\n`).join("");
  const epilogue = guards + `    li a4,${input.result}
    bne t4,a4,bad_path
    li a0,0
    j exit
bad_path:
    li a0,1
    j exit
bad_state:
    li a0,2
exit:
    li a7,93
    ecall
`;
  assert.ok(source.endsWith(xv6Exit));
  const program = source.slice(0, -xv6Exit.length) + epilogue;
  const linked = await build(program, lesson, {}, "linux");
  const [addPc] = resolveBreakpoints(linked, { lines: [encodingSourceLine(source)] });
  const [branchPc] = resolveBreakpoints(linked, { lines: [encodingSourceLine(source, "b-j")] });
  assert.equal(branchPc, addPc + 4n);
  assert.equal(linkedEncoding(linked, addPc).word, addWord);
  assert.equal(linkedEncoding(linked, branchPc).word, branchWord(branch));

  await writeFile(file, linked.elf, { mode: 0o755 });
  const qemu = spawnSync(process.env.RISCV_QEMU ?? "qemu-riscv64", [file], {
    encoding: "utf8", timeout: 5000,
  });
  if (qemu.error) throw qemu.error;
  assert.equal(qemu.signal, null);
  assert.equal(qemu.status, exitStatus, `${branch} ${JSON.stringify(input)}: ${qemu.stderr}`);
  count++;
}

try {
  for (const input of worked) await check(input, "beq", 0);
  for (const input of repaired) {
    await check(input, "bne", 0);
    await check(input, "beq", 1);
  }
  console.log("Independent QEMU fetch/next-PC fixtures:", count, "passed (7 expected wrong-path exits)");
} finally {
  await rm(directory, { recursive: true, force: true });
}
