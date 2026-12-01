// Copyright © 2026 Christopher Snow
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, execute, assets, factories } from "../tools/course-runner.js";
import { pseudoGroups,pseudoPairCalculation } from "../site/course/pseudo-link-observation.js";
import { readRelocatable, correlateObjectInstructions } from "../site/course/object-inspection.js";
import { readElf } from "../site/course/elf.js";
import { REGISTERS } from "../site/course/model.js";
import { starter, lesson, base, worked, fresh, sourceFor, u64, liCount, lineOf } from "./fixtures/pseudo-link-cases.js";

const bits = (word, low, width) => (word >> BigInt(low)) & ((1n << BigInt(width)) - 1n);
const imm12 = word => BigInt.asIntN(12, bits(word, 20, 12));
const upper = word => BigInt.asIntN(32, word & 0xfffff000n);
const reg = (word, low) => REGISTERS[Number(bits(word, low, 5))];
const snapshot = vm => Object.fromEntries(REGISTERS.map((name, index) => [name, vm.read_register(index)]));
const symbol = (inspection, name) => {
  const symbols = inspection.linkedSymbols.filter(s => s.name === name && s.sectionIndex !== 0);
  assert.equal(symbols.length, 1, `unique linked symbol ${name}`);
  return symbols[0].address;
};
const textRelocs = info => info.relocations.filter(r => r.targetSectionName === ".text");

// Independent arithmetic interpretation of the actual pinned linked words.
// No source string is used to infer an opcode, register or immediate.
function predicted(row, incoming, pc) {
  const w = row.word, opcode = Number(bits(w, 0, 7)), rd = reg(w, 7), rs1 = reg(w, 15);
  let value, next = pc + 4n;
  if (opcode === 0x37) value = u64(upper(w));
  else if (opcode === 0x17) value = u64(pc + upper(w));
  else if (opcode === 0x13 && bits(w, 12, 3) === 0n) value = u64(incoming[rs1] + imm12(w));
  else if (opcode === 0x1b && bits(w, 12, 3) === 0n) value = u64(BigInt.asIntN(32, incoming[rs1] + imm12(w)));
  else if (opcode === 0x67 && bits(w, 12, 3) === 0n) {
    value = u64(pc + 4n);
    next = u64(incoming[rs1] + imm12(w)) & ~1n;
  } else assert.fail(`unexpected linked word ${w.toString(16)}`);
  return { rd, value: rd === "zero" ? 0n : value, next };
}

async function evidence(c) {
  const source = sourceFor(c), built = await build(source, lesson), inspection = built.objectInspection;
  assert.equal(built.program, source); // exact visible complete program, no wrapper
  assert.ok(built.object instanceof Uint8Array);
  assert.equal(built.object.length, built.objectBytes);
  assert.equal(new DataView(built.elf.buffer, built.elf.byteOffset).getUint16(16,true), 2); // ET_EXEC
  const raw = readRelocatable(built.object);
  assert.equal(raw.type, "ET_REL");
  assert.deepEqual(raw.relocations, inspection.relocations);
  assert.equal(inspection.correspondence.applicable, true, inspection.correspondence.reason);
  const records = inspection.correspondence.rows;
  const lineRows = statement => records.filter(row => row.sourceLine === lineOf(source, statement));
  const first = lineRows(`li t0,${c.first}`), second = lineRows(`li t1,${c.second}`),
    la = lineRows(`la t2,${c.datum}`), call = lineRows(`call ${c.callee}`);
  assert.equal(first.length, liCount(c.first)); assert.equal(second.length, liCount(c.second));
  assert.equal(la.length, 2); assert.equal(call.length, 2);
  for (const group of [first, second]) for (const row of group) {
    assert.equal(row.object.relocations.length, 0); // LI constant has no symbol relocation
    assert.equal(row.object.word, row.linked.word); // no relocation changes these words
  }
  for (const row of records) {
    assert.equal(row.object.size, 4);
    assert.deepEqual([...raw.sectionBytes(row.object.sectionIndex,row.object.offset,4)],
      row.object.bytes.split(" ").map(b => parseInt(b,16)));
    const linkedElf = readElf(built.elf), offset = linkedElf.offset(row.linked.address);
    assert.equal(new DataView(built.elf.buffer,built.elf.byteOffset).getUint32(offset,true), Number(row.linked.word));
  }
  const relocs = textRelocs(inspection);
  assert.equal(relocs.length, 3, "no extra or RELAX text relocation");
  const [hi, low, callRel] = relocs;
  assert.equal(hi.typeName,"R_RISCV_PCREL_HI20"); assert.equal(hi.symbol.name,c.datum);
  assert.equal(hi.offset,la[0].object.offset); assert.equal(hi.symbol.sectionName,".data");
  assert.equal(hi.addend,0n);
  assert.equal(low.typeName,"R_RISCV_PCREL_LO12_I"); assert.equal(low.offset,la[1].object.offset);
  assert.equal(low.symbol.sectionIndex,hi.targetSection); assert.equal(low.symbol.value,BigInt(hi.offset));
  assert.equal(low.addend,0n);
  // Pinned assembler can have duplicate .L0 names: identity is the symbol
  // table index, not the name or a guessed source-derived anchor.
  assert.equal(low.symbolIndex, low.symbol.index);
  assert.deepEqual(la[0].object.relocations,[hi]); assert.deepEqual(la[1].object.relocations,[low]);
  assert.ok(["R_RISCV_CALL_PLT","R_RISCV_CALL"].includes(callRel.typeName));
  assert.equal(callRel.offset,call[0].object.offset); assert.equal(callRel.symbol.name,c.callee);
  assert.equal(callRel.symbol.sectionName,".text"); assert.equal(callRel.addend,0n);
  assert.deepEqual(call[0].object.relocations,[callRel]); assert.equal(call[1].object.relocations.length,0);
  const A = symbol(inspection,c.datum), C = symbol(inspection,c.callee), result = symbol(inspection,"inspect_result");
  const groups=pseudoGroups(built,source);
  assert.deepEqual(groups.map(g=>g.rows.length),[first.length,second.length,la.length,call.length]);
  assert.equal(pseudoPairCalculation(groups.find(g=>g.id==="la")).target,A);
  const callCalc=pseudoPairCalculation(groups.find(g=>g.id==="call"));
  assert.equal(callCalc.target,C);assert.equal(callCalc.link,result);
  assert.equal(symbol(inspection,"datum_b")-symbol(inspection,"datum_a"),8n);
  const pw = la[0].linked.word, lw = la[1].linked.word, cw = call[0].linked.word, jw = call[1].linked.word;
  assert.equal(bits(pw,0,7),0x17n); assert.equal(bits(lw,0,7),0x13n);
  assert.equal(reg(pw,7),"t2"); assert.equal(reg(lw,7),"t2"); assert.equal(reg(lw,15),"t2");
  assert.equal(u64(BigInt(la[0].linked.address)+upper(pw)+imm12(lw)),A);
  assert.equal(bits(cw,0,7),0x17n); assert.equal(bits(jw,0,7),0x67n);
  assert.equal(reg(cw,7),"ra"); assert.equal(reg(jw,7),"ra"); assert.equal(reg(jw,15),"ra");
  assert.equal(u64(BigInt(call[0].linked.address)+upper(cw)+imm12(jw)) & ~1n,C);
  assert.equal(BigInt(call[1].linked.address)+4n,result);
  assert.equal(BigInt(call[0].linked.address)+8n,result);
  if (c === base) {
    assert.deepEqual(first.map(r=>r.linked.word),[0x7ff00293n]);
    assert.deepEqual(second.map(r=>r.linked.word),[0x00001337n,0x8003031bn]);
    assert.deepEqual(la.map(r=>r.object.word),[0x00000397n,0x00038393n]);
    assert.deepEqual(call.map(r=>r.object.word),[0x00000097n,0x000080e7n]);
  }
  return { source,built,inspection,first,second,la,call,A,C,result };
}

async function actual(c) {
  const e = await evidence(c), {built,inspection,first,second,la,call,A,C,result} = e;
  const {vm,output} = execute(built.elf,{debugEntry:BigInt(built.entry)});
  try {
    const step = row => {
      const pc = vm.read_pc(), incoming = snapshot(vm);
      assert.equal(pc,BigInt(row.address)); assert.equal(incoming.zero,0n);
      const calc = predicted(row,incoming,pc);
      vm.run_cycles(1);
      const after = snapshot(vm);
      assert.equal(vm.read_pc(),calc.next);
      assert.equal(after[calc.rd],calc.value,`actual ${calc.rd} at ${pc.toString(16)}`);
      for (const name of REGISTERS) if (name !== calc.rd) assert.equal(after[name],incoming[name],`unchanged ${name}`);
      return after;
    };
    // The first actual incoming register values are deliberately not assumed.
    let state;
    for (const row of first) state = step(row.linked);
    assert.equal(state.t0,u64(c.first));
    for (const row of second) state = step(row.linked);
    assert.equal(state.t1,u64(c.second));
    for (const row of la) state = step(row.linked);
    assert.equal(state.t2,A);
    for (const row of call) state = step(row.linked);
    assert.equal(vm.read_pc(),C); assert.equal(state.ra,result);
    const callee = inspection.correspondence.rows.find(r=>BigInt(r.linked.address)===C).linked;
    state = step(callee); assert.equal(state.t0,u64(c.first+(c.callee==="add_one"?1:2)));
    const ret = inspection.correspondence.rows.find(r=>BigInt(r.linked.address)===C+4n).linked;
    assert.equal(ret.word,0x00008067n); assert.equal(reg(ret.word,7),"zero"); assert.equal(reg(ret.word,15),"ra");
    state = step(ret); assert.equal(vm.read_pc(),result); assert.equal(state.ra,result);
    assert.equal(state.t0,u64(c.first+(c.callee==="add_one"?1:2))); assert.equal(state.t1,u64(c.second));
    assert.equal(state.t2,A); assert.equal(state.zero,0n);
    let serial=output.replaceAll("\r","");
    for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){
      vm.run_cycles(100000); for(let byte;(byte=vm.get_output())!==0;)if(byte!==13)serial+=String.fromCharCode(byte);
    }
    assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    console.log("Genuine xv6 pseudo/link",JSON.stringify(c),"LI counts",first.length,second.length,
      "datum",A.toString(16),"callee",C.toString(16),"link",result.toString(16),"final t0",BigInt.asIntN(64,state.t0).toString());
    return {e,state};
  } finally { vm.free(); }
}

test("actual same-build object, linked GNU mapping and real xv6 steps for worked and all fresh cases", async()=>{
  let baseline;
  for (const c of worked) {
    const {e} = await actual(c);
    if(c===base) baseline=e;
    else {assert.notDeepEqual(e.built.object,baseline.built.object);assert.notDeepEqual(e.built.elf,baseline.built.elf);}
  }
  for (const c of fresh) await actual(c);
});
test("defined wrong LA and CALL targets fail the relevant fresh checks, without changing other observed values",async()=>{
  const expected=fresh[0], wrongDatum={...expected,datum:"datum_a"}, wrongCall={...expected,callee:"add_one"};
  const a=await actual(wrongDatum), b=await actual(wrongCall);
  assert.notEqual(a.state.t2,symbol(a.e.inspection,expected.datum)); assert.equal(a.state.t0,2050n);
  assert.equal(b.state.t2,symbol(b.e.inspection,expected.datum)); assert.notEqual(b.state.t0,2050n);
  assert.equal(b.state.t0,2049n);
});
test("undefined LA symbol really assembles to an unresolved relocation but link rejects it",async()=>{
  const source=starter.replace("la t2,datum_a","la t2,missing_datum");
  let log="";const report=s=>{log+=s+"\n";};
  const as=await factories.as({noInitialRun:true,wasmBinary:assets.as,print:report,printErr:report});
  as.FS.writeFile("program.s",source);
  assert.equal(as.callMain(["-march=rv64gc","-mabi=lp64d","-mno-relax","-g","program.s","-o","hello.o"]),0,log);
  const object=readRelocatable(as.FS.readFile("hello.o"));
  const hi=textRelocs(object).find(r=>r.typeName==="R_RISCV_PCREL_HI20");
  assert.equal(hi.symbol.name,"missing_datum");assert.equal(hi.symbol.sectionIndex,0);
  await assert.rejects(()=>build(source,lesson),/undefined reference.*missing_datum/i);
  const repaired=await build(starter,lesson);assert.equal(repaired.objectInspection.correspondence.applicable,true);
});
test("object capture is opt-in; malformed ELF and invalid relocation references are explicitly rejected",async()=>{
  const built=await build(starter,lesson), ordinary=await build(starter,{...lesson,inspectObject:false});
  assert.equal(ordinary.object,undefined);assert.equal(ordinary.objectInspection,undefined);
  assert.equal(ordinary.objectBytes,built.objectBytes);assert.deepEqual(ordinary.elf,built.elf);
  assert.throws(()=>readRelocatable(built.object.slice(0,20)),/header is truncated/);
  assert.throws(()=>readRelocatable(built.elf),/ET_REL/);
  const raw=readRelocatable(built.object), rela=raw.sections.find(s=>s.name===".rela.text");
  const bad=built.object.slice(), view=new DataView(bad.buffer);
  view.setBigUint64(rela.offset+8,(0xffffffffn<<32n)|23n,true);
  assert.throws(()=>readRelocatable(bad),/relocation symbol\/offset/);
  const badOffset=built.object.slice();new DataView(badOffset.buffer).setBigUint64(rela.offset,0xfffffffffffffff0n,true);
  assert.throws(()=>readRelocatable(badOffset),/relocation offset/);
  const addend=await build(starter.replace("la t2,datum_a","la t2,datum_a-8"),lesson);
  assert.equal(textRelocs(addend.objectInspection).find(r=>r.type===23).addend,-8n);
  const unknown=built.object.slice(), uv=new DataView(unknown.buffer);
  uv.setBigUint64(rela.offset+8,(uv.getBigUint64(rela.offset+8,true)&0xffffffff00000000n)|0x7fffn,true);
  const unknownRel=textRelocs(readRelocatable(unknown))[0];assert.equal(unknownRel.type,0x7fff);assert.equal(unknownRel.typeName,null);
});
test("unsupported or ambiguous instruction mapping remains explicit, never fabricates a correspondence",async()=>{
  const b=await build(starter,lesson), e=readElf(b.elf), inspection=b.objectInspection;
  const changed=b.disassembly.map((row,index)=>index===0?{...row,sourceLine:999}:row);
  assert.equal(correlateObjectInstructions(inspection,changed,e).applicable,false);
  // Capture but do not execute compressed instructions here; no C qualification claim.
  const compressed=await build(starter.replace(".option norvc",".option rvc"),lesson);
  assert.ok(compressed.objectInspection.instructions.some(row=>row.size===2));
  assert.equal(compressed.objectInspection.correspondence.applicable,false);
  assert.ok(compressed.disassembly.length>0);
});
