// Copyright © 2026 Christopher Snow
// Compare the same exact lesson body with QEMU user mode. Only the test
// epilogue uses Linux exit and per-register assertions.
import assert from "node:assert/strict";
import { mkdtemp, writeFile, chmod, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { build } from "./course-runner.js";
import { bits, destinations, lesson, multiplyInputs, productOracle, repaired, starter, wrongCases } from "../tests/fixtures/multiply-cases.js";

const directory = await mkdtemp(join(tmpdir(), "riscv-multiply-reference-"));
let count = 0;
try {
  async function check(source, a, b, expectedExit) {
    const expected = [...productOracle(a, b), bits(a), bits(b), 0n];
    const registers = [...destinations, "t0", "t1", "zero"];
    const assertions = registers.map((reg, i) => `    li a1,0x${expected[i].toString(16)}
    li a0,${i + 1}
    bne ${reg},a1,exit`).join("\n");
    const epilogue = `inspect_result:
${assertions}
    li a0,0
exit:
    li a7,93
    ecall
`;
    const xv6 = multiplyInputs(source, a, b);
    const linux = xv6.replace(/inspect_result:\n[\s\S]*$/, epilogue);
    assert.notEqual(xv6, linux);
    const built = await build(linux, lesson, {}, "linux");
    assert.equal(built.program, linux);
    const path = join(directory, "multiply.elf");
    await writeFile(path, built.elf);
    await chmod(path, 0o755);
    const result = spawnSync(process.env.RISCV_QEMU ?? "qemu-riscv64", [path], {timeout: 5000, encoding: "utf8"});
    if (result.error) throw result.error;
    assert.equal(result.status, expectedExit, `QEMU ${a} × ${b}: ${result.stderr}`);
    count++;
  }
  for (const [a, b] of lesson.workedCases.rows) await check(starter, a, b, 0);
  for (const [a, b] of lesson.chapterDrafts.exercise.cases) await check(repaired, a, b, 0);
  for (const {source, input: [a, b], wrongIndex} of wrongCases) await check(source, a, b, wrongIndex + 1);
  console.log(`Independent QEMU multiply cases: ${count} passed`);
} finally {
  await rm(directory, {recursive: true, force: true});
}
