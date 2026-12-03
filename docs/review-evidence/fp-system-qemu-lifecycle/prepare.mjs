// Exact pinned visible lifecycle source through existing GNU WASM build.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { build, load } from "../../../tools/course-runner.js";
import { readElf } from "../../../site/course/elf.js";
import { replaceGuestFile } from "../../../site/filesystem.js";

const output = process.argv[2];
assert.ok(output, "Pass an existing temporary directory for the images");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const source = await readFile(new URL("../../../tests/fixtures/runtime-fp-context/lifecycle.s", import.meta.url), "utf8");
const built = await build(source, { id: "source-to-machine", kind: "program", language: "asm" });
assert.equal(built.program, source);
const kernel = await load("images/kernel");
const disk = await load("images/fs.img");
assert.equal(hash(kernel), "9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4");
const guest = replaceGuestFile(disk, "workbench", built.elf);
const symbols = elf => Object.fromEntries([...readElf(elf).symbols].map(([name, value]) => [name, Number(value.value)]));
const identity = { sourceSHA256: hash(source), elfSHA256: hash(built.elf), kernelSHA256: hash(kernel),
  originalDiskSHA256: hash(disk), runDiskSHA256: hash(guest),
  assemblerWasmSHA256: hash(await load("vendor/binutils/as-new.wasm")),
  linkerWasmSHA256: hash(await load("vendor/binutils/ld-new.wasm")),
  objdumpWasmSHA256: hash(await load("vendor/binutils/objdump.wasm")),
  userLinkerSHA256: hash(await load("course/user.ld")),
  kernelEntry: Number(readElf(kernel).entry), userEntry: Number(readElf(built.elf).entry),
  userSymbols: symbols(built.elf),
  kernelSymbols: Object.fromEntries(Object.entries(symbols(kernel)).filter(([name]) =>
    ["swtch", "yield", "allocproc", "exit"].includes(name))) };
await writeFile(join(output, "workbench.elf"), built.elf);
await writeFile(join(output, "fs.img"), guest);
await writeFile(join(output, "identity.json"), JSON.stringify(identity) + "\n");
console.log(JSON.stringify(identity));
