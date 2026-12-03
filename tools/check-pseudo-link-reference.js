// Copyright © 2026 Christopher Snow
// Independently inspect actual same-build ELF records; Linux/QEMU assertion
// epilogue is test-only and is not the learner's xv6 executable.
import assert from "node:assert/strict";
import { mkdtemp, writeFile, chmod, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { build } from "./course-runner.js";
import { worked, fresh, sourceFor, lesson, u64 } from "../tests/fixtures/pseudo-link-cases.js";

const objectOnly = process.argv.includes("--object-only");
const directory = await mkdtemp(join(tmpdir(), "riscv-pseudo-link-"));
const objectPath = join(directory, "program.o"), elfPath = join(directory, "program.elf");
let objects = 0, executions = 0;
const hex = s => BigInt("0x" + s);
function native(args, path) {
  const r = spawnSync(process.env.RISCV_READELF ?? "readelf", ["-W", ...args, path], { encoding: "utf8", timeout: 5000 });
  if (r.error) throw r.error;
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}
function nativeSymbols(path) {
  return new Map(native(["-s"],path).split("\n").flatMap(line => {
    const m = line.match(/^\s*(\d+):\s+([0-9a-f]+)\s+(\d+)\s+\S+\s+\S+\s+\S+\s+(\S+)\s*(.*)$/i);
    return m ? [[Number(m[1]), { value: hex(m[2]), size: BigInt(m[3]), ndx: m[4], name: m[5].trim() }]] : [];
  }));
}
function symbol(b, name) {
  const rows = b.objectInspection.linkedSymbols.filter(s => s.name === name && s.sectionIndex !== 0);
  assert.equal(rows.length, 1); return rows[0].address;
}
async function inspect(b) {
  await writeFile(objectPath,b.object);
  await writeFile(elfPath,b.elf);
  assert.match(native(["-h"],objectPath), /Type:\s+REL \(Relocatable file\)/);
  assert.match(native(["-h"],elfPath), /Type:\s+EXEC \(Executable file\)/);
  const info = b.objectInspection;
  assert.equal(info.correspondence.applicable,true,info.correspondence.reason);
  const sectionRows = native(["-S"],objectPath).split("\n");
  for (const name of [".text",".data",".rela.text"]) {
    const section = info.sections.find(s=>s.name===name);
    const row=sectionRows.map(l=>l.match(/^\s*\[\s*(\d+)\]\s+(\S+)\s+\S+\s+([0-9a-f]+)\s+([0-9a-f]+)\s+([0-9a-f]+)/i)).find(m=>m?.[2]===name);
    assert.ok(row,name);assert.equal(Number(row[1]),section.index);
    assert.equal(hex(row[3]),section.address);assert.equal(Number(hex(row[4])),section.offset);assert.equal(Number(hex(row[5])),section.size);
  }
  const section = native(["-r"],objectPath).split(/\n\s*Relocation section /).find(s=>s.startsWith("'.rela.text'"));
  assert.ok(section);
  const rows = section.split("\n").map(l=>l.match(/^([0-9a-f]+)\s+([0-9a-f]+)\s+(\S+)\s+([0-9a-f]+)\s+(.+?)\s+([+-])\s+([0-9a-f]+)\s*$/i)).filter(Boolean);
  const relocs = info.relocations.filter(r=>r.relocationSectionName===".rela.text");
  assert.equal(rows.length,relocs.length);
  const syms = nativeSymbols(objectPath);
  relocs.forEach((r,i)=>{
    const m=rows[i], raw=hex(m[2]), s=syms.get(r.symbolIndex);
    assert.equal(hex(m[1]),BigInt(r.offset));assert.equal(raw>>32n,BigInt(r.symbolIndex));
    assert.equal(raw&0xffffffffn,BigInt(r.type));assert.equal(m[3],r.typeName);
    assert.equal(hex(m[4]),r.symbol.value);assert.equal(m[5].trim(),r.symbol.name.trim());
    assert.equal((m[6]==="-"?-1n:1n)*hex(m[7]),r.addend);
    assert.equal(s.value,r.symbol.value);assert.equal(s.ndx,String(r.symbol.sectionIndex));assert.equal(s.name,r.symbol.name.trim());
  });
  const linked=nativeSymbols(elfPath);
  for (const name of ["datum_a","datum_b","add_one","add_two","inspect_result"]) {
    const r=info.linkedSymbols.find(s=>s.name===name&&s.sectionIndex!==0), s=linked.get(r.index);
    assert.equal(s.value,r.address);assert.equal(s.ndx,String(r.sectionIndex));assert.equal(s.name,name);
  }
  objects++;
}
async function check(c, expected=c, exit=0) {
  const source=sourceFor(c);
  const original=await build(source,lesson);
  await inspect(original);
  const prelim=await build(source,lesson,{},"linux");
  const values={t0:u64(expected.first+(expected.callee==="add_one"?1:2)),t1:u64(expected.second),
    t2:symbol(prelim,expected.datum),ra:symbol(prelim,"inspect_result"),zero:0n};
  const checks=Object.entries(values).map(([reg,value])=>"    li a4,"+BigInt.asIntN(64,value)+"\n    bne "+reg+",a4,fail\n").join("");
  const program=source.replace("    addi a0,x0,0\n    addi a7,x0,2\n    ecall\n",
    checks+"    li a0,0\n    j exit\nfail:\n    li a0,1\nexit:\n    li a7,93\n    ecall\n");
  assert.notEqual(program,source);
  const b=await build(program,lesson,{},"linux");
  for(const name of ["datum_a","datum_b","inspect_result"]) assert.equal(symbol(b,name),symbol(prelim,name));
  await inspect(b);
  if (objectOnly) return;
  await chmod(elfPath,0o755);
  const r=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[elfPath],{encoding:"utf8",timeout:5000});
  if(r.error)throw r.error;
  assert.equal(r.status,exit,r.stderr);executions++;
}
try {
  for(const c of [...worked,...fresh])await check(c);
  await check({...fresh[0],datum:"datum_a"},fresh[0],1);
  await check({...fresh[0],callee:"add_one"},fresh[0],1);
  console.log("Independent native readelf object/linked comparisons:",objects,"passed");
  if(objectOnly)console.log("QEMU not attempted (--object-only)");
  else console.log("Independent QEMU pseudo/link executions (including two expected wrong-target exits):",executions,"passed");
}finally{await rm(directory,{recursive:true,force:true});}
