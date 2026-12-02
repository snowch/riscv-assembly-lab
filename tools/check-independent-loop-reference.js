// Copyright © 2026 Christopher Snow
// Independent QEMU execution of the exact teaching loop with a Linux epilogue.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "./course-runner.js";
import { linkedEncoding } from "../site/course/encoding-observation.js";
import { readElf } from "../site/course/elf.js";
import { fresh, lesson, sourceFor, words, worked } from "../tests/fixtures/independent-loop-cases.js";

const directory = await mkdtemp(join(tmpdir(), "riscv-independent-loop-"));
const file = join(directory, "loop.elf");
const xv6Exit = "    addi a0,x0,0\n    addi a7,x0,2\n    ecall\n";
let count = 0;
let wrongExits = 0;

async function check(input, repaired) {
  const source = sourceFor(input, repaired);
  const observedProduct = repaired ? input.product : -input.product;
  const epilogue = `    bne t0,x0,bad_state
    li a4,${input.increment}
    bne t1,a4,bad_state
    li a4,${observedProduct}
    bne t2,a4,bad_state
    li a4,${input.product}
    bne t2,a4,bad_result
    li a0,0
    j exit
bad_result:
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
  const elf = readElf(linked.elf);
  const pc = BigInt(elf.symbols.get("loop").value);
  assert.equal(BigInt(elf.symbols.get("inspect_result").value), pc + 16n);
  for (const [i, word] of words(repaired).entries())
    assert.equal(linkedEncoding(linked, pc + BigInt(4 * i)).word, word);
  await writeFile(file, linked.elf, { mode: 0o755 });
  const qemu = spawnSync(process.env.RISCV_QEMU ?? "qemu-riscv64", [file], {
    encoding: "utf8", timeout: 5000,
  });
  if (qemu.error) throw qemu.error;
  assert.equal(qemu.signal, null);
  const expectedExit = !repaired && input.product !== 0 ? 1 : 0;
  assert.equal(qemu.status, expectedExit, `${JSON.stringify(input)}: ${qemu.stderr}`);
  count++;
  wrongExits += expectedExit;
}
try {
  for (const input of [worked, ...fresh]) {
    await check(input, true);
    await check(input, false);
  }
  console.log("Independent QEMU loop fixtures:", count, "passed (" + wrongExits + " expected wrong-result exits)");
} finally {
  await rm(directory, { recursive: true, force: true });
}
