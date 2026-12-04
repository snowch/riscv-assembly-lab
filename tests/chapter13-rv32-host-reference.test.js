// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {rv32HostMarkup} from "../tools/rv32-host-reference-markup.js";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const lesson=JSON.parse(read("content/chapter-13/rv32-sum.json"));lesson.unit="13.2";
const h=lesson.externalHostReference,p=lesson.projects.starter;
const firmware=Object.fromEntries(h.firmwareFiles.map(n=>[n,read("content/chapter-13/rv32-sum/"+n)]));
const checker=Object.fromEntries(h.checkerFiles.map(n=>[n,read("tests/fixtures/chapter13/"+n)]));
test("ordinary host reference manifests keep visible exact firmware and separate fixed numerical checker",()=>{
 assert.deepEqual(h.firmwareFiles,p.files);assert.deepEqual(p.files,p.exportFiles);assert.equal(p.files.length,5);
 assert.equal(new Set([...h.firmwareFiles,...h.checkerFiles]).size,9);
 assert.match(checker["rv32-sum-cases.c"],/CALL\(sum32,0,0\)==0/);
 assert.doesNotMatch(checker["rv32-sum-cases.c"],/TEST_PULSE|board_write_mask|button_polling/);
 assert.match(checker["run-rv32-sum.sh"],/CURRENT_LAB_S/);
 assert.match(checker["run-rv32-sum.sh"],/not passed/);
 assert.doesNotMatch(checker["run-rv32-sum.sh"],/peripheral-call-fault|gpio-blink/);
 assert.equal(createHash("sha256").update(firmware["lab.S"]).digest("hex"),h.recordedCPU.labSHA256);
 const markup=rv32HostMarkup(lesson,firmware,checker,"","");
 assert.match(markup,/Recorded evidence — not your edited build/);
 assert.match(markup,/Physical observation: <strong>NOT PERFORMED/);
 assert.match(markup,/Expected starter USB serial/);
 assert.doesNotMatch(markup,/<button[^>]*>Run|id="workbench"/);
 for(const name of [...h.firmwareFiles,...h.checkerFiles])assert.ok(markup.includes('data-source-file="'+name+'"'));
});
test("six ordinary numerical vectors recompute modulo RV32 without physical claim",()=>{
 const cases=[[-3n,7n,2n],[],[-1n],[2147483647n,1n],[-2147483648n,-1n],[5n,-2n,9n]];
 assert.deepEqual(cases.map(v=>BigInt.asUintN(32,v.reduce((a,b)=>a+b,0n)).toString(16).padStart(8,"0")),lesson.cases.map(row=>row[2]));
 assert.match(h.currentExportCommands.join("\n"),/tar -czf .* main.c lab.S CMakeLists.txt build.sh acquire.sh/);
});
