// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {projectArchive,readProjectArchive,hostProjectIdentity} from "../site/course/project-workspace.js";
import {sourceZip} from "../site/course/zip.js";
import {loadChapter13HostContent} from "../tools/chapter13-host-content.js";
import {hostProjectLesson} from "../tools/chapter13-host-markup.js";
const chapter=await loadChapter13HostContent(),drafts=chapter.units.flatMap(u=>Object.values(hostProjectLesson(u).projectDrafts));
const files=p=>Object.fromEntries(p.files.map(f=>[f.name,f.source]));
test("host profile roundtrip exact 16 authored manifests and supplied edits",async()=>{
 assert.equal(drafts.length,16);
 for(const p of drafts){
  const edited={...p,files:p.files.map(f=>({...f,source:f.source+"\n"}))};
  assert.deepEqual({...((await readProjectArchive(projectArchive(edited),p)).files)},files(edited));
 }
});
test("reject unrelated source archives and invalid ordinary manifests without changing selected source",async()=>{
 const p=drafts[1],original=JSON.stringify(p),identity=hostProjectIdentity(p);
 await assert.rejects(()=>readProjectArchive(projectArchive(drafts[2]),p));
 await assert.rejects(()=>readProjectArchive(sourceZip(files(p)),p));
 await assert.rejects(()=>readProjectArchive(new Blob(["not a ZIP"]),p));
 const {["lab.S"]:asm,...rest}=files(p);
 for(const name of ["lab.s","../notes.txt","/notes.txt","MAIN.C"]){
  await assert.rejects(()=>readProjectArchive(sourceZip({...rest,[name]:asm},{comment:identity.comment}),p));
 }
 await assert.rejects(()=>readProjectArchive(sourceZip(rest,{comment:identity.comment}),p));
 await assert.rejects(()=>readProjectArchive(sourceZip({...files(p),extra:"x"},{comment:identity.comment}),p));
 await assert.rejects(()=>readProjectArchive(sourceZip({...files(p),"main.c":"x".repeat(65537)},{comment:identity.comment}),p));
 assert.throws(()=>projectArchive({...p,files:p.files.map(f=>f.name==="main.c"?{...f,source:"x".repeat(65537)}:f)}));
 assert.equal(JSON.stringify(p),original);
});
