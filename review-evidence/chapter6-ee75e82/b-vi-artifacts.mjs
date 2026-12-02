import {files,buildProject,folderSource} from "/workspace/riscv-chapter-vi/tests/fixtures/chapter6-project.js";
import {writeFile,mkdir} from "node:fs/promises";
const src=await files("mixed-project-repair/counted-loop",["start.s","counted.c"]);
for(const [key,project] of [
 ["worked",src],
 ["incorrect-le",{...src,"counted.c":src["counted.c"].replace("i < a","i <= a")}],
 ["sum-faulty",{...src,"counted.c":await folderSource("mixed-project-repair/counted-loop","counted-exercise.c")}],
 ["sum-reference",{...src,"counted.c":await folderSource("mixed-project-repair/counted-loop","counted-reference.c")}]
]){
 const out="/tmp/b-vi-artifacts/"+key,b=await buildProject(project);await mkdir(out,{recursive:true});
 for(const [n,s] of Object.entries(project))await writeFile(out+"/"+n,s);
 for(const [n,bytes] of Object.entries(b.objects))await writeFile(out+"/"+n,bytes);
 await writeFile(out+"/project.elf",b.elf);
 await writeFile(out+"/manifest.json",JSON.stringify({hashes:b.manifest,commands:b.commands},null,2)+"\n");
}
