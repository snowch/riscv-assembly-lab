// Copyright © 2026 Christopher Snow
// Content-only adapter for the coordinated optional host-source workspace.
// It does not register a browser target, control an editor, or activate routes.
import {readFile} from "node:fs/promises";

const root=new URL("../content/chapter-13/",import.meta.url);
const fixtures=new URL("../tests/fixtures/chapter13/",import.meta.url);
const readJson=async name=>JSON.parse(await readFile(new URL(name,root),"utf8"));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const repo="https://github.com/snowch/riscv-assembly-lab";
const expectedBase=["main.c","CMakeLists.txt","build.sh","acquire.sh"];
const expectedAsm=["main.c","lab.S","CMakeLists.txt","build.sh","acquire.sh"];

async function exactProject(project,folder,workflow){
 const names=folder==="board-led"?expectedBase:expectedAsm;
 const artifacts=folder==="board-led"?["pico2_led.elf","pico2_led.uf2"]:workflow.artifactNames;
 if(project.folder!==folder||project.entry!=="main.c"||
    !same(project.files,names)||!same(project.exportFiles,names)||
    !same(project.artifacts,artifacts))
   throw new Error("Unexpected optional host source manifest: "+folder);
 const files=await Promise.all(names.map(async name=>({
  name,source:await readFile(new URL(folder+"/"+name,root),"utf8")
 })));
 return {
  id:folder,entry:project.entry,files,exportFiles:[...names],target:project.target,
  host:{
   prerequisites:workflow.hostPrerequisites,
   setupCommands:[
    "unzip "+folder+"-source.zip -d "+folder+"-current",
    "cd "+folder+"-current",
    'TOOLS="$PWD/../rv32-tools"',
    'bash acquire.sh "$TOOLS"'
   ],
   buildCommand:'bash build.sh "$TOOLS/pico-sdk" "$TOOLS/toolchain" "$TOOLS/picotool" "$PWD/build-fresh"',
   currentExportCommands:[
    "sha256sum "+names.join(" ")+" > current-source.sha256",
    "tar -czf ../"+folder+"-current.tar.gz "+names.join(" ")
   ],
   artifacts:[...artifacts],
   artifactState:"These native-host commands build the current source ZIP; no physical result is implied.",
   physicalEvidence:workflow.physicalEvidence
  },
  recordedArtifacts:workflow.recordedArtifacts[folder],
  ...(Object.hasOwn(project,"expectedSerial")?{expectedSerial:project.expectedSerial}:folder==="rv32-sum"?{expectedSerial:"sum=0x00000006\n"}:{})
 };
}

async function positiveChecker(checker){
 const files=await Promise.all(checker.files.map(async name=>({
  name,source:await readFile(new URL(name,fixtures),"utf8")
 })));
 return {...checker,files,scope:"Separate ordinary CPU-only checker of the current lab.S, not firmware, USB transport, or board execution."};
}

// Other units expose existing recorded independent proof, not a false current
// checker action. Keep the approved ordinary fresh cases and host build task.
const hostTasks={
 "gpio-blink":"Try nominal on/off delay 100/500/1000, build the current complete project, and compare the expected mask/value with the recorded independent RV32 caller and ABI evidence.",
 "button-polling":"Try sample delay 10/50 ms, build the current complete project, and compare the expected sample pairs, event and prior with the recorded independent RV32 caller, ABI and guard evidence.",
 "peripheral-call":"Change pulse width 20/100/300, build the current complete project, and compare the recorded independent caller log.",
 "timer-blink":"Try interval 100/500/1000, build the current complete project, and compare the expected next_led values with the recorded independent RV32 cases.",
 "button-irq":"Build the current complete project, compare ordinary wrapped arithmetic and inspect the recorded SDK dispatch/ack and foreground snapshot.",
 "combined-events":"Compare conceptual event times 0,10000,50000,51000,150000us at gate50000 and100000; build the current complete project and compare recorded independent assembly operations, no physical timestamp claim.",
 "multicore-counter":"Try COUNT 0/1/5/1000, build the current complete project, and compare expected counts with the recorded independent scalar and linked firmware evidence."
};
// Compact first-use tasks approved in #114 review 7402690662.
const firstTasks={
 "board-led":"In main.c, change the final gpio_put value from 1 to 0. Build both versions; predict the LED state.",
 "rv32-sum":"In main.c, change values to {5,-2,9}; predict the wrapping sum. Inspect sum32 in lab.S.",
 "gpio-blink":"In main.c, change pulse(250) and board_delay(250) to 100. Keep the GP25 mask.",
 "button-polling":"In lab.S, change li a0,20 before board_delay to 10. Compare the sample filter.",
 "peripheral-call":"In main.c, change pulse(100) to 20. Inspect ra/s0 save/restore in lab.S.",
 "timer-blink":"In main.c, change add_repeating_timer_ms(250,...) to 500. Predict the nominal interval.",
 "button-irq":"Inspect on_button and foreground interrupt save/restore in main.c. Compare add_event boundary values.",
 "combined-events":"In main.c, change the 50000 gate to 100000. Predict accepted events for the conceptual times below.",
 "multicore-counter":"In main.c, change COUNT to 5 and predict the total."
};
export async function loadChapter13HostContent(){
 const workflow=await readJson("host-workflow.json");
 const units=[];
 for(const [index,id] of workflow.units.entries()){
  const spec=await readJson(id+".json");
  if(spec.id!==id||spec.optional!==true)throw new Error("Expected optional authored unit "+id);
  const activity={
   id,unit:"13."+(index+1),title:spec.title,summary:spec.summary,
   before:spec.before,firstTask:firstTasks[id],
   task:id==="rv32-sum"?"For null,0 in your current main.c, replace the sum32 call arguments with 0,0 (sum32(0,0)); build and expect zero. Restore the original arguments for the other array cases. The separate CPU-only checker tests your current lab.S, not main.c.":hostTasks[id]??spec.experiment.task,
   hint:id==="board-led"?"Expected steady on/off, not physical verification. The original qualified artifact is linked in Recorded qualification.":spec.experiment.hint,caseColumns:spec.caseColumns,cases:spec.cases,setup:spec.setup,
   project:await exactProject(spec.projects.starter,id,workflow),
   physicalEvidence:workflow.physicalEvidence,
   checkerStatus:id==="rv32-sum"?"Separate current ordinary host checker.":"Prior recorded independent qualification only; no current runtime/checker action in this adapter."
  };
  if(id==="rv32-sum"){
   const follow=spec.followUp,model=follow.conceptualModel;
   activity.checker=await positiveChecker(workflow.ordinaryCheckers.sum);
   activity.decimalFollowUp={
    id:follow.id,title:follow.title,withinUnit:activity.unit,before:follow.before,
    firstTask:"Inspect u32_decimal in lab.S; predict the digits and returned offset.",
    task:follow.experiment.task,
    hint:"Build/export the exact five current firmware files and compare the expected serial text, not a physical observation. No flash required. Check your current lab.S using the separate ordinary CPU-only checker.",
    caseColumns:follow.caseColumns,cases:follow.cases,
    // Exact approved illustrative arithmetic, not a trace or hardware state.
    conceptualModel:{label:model.label,inputUnsigned:model.inputUnsigned,initialTerminator:model.initialTerminator,
      columns:model.columns,steps:model.steps,buffer:model.buffer,
      returnedIndex:model.returnedIndex,zero:model.zero,prefix:model.prefix},
    variants:await Promise.all(workflow.decimalVariants.map(async key=>{
     const folder=key==="starter"?"rv32-sum-decimal":"rv32-sum-decimal-"+key;
     return {key,...await exactProject(follow.projects[key],folder,workflow)};
    })),
    checker:await positiveChecker(workflow.ordinaryCheckers.decimal)
   };
  }
  units.push(activity);
 }
 const records=Object.fromEntries(Object.entries(workflow.records).map(([key,value])=>[
  key,{...value,link:repo+"/blob/"+value.commit+"/"+value.path,
   raw:"https://raw.githubusercontent.com/snowch/riscv-assembly-lab/"+value.commit+"/"+value.path}
 ]));
 return {scope:workflow.scope,physicalEvidence:workflow.physicalEvidence,pins:workflow.pins,
  licensing:workflow.licensing,records,units};
}
