// Copyright © 2026 Christopher Snow
// Required exact-project gate. A failure is a technical blocker, not an approved
// expected answer. No extra support objects: all files are from #81.
import assert from "node:assert/strict";
import {execute} from "../../tools/course-runner.js";
import {projectSource,objectProject} from "./chapter5-project.js";
import {sym,regs} from "./chapter5-runtime.js";
const files={"start.s":await projectSource("aggregate-layout","start.s"),"record.c":await projectSource("aggregate-layout","record.c")};
const b=await objectProject(files);
const r=execute(b.elf,{debugEntry:sym(b,"inspect_result")});assert.ok(r.paused);
try{regs(r.vm,{s1:95,s2:160408,s3:4,s4:8});}finally{r.vm.free();}
