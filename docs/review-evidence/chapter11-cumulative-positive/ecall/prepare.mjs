// Exact pinned visible normal ECALL activity source through existing GNU WASM build.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { build, load } from "../../../../tools/course-runner.js";
import { readElf } from "../../../../site/course/elf.js";
import { replaceGuestFile } from "../../../../site/filesystem.js";

const output = process.argv[2];
assert.ok(output, "Pass an existing temporary directory for the images");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const original = await readFile(new URL("./lesson.s", import.meta.url), "utf8");
const label=process.argv[3]??'starter';
const cases={starter:['Hi\\n',3,1,3,'Hi\n'],'fresh-text':['A\\n',2,1,2,'A\n'],'zero-length':['Hi\\n',0,1,0,''],'invalid-fd':['Hi\\n',3,-1,-1,''],'short-length':['Hi\\n',1,1,1,'H']};
const [msg,length,fd,result,expectedOutput]=cases[label];
const source=original.replace('Hi\\n',msg).replace('li a0,1','li a0,'+fd).replace('li a2,3','li a2,'+length);
const built = await build(source, { id: "source-to-machine", kind: "program", language: "asm" });
assert.equal(built.program, source);
const kernel = await load("images/kernel");
const disk = await load("images/fs.img");
assert.equal(hash(kernel), "9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4");
const guest = replaceGuestFile(disk, "workbench", built.elf);
const symbols = elf => Object.fromEntries([...readElf(elf).symbols].map(([name, value]) => [name, Number(value.value)]));
const identity = { label,length,fd,result,expectedOutput,sourceSHA256: hash(source), elfSHA256: hash(built.elf), kernelSHA256: hash(kernel),
  originalDiskSHA256: hash(disk), runDiskSHA256: hash(guest),
  assemblerWasmSHA256: hash(await load("vendor/binutils/as-new.wasm")),
  linkerWasmSHA256: hash(await load("vendor/binutils/ld-new.wasm")),
  objdumpWasmSHA256: hash(await load("vendor/binutils/objdump.wasm")),
  userLinkerSHA256: hash(await load("course/user.ld")),
  candidateWasmSHA256: hash(await load("vendor/runtime/riscv_emu_rust_wasm_bg.wasm")), candidateCheckpointSHA256: hash(await load("images/boot-checkpoint.bin")), candidateCheckpointMetadataSHA256: hash(await load("images/boot-checkpoint.json")), kernelEntry: Number(readElf(kernel).entry), userEntry: Number(readElf(built.elf).entry),
  userSymbols: symbols(built.elf),
  kernelSymbols: Object.fromEntries(Object.entries(symbols(kernel)).filter(([name]) =>
    ["usertrap", "syscall", "sys_write", "filewrite", "exit"].includes(name))) };
await writeFile(join(output, "workbench.elf"), built.elf);
await writeFile(join(output, "fs.img"), guest);
await writeFile(join(output, "identity.json"), JSON.stringify(identity) + "\n");
console.log(JSON.stringify(identity));
