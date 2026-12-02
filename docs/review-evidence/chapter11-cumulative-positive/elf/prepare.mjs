// Exact pinned visible normal ELF/stack activity source through existing GNU WASM build.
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
const cases={starter:['0x1122334455667788',false],'marker-zero':['0',false],'marker-minus-one':['-1',false],'marker-fresh':['0x0102030405060708',false],'stack-edit':['0x1122334455667788',true]};
const [marker,edit]=cases[label];
let source=original.replace('0x1122334455667788',marker);if(edit)source=source.replace('    mv s0,sp\n','    mv s0,sp\n    addi sp,sp,-16\n').replace('inspect_result:\n','inspect_result:\n    addi sp,sp,16\n');
const built = await build(source, { id: "source-to-machine", kind: "program", language: "asm" });
assert.equal(built.program, source);
const kernel = await load("images/kernel");
const disk = await load("images/fs.img");
assert.equal(hash(kernel), "9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4");
const guest = replaceGuestFile(disk, "workbench", built.elf);
const symbols = elf => Object.fromEntries([...readElf(elf).symbols].map(([name, value]) => [name, Number(value.value)]));
const elf=readElf(built.elf),segments=[];
for(let i=0;i<elf.view.getUint16(56,true);i++){const at=Number(elf.view.getBigUint64(32,true))+i*elf.view.getUint16(54,true);if(elf.view.getUint32(at,true)!==1)continue;segments.push({start:Number(elf.view.getBigUint64(at+16,true)),fileOffset:Number(elf.view.getBigUint64(at+8,true)),fileSize:Number(elf.view.getBigUint64(at+32,true)),memorySize:Number(elf.view.getBigUint64(at+40,true)),elfFlags:elf.view.getUint32(at+4,true)});}
const identity = { label,marker,edit,segments,sourceSHA256: hash(source), elfSHA256: hash(built.elf), kernelSHA256: hash(kernel),
  originalDiskSHA256: hash(disk), runDiskSHA256: hash(guest),
  assemblerWasmSHA256: hash(await load("vendor/binutils/as-new.wasm")),
  linkerWasmSHA256: hash(await load("vendor/binutils/ld-new.wasm")),
  objdumpWasmSHA256: hash(await load("vendor/binutils/objdump.wasm")),
  userLinkerSHA256: hash(await load("course/user.ld")),
  candidateWasmSHA256: hash(await load("vendor/runtime/riscv_emu_rust_wasm_bg.wasm")), candidateCheckpointSHA256: hash(await load("images/boot-checkpoint.bin")), candidateCheckpointMetadataSHA256: hash(await load("images/boot-checkpoint.json")), kernelEntry: Number(readElf(kernel).entry), userEntry: Number(readElf(built.elf).entry),
  userSymbols: symbols(built.elf),
  kernelSymbols: Object.fromEntries(Object.entries(symbols(kernel)).filter(([name]) =>
    ["exec", "exit"].includes(name))) };
await writeFile(join(output, "workbench.elf"), built.elf);
await writeFile(join(output, "fs.img"), guest);
await writeFile(join(output, "identity.json"), JSON.stringify(identity) + "\n");
console.log(JSON.stringify(identity));
