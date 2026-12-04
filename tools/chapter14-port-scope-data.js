// Copyright © 2026 Christopher Snow
// Generate exact source-comparison data from the independently qualified
// authored ordinary pairs. It is not a program substitution mechanism.
import {createHash} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
export async function writePortScopeData(){
 const root=new URL("../content/chapter-14/",import.meta.url),cfg=JSON.parse(await readFile(new URL("port-statistics.json",root),"utf8"));
 const pin=JSON.parse(await readFile(new URL("port-statistics-qualified.json",root),"utf8"));
 const sha=value=>createHash("sha256").update(value).digest("hex");
 const runtime=await readFile(new URL("../site/vendor/runtime/riscv_emu_rust_wasm_bg.wasm",import.meta.url));
 if(sha(runtime)!==pin.qualification.runtimeSHA256)throw Error("Current port runtime requires independent qualification.");
 const pairs=await Promise.all(cfg.caseTable.map(async row=>{
  const p=cfg.projects[row.id];if(!p||p.entry!=="lesson.s"||p.target!=="bare-metal"||p.files.join(",")!=="lesson.s,lab.ld")throw Error("Expected exact authored positive port pair.");
  const get=f=>readFile(new URL(p.folder+"/"+f,root),"utf8");
  const source=await get("lesson.s"),linker=await get("lab.ld"),expected=pin.pairs.find(p=>p.id===row.id);
  if(!expected||sha(source)!==expected.sourceSHA256||sha(linker)!==expected.linkerSHA256)throw Error("Current port pair requires independent qualification: "+row.id);
  return {id:row.id,count:row.input.length,source,linker,elfSHA256:expected.elfSHA256};
 }));
 if(pin.pairs.length!==11||pairs.length!==11||new Set(pairs.map(p=>p.source)).size!==11)throw Error("Expected eleven distinct authored ordinary port sources.");
 await writeFile(new URL("../site/course/port-typed-scope-data.js",import.meta.url),"// Generated from the eleven exact qualified ordinary Chapter XIV port pairs.\n// Comparison only: never substitutes a program or linker input.\nexport default "+JSON.stringify(pairs)+";\n");
}
