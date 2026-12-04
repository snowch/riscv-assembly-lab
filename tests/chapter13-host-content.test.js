// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {loadChapter13HostContent} from "../tools/chapter13-host-content.js";
import {projectArchive} from "../site/course/project-workspace.js";

const chapter=await loadChapter13HostContent(),sum=chapter.units[1],decimal=sum.decimalFollowUp;
const root=new URL("../content/chapter-13/",import.meta.url);
const original=async(project,name)=>readFile(new URL(project.id+"/"+name,root),"utf8");
const filesOf=project=>Object.fromEntries(project.files.map(f=>[f.name,f.source]));
// Test-side read of the existing uncompressed writer, never a learner import.
async function zipMembers(blob){
 const bytes=Buffer.from(await blob.arrayBuffer()),out={};let i=0;
 while(bytes.readUInt32LE(i)===0x04034b50){
  assert.equal(bytes.readUInt16LE(i+8),0);
  const size=bytes.readUInt32LE(i+18),n=bytes.readUInt16LE(i+26),extra=bytes.readUInt16LE(i+28),base=i+30,at=base+n+extra;
  out[bytes.subarray(base,base+n).toString("utf8")]=bytes.subarray(at,at+size).toString("utf8");i=at+size;
 }
 assert.equal(bytes.readUInt32LE(i),0x02014b50);return out;
}
test("nine ordered authored host projects, every complete source and exact artifact name",async()=>{
 assert.deepEqual(chapter.units.map(u=>u.id),["board-led","rv32-sum","gpio-blink","button-polling","peripheral-call","timer-blink","button-irq","combined-events","multicore-counter"]);
 assert.deepEqual(chapter.units.map(u=>u.unit),Array.from({length:9},(_,i)=>"13."+(i+1)));
 for(const unit of chapter.units){
  const p=unit.project;
  assert.equal(unit.physicalEvidence,"NOT PERFORMED");
  assert.equal(p.entry,"main.c");assert.deepEqual(p.exportFiles,p.files.map(f=>f.name));
  assert.equal(p.files.length,unit.id==="board-led"?4:5);
  assert.deepEqual(p.host.artifacts,unit.id==="board-led"?["pico2_led.elf","pico2_led.uf2"]:["lab.elf","lab.uf2"]);
  assert.match(p.host.buildCommand,/bash build.sh .*build-fresh/);
  assert.equal(p.host.currentExportCommands[0],"sha256sum "+p.exportFiles.join(" ")+" > current-source.sha256");
  assert.equal(p.host.currentExportCommands[1],"tar -czf ../"+p.id+"-current.tar.gz "+p.exportFiles.join(" "));
  for(const f of p.files)assert.equal(f.source,await original(p,f.name));
  assert.deepEqual(await zipMembers(projectArchive(p)),filesOf(p));
  assert.equal(Object.hasOwn(unit,"projectDrafts"),false);
 }
 assert.equal(chapter.units.filter(u=>u.checker).length,1);
 assert.doesNotMatch(chapter.units[4].task,/omitted ra/);
});
test("one same-unit decimal follow-up, seven complete projects and conceptual math only",async()=>{
 assert.equal(decimal.withinUnit,"13.2");
 assert.deepEqual(decimal.variants.map(v=>v.key),["starter","zero","nine","ten","hundred","high-bit","max-u32"]);
 assert.deepEqual(decimal.variants.map(v=>v.expectedSerial),["sum=6\n","sum=0\n","sum=9\n","sum=10\n","sum=100\n","sum=2147483648\n","sum=4294967295\n"]);
 assert.match(decimal.conceptualModel.label,/Conceptual calculation only/);
 assert.equal(decimal.conceptualModel.inputUnsigned,100);
 assert.deepEqual(decimal.conceptualModel.initialTerminator,{index:10,byte:"0x00"});
 assert.deepEqual(decimal.conceptualModel.steps,[[10,0,9,"0x30"],[1,0,8,"0x30"],[0,1,7,"0x31"]]);
 assert.equal(decimal.conceptualModel.returnedIndex,7);assert.deepEqual(decimal.conceptualModel.buffer.slice(7),["0x31","0x30","0x30","0x00"]);
 assert.equal(new Set(decimal.conceptualModel.buffer.slice(0,7)).size,1);
 assert.equal(decimal.conceptualModel.zero.returnedIndex,9);
 for(const p of decimal.variants){
  assert.deepEqual(p.files.map(f=>f.name),p.exportFiles);
  for(const f of p.files)assert.equal(f.source,await original(p,f.name));
  assert.deepEqual(await zipMembers(projectArchive(p)),filesOf(p));
 }
 assert.deepEqual(decimal.checker.files.map(f=>f.name),["run-rv32-decimal-positive.sh","rv32-decimal-positive-cases.c","rv32-test.S","rv32-test.ld"]);
 assert.doesNotMatch(JSON.stringify(decimal.checker),/EXPECT_ZERO_FAULT|rv32-decimal-zero-fault|#define TEST_/);
 assert.match(decimal.checker.command,/NEW_CHECK_DIR.*PROJECT_DIR/);
 assert.match(decimal.checker.success,/seven decimal values plus both zero paths/);
 assert.equal(Object.hasOwn(decimal.conceptualModel,"fault"),false);
});
test("shared source ZIP writer retains actual supplied edit",async()=>{
 const p=decimal.variants[0],edited={...p,files:p.files.map(f=>f.name==="main.c"?{...f,source:f.source.replace("{-3,7,2}","{100}")}:f)};
 assert.notEqual(edited.files[0].source,p.files[0].source);
 const archive=projectArchive(edited);
 assert.deepEqual(await zipMembers(archive),filesOf(edited));
});

test("approved task-first copy, selected-example serial label and optional guide/ELF links",async()=>{
 const root=new URL("../site/lessons/",import.meta.url);
 for(const unit of chapter.units){
  const html=await readFile(new URL(unit.id+"/index.html",root),"utf8");
  assert.ok(unit.firstTask);
  const brief=html.match(/<p class="host-brief"[^>]*>([\s\S]*?)<\/p>/);
  assert.ok(brief);assert.ok(html.indexOf(brief[0])<html.indexOf('id="workbench"'));
  assert.match(brief[1],/Host build only; no browser Run/);
  assert.ok(brief[1].includes(unit.firstTask));
  assert.match(html,/riscv32-pico-elf-readelf/);
  assert.ok(html.includes("build-fresh/"+unit.project.host.artifacts[0]));
  if(unit.id==="board-led"){
   assert.match(html,/href="..\/..\/pico2\/#setup"/);
   assert.doesNotMatch(html,/Reuse accepted #64 artifact/);
  }
  if(["button-polling","button-irq","combined-events"].includes(unit.id))assert.match(html,/href="..\/..\/pico2\/#button"/);
  if(unit.id==="rv32-sum"){
   assert.match(brief[1],/Inspect u32_decimal in lab.S; predict the digits and returned offset/);
   assert.match(html,/sum32\(0,0\)/);
   assert.equal([...html.matchAll(/Unmodified selected example — expected USB serial \(not physically observed\); for your edited source, calculate your own expected result./g)].length,8);
  }
 }
});
