import { applyLearningDesign } from "./learning-design-markup.js";
import {loadFinalTransfers,recordTransferMarkup,finalGuideMarkup,finalGuideContents} from "./final-transfer-markup.js";
import {portContractMarkup,portPracticeMarkup} from "../site/course/port-statistics-observation.js";
import {writePortScopeData} from "./chapter14-port-scope-data.js";
import {loadChapter13HostContent} from "./chapter13-host-content.js";
import {chapter13HostMarkup,hostProjectLesson} from "./chapter13-host-markup.js";
import {typedBaremetalMarkup,typedBaremetalObservation} from "../site/course/typed-baremetal-observation.js";
import {classificationMarkup,recordedMarkup} from "../site/course/chapter11-classification.js";
import {positiveXiMarkup} from "../site/course/chapter11-positive-observation.js";
import { positiveWalkConfig } from "../site/course/sv39-positive-model.js";
import { positiveWalkMarkup } from "../site/course/sv39-positive-reference.js";
import { tlbMarkup } from "../site/course/tlb-reference.js";
import { processMarkup } from "../site/course/process-observation.js";
import { ecallWriteMarkup } from "../site/course/ecall-write-observation.js";
import { elfStackMarkup } from "../site/course/elf-stack-observation.js";
import { asciiOutputMarkup } from "../site/course/ascii-output.js";
import { worksheetContractMarkup, worksheetPracticeMarkup } from "./chapter14-assessment-markup.js";
import { statsContractMarkup, statsMarkup, statsPracticeMarkup } from "../site/course/array-statistics-observation.js";
import { sharedCounterMarkup } from "../site/course/shared-counter-reference.js";
import { orderingMarkup } from "../site/course/ordering-reference.js";
import { fpReferenceMarkup, fpContextHistoryMarkup } from "../site/course/fp-reference.js";
import { floatingReferenceMarkup } from "../site/course/floating-reference.js";
import { externalLessonMarkup } from "./chapter9-external-markup.js";
import { mixedWidthMarkup, mixedWidthIntroMarkup } from "../site/course/mixed-width-observation.js";
import { pipelineMarkup, purePerformanceMarkup, tracePerformanceMarkup, traceCaptureMarkup } from "./performance-reference-markup.js";
import { trapReferenceMarkup } from "../site/course/trap-reference.js";
import { baremetalReferenceMarkup } from "../site/course/baremetal-reference.js";
import { projectReferenceMarkup } from "../site/course/project-reference.js";
import { callStackMarkup } from "../site/course/call-stack-observation.js";
import { chapterFourMarkup } from "../site/course/chapter4-observation.js";
import { loadStoreMarkup } from "../site/course/ldst-observation.js";
import { fetchModelMarkup } from "./fetch-markup.js";
import { loopDecodeMarkup, loopTraceLiveMarkup } from "./loop-decode-markup.js";
import { pseudoLinkMarkup } from "./pseudo-link-markup.js";
import { encodingMarkup } from "./encoding-markup.js";
import { liveStepSummaryMarkup, openingStepDetailMarkup } from "../site/course/live-step-summary.js";
import { branchReferenceMarkup } from "./branch-reference-markup.js";
import { scratchMarkup, scratchPracticeMarkup, chapterSourceControls, numberObservationMarkup, numberPracticeMarkup, caseTable } from "./number-readings-markup.js";
import { addReferenceMarkup, addEncodingMarkup } from "./add-reference-markup.js";
// Copyright © 2026 Christopher Snow
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { retiredLessonIds, loadLessons, REFERENCES } from "./course-data.js";
import { writeReference } from "./reference-data.js";
import {
  workbenchMarkup as baseWorkbenchMarkup,
  programResourcesMarkup as baseResourcesMarkup,
} from "../site/course/workbench-markup.js";
import { REGISTERS, registerIndex } from "../site/course/model.js";
import { independentProgramHelp, independentProgramPractice, independentSourceControls } from "./independent-program-markup.js";
import { programTransferMarkup } from "./program-transfer-markup.js";
import { sourceZip } from "../site/course/zip.js";
import { chapterOneId, createCourseNavigation } from "./course-navigation.js";
import { loadPicoCompanions, loadPicoCoverage, picoCompanionMarkup, picoBuildHelp, picoCoverageMarkup, picoExecutionAppendixMarkup } from "./pico2-companion-markup.js";
const root = new URL("../site/", import.meta.url),
  historicalLessons = await loadLessons();
if(historicalLessons.length!==60||historicalLessons.some(lesson=>!retiredLessonIds.has(lesson.id))||retiredLessonIds.size!==60)
  throw new Error("Final clean-break requires all sixty original lesson IDs retained as technical corpus only.");
import { escape, icon, resourceSummary } from "../site/course/html.js";
export { escape };
const inline = (value) =>
  escape(value).replace(/`([^`]+)`/g, "<code>$1</code>");
const paragraphs = (values) =>
  (values ?? []).map((value) => `<p>${inline(value)}</p>`).join("\n");
const playgroundCopy = JSON.parse(
  await readFile(
    new URL("../content/guides/playground.json", import.meta.url),
    "utf8",
  ),
);
const toolCopy = JSON.parse(
  await readFile(
    new URL("../content/guides/tool-context.json", import.meta.url),
    "utf8",
  ),
);
const machineLesson = JSON.parse(
  await readFile(new URL("../content/opening/meet-the-machine.json", import.meta.url), "utf8"),
);
machineLesson.starter = await readFile(
  new URL("../content/opening/meet-the-machine.s", import.meta.url), "utf8",
);
const sourceLesson = JSON.parse(
  await readFile(new URL("../content/opening/source-to-machine.json", import.meta.url), "utf8"),
);
sourceLesson.starter = await readFile(
  new URL("../content/opening/source-to-machine.s", import.meta.url), "utf8",
);
const programLesson = JSON.parse(await readFile(new URL("../content/opening/program-structure.json", import.meta.url), "utf8"));
programLesson.starter = await readFile(new URL("../site/hello.s", import.meta.url), "utf8");
const addLesson = JSON.parse(await readFile(new URL("../content/opening/add-inside-processor.json", import.meta.url), "utf8"));
addLesson.starter = await readFile(new URL("../content/opening/add-inside-processor.s", import.meta.url), "utf8");
const focusLesson = JSON.parse(await readFile(new URL("../content/opening/focus-on-instructions.json", import.meta.url), "utf8"));
focusLesson.starter = await readFile(new URL("../content/opening/focus-on-instructions.s", import.meta.url), "utf8");
const independentLesson = JSON.parse(await readFile(new URL("../content/opening/write-your-own-program.json", import.meta.url), "utf8"));
independentLesson.starter = "";
independentLesson.referenceSource = await readFile(new URL("../content/opening/write-your-own-program-reference.s", import.meta.url), "utf8");
independentLesson.debugSource = independentLesson.referenceSource.replace("add t2, t2, t3", "add t2, t0, t3");
const openingLesson = { id: "hello-world", module: chapterOneId, title: "Run your first RISC-V program", summary: "Build a complete program, see its output and change its message." };
const transferLesson = JSON.parse(await readFile(new URL("../content/opening/take-program-outside.json", import.meta.url), "utf8"));
const openingSequence = [openingLesson, machineLesson, sourceLesson, programLesson, addLesson, focusLesson, independentLesson, transferLesson];
// Architect-approved complete-source objective follow-ups use the existing
// named chapter draft mechanism and existing practice sections.
const objectiveFollowups = JSON.parse(await readFile(new URL("../content/chapter-2/followup-objectives/manifest.json",import.meta.url),"utf8")).followups;
const objectiveRoute = {"2.3":"add-subtract","2.7":"shift-and-sign","2.9":"branch-next-pc","2.11":"loop-sum","2.12":"multiply-halves","2.13":"divide-and-remainder"};
const objectiveTitle = {"direct-negation":"Negate using x0","packed-field":"Replace a packed bit field","priority-conditions":"Order overlapping conditions","unsigned-maximum":"Select an unsigned maximum","product-accumulation":"Accumulate a product","guarded-scaling":"Scale with a zero-divisor guard","countdown-halving":"Count down and halve"};
const chapterTwo = await Promise.all(["read-bits", "one-pattern-two-readings", "add-subtract", "carry-overflow", "word-results", "change-selected-bits", "shift-and-sign", "compare-same-bits", "branch-next-pc", "jump-next-pc", "loop-sum", "multiply-halves", "divide-and-remainder", "decimal-digit-counter"].map(async id => {
  const directory = new URL("../content/chapter-2/", import.meta.url);
  const lesson = JSON.parse(await readFile(new URL(id+".json",directory),"utf8"));
  lesson.starter = await readFile(new URL(id+".s",directory),"utf8");
  for(const f of objectiveFollowups.filter(f=>objectiveRoute[f.unit]===id)){
    const editHints = f.faults.filter(fault => fault.editHint && !fault.technicalOnly).map(fault => fault.editHint);
    lesson.chapterDrafts[f.id]={title:objectiveTitle[f.id],sourceFile:"followup-objectives/"+f.sourceFile,
      task:f.copy+(f.contract?" "+f.contract:""),
      caseColumns:[...f.inputs.map(r=>"Input "+r),...f.results.map(r=>"Expected "+r)],
      caseInstructions:"Open the complete follow-up program. Edit the visible LI inputs for each case. Choose Run to result and compare the actual register readings. Choose Continue to finish before the next case."+(f.branchInspection?" "+f.branchInspection:""),
      cases:f.cases,hint:[...editHints,"Use Restore starter to recover the original program."].join(" "),
      objectiveFollowup:{inputs:f.inputs,results:f.results,id:f.id}};
  }
  if(id==="loop-sum"){
    const f=JSON.parse(await readFile(new URL("followup-objectives/early-zero-halving.json",directory),"utf8"));
    for(const [key,file,repair] of [[f.id,f.sourceFile,false],[f.id+"-repair",f.exerciseFile,true]])
      lesson.chapterDrafts[key]={title:repair?"Independent early-zero repair":f.title,sourceFile:"followup-objectives/"+file,
        task:repair?f.repairTask+" "+f.contract:f.copy+" "+f.contract,
        caseColumns:["Input value","Input count","Expected value","Expected remaining","Expected shifts"],cases:f.cases,
        caseInstructions:repair?"Inspect the first branch with Start debugging and Step; do not run the wrong huge-count source to completion. Use finite wrong cases, then repair the branch and run the fresh inputs.":"Edit the visible value and count. Run to result; inspect actual unsigned value, remaining count and shifts. For actual path inspection use manual Start debugging at the loop check and Step.",
        hint:"The value-zero branch must occur before the count check.",
        startAtBranch:repair,startBreakpoint:{instruction:repair?"beqz t1,inspect_result":"beqz t0,inspect_result",label:"Before the loop check",symbol:"loop",includeResult:true},
        objectiveFollowup:{inputs:f.inputs,results:f.results,id:f.id}};
  }
  for(const draft of Object.values(lesson.chapterDrafts))
    draft.starter = await readFile(new URL(draft.sourceFile,directory),"utf8");
  return lesson;
}));
const chapterThree = await Promise.all(["read-add-bits","read-immediate-offsets","read-pc-relative-offsets","read-upper-immediates","pseudo-instructions-and-linking","fetch-to-next-pc","single-cycle-datapath","multi-cycle-execution","independent-loop-decode"].map(async id => {
  const directory = new URL("../content/chapter-3/", import.meta.url);
  const lesson = JSON.parse(await readFile(new URL(id+".json",directory),"utf8"));
  lesson.starter = await readFile(new URL(id+".s",directory),"utf8");
  for(const draft of Object.values(lesson.chapterDrafts))
    draft.starter = await readFile(new URL(draft.sourceFile,directory),"utf8");
  return lesson;
}));
const chapterFour = [];
// Canonical Chapter IV, owner-approved #73/7339860063. The inaccessible-page
// experiment is relocated to required 11.7; no learner-facing fault activity here.
const iv = [
  ["addresses-and-values","4.1",{regions:[["first",8],["second",8]],results:["t2","t3","t4"],inputs:["t0","t1","t4"]}],
  ["load-store-eight-bytes","4.2",null],
  ["memory-widths-and-endian","4.3",{regions:[["block",8],["scratch",8],["whole",8],["guard",8]],results:["s2","s3","s4"],hexResults:true}],
  ["alignment-and-target-behavior","4.4",{regions:[["bytes",24]],results:["t1","t2","t3","t4"],inputs:["t1","t3","t4","t6"],extra:["t6"],alignment:true}],
  ["array-indexing","4.5",{regions:[["array",40],["count",8]],results:["t2","t4","t5","t6"],extra:["a3","a4"],inputs:["t2","a3"]}],
  ["pointer-reversal","4.6",{regions:[["guard_left",8],["array",40],["guard_right",8],["count",8]],results:["t6"],resultMemory:{name:"array",kind:"dword"},inputs:["t0","t2"]}],
  ["bounded-strings","4.7",{regions:[["source",8],["dest",8],["guard",1]],results:["t4","t6"],extra:["t0","t1"],resultMemory:{name:"dest"}}],
  ["record-layout","4.8",{regions:[["records",48]],results:["t3","t4","t5"],inputs:["t0","t2"]}],
  ["array-string-library","4.9",{regions:[["array",32],["src",4],["dst",4],["guard",1]],results:["s1","s2","s3"],resultMemory:{name:"dst"}}],
];
for(const [id,unit,cfg] of iv) {
  const dir=new URL("lessons/"+id+"/",root),marker=new URL(".local-ldst-review",dir);
  {
    const directory=new URL("../content/chapter-4/",import.meta.url);
    const lesson=JSON.parse(await readFile(new URL(id+".json",directory),"utf8"));
    lesson.starter=await readFile(new URL(id+".s",directory),"utf8");
    lesson.unit=unit;
    if(cfg){
      lesson.chapterFourMemory={...cfg,regions:cfg.regions.map(([name,length])=>({name,length}))};
      if(lesson.chapterStartBreakpoint)for(const draft of Object.values(lesson.chapterDrafts))draft.startAtBranch=true;
      if(cfg.alignment){
        // The actual accessibility-fault activity is required in 11.7, not IV.
        if(lesson.chapterDrafts.guard || lesson.relocatedActivity?.requiredUnit!=="11.7") throw new Error("4.4 must retain the relocated objective without exposing its activity");
        delete lesson.relocatedActivity;
        lesson.chapterStartBreakpoint={instruction:"ld t2, 0(t4)",label:"Before load (inspect_address)",includeResult:true,startInExample:false};
        lesson.chapterDrafts.target.startAtBranch=true;
        lesson.chapterDrafts.exercise.startAtBranch=true;
        lesson.chapterDrafts.exercise.caseInstructions="Debug from the bounds check and Step to inspect actual t6 before the alignment branch. Repair the mask to 7; for each row edit the offset, inspect the actual path and compare t3 accepted-load flag and t2 at inspect_result. A rejected case must show no LD in the observed path.";
        lesson.chapterDrafts.exercise.startBreakpoint={instruction:"bltu t5, t1, inspect_result",label:"Before bounds and alignment checks",includeResult:true};
      }
    }
    if(id==="array-indexing"){
      const manifest=JSON.parse(await readFile(new URL("followup-objectives/manifest.json",directory),"utf8"));
      for(const f of manifest.followups){
        lesson.chapterDrafts[f.id]={title:f.title,sourceFile:"followup-objectives/"+f.sourceFile,
          task:f.copy,caseColumns:[...f.inputs,...f.results],cases:f.cases,
          caseInstructions:"Open the follow-up draft. Edit the visible limit, Run to result and compare the actual counter and sum. For branch inspection select the real branch in the Debugger and Step instruction. Continue to finish.",
          hint:[...f.faults.map(fault=>fault.editHint),"Restore starter to recover the original program."].join(" "),
          objectiveFollowup:{inputs:f.inputs,results:f.results,id:f.id}};
      }
      const f=JSON.parse(await readFile(new URL("followup-objectives/widened-unsigned-array.json",directory),"utf8"));
      lesson.chapterStartBreakpoint={instruction:"bgeu t2,t1,sum_loop",label:"Before the selected-index check",includeResult:true,startInExample:false};
      for(const [key,file,repair] of [[f.id,f.sourceFile,false],[f.id+"-repair",f.exerciseFile,true]])
        lesson.chapterDrafts[key]={title:repair?"Independent unsigned-word repair":f.title,sourceFile:"followup-objectives/"+file,
          task:repair?f.repairTask+" "+f.contract:f.copy+" "+f.task+" "+f.contract,
          caseColumns:["Eight words","Count","Index","Selected s1","Valid s2","Count t3","Total t4"],
          cases:f.cases.map(c=>[c.words.join(", "),c.n,c.index,...c.expected]),
          caseInstructions:"Edit the eight visible .word declarations, count and index. Run to result. For linked address evidence choose manual Start debugging before the selected-index check and Step to the result.",
          hint:"LW sign-extends; LWU zero-extends the same word.",
          startBreakpoint:{...lesson.chapterStartBreakpoint},
          memoryObservation:{regions:[{name:"samples",length:32}],results:f.results,inputs:f.inputs,extra:f.observe,unsignedResults:true,widenedArray:true}};
    }
    for(const draft of Object.values(lesson.chapterDrafts))draft.starter=await readFile(new URL(draft.sourceFile,directory),"utf8");
    chapterFour.push(lesson);await mkdir(dir,{recursive:true});
    await rm(marker,{force:true});
  }
}
// No aliases or duplicate active routes. Mapped superseded learner pages
// disappear from the current package; source/case records remain fixtures.
for(const id of retiredLessonIds) await rm(new URL("lessons/"+id+"/",root),{recursive:true,force:true});
await writeReference([chapterTwo.find(lesson => lesson.id === "add-subtract")]);
const chapterFive = [];
for (const id of ["leaf-call","argument-return-convention","stack-frame","nested-call-repair","stack-arguments-recursion"]) {
  const dir = new URL("lessons/"+id+"/",root), marker=new URL(".local-callstack-review",dir);
  {
    const sourceDir=new URL("../content/chapter-5/",import.meta.url);
    const lesson=JSON.parse(await readFile(new URL(id+".json",sourceDir),"utf8"));
    lesson.starter=await readFile(new URL(id+".s",sourceDir),"utf8");
    if(id==="leaf-call"){
      const {followups:[f]}=JSON.parse(await readFile(new URL("followup-objectives/manifest.json",sourceDir),"utf8"));
      lesson.chapterDrafts[f.id]={title:"Call a helper that writes output",sourceFile:"followup-objectives/"+f.sourceFile,
        task:"Run the complete program to see its message. Then change the text after .ascii and the byte count in li a2,10 together. To inspect the call, step JAL, inspect the actual ra, and step RET to see the caller resume.",
        completeOutput:true,startBreakpoint:{instruction:"jal ra,announce",label:"Before JAL",includeResult:true},
        caseColumns:["Message (.ascii)","Byte count (a2)","Expected stdout (escaped text)"],
        cases:f.cases.filter(c=>!c.technicalRegressionOnly).map(c=>[JSON.stringify(c.expectedStdout),String(c.count),JSON.stringify(c.expectedStdout)]),
        caseInstructions:"Edit only the visible message and byte count together. Build & Run to genuine completion. Watch for empty output or the absence of a trailing LF. For the debug observation, Start debugging before the call and Step JAL. Set a source breakpoint on ret and Continue to it, then Step RET to resume the caller; compare actual a0 before exit setup overwrites it.",
        hint:"With the original ten-byte message, a count of 9 omits the final LF. Restore count 10 for the whole line."};
    }
    for(const draft of Object.values(lesson.chapterDrafts))
      draft.starter=await readFile(new URL(draft.sourceFile,sourceDir),"utf8");
    chapterFive.push(lesson);await mkdir(dir,{recursive:true});await rm(marker,{force:true});
  }
}
for(const projectReviewId of ["c-assembly-interoperability","aggregate-layout-abi","stats-library"]){
const projectReviewDir=new URL("lessons/"+projectReviewId+"/",root),projectReviewMarker=new URL(".local-project-review",projectReviewDir);
{
  const sourceDir=new URL("../content/chapter-5/",import.meta.url);
  const lesson=JSON.parse(await readFile(new URL(projectReviewId+".json",sourceDir),"utf8"));
  lesson.projectReference=true;lesson.foldSource=false;lesson.chapterResultLabel="inspect_result";
  lesson.projectDrafts={};lesson.chapterDrafts={};
  if(projectReviewId==="c-assembly-interoperability"){
  lesson.chapterExploreLabel="C calls assembly";
  const labels={a:"C calls assembly",b:"Assembly calls C"};
  for(const [id,project] of Object.entries(lesson.projects)){
    for(const exercise of [false,true]){
      const key=id==="a"&&!exercise?"explore":exercise?"repair-"+id:"project-"+id;
      const files=await Promise.all(project.files.map(async name=>({name,source:await readFile(new URL(project.folder+"/"+(exercise?project.exerciseReplacements?.[name]??name:name),sourceDir),"utf8")})));
      lesson.projectDrafts[key]={entry:project.entry,files,boundaries:id==="a"?["c_calculate","asm_add"]:["c_add"]};
      if(key==="explore"){lesson.starter=files.find(f=>f.name===project.entry).source;continue;}
      lesson.chapterDrafts[key]={title:exercise?"Repair · "+labels[id]:labels[id],starter:files.find(f=>f.name===project.entry).source,
        task:exercise?"Repair the specified subtract in the named source file, then compare actual s1 with the fresh case table.": "Open every explicit source file, build the complete project and observe actual call entry/return and s1.",
        ...(exercise?{cases:lesson.projectCases.rows,caseColumns:lesson.projectCases.columns,caseInstructions:"Edit the actual inputs in start.s; edit the faulty function in its own source file. Run to result and compare s1.",hint:"The result should be twice the sum. Use the actual linked call observations."}:{})};
    }
  }
  for(const name of ["clamp","affine"]){
    const folder="followup-objectives/"+name+"/";
    const spec=JSON.parse(await readFile(new URL(folder+"cases.json",sourceDir),"utf8"));
    const affine=name==="affine";
    for(const repair of [false,true]){
      const key=repair?name+"-repair":name;
      const files=await Promise.all((repair?spec.repairFiles:spec.files).map(async f=>({name:f.path,source:await readFile(new URL(folder+f.sourceFile,sourceDir),"utf8")})));
      lesson.projectDrafts[key]={entry:spec.entry,files,boundaries:[name],results:spec.results,entryRegisters:spec.inputs,returnRegisters:["a0"],checkSaved:true,
        ...(affine?{unsignedResults:["s1"],hexResults:["s1"],unsignedBoundaryRegisters:["a0","a1"],hexReturnRegisters:["a0"]}:{})};
      lesson.chapterDrafts[key]={starter:files.find(f=>f.name===spec.entry).source,projectSecondary:true,
        title:(repair?"Repair · ":"")+(affine?"Unsigned affine wrap":"Signed clamp"),
        task:spec.copy+" "+(repair?spec.repairTask:spec.task)+" "+spec.contract,
        cases:spec.cases,caseColumns:[...spec.inputs,...spec.results],
        caseInstructions:"Edit the visible input lines in start.s. Run to result, compare the actual s1 reading, and inspect the actual linked C function and call entry/return. "+(affine?"Read the unsigned decimal and hexadecimal returned bits.":"Inspect the compiler's signed comparison and selection; its instruction choice may vary."),
        hint:spec.repairTask};
    }
  }
  }else{
    const project=lesson.projects.a,aggregate=projectReviewId==="aggregate-layout-abi";
    lesson.chapterExploreLabel=aggregate?"Aggregate layout and ABI":"Your independent stats implementation";
    const boundaries=aggregate?["record_score","record_layout","pair_shift","memset"]:["stats"];
    const config={
      boundaries,results:aggregate?["s1","s2","s3","s4"]:["s2","s3","s4","s1"],
      returnRegisters:["a0"],
      ...(aggregate?{returnRegistersByFunction:{pair_shift:["a0","a1"]},entryRegistersByFunction:{record_score:["a0"],record_layout:[],pair_shift:["a0","a1"]}}:{}),
      entryRegisters:aggregate?["a0","a1","a2"]:["a0","a1","a2"],checkSaved:true,
      dataLabels:aggregate?["record"]:["array","out1","out2","guard_left","guard_right"],
    };
    const addDraft=async(key,replacements,desc)=>{
      const files=await Promise.all(project.files.map(async name=>({name,source:await readFile(new URL(project.folder+"/"+(replacements?.[name]??name),sourceDir),"utf8")})));
      lesson.projectDrafts[key]={entry:project.entry,files,...config};
      const starter=files.find(f=>f.name===project.entry).source;
      if(key==="explore"){lesson.starter=starter;return;}
      lesson.chapterDrafts[key]={starter,...desc};
    };
    await addDraft("explore",null);
    const memoryCopy=aggregate?"Open Actual build commands, objects and linked instructions, then Objects and symbols. In Tools → Debugger, select Program memory base. Byte offset = linked record label address minus Program memory base + field offset. Watch tag at offset 0 (1 byte), reading at offset 4 (4 bytes), total at offset 8 (8 bytes); inspect padding at offsets 1–3 separately.":"Open Actual build commands, objects and linked instructions, then Objects and symbols. In Tools → Debugger, select Program memory base. Byte offset = linked label address minus Program memory base + field offset. Watch three eight-byte cells at offsets 0, 8, 16 in each named output and one eight-byte cell at offset 0 in each guard. Compare actual observations.";
    if(aggregate){
      await addDraft("repair-a",project.exerciseReplacements,{title:"Repair the aggregate project",task:lesson.experiment.task+" "+memoryCopy,
        cases:lesson.projectCases.rows,caseColumns:lesson.projectCases.columns,caseInstructions:"Edit the five specified input declarations in start.s, then repair record.c. Run to result and compare actual s1–s4. "+memoryCopy,hint:lesson.experiment.hint});
      for(const name of ["weighted","narrow"]){
        const folder="followup-objectives/"+name+"/";
        const spec=JSON.parse(await readFile(new URL(folder+"cases.json",sourceDir),"utf8"));
        for(const repair of [false,true]){
          const key=repair?name+"-repair":name;
          const files=await Promise.all((repair?spec.repairFiles:spec.files).map(async f=>({name:f.path,source:await readFile(new URL(folder+f.sourceFile,sourceDir),"utf8")})));
          const labels=name==="weighted"?["values"]:[];
          lesson.projectDrafts[key]={entry:spec.entry,files,boundaries:[name],results:spec.results,unsignedResults:spec.results,
            entryRegisters:["a0"],returnRegisters:["a0"],unsignedBoundaryRegisters:["a0"],checkSaved:true,dataLabels:labels};
          lesson.chapterDrafts[key]={starter:files.find(f=>f.name===spec.entry).source,
            title:(repair?"Repair · ":"")+(name==="weighted"?"Weighted unsigned array":"Narrowing to an unsigned byte"),
            task:spec.copy+" "+(repair?spec.repairTask:spec.task)+" "+spec.contract,
            cases:spec.cases,caseColumns:[...spec.inputs,...spec.results],
            caseInstructions:"Edit the explicitly named inputs in stand-alone start.s, Run to result, compare actual unsigned s1, then use the existing linked instruction and actual call readings. "+(name==="weighted"?"Use linked values label and Program memory base for three eight-byte watches within the declared array.":""),
            hint:spec.repairTask};
        }
      }
    }else{
      lesson.projectAttemptGatedReference="reference";
      await addDraft("reference",project.referenceReplacements,{title:"Separate reference after your attempt",buttonLabel:"Open separate reference draft",
        task:"Review this complete implementation after your own actual attempt. It is a separate draft. "+lesson.experiment.task+" "+memoryCopy,
        cases:lesson.projectCases.rows,caseColumns:lesson.projectCases.columns,caseInstructions:"Edit only the visible allocated array and in-range counts, Run to result and compare the actual output cells and guards. "+memoryCopy,hint:lesson.experiment.hint});
      lesson.workedCases=undefined;
    }
    lesson.firstRun+=" "+memoryCopy;
  }
  chapterFive.push(lesson);
  await mkdir(projectReviewDir,{recursive:true});await rm(projectReviewMarker,{force:true});
}
}
// Chapter VI uses the independently approved common artifact reference.
// All eight units activate together in the integrated chapter candidate.
const chapterSix=[];
const viIds=["directives-sections-symbols","object-unresolved-symbols","pc-relative-relocations","linker-relaxation","elf-headers-segments","linker-scripts-placement","mixed-project-repair","rebuild-exported-source"];
const viCue={
 "directives-sections-symbols":"Assemble objects only. Find double_value in start.o (undefined) and double.o (defined). Then link and inspect the executable.",
 "object-unresolved-symbols":"Assemble objects only. Find double_value in start.o (undefined) and double.o (defined). Then link. Change the call to double_missing; assemble again, then link. Assembly succeeds; linking fails.",
 "pc-relative-relocations":"Assemble objects only; find the PC-relative high and low relocations. Link, compare actual anchor and item addresses, then debug and Step the two instructions.",
 "linker-relaxation":"In the browser, assemble once, then link. Compare the actual call span. Change only Linker relaxation and link the captured objects again; compare the actual return and result.",
 "elf-headers-segments":"Link and inspect the ELF entry, sections and load segments. Debug before the store; observe scratch bytes, then Step and compare.",
 "linker-scripts-placement":"Link using the visible layout.ld. Inspect actual value and buffer addresses. Debug before the store, observe the buffer, then Step.",
 "mixed-project-repair":"Assemble the three visible source files, then link. Run to result and debug the actual calls. Open the separate repair and C-loop/policy activities below.",
 "rebuild-exported-source":"Assemble and link the complete project. Inspect actual artifacts, download the source/options and ELF, then reimport and Run to result."
};
for(const id of viIds){
  const sources=new URL("../content/chapter-6/",import.meta.url);
  const lesson=JSON.parse(await readFile(new URL(id+".json",sources),"utf8"));
  const script=await readFile(new URL("course/user.ld",root),"utf8");
  lesson.projectReference=true;lesson.foldSource=false;lesson.chapterResultLabel="inspect_result";
  if(id==="rebuild-exported-source"){
    const pins=JSON.parse(await readFile(new URL("../asset-manifest.json",import.meta.url),"utf8"));
    lesson.toolchainPins=Object.fromEntries([["GNU as","site/vendor/binutils/as-new.wasm","GNU Binutils "+pins.binutils.version],["GNU ld","site/vendor/binutils/ld-new.wasm","GNU Binutils "+pins.binutils.version],["GNU objdump","site/vendor/binutils/objdump.wasm","GNU Binutils "+pins.binutils.version],["TinyCC","site/vendor/compiler/tcc.wasm","Pinned TinyCC source "+pins.compiler.commit]].map(([name,path,identity])=>[name,{sha256:pins.sha256[path],identity}]));
    lesson.explanation.push("After Link, open Details — ELF hash and all records and download build evidence ZIP. It contains the exact current source/options, actual linked objects and ELF, loaded tool hashes and invocations. Use the source-only project ZIP to reimport. In a compatible GNU RISC-V toolchain, inspect the exported ELF with readelf -h -S -l and the exported objects with readelf -r; rebuild from the explicit files and linker script using the recorded options and compatible compiler. Compare actual sections/symbols and program behavior, not assumed binary identity across tool versions.");
  }
  lesson.explanation=[...lesson.before,lesson.firstRun,...lesson.explanation];
  lesson.before=[];lesson.firstRun=viCue[id];
  lesson.projectDrafts={};lesson.chapterDrafts={};
  for(const [projectId,spec] of Object.entries(lesson.projects)){
    for(const [draftKey,replacements] of [["explore",{}],...Object.entries(spec.drafts)]){
      const key=projectId==="a"?draftKey:projectId+(draftKey==="explore"?"":"-"+draftKey);
      const files=await Promise.all(spec.files.map(async name=>({name,source:await readFile(new URL(spec.folder+"/"+(replacements[name]??name),sources),"utf8")})));
      const linkerScript=files.find(f=>f.name.endsWith(".ld"))?.name??"user.ld";
      if(!files.some(f=>f.name.endsWith(".ld")))files.push({name:linkerScript,source:script});
      const {march,mabi,assemblerRelax,linkerRelax}=spec.options;
      const buildOptions={march,mabi,assemblerRelax,linkerRelax,linkerScript};
      let boundaries=[],dataLabels=[],results=["s1"],debugLabels=[],stepRegisters=[],artifactFocus;
      if(["directives-sections-symbols","object-unresolved-symbols","elf-headers-segments"].includes(id)){boundaries=[projectId==="triple"?"triple_value":"double_value"];dataLabels=["input","scratch"];}
      if(id==="pc-relative-relocations"){dataLabels=["item"];debugLabels=["anchor"];stepRegisters=["t0","s1"];artifactFocus="pcrel";}
      if(id==="linker-relaxation"){boundaries=["increment"];debugLabels=["call_site"];stepRegisters=["a0","ra"];artifactFocus="relax";}
      if(id==="elf-headers-segments"){debugLabels=["_start"];stepRegisters=["t0","t1","s1"];artifactFocus="elf";}
      if(id==="linker-scripts-placement"){dataLabels=["value","buffer"];debugLabels=["before_store"];stepRegisters=["t0","t1","s1"];artifactFocus="placement";}
      if(id==="mixed-project-repair"||id==="rebuild-exported-source"){boundaries=projectId==="countedLoop"?["counted_total"]:projectId==="saturationPolicy"?["sat_add","sat_inc"]:["calculate","add_pair"];artifactFocus=id==="rebuild-exported-source"?"rebuild":undefined;}
      if(projectId==="saturationPolicy")results=["s1","s4"];
      lesson.projectDrafts[key]={entry:spec.entry,files,buildOptions,boundaries,dataLabels,results,
        ...(debugLabels.length?{debugLabels}:{}),...(stepRegisters.length?{stepRegisters}:{}),...(artifactFocus?{artifactFocus}:{}),
        ...(projectId==="saturationPolicy"?{unsignedResults:results,unsignedBoundaryRegisters:["a0","a1"],checkSaved:true}:{}),
        ...(["mixed-project-repair","rebuild-exported-source"].includes(id)?{checkSaved:true}:{})};
      const starter=files.find(f=>f.name===spec.entry).source;
      if(key==="explore"){lesson.starter=starter;continue;}
      const secondary=projectId==="countedLoop"?lesson.countedLoopActivity??lesson.secondaryActivity??lesson.followupActivity:projectId==="saturationPolicy"?lesson.secondaryActivities?.saturationPolicy:null;
      const counted=projectId==="countedLoop",saturation=projectId==="saturationPolicy";
      const title=counted?(draftKey==="explore"?"Follow a compiled C loop":draftKey==="reference"?"Inclusive-sum reference":"Repair the counted C loop"):saturation?(draftKey==="explore"?"Choose an unsigned saturation policy":"Repair the saturation policy"):{exercise:"Repair or extend the specified source",missing:"Missing symbol",local:"Local definition",triple:"Triple value",sourceNoRelax:"Source disables relaxation",linkError:"Repair the external name",wrongResult:"Repair the arithmetic"}[key]??key;
      const guidance=lesson.activityGuidance?.[key];
      const cases=guidance?.cases??(saturation?(draftKey==="exercise"?secondary?.exerciseCases:secondary?.workedCases):counted?(draftKey==="explore"?secondary?.workedCases:secondary?.exerciseCases):lesson.projectCases);
      const task=saturation?(draftKey==="exercise"?secondary?.exercise:secondary?.before):counted?(draftKey==="explore"?secondary?.before+" "+secondary?.firstObservation:draftKey==="reference"?"Compare the separate inclusive-sum reference with the actual linked path.":secondary?.exercise):lesson.experiment.task;
      lesson.chapterDrafts[key]={title,starter,task:guidance?.task??task??lesson.experiment.task,hint:guidance?.hint??secondary?.hint??lesson.experiment.hint,
        ...(counted||saturation?{projectSecondary:true}:{}),
        ...(cases?.rows?{cases:cases.rows,caseColumns:cases.columns,caseInstructions:"Edit the visible project inputs, build and run to result. Compare the actual current readings."}:{})};
    }
  }
  chapterSix.push(lesson);
}
// VII uses the independently approved pipeline/cache references. The actual
// executable activities share the existing complete-source workbench.
const comparisonDir=new URL("../content/pico2/comparisons/",import.meta.url);
const comparisonManifest=JSON.parse(await readFile(new URL("manifest.json",comparisonDir),"utf8"));
const comparisonSource=id=>readFile(new URL(id+".s",comparisonDir),"utf8");
const chapterSeven=[];
const performanceSource=new URL("../content/chapter-7/",import.meta.url);
for(const [id,start] of [
 ["clock-latency-throughput","_start"],["five-stage-pipeline","_start"],
 ["data-hazards-forwarding","load_begin"],["control-hazards-flush","loop"],
 ["branch-prediction-model",null],["memory-hierarchy-locality",null],["cache-mapping-lru",null],
 ["cache-write-policies",null],["sequential-strided-arrays","loop"],
 ["superscalar-renaming-ooo","begin"],["integrated-performance-comparison","loop"]
]){
 const lesson=JSON.parse(await readFile(new URL(id+".json",performanceSource),"utf8"));
 if(start){
  lesson.starter=await readFile(new URL(id+".s",performanceSource),"utf8");
  lesson.chapterDrafts??={};
  if(id==="integrated-performance-comparison"){lesson.projectAttemptGatedReference="reference";lesson.chapterReturnLabel="Return to my attempt";lesson.chapterDrafts.reference.startAtBranch=true;}
  for(const draft of Object.values(lesson.chapterDrafts))draft.starter=await readFile(new URL(draft.sourceFile,performanceSource),"utf8");
  lesson.performanceTrace={start,...(id==="data-hazards-forwarding"?{dataSymbol:"value"}:["sequential-strided-arrays","integrated-performance-comparison"].includes(id)?{dataSymbol:"array"}:{})};
  lesson.referenceShell=id==="five-stage-pipeline"?"result":"step";
  lesson.referenceComposition=true;lesson.foldSource=false;
  lesson.numberReadings="unsigned";delete lesson.arithmeticMode;
  lesson.chapterResultLabel="inspect_result";
  if(id!=="five-stage-pipeline")lesson.chapterStartBreakpoint={symbol:start,label:start==="loop"?"At the first loop instruction":start==="load_begin"?"Before the linked load":start==="begin"?"At begin":"At entry"};
  lesson.ui={stack:false,signed:true,hex:true};
  lesson.explanation=[lesson.firstObservation];
 }
 chapterSeven.push(lesson);
}
function objectiveOverview(lesson, markup) {
  if(!Object.values(lesson.chapterDrafts??{}).some(d=>d.objectiveFollowup))return markup;
  const extra='<section id="objective-followup-readings" hidden aria-labelledby="objective-followup-heading"><h2 id="objective-followup-heading">Actual RV64 register readings</h2><p id="objective-followup-status" role="status">Choose Run to result to observe the current program.</p><table class="arith-register-table"><thead><tr><th scope="col">Register</th><th scope="col">Full 64-bit pattern and readings</th></tr></thead><tbody id="objective-followup-rows"></tbody></table><p id="objective-branch-trace" hidden></p></section>';
  return markup.replace(/(<section id="number-observation"[^>]*>)/,'$1'+extra);
}
// Canonical Chapter X, integrated approved positive two-hart references.
const localChapterTen=[];
for(const [id,unit] of [["two-harts-shared-word","10.1"],["reservation-retry","10.2"],["atomic-add","10.3"],["lock-acquire-release","10.4"],["shared-counter-repair","10.8"]]){
 const dir=new URL("lessons/"+id+"/",root),marker=new URL(".local-hartpair-review",dir);
 {
  const src=new URL("../content/chapter-10/",import.meta.url),lesson=JSON.parse(await readFile(new URL(id+".json",src),"utf8"));
  const spec=lesson.projects.a,files=await Promise.all(spec.files.map(async name=>({name,source:await readFile(new URL(spec.folder+"/"+name,src),"utf8")})));
  lesson.starter=files.find(f=>f.name===spec.entry).source;
  lesson.unit=unit;lesson.title=unit+" — "+lesson.title;lesson.target="bare-metal";lesson.memory="data";lesson.foldSource=false;lesson.referenceShell="result";
  lesson.projectReference=true;lesson.hartPairReference=true;lesson.numberReadings="arithmetic";lesson.chapterResultLabel="inspect_result";
  lesson.projectDrafts={explore:{entry:spec.entry,files,boundaries:[],debugLabels:["_start"],results:["t2"],dataLabels:["counter","done"],artifactFocus:"elf",buildOptions:{target:"bare-metal",hartCount:2,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}}};
  lesson.chapterDrafts={};lesson.references=["rv64","qemu-virt"];
  lesson.explanation=[...lesson.before,lesson.firstObservation,"The selected browser engine executes one real hart instruction at a time. Both stop at each pause; Step advances the selected hart and holds the other hart paused. The shared counter is observed from actual linked memory. This is not physical concurrent timing."];
  if(lesson.model)lesson.explanation.push(lesson.model.title+": "+lesson.model.orders.map((o,i)=>o+" → "+lesson.model.results[i]).join("; ")+". The conceptual initial counter is zero.");
  lesson.before=[];
  lesson.firstRun=id==="two-harts-shared-word"
    ?"Each hart has its own registers and PC. Both read shared 0 before writing. Each adds 1: how many survive?"
    :id==="reservation-retry"
      ?"LR reads and reserves the word. SC status 0 writes; nonzero means retry. In the two-hart browser example, each adds 1 to shared 0: predict RAM. The separate one-hart draft also builds for Pico 2."
      :id==="lock-acquire-release"
        ?"AMOSWAP returns the old lock. Only 0 admits a hart; release writes 0. Each hart adds 1 to shared 0: predict counter and lock."
        :id==="shared-counter-repair"
          ?"Both harts read shared 0 before writing. Each adds 1: predict the wrong result, then repair in a separate complete draft."
          :"AMOADD adds atomically, returning the old value, not the sum. Each hart adds 1 to shared 0: predict last old value and final RAM.";
  if(id==="lock-acquire-release"){
   lesson.projectDrafts.explore.dataLabels.push("lock");
   lesson.explanation.push("Lock 0 means free, 1 means held. The lock word does not encode the owner; inspect actual per-hart acquisition, critical read/store and release events. No fairness or timing claim.");
   lesson.experiment={task:"Run and compare actual lock and counter. Edit COUNT to 5 and the critical section addi t2,t2,1 to addi t2,t2,3; compare the actual counter 30 and released lock 0. Keep acquire, release and done synchronization.",hint:"Only an actual AMOSWAP old value 0 enters; observe critical-section events and the release. Missing release cannot establish a result. The existing bounded step/time budgets or Stop end the attempt; start a fresh normal run to observe the released lock."};
  }
  if(id==="shared-counter-repair"){
   lesson.chapterExploreLabel="Deliberate lost-update example";
   lesson.chapterReturnLabel="Return to lost-update example";
   lesson.projectAttemptGatedReference=["atomic-reference","lr-reference"];
   lesson.projectAttemptActivity="repair";
   const makeDraft=async(key,project,title,task,hint,cases)=>{
    const draftFiles=await Promise.all(project.files.map(async name=>({name,source:await readFile(new URL(project.folder+"/"+name,src),"utf8")})));
    lesson.projectDrafts[key]={...lesson.projectDrafts.explore,entry:project.entry,files:draftFiles};
    lesson.chapterDrafts[key]={title,starter:draftFiles.find(f=>f.name===project.entry).source,task,hint,...(cases?{caseColumns:lesson.caseColumns,cases:lesson.cases,caseInstructions:"Edit COUNT and the starting counter in your complete draft; compare the actual shared bytes and atomic or LR/SC events. For increment 3, COUNT 5 and initial 0, expect 30."}:{})};
   };
   await makeDraft("repair",lesson.projects.scaffold,"Your independent repair","Complete the visible TODO in the separate full scaffold using AMOADD or LR/SC. Preserve initialization, loop, waits and inspect_result. Explain why ordering alone is not indivisibility.","Compare actual operations and result; no source-pattern grading.",true);
   await makeDraft("atomic-reference",lesson.projects.atomicReference,"Separate AMOADD reference","After your own completed repair attempt, compare the complete separate AMOADD program and actual returned old values and shared RAM.","The destination is the old value.",true);
   await makeDraft("lr-reference",lesson.projects.lrReference,"Separate LR/SC reference","After your own completed repair attempt, compare this complete LR/SC program, actual SC status, retry and shared RAM.","Nonzero SC status means retry with a fresh LR.",true);
   lesson.experiment={task:"Run this complete deliberate lost-update example. Then open the separate independent repair draft below. Compare actual result and atomic or LR/SC evidence, not source spelling; use the fresh inputs and export complete current source and linker.",hint:"Ordering does not make load/add/store one operation."};
  }
  if(id==="reservation-retry"){
   const diagnostic=true;
   lesson.experiment={task:"Edit COUNT and the starting counter. Compare actual LR reads, SC status and RAM before/after; Step the selected hart or Run to result. A nonzero SC status means retry with a fresh LR.",hint:diagnostic?"Do not infer a retry count from final RAM. The separate one-attempt diagnostic below observes a peer write between LR and SC.":"Do not infer a retry count from final RAM. The separate diagnostic and additional target scope are not part of this bounded reference."};
   if(diagnostic){
    const single=lesson.projects.single,singleFiles=await Promise.all(single.files.map(async name=>({name,source:await readFile(new URL(single.folder+"/"+name,src),"utf8")})));
    lesson.singleReservationReference=true;
    lesson.projectDrafts.single={...lesson.projectDrafts.explore,entry:single.entry,files:singleFiles,results:["t4","t5"],dataLabels:["counter"],buildOptions:{...lesson.projectDrafts.explore.buildOptions,hartCount:1}};
    lesson.chapterDrafts.single={title:"Separate one-hart normal success",starter:singleFiles.find(f=>f.name===single.entry).source,cue:"One hart reserves the counter address in the starter. Predict t4 and RAM after adding 1.",task:"Run the one-hart project in the browser. Compare t4 and t5 with the linked counter. Edit the initial counter to 7 in the RV64 or RV32 declaration for your chosen target; predict 8. Pico reports t2–t5 and four counter bytes, not a two-hart trace.",hint:"This activity actually selects one hart, not a two-hart wrapper. In the starter, a zero SC status denotes success."};
    const spec=lesson.projects.failure,draftFiles=await Promise.all(spec.files.map(async name=>({name,source:await readFile(new URL(spec.folder+"/"+name,src),"utf8")})));
    lesson.chapterExploreLabel="Normal reservation/retry";
    lesson.chapterReturnLabel="Return to retry loop";
    lesson.projectDrafts.diagnostic={...lesson.projectDrafts.explore,entry:spec.entry,files:draftFiles,results:["t4","t5"],dataLabels:["counter","ready","done"]};
    lesson.chapterDrafts.diagnostic={title:"Separate one-attempt diagnostic",starter:draftFiles.find(f=>f.name===spec.entry).source,
      cue:"H0 reserves the shared word. H1 writes 42. Predict H0 SC status and the preserved RAM.",
      task:"Open the complete separate diagnostic. Compare actual H0 LR, H1 write of a distinct value, H0 SC status and the preserved word. Edit the starting counter and H1's value, keeping them distinct.",
      hint:"This deliberately long one-attempt sequence is not the constrained retry loop; a nonzero SC status means no store. Do not promise a specific nonzero code or eventual success."};
   }
  }
  if(id!=="shared-counter-repair")lesson.workedCases={columns:lesson.caseColumns,rows:lesson.cases};
  localChapterTen.push(lesson);await mkdir(dir,{recursive:true});await rm(marker,{force:true});
 }
}
// Canonical 10.5/10.6 conceptual models, explicitly not CPU runs.
const localOrdering=[];
for(const [id,unit] of [["rvwmo-message-passing","10.5"],["coherence-consistency","10.6"]]){
 const dir=new URL("lessons/"+id+"/",root),marker=new URL(".local-ordering-review",dir);
 {
  const src=new URL("../content/chapter-10/",import.meta.url),lesson=JSON.parse(await readFile(new URL(id+".json",src),"utf8"));
  lesson.unit=unit;lesson.title=unit+" — "+lesson.title;
  localOrdering.push(lesson);await mkdir(dir,{recursive:true});await rm(marker,{force:true});
 }
}
// 10.7 architect-approved static one-hart replacement; no code-memory modification.
{
 const id="fence-i-local",src=new URL("../content/chapter-10/",import.meta.url);
 const lesson=JSON.parse(await readFile(new URL(id+".json",src),"utf8")),spec=lesson.projects.a;
 const files=await Promise.all(spec.files.map(async name=>({name,source:await readFile(new URL(spec.folder+"/"+name,src),"utf8")})));
 lesson.starter=files.find(f=>f.name===spec.entry).source;
 lesson.unit="10.7";lesson.title="10.7 — "+lesson.title;lesson.target="bare-metal";lesson.memory="data";lesson.foldSource=false;lesson.referenceShell="result";
 lesson.projectReference=true;lesson.staticFenceReference=true;lesson.numberReadings="arithmetic";lesson.chapterResultLabel="inspect_result";
 lesson.projectDrafts={explore:{entry:spec.entry,files,boundaries:[],debugLabels:["_start"],results:["s0","s1"],dataLabels:[],artifactFocus:"elf",buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}}};
 lesson.chapterDrafts={};lesson.references=["rv64","qemu-virt"];lesson.explanation=[...lesson.before,lesson.firstObservation,"This static fixture holds at its named result; Stop ends the run without executing the self-loop. Other source edits are assemble/link only for the browser."];
 lesson.before=[];lesson.workedCases={columns:lesson.caseColumns,rows:lesson.cases};
 localChapterTen.push(lesson);await mkdir(new URL("lessons/"+id+"/",root),{recursive:true});
}
// Canonical Chapter XII. The one-hart typed sources and renderer reuse the
// independently approved scoped shell. Candidate routes become public only
// after exact integrated independent review and guarded merge/deploy.
const chapterTwelve=[];
const xiiSource=new URL("../content/chapter-12/",import.meta.url);
const xiiIds=["boot-print","startup-storage","linker-placement","mmio-poll","timer-compare","trap-save-restore","uart-timer-counter"];
for(const [index,id] of xiiIds.entries()){
 const dir=new URL("lessons/"+id+"/",root);
 const lesson=JSON.parse(await readFile(new URL(id+".json",xiiSource),"utf8")),project=lesson.projects.starter;
 const files=await Promise.all(project.files.map(async name=>({name,source:await readFile(new URL(id+"/"+name,xiiSource),"utf8")})));
 if(lesson.foldSource!==false||lesson.unit!=="12."+(index+1)||Object.keys(lesson.projects).join(",")!=="starter")throw new Error("Canonical XII must declare expanded ordinary source and ordered unit: "+id);
 lesson.starter=files.find(f=>f.name===project.entry).source;
 lesson.target="bare-metal";lesson.memory="stack";lesson.referenceShell="result";lesson.title=lesson.unit+" — "+lesson.title;
 lesson.projectReference=true;lesson.baremetalReference=true;lesson.chapterResultLabel="inspect_result";
 if(id==="boot-print")lesson.typedBootReference=true;
 else if(id==="timer-compare")lesson.typedTimerReference=true;
 else if(["trap-save-restore","uart-timer-counter"].includes(id))lesson.typedTimerInterruptReference=true;
 else lesson.typedStorageReference=true;
 lesson.numberReadings="arithmetic";lesson.chapterDrafts={};
 lesson.projectDrafts={explore:{entry:project.entry,files,boundaries:[],debugLabels:["_start"],results:id==="boot-print"?["s0","s1","sp"]:lesson.observe,dataLabels:[],artifactFocus:"elf",buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}}};
 lesson.references=["rv64","qemu-virt"];
 lesson.explanation=id==="boot-print"?[...lesson.before,lesson.firstObservation,"The browser begins directly at its actual ELF entry. External QEMU boot ROM evidence is separate. Only the supported message edits are qualified to Run; other source or linker edits are build-only."]:[...lesson.before,lesson.experiment.hint,"Historical external QEMU evidence is a separate target; this browser begins directly at actual ELF entry."];
 lesson.before=[];lesson.independentTask=[lesson.experiment.task];lesson.workedCases={columns:lesson.caseColumns,rows:lesson.cases};
 chapterTwelve.push(lesson);await mkdir(dir,{recursive:true});
 for(const marker of [".local-baremetal-review",".local-trap-review",".local-typed-xii-review"])await rm(new URL(marker,dir),{force:true});
}
// Chapter VIII: exact complete conceptual, scalar, ABI and real process context activities.
const chapterEight=[];
const fpSources=new URL("../content/chapter-8/",import.meta.url);
const fpModes=[["read-binary32",null],["precision-binary64-rounding",null],["fp-load-store","transfer"],["fp-arithmetic-rounding","rounding"],["hard-float-call","abi"],["numerical-calibration","calibration"]];
const fpBreak=(instruction,label)=>({instruction,label,includeResult:true,startInExample:false});
const fpRead=name=>readFile(new URL(name,fpSources),"utf8");
for(const [index,[id,mode]] of fpModes.entries()){
 const dir=new URL("lessons/"+id+"/",root);
  const lesson=JSON.parse(await fpRead(id+".json"));
  lesson.unit="8."+(index+1);
  if(mode){
   lesson.starter=await fpRead(id+".s");
   lesson.fpReference=mode;lesson.numberReadings="raw-floating-point";lesson.referenceShell="result";
   lesson.foldSource=false;lesson.chapterResultLabel="inspect_result";
   for(const draft of Object.values(lesson.chapterDrafts??{}))draft.starter=await fpRead(draft.sourceFile);
   if(mode==="transfer"){
    lesson.summary="FLW/FLD load bits; FSW/FSD store them.";
    lesson.firstRun="Run to result. Inspect actual FPRs and bytes.";
    lesson.chapterStartBreakpoint=fpBreak("flw ft0,0(t0)","Before FLW");
    lesson.chapterDrafts.exercise.startBreakpoint=lesson.chapterStartBreakpoint;
    lesson.chapterDrafts.exercise.caseInstructions="Repair the visible offset to 16 before running. For each row edit the raw S and D declarations, then Run to result and compare actual bytes and registers.";
    lesson.chapterDrafts.exercise.hint="FLW and FSW transfer 4 bytes; FLD and FSD transfer 8 bytes.";
   } else if(mode==="rounding"){
    lesson.summary="Compare real FP results and flags.";
    lesson.firstRun="Run to result. Read the active results.";
    lesson.chapterStartBreakpoint=fpBreak("fadd.s ft2,ft0,ft1,rne","Before FADD.S");
    const starts={double:["fadd.d ft2,ft0,ft1,rne","Before FADD.D"],negative:["fadd.s ft2,ft0,ft1,rdn","Before FADD.S"],divisionS:["fdiv.s ft2,ft0,ft1,rne","Before FDIV.S"],divisionD:["fdiv.d ft2,ft0,ft1,rne","Before FDIV.D"],fused:["fmul.s ft3,ft0,ft1,rne","Before FMUL.S"],conversion:["fcvt.w.d s1,ft0,rne","Before FCVT.W.D"],compare:["feq.d s0,ft0,ft1","Before FEQ.D"],sticky:["fdiv.d ft3,ft0,ft1,rne","Before FDIV.D"]};
    for(const [key,values] of Object.entries(starts))lesson.chapterDrafts[key].startBreakpoint=fpBreak(...values);
    lesson.observe=[...lesson.observe,"s7","s8"];
    lesson.fpConceptual=floatingReferenceMarkup(JSON.parse(await fpRead("precision-binary64-rounding.json")));
   } else {
    // The already accepted common project editor/build/archive contract.
    // Each activity is a complete project, using no hidden source wrapper.
    lesson.projectReference=true;lesson.projectDrafts={};
    const script=await readFile(new URL("course/user.ld",root),"utf8");
    for(const [key,starter] of [["explore",lesson.starter],...Object.entries(lesson.chapterDrafts).map(([key,d])=>[key,d.starter])]){
      const files=[{name:"lesson.s",source:starter}];
      files.push({name:"user.ld",source:script});
      lesson.projectDrafts[key]={entry:"lesson.s",files,boundaries:mode==="abi"?["mul_add"]:[],results:mode==="abi"?["t1","t2"]:["t1","t2"],
       buildOptions:{march:"rv64gc",mabi:"lp64d",assemblerRelax:false,linkerRelax:false,linkerScript:"user.ld"},
       ...(mode==="abi"?{checkSaved:true,debugLabels:["after_call"]}:{dataLabels:["params"]})};
    }
    if(mode==="abi"){
      lesson.summary="Observe fa0 return and fs0 preservation.";
      lesson.firstRun="Run the selected call or process activity.";
      lesson.chapterDrafts.exercise.caseInstructions="Restore the missing FLD before running. Edit the two explicit raw arguments and Run to result; check fa0, fs0 and the stack.";
      lesson.projectDrafts.bridge={entry:"caller.s",files:[{name:"caller.s",source:await fpRead("hard-float-bridge-caller.s")},{name:"bridge.c",source:await fpRead("hard-float-bridge.c")},{name:"user.ld",source:script}],buildOptions:{march:"rv64gc",mabi:"lp64d",assemblerRelax:false,linkerRelax:false,linkerScript:"user.ld"},boundaries:["c_bridge","asm_mul_add"],debugLabels:["asm_saved","asm_return","after_c"],checkSaved:true,results:["t1","t2"]};
      lesson.chapterDrafts.bridge={title:"Separate C and assembly — LP64D",starter:lesson.projectDrafts.bridge.files[0].source,task:"Open both complete sources; assemble and link, inspect actual object and ELF flags and linked calls. Run to result. The C bridge returns (a×b+b)+b; compare actual fa0 and unchanged fs0."};
      const context=lesson.contextActivity,contextSource=await fpRead(context.sourceFile);
      lesson.projectDrafts.context={entry:"context.s",files:[{name:"context.s",source:contextSource},{name:"user.ld",source:script}],buildOptions:{march:"rv64gc",mabi:"lp64d",assemblerRelax:false,linkerRelax:false,linkerScript:"user.ld"},boundaries:[],contextCheckpoints:context.checkpoints,debugLabels:context.checkpoints,dataLabels:["child_status"],results:["s0","s1"]};
      lesson.chapterDrafts.context={title:context.title,starter:contextSource,task:context.task,caseColumns:context.caseColumns,cases:context.cases,caseInstructions:context.caseInstructions,hint:"Compare distinct actual address spaces and current raw bits, not wall-clock timing."};
      lesson.before.push("The call lab is not a process-switch experiment. The two-role context activity is a separate complete visible program below.",...context.explanation);
    } else {
      lesson.summary="Compute y=m×x+b and compare raw results.";
      lesson.firstRun="Attempt first; compare actual ft3 and flags.";
      lesson.projectAttemptGatedReference="reference";lesson.chapterReturnLabel="Return to my attempt";
      lesson.chapterDrafts.reference.caseColumns=lesson.caseColumns;
      lesson.chapterDrafts.reference.cases=lesson.cases;
      lesson.chapterDrafts.reference.caseInstructions="After your own attempt, edit the three explicit .dword values in the complete source and compare the actual ft3, flags and observed parameter bytes.";
      lesson.chapterDrafts.reference.hint="FMADD.D rounds once.";
    }
    // Explicit project composition omits the compact before-copy and uses
    // the existing explanation section; retain every approved paragraph there.
    lesson.explanation=[...lesson.before,...(lesson.explanation??[])];
   }
  }
  if(comparisonManifest[id]&&mode){
   const starter=await comparisonSource(id),info=comparisonManifest[id];
   lesson.chapterDrafts.integer={title:"Optional integer comparison (Pico 2)",starter,task:info.scope,startAtBranch:false};
   lesson.integerComparisonRegisters=info.outputs.map(o=>o.register);
   lesson.integerComparisonReadings=info.outputs;
   if(lesson.projectReference){
    const original=lesson.projectDrafts.explore;
    lesson.projectDrafts.integer={...original,entry:"lesson.s",files:[{name:"lesson.s",source:starter},original.files.find(f=>f.name.endsWith(".ld"))],boundaries:[],debugLabels:[],results:lesson.integerComparisonRegisters};
   }
  }
  chapterEight.push(lesson);
  await mkdir(dir,{recursive:true});
}
const chapterNine=[];
const mixedDir=new URL("lessons/compressed-mixed-width/",root);
{
 const directory=new URL("../content/chapter-9/",import.meta.url);
 const lesson=JSON.parse(await readFile(new URL("compressed-mixed-width.json",directory),"utf8"));
 lesson.starter=await readFile(new URL("compressed-mixed-width.s",directory),"utf8");
 for(const draft of Object.values(lesson.chapterDrafts)){
  draft.starter=await readFile(new URL(draft.sourceFile,directory),"utf8");
  draft.startAtBranch=true;
 }
 lesson.referenceShell="step";lesson.referenceStart="debug";lesson.referenceComposition=true;
 lesson.foldSource=false;lesson.numberReadings="unsigned";lesson.mixedWidthReference=true;
 lesson.chapterResultLabel="inspect_result";
 lesson.chapterStartBreakpoint={symbol:"_start",label:"At entry"};
 lesson.ui={stack:false,signed:true,hex:true};
 chapterNine.push(lesson);
 await mkdir(mixedDir,{recursive:true});
}
const externalIXIds=["zbb-bit-operations","vector-length","vector-load-add-store","vector-mask-strip-mining","scalar-vector-add"];
const externalIXSource=new URL("../content/chapter-9/",import.meta.url);
const externalIXObservations=JSON.parse(await readFile(new URL("external-observations.json",externalIXSource),"utf8"));
for(const [index,id] of externalIXIds.entries()){
 const dir=new URL("lessons/"+id+"/",root);
 const lesson=JSON.parse(await readFile(new URL(id+".json",externalIXSource),"utf8"));
 lesson.unit="9."+(index+2);lesson.externalOnly=true;
 lesson.externalMarch=index===0?"rv64gc_zbb":"rv64gcv";
 lesson.externalCpu=index===0?"rv64,zbb=true":"rv64,v=true,vlen=128,elen=64,vext_spec=v1.0";
 lesson.externalInspect=[
  ["info registers t0 t1 s0 s1 s2 s3"],["info registers t0 t1 t2 t3 t4"],
  ["info registers t1","x/4dw &a","x/4dw &b","x/4dw &out","x/4xw &out","x/1xw &guard"],
  ["info registers a0 a1 t0","p/d $a0-(long)&values","x/11dw &values","x/1xw &guard"],
  ["info registers a3","x/11dw &scalar_out","x/11dw &vector_out","x/1xw &guard_scalar","x/1xw &guard_vector"]
 ][index];
 lesson.externalDrafts={explore:{title:index===4?"Your arithmetic repair":"Example",source:await readFile(new URL(lesson.externalSource,externalIXSource),"utf8"),task:id==="vector-length"?"Predict vl for AVL 11 with 128-bit VLEN. Edit t0 or LMUL, download, then build and inspect t1 and t3 externally.":lesson.firstRun}};
 for(const [key,draft] of Object.entries(lesson.chapterDrafts)){
  // Keep the archived halfword source, but never expose it as an executable
  // activity. The architect-approved safe zero-stride replacement follows.
  if(id==="vector-mask-strip-mining"&&key==="exercise")continue;
  if(!draft.externalSource&&key!=="blank")continue;
  lesson.externalDrafts[key]={title:draft.title,source:await readFile(new URL(draft.externalSource??draft.sourceFile,externalIXSource),"utf8"),task:draft.task};
 }
 if(id==="vector-mask-strip-mining"){
  lesson.externalDrafts.explore={title:"Corrected strip-mining reference",source:await readFile(new URL("vector-mask-strip-mining-advance-linux.s",externalIXSource),"utf8"),task:"Compare actual vl, byte offset and remaining at advance. Keep the explicit array and count in bounds."};
  lesson.externalDrafts.exercise={title:"Repair the safe zero stride",source:await readFile(new URL("vector-mask-strip-mining-zero-stride-linux.s",externalIXSource),"utf8"),task:"The loop finishes, but some negative values survive. Each word is four bytes. At advance, inspect vl, byte offset and remaining. Replace li t1,0 with slli t1,t0,2. Rebuild, then check the offset, all words and guard."};
  lesson.externalDrafts.preservation={title:"Preserve masked and tail elements",source:await readFile(new URL("vector-mask-tail-preservation-linux.s",externalIXSource),"utf8"),task:"Initialize every element to 7. Set vl=3; the mask enables indices 0 and 1. Index 2 is active but masked off; indices 3 onward are tails. Predict which values survive. Restore full vl and store the group to inspect its actual contents."};
  lesson.experiment.task="Compare fresh n=0,1,5,11,17 with an explicit allocated buffer; for n=17 extend the array to 17 words. The safe zero-stride repair uses the same beginning of the allocated array; the archived halfword-stride variant is never executed. A scale of one advances 2*vl bytes rather than 4*vl.";
  lesson.experiment.hint="Use the named advance breakpoint. The separate preservation activity demonstrates actual architectural group contents through a real store after restoring full vl; no direct vector register API is claimed.";
 }
 if(id==="scalar-vector-add")lesson.externalReferenceAttempt="reference";
 if(comparisonManifest[id])lesson.externalDrafts.scalar={title:"Optional scalar comparison (Pico 2)",source:await comparisonSource(id),task:comparisonManifest[id].scope};
 chapterNine.push(lesson);
 await mkdir(dir,{recursive:true});
}
// Canonical Chapter XI: seven complete ordinary user programs, two models.
const recordedXi=JSON.parse(await readFile(new URL("../content/chapter-11/recorded-positive-references.json",import.meta.url),"utf8"));
const xiSource=new URL("../content/chapter-11/",import.meta.url);
const localAscii=[],localSv39=[],localTlb=[];
const xiIds=["privilege-csr","elf-load-stack","ecall-write","exceptions-interrupts","timer-context-switch","sv39-page-walk","guard-page-fault","tlb-sfence","ascii-uppercase"];
const xiProgram=lesson=>lesson.module==="chapter-11"&&lesson.kind==="program";
for(const [index,id] of xiIds.entries()){
 const lesson=JSON.parse(await readFile(new URL(id+".json",xiSource),"utf8"));
 const dir=new URL("lessons/"+id+"/",root);
 lesson.unit="11."+(index+1);lesson.title=lesson.unit+" — "+lesson.title;
 await mkdir(dir,{recursive:true});
 if(lesson.kind==="program"){
  lesson.starter=await readFile(new URL(lesson.sourceFile,xiSource),"utf8");
  for(const draft of Object.values(lesson.chapterDrafts??{}))draft.starter=await readFile(new URL(draft.sourceFile,xiSource),"utf8");
  lesson.explanation??=lesson.before;
  localAscii.push(lesson);
 } else if(id==="sv39-page-walk"){lesson.model=positiveWalkConfig(lesson.model);localSv39.push(lesson);}
 else localTlb.push(lesson);
 for(const marker of [".local-ascii-review",".local-elf-stack-review",".local-ecall-write-review",".local-process-review",".local-xi-classification-review",".local-tlb-review",".local-positive-walk-review"])await rm(new URL(marker,dir),{force:true});
}
const tlbDir=new URL("lessons/tlb-sfence/",root),walkDir=new URL("lessons/sv39-page-walk/",root);
 await writeFile(new URL("tlb-model.js",tlbDir),await readFile(new URL(localTlb[0].model.implementation,xiSource)));
 await writeFile(new URL("model-page.js",tlbDir),`import {createTlbTimeline} from "./tlb-model.js";
import {mountTlbReference} from "../../course/tlb-reference.js";
import {setupTheme,renderCompletion,completion,setComplete} from "../../course/home.js";
import {setupCourseNavigation} from "../../course/navigation.js";
setupTheme();setupCourseNavigation();renderCompletion();
const lesson=JSON.parse(document.getElementById("lesson-data").textContent);
const done=document.getElementById("lesson-complete");
done.checked=completion().includes(lesson.id);
done.addEventListener("change",()=>{setComplete(lesson.id,done.checked);renderCompletion();});
mountTlbReference(document.getElementById("tlb-model"),createTlbTimeline,lesson.model);
`);
await writePortScopeData();
const chapterFourteen=[];
const statsDir=new URL("lessons/array-statistics/",root);
{
 const source=new URL("../content/chapter-14/",import.meta.url);
 const lesson=JSON.parse(await readFile(new URL("array-statistics.json",source),"utf8"));
 const readProject=key=>readFile(new URL(lesson.projects[key].folder+"/"+lesson.projects[key].entry,source),"utf8");
 lesson.starter=await readProject("blank");
 if(lesson.starter!=="")throw new Error("Assessment blank must remain genuinely blank");
 const reference=await readProject("starter");
 const cfg=lesson.assessmentProject;
 const linkerSource=await readFile(new URL("../"+cfg.linkerSource,import.meta.url),"utf8");
 const project=source=>({entry:cfg.entry,files:[{name:cfg.entry,source},{name:cfg.linkerFile,source:linkerSource}],buildOptions:cfg.buildOptions,boundaries:[],dataLabels:["values","end_values","before","after","out","out_before","out_after"],results:["s0","s1","s2"]});
 Object.assign(lesson,{unit:"14.1",title:"14.1 — "+lesson.title,statsReference:true,projectReference:true,projectDrafts:{explore:project(""),reference:project(reference)},numberReadings:"hex",foldSource:false,
   referenceShell:"result",referenceStart:"run",referenceComposition:true,chapterExploreLabel:"My blank assessment",
   chapterReturnLabel:"Return to my assessment",projectAttemptGatedReference:"reference",
   chapterDrafts:{reference:{title:"Separate complete reference",starter:reference,task:"Read the separate complete reference; return to your own preserved draft."}},
   firstRun:"Write your own complete source, then choose Run to result. Compare actual literal s0–s2 with the three linked output words.",
   firstObservation:lesson.observationContract.copy,explanation:[],references:["rv64","xv6"]});
 chapterFourteen.push(lesson);
 await mkdir(statsDir,{recursive:true});
}
const xivUnits=[["separate-caller","14.2"],["debug-statistics","14.3"],["decode-trace","14.4"],["performance-explanation","14.5"]];
for(const [key,unit] of xivUnits){
 const dir=new URL("lessons/"+key+"/",root);
 const base=new URL("../content/chapter-14/",import.meta.url);
 const lesson=JSON.parse(await readFile(new URL(key+".json",base),"utf8"));
 const cfg=lesson.assessmentProject??JSON.parse(await readFile(new URL("array-statistics.json",base),"utf8")).assessmentProject;
 const linker=await readFile(new URL("../"+cfg.linkerSource,import.meta.url),"utf8");
 const project=async name=>{
  const p=lesson.projects[name];
  const files=await Promise.all(p.files.map(async file=>({name:file,source:await readFile(new URL(p.folder+"/"+file,base),"utf8")})));
  return {entry:p.entry,files:[...files,{name:cfg.linkerFile,source:linker}],buildOptions:cfg.buildOptions,boundaries:[],
    dataLabels:key==="separate-caller"?["observed","values","end_values","out","sp_before"]:key==="debug-statistics"?["values","end_values","out","before","after","out_before","out_after"]:["values"],
    results:key==="separate-caller"?["a0"]:key==="debug-statistics"?["s0","s1","s2"]:["t2"],stepRegisters:["t0","t1","t2","t3"]};
 };
 const own=key==="separate-caller"?"scaffold":key==="debug-statistics"?"scaffold":"starter";
 const reference=key==="separate-caller"?"reference":key==="debug-statistics"?"repaired-starter":"starter";
 const choices=key==="separate-caller"?["unresolved-diagnostic",...Object.keys(lesson.projects).filter(k=>k.endsWith("-practice"))]:key==="debug-statistics"?[]:Object.keys(lesson.projects).filter(k=>k!=="starter");
 const drafts={explore:await project(own),reference:await project(reference)};
 for(const name of choices)drafts[name]=await project(name);
 const worksheet=key==="decode-trace"||key==="performance-explanation";
 const starters=Object.fromEntries(Object.entries(drafts).filter(([name])=>name!=="explore").map(([name,p])=>[name,{title:name==="reference"?"Separate reference":name.replaceAll("-"," "),starter:p.files.find(f=>f.name===p.entry).source,task:name==="unresolved-diagnostic"?"Link only: inspect the actual unresolved symbol diagnostic; there is no CPU result.":name==="reference"?"Reference; return to your separate own draft.":"Own separate current activity. Use your own work and actual linked observations."}]));
 Object.assign(lesson,{unit,title:unit+" — "+lesson.title,projectReference:true,projectDrafts:drafts,chapterDrafts:starters,projectAttemptGatedReference:"reference",
   chapterExploreLabel:"My assessment draft",chapterReturnLabel:"Return to my assessment",starter:drafts.explore.files.find(f=>f.name===drafts.explore.entry).source,
   ...(worksheet?{assessmentWorksheet:true,loopTrace:true,afterAttemptEvidence:[]}:{statsReference:true}),
   firstRun:lesson.firstRun??(worksheet?"Link the current source, then choose Run to result. Use actual linked-address manual Step for the worksheet.":"Complete the own scaffold, assemble and link, then Run to actual inspect_result."),
   firstObservation:lesson.firstObservation??"Compare actual linked registers and observations with your own expectations; no automatic grade.",
   numberReadings:"hex",foldSource:false,referenceShell:"result",referenceStart:"run",referenceComposition:true,explanation:[],references:["rv64","xv6"]});
 chapterFourteen.push(lesson);
 await mkdir(dir,{recursive:true});
}
{
 const base=new URL("../content/chapter-14/",import.meta.url);
 const lesson=JSON.parse(await readFile(new URL("port-statistics.json",base),"utf8"));
 const cfg={target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"};
 const project=async name=>{
   const p=lesson.projects[name];
   const files=await Promise.all(p.files.map(async file=>({name:file,source:await readFile(new URL(p.folder+"/"+file,base),"utf8")})));
   return {entry:p.entry,files,buildOptions:cfg,boundaries:[],results:["s0","s1","s2"],dataLabels:["values","end_values","before","after","out","out_before","out_after"]};
 };
 const drafts={explore:await project("blank"),reference:await project("starter")};
 for(const row of lesson.caseTable)if(row.id!=="starter")drafts["ref-"+row.id]=await project(row.id);
 const starter=drafts.explore.files.find(f=>f.name==="lesson.s").source;
 if(starter!=="")throw Error("The own port must remain genuinely blank.");
 const chapterDrafts=Object.fromEntries(Object.entries(drafts).filter(([k])=>k!=="explore").map(([k,p])=>[k,{title:k==="reference"?"Separate qualified starter reference":"Separate qualified "+k.slice(4)+" reference",starter:p.files.find(f=>f.name==="lesson.s").source,task:"Observe this exact current ordinary reference. Return to your independent preserved own port."}]));
 Object.assign(lesson,{unit:"14.6",title:"14.6 — "+lesson.title,target:"bare-metal",baremetalReference:true,typedPortReference:true,projectReference:true,projectDrafts:drafts,chapterDrafts,starter,
   chapterExploreLabel:"My blank port",chapterReturnLabel:"Return to my own port",
   firstRun:"Build your own source; select an exact qualified separate example for browser Run. Other edits can be built and exported.",
   firstObservation:"Actual literal registers, output bytes and guards are distinct from expected values; UART is progress only.",
   numberReadings:"hex",foldSource:false,referenceShell:"result",referenceStart:"run",referenceComposition:true,explanation:[],references:["rv64","xv6"]});
 chapterFourteen.push(lesson);
 await mkdir(new URL("lessons/port-statistics/",root),{recursive:true});
}
const hostChapter=await loadChapter13HostContent();
for(const unit of hostChapter.units)await mkdir(new URL("lessons/"+unit.id+"/",root),{recursive:true});
const courseNavigation = createCourseNavigation(openingSequence, chapterTwo, chapterThree, chapterFour, chapterFive, chapterSix, chapterSeven, chapterTwelve, chapterEight, chapterNine, [...localChapterTen,...localOrdering], [...localAscii,...localSv39,...localTlb],hostChapter.units.map(l=>({...l,title:l.unit+" — "+l.title})),chapterFourteen);
const learningDesign = JSON.parse(await readFile(new URL("../content/learning-design.json", import.meta.url), "utf8"));
const lessonPositions = new Map(courseNavigation.catalogue.map((lesson, index) => [lesson.id, index]));
const lessonReviewByTitle = new Map(courseNavigation.catalogue.map(lesson => {
  const review = learningDesign[lesson.id];
  if (!review || typeof review.prepare !== "string" || !review.check?.trim() || !Array.isArray(review.prerequisites))
    throw new Error("Missing learning-design review for " + lesson.id);
  for (const prerequisite of review.prerequisites) {
    if (!lessonPositions.has(prerequisite) || lessonPositions.get(prerequisite) >= lessonPositions.get(lesson.id))
      throw new Error("Prerequisite must be an earlier lesson: " + lesson.id + " / " + prerequisite);
  }
  const prerequisiteLinks = review.prerequisites.map(id => courseNavigation.catalogue[lessonPositions.get(id)]);
  return [courseNavigation.label(lesson.id), { ...review, prerequisiteLinks, opening: lesson.unit.startsWith("1.") }];
}));
if (Object.keys(learningDesign).length !== courseNavigation.catalogue.length)
  throw new Error("Unexpected learning-design review entries");
const picoCompanions = await loadPicoCompanions(courseNavigation.catalogue);
const picoCoverage = await loadPicoCoverage(courseNavigation.catalogue, picoCompanions);
// A lesson may have no workbench (model, external tool, or transfer), so
// availability belongs to lesson navigation rather than to the editor.
const adjacent = id => {
  const row=picoCoverage.find(r=>r.id===id);
  const availability=row && ["planned","target-limited"].includes(row.mode)
    ? `<details class="explanation"><summary>Pico 2 availability — no browser build</summary><p>This lesson uses its stated target. A Pico 2 browser firmware build is not available.</p><p>Current limitation and plan: ${escape(row.next)}</p><p><a href="../../pico2/lesson-firmware.html">Pico 2 lesson coverage</a></p></details>`
    : "";
  const resource = row && (row.external || row.hostProject || row.standalone)
    ? `<section class="lesson-resources" aria-label="Lesson resources">${picoBuildHelp(row)}</section>` : "";
  return resource + availability + courseNavigation.adjacent(id);
};
const playgroundFirmware = Object.fromEntries(
  Object.entries(picoCompanions).filter(([, entry]) => entry.buildLocation === "playground")
);
function programResourcesMarkup(lesson, options) {
  const row = picoCoverage.find(item => item.id === lesson.id);
  const entry = picoCompanions[lesson.id];
  const transfer = playgroundFirmware[lesson.id]
    ? `<p class="lesson-playground-transfer"><button id="open-lesson-playground" type="button" disabled>Open a copy in Playground ↗</button></p><p id="lesson-transfer-error" role="alert" hidden></p>`
    : "";
  const board = lesson.referenceShell === "step" && entry?.boardTask && !transfer
    ? picoCompanionMarkup(lesson.id, entry) : {};
  return (board.buttons ? `<section class="next-step pico-board-activity"><div><h2>Optional: run on Pico 2</h2>${board.buttons}${board.feedback}${board.resources}</div></section>` : "")
    + transfer + baseResourcesMarkup(lesson, options)
    + (row?.mode === "browser-build" && !transfer ? picoBuildHelp(row) : "");
}
function workbenchMarkup(lesson, options = {}) {
  const entry = picoCompanions[lesson.id];
  if (playgroundFirmware[lesson.id] || (lesson.referenceShell === "step" && entry?.boardTask))
    return baseWorkbenchMarkup(lesson, options);
  const controls = picoCompanionMarkup(lesson.id, entry, options.prefix ?? "../../", {
    inline: Boolean(entry && lesson.referenceShell !== "step" && !options.standalone && !entry.external)
  });
  return baseWorkbenchMarkup(lesson, { ...options, picoControls: options.picoControls ?? controls });
}
const finalTransfers=await loadFinalTransfers(root);
await writeFile(
  new URL("course/tool-context-copy.js", root),
  "// Copyright © 2026 Christopher Snow\n// Generated from content/guides/tool-context.json.\nexport default " +
    JSON.stringify(toolCopy, null, 2) +
    ";\n",
);
const theme =
  '<label class="theme-label">Theme <select id="theme"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>';
function header(prefix) {
  return `<a class="skip" href="#main">Skip to content</a><header><a class="brand" href="${prefix}"><span class="logo" aria-hidden="true">≋</span><span class="brand-name">RISC-V Assembly Lab<small class="brand-subtitle">Run assembly and C</small></span></a><nav aria-label="Site"><button id="code-runner-open" type="button" aria-haspopup="dialog">Code runner<span id="runner-summary">Stopped</span></button><!-- app-status-control --><button id="open-calculator" aria-label="Calculator" title="Calculator" type="button" aria-haspopup="dialog" aria-controls="calculator-dialog" aria-expanded="false" disabled>${icon("calculator")}<span class="header-tool-label">Calculator</span></button><button id="open-reference" aria-label="Reference" title="Reference" type="button" aria-haspopup="dialog" aria-controls="instruction-reference" aria-expanded="false" disabled>${icon("book")}<span class="header-tool-label">Reference</span></button>${theme}</nav></header>`;
}
function footer(prefix) {
  return `<footer><p>Copyright © 2026 Christopher Snow</p><div><a href="https://github.com/snowch/riscv-assembly-lab">Source</a><a href="${prefix}NOTICE.md">Sources and licences</a><a href="https://snowch.github.io/assembly-lab/">Arm Assembly Lab</a><a href="https://github.com/snowch/riscv-assembly-lab/issues">Report a problem</a></div></footer>`;
}
function fpPracticeMarkup(lesson){
  if(lesson.projectReference&&Object.values(lesson.chapterDrafts).some(d=>d.caseColumns?.length>5))return numberPracticeMarkup(lesson);
  return numberPracticeMarkup(lesson).replace(/<table[\s\S]*?<\/table>/g,table=>'<div class="fp-case-region" role="region" aria-label="Expected fresh input cases" tabindex="0">'+table+'</div>');
}
function fpProjectMarkup(lesson){
  const fp=fpReferenceMarkup(lesson).replace('id="number-observation"','id="fp-panel"');
  const project=projectReferenceMarkup(lesson).replace('id="number-observation"','id="fp-linked-project"');
  return '<section id="number-observation" class="number-observation"><div>'+fp+'</div><details><summary>Actual project artifacts and call evidence</summary>'+project+'</details></section>';
}
function sourceReferences(lesson) {
  const refs = [...new Set([...lesson.references, "assembler"])].map((key) => ({
    label: REFERENCES[key][0],
    href: REFERENCES[key][1],
  }));
  if(lesson.fpReference||lesson.module==="chapter-8")refs.push(...(lesson.referenceVersions??[]).map(r=>({label:r.title,href:r.url})));
  return [...new Map(refs.map((ref) => [ref.href, ref])).values()]
    .map(
      (ref) =>
        `<li><a href="${escape(ref.href)}">${escape(ref.label)}</a></li>`,
    )
    .join("");
}
function document(
  title,
  body,
  {
    prefix = "../../",
    script = "../../course/lesson.js",
    data = "",
    styles = [],
    composition = false, asciiComposition=false,
  } = {},
) {
  body = applyLearningDesign(body, lessonReviewByTitle.get(title), inline);
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#087e72"><meta name="description" content="Learn RISC-V by writing and running real assembly and C in your browser."><title>${escape(title)} · RISC-V Assembly Lab</title><link rel="icon" href="${prefix}icon.svg" type="image/svg+xml"><link rel="stylesheet" href="${prefix}style.css"><link rel="stylesheet" href="${prefix}course/course.css"><link rel="stylesheet" href="${prefix}course/debugger.css"><link rel="stylesheet" href="${prefix}course/workbench.css">${styles.filter(path=>!path.endsWith("/reference-workbench.css")).map((path) => `<link rel="stylesheet" href="${escape(path)}">`).join("")}<link rel="stylesheet" href="${prefix}playground/playground.css"><link rel="stylesheet" href="${prefix}course/unified-workspace.css">${styles.filter(path=>path.endsWith("/reference-workbench.css")).map(path=>`<link rel="stylesheet" href="${escape(path)}">`).join("")}<link rel="stylesheet" href="${prefix}course/calculator.css"><link rel="stylesheet" href="${prefix}course/instruction-reference.css"><link rel="stylesheet" href="${prefix}course-style.css"><link rel="stylesheet" href="${prefix}course/navigation.css"><link rel="stylesheet" href="${prefix}app-status.css"><link rel="stylesheet" href="${prefix}runtime-recovery.css">${composition?`<link rel="stylesheet" href="${prefix}course/reference-composition.css">`:""}<script type="module" src="${prefix}runner-controls.mjs"></script><script type="module" src="${prefix}course/instruction-reference.js"></script><script type="module" src="${prefix}course/calculator.js"></script><script type="module" src="${script}"></script></head><body class="course-page${composition?" reference-composition":""}${asciiComposition?" ascii-reference":""}">${header(prefix)}${body}${footer(prefix)}${data}</body></html>\n`
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n");
}
function validate() {
  const ids = new Set();
  for (const lesson of historicalLessons) {
    if (ids.has(lesson.id) || !/^[a-z][a-z0-9-]+$/.test(lesson.id))
      throw new Error("Duplicate/invalid lesson id " + lesson.id);
    ids.add(lesson.id);
    for (const field of [
      "title",
      "summary",
      "starter",
      "result",
      "originalityNote",
    ])
      if (typeof lesson[field] !== "string" || !lesson[field].trim())
        throw new Error(lesson.id + ": missing " + field);
    for (const field of [
      "objectives",
      "before",
      "explanation",
      "observe",
      "sourceLessons",
      "references",
    ])
      if (!Array.isArray(lesson[field]) || !lesson[field].length)
        throw new Error(lesson.id + ": missing " + field);
    for (const name of [
      ...lesson.observe,
      lesson.result,
      ...(lesson.prediction ? [lesson.prediction.register] : []),
    ])
      if (registerIndex(name) < 0)
        throw new Error(lesson.id + ": unknown register " + name);
    for (const ref of lesson.references)
      if (!REFERENCES[ref])
        throw new Error(lesson.id + ": unknown reference " + ref);
    if (lesson.kind === "program") {
      if (!lesson.expectedOutput || !lesson.independentTask?.length)
        throw new Error(lesson.id + ": missing program output or independent task");
      continue;
    }
    if (
      !lesson.prediction ||
      !lesson.challenge?.cases?.length ||
      lesson.challenge.cases.length < 3 ||
      !lesson.challenge.reference ||
      !lesson.challenge.starter ||
      lesson.challenge.hints.length < 3
    )
      throw new Error(lesson.id + ": incomplete challenge");
    for (const fixture of lesson.challenge.cases) {
      if (!fixture.name || !Object.keys(fixture.expect ?? {}).length)
        throw new Error(lesson.id + ": incomplete test case");
      for (const [name, value] of Object.entries({
        ...fixture.inputs,
        ...fixture.expect,
      })) {
        if (registerIndex(name) < 0)
          throw new Error("Unknown register " + name);
        BigInt(value);
      }
    }
  }
}
validate();
for (const lesson of [...openingSequence.slice(1, -1), ...chapterTwo, ...chapterThree, ...chapterFour, ...chapterFive, ...chapterSix, ...chapterEight.filter(lesson=>lesson.fpReference), ...localChapterTen, ...chapterTwelve, ...localAscii, ...chapterFourteen]) {
  const machine = lesson === machineLesson;
  const instructionLesson = lesson === sourceLesson;
  const programStructure = lesson === programLesson;
  const addReference = lesson === addLesson;
  const focus = lesson === focusLesson;
  const independent = lesson === independentLesson;
  const openingIndex = openingSequence.indexOf(lesson);
  const numberReadings = Boolean(lesson.numberReadings);
  // #76/#79: approved Chapter I reference reuse; retain the original teaching objectives.
  if(lesson.id==="read-bits")lesson.referenceShell="result";
  if(lesson.id==="one-pattern-two-readings"){lesson.referenceShell="step";lesson.referenceStart="step";}
  if(lesson.arithmeticMode){lesson.referenceShell=lesson.arithmeticMode==="digit-counter"?"result":"step";lesson.referenceStart="debug";}
  if(lesson.projectReference){lesson.referenceShell="result";lesson.referenceStart="run";}
  if(lesson.callStackReference){lesson.referenceShell=lesson.id==="nested-call-repair"?"step":"result";lesson.referenceStart=lesson.referenceShell==="step"?"debug":"run";}
  if(lesson.chapterFourMemory){lesson.referenceShell=lesson.chapterStartBreakpoint?.startInExample!==false&&lesson.chapterStartBreakpoint?"step":"result";lesson.referenceStart=lesson.referenceShell==="step"?"debug":"run";}
  if(addReference){lesson.referenceShell="step";lesson.referenceStart="debug";}
  if(machine || instructionLesson || focus){lesson.referenceShell="step";lesson.referenceStart="step";}
  if(programStructure){lesson.referenceShell="step";lesson.referenceStart="debug";}
  if(independent){lesson.referenceShell="result";}
  const openingReference = machine ? "machine" : instructionLesson || focus ? "instruction" : programStructure ? "program" : independent ? "independent" : null;
  const opening = openingIndex > 0 || numberReadings;
  const composition = Boolean(lesson.referenceShell);
  if (composition) lesson.referenceComposition = true;
  const notation = lesson.id === "read-bits";
  const signedReference = lesson.id === "one-pattern-two-readings";
  const numberModel = notation || signedReference;
  const compactIntro = lesson.typedPortReference?portContractMarkup(lesson):lesson.statsReference?statsContractMarkup(lesson):lesson.assessmentWorksheet?worksheetContractMarkup(lesson):composition && !xiProgram(lesson) && !lesson.projectDrafts?.explore?.buildOptions ? `<section class="reference-introduction${numberModel?' reference-introduction-model':''}" aria-label="Before you run"><div class="reference-introduction-copy">${notation?paragraphs(lesson.before)+'<p class="reference-worked-notation"><code>0010 1010 = 0x2A = 42</code></p>':signedReference?'<p>Same bits, two readings: the leftmost weight is +128 unsigned or −128 signed. To negate +5, NOT flips the bits; ADDI adds one.</p>':addReference?'<p>ADD reads t0 and t1, adds their values and writes the result to t2. The destination comes first.</p>':machine||instructionLesson?paragraphs(lesson.before):lesson.encodingMode?paragraphs([lesson.summary]):lesson.arithmeticMode?paragraphs(lesson.before):paragraphs([lesson.summary])}</div>${numberModel?scratchMarkup(lesson):""}</section>` : "";
  const compactTask = lesson.statsReference?lesson.firstRun:xiProgram(lesson)?lesson.firstRun:lesson.fpReference?lesson.firstRun:lesson.baremetalReference||lesson.projectDrafts?.explore?.buildOptions?lesson.firstRun:lesson.encodingMode?`Choose Start debugging (${lesson.chapterStartBreakpoint.label}). Read the linked word; select a field under Detailed actual observations. Predict, then Step instruction and compare the actual result.`:lesson.arithmeticMode==="digit-counter"?"Write the calculation between entry and exit. Initialize every algorithm register; untouched t2 is incoming state, not the answer. Choose Run to result and compare actual t0 and t2.":lesson.arithmeticMode?lesson.firstRun:notation?lesson.firstRun:signedReference?"Choose Start stepping, then Step instruction three times. Compare the signed and full hex readings.":addReference?"Choose Start debugging (Before ADD). Predict t2, then Step instruction once and compare the actual sum.":machine||instructionLesson?lesson.firstRun:focus?"Choose Start stepping, then Step instruction. Compare t0 and t2 with the source expanded or folded.":programStructure?"Choose Start debugging to pause before write. Step instruction to observe the actual output and a0. Continue to the exit call.":"Write a complete assembly program: set t0=7, t1=5, t3=9; add them into t2. Label the next instruction inspect_result, then exit. Predict the sum and choose Run to result.";
  lesson.ui = {
    stack: true,
    signed: numberReadings,
    hex: numberReadings,
  };
  const body = `<div class="course-layout"><main id="main"${opening ? ' class="machine-lesson"' : ""}>${courseNavigation.navigation(lesson.id)}<div class="intro"><h1>${escape(courseNavigation.label(lesson.id))}</h1>${composition?"":`<p>${inline(lesson.summary)}</p>`}</div>
 ${composition?compactIntro:`<section class="lesson-guide" aria-label="Before you run">${programStructure ? paragraphs(lesson.before.slice(0, 1)) : paragraphs(lesson.before.slice(0, 2)) + paragraphs(lesson.before.slice(2))}</section>
 ${numberReadings && !lesson.arithmeticMode ? scratchMarkup(lesson) : ""}`}
 ${lesson.prediction ? `<section id="prediction-block" class="prediction-block" aria-labelledby="prediction-heading"><h2 id="prediction-heading">Predict the result</h2><p>For your first comparison, run the starting code unchanged. If the editor holds a draft, choose Restore starter. Undo restore brings back your draft.</p><p>${inline(lesson.prediction.prompt)}</p><div class="prediction-entry"><label for="prediction">Your prediction <span>(optional, ${escape(lesson.ui.signed || lesson.prediction.reading === "hex" ? (lesson.prediction.reading ?? "signed") : "decimal")} reading)</span></label><input id="prediction" inputmode="text" autocomplete="off"><button id="prediction-hint-button" type="button" aria-expanded="false" aria-controls="prediction-hint">Hint</button></div><p id="prediction-hint" hidden>${inline(lesson.prediction.hint)}</p><p id="prediction-feedback" role="status">Choose Build &amp; Run to see the CPU’s result and check your prediction.</p></section>` : ""}
 <noscript><p>Building and stepping require JavaScript and WebAssembly.${independent ? "" : ` <a href="./${lesson.language === "c" ? "lesson.c" : "lesson.s"}">Read the starting code</a>.`}</p></noscript>
${composition?`${openingReference?'<section aria-label="Try it">':""}<p class="reference-first-action">${inline(compactTask)}</p>${independent?independentProgramPractice(lesson,"cases"):""}${openingReference?"</section>":""}`:opening ? ` <section class="machine-actions" aria-labelledby="machine-actions-heading">
  <h2 id="machine-actions-heading">Try it</h2>
  <p>${inline(lesson.firstRun)}</p>${independent || lesson.algorithmHints || (numberReadings && !lesson.arithmeticMode) ? `<p>${inline(lesson.firstObservation)}</p>` : ""}${lesson.algorithmHints ? `<ol class="algorithm-hints" role="list">${lesson.algorithmHints.map((hint,i)=>`<li><details><summary>Hint ${i+1}</summary><p>${escape(hint)}</p></details></li>`).join("")}</ol>` : ""}
 </section>\n` : ""} ${workbenchMarkup(lesson, {
   identity: toolCopy.identity,
   ...(machine||instructionLesson?{picoControls:{}}:{}),
   liveSummary: lesson.statsReference?liveStepSummaryMarkup("output").replace("Live machine step","Actual array result"):lesson.positiveXiReference?liveStepSummaryMarkup("positive").replace("Live machine step","Actual user checkpoint"):lesson.processReference?liveStepSummaryMarkup("process").replace("Live machine step","Actual user checkpoint"):lesson.ecallWriteReference?liveStepSummaryMarkup("write").replace("Live machine step","Actual user registers"):lesson.elfStackReference?liveStepSummaryMarkup("stack").replace("Live machine step","Actual entry / stack"):lesson.asciiReference?liveStepSummaryMarkup("output").replace("Live machine step","Actual output result"):lesson.staticFenceReference ? liveStepSummaryMarkup("encoding").replace('id="chapter-live-step"','id="chapter-live-step" data-static-fence') : lesson.hartPairReference ? liveStepSummaryMarkup("encoding").replace('<a href="#number-observation">','<label id="pair-select-label" hidden>Inspect hart <select id="pair-hart-select" disabled><option value="0">Hart 0</option><option value="1">Hart 1</option></select></label><a href="#number-observation">') : lesson.fpReference?(lesson.fpReference==="abi"?liveStepSummaryMarkup("encoding").replace("</section>",fpContextHistoryMarkup()+"</section>"):liveStepSummaryMarkup("encoding")):lesson.baremetalReference ? ((lesson.typedBootReference||typedBaremetalObservation(lesson))?liveStepSummaryMarkup("encoding").replace('id="chapter-live-step"','id="chapter-live-step" data-typed-boot'):liveStepSummaryMarkup("encoding")) : lesson.loopTrace ? loopTraceLiveMarkup() : lesson.arithmeticMode ? liveStepSummaryMarkup(lesson.arithmeticMode) : openingReference ? liveStepSummaryMarkup(openingReference) : "",
   feedback: toolCopy.lessonFeedback,
   sourceControls: (focus || numberReadings&&!lesson.projectReference&&!xiProgram(lesson) ? `<section id="source-folding" aria-label="Source folding">
    <button type="button" id="focus-source" aria-pressed="false" aria-controls="source-editor">Focus on instructions</button>
    <div class="source-fold-regions" role="group" aria-label="Source regions">
      <button type="button" id="fold-entry" aria-expanded="true" aria-controls="source-editor">Fold entry and setup</button>
      <button type="button" id="fold-exit" aria-expanded="true" aria-controls="source-editor">Fold exit</button>
    </div>
    <p>Folding changes only the view. The assembler still receives the complete program.</p>
    <p id="source-fold-unavailable" hidden>Folding is available when the source contains _start and ${escape(lesson.chapterResultLabel??"inspect_result")} in order.</p>
    <p id="source-fold-status" role="status"></p>
   </section>` : independent ? independentSourceControls : "") + (numberReadings ? chapterSourceControls(lesson) : ""),
   sourceNotes: addReference ? addEncodingMarkup() : independent ? independentProgramHelp(lesson) : programStructure ? '<section id="program-source-regions" aria-label="Source regions"><p>Region captions describe the starting program. They match the source highlights, not extra instructions; edits can change what the calls do.</p><ul id="program-regions"></ul></section>' : "",
   overview: lesson.statsReference?projectReferenceMarkup(lesson,statsMarkup(lesson)):lesson.assessmentWorksheet?projectReferenceMarkup(lesson,loopDecodeMarkup(lesson,true)):lesson.positiveXiReference?positiveXiMarkup():lesson.processReference?processMarkup():lesson.ecallWriteReference?ecallWriteMarkup():lesson.elfStackReference?elfStackMarkup():lesson.asciiReference?asciiOutputMarkup():lesson.fpReference?(lesson.projectReference?fpProjectMarkup(lesson):fpReferenceMarkup(lesson)):typedBaremetalObservation(lesson)?typedBaremetalMarkup(lesson):lesson.trapReference ? trapReferenceMarkup() : lesson.baremetalReference ? baremetalReferenceMarkup(lesson) : lesson.projectReference ? projectReferenceMarkup(lesson) : lesson.callStackReference ? callStackMarkup() : lesson.loopTrace ? loopDecodeMarkup(lesson) : lesson.fetchModel ? fetchModelMarkup(lesson.datapathModel,lesson.multicycleModel) : lesson.inspectObject ? pseudoLinkMarkup() : lesson.encodingMode ? encodingMarkup(lesson) : lesson.memoryReference ? loadStoreMarkup() : lesson.chapterFourMemory ? objectiveOverview(lesson,chapterFourMarkup(lesson)) : lesson.branchReference ? objectiveOverview(lesson,branchReferenceMarkup(lesson)) : numberReadings ? objectiveOverview(lesson,numberObservationMarkup(lesson)) : machine ? `<section id="machine-state" aria-labelledby="machine-state-heading">
    <h2 id="machine-state-heading">Processor and memory</h2>
    <p>Actual values at the browser pause. The memory list shows the instructions and addresses.</p>
    <div class="machine-state-grid">
      <div class="machine-state-box"><h3>Processor</h3><dl><dt>PC</dt><dd><code data-machine="pc">—</code></dd><dt>x0</dt><dd><code data-machine="zero">—</code></dd><dt>t0</dt><dd><code data-machine="t0">—</code></dd><dt>t1</dt><dd><code data-machine="t1">—</code></dd><dt>t2</dt><dd><code data-machine="t2">—</code></dd></dl></div>
      <div class="machine-state-box"><h3>Memory</h3><ol id="machine-memory" aria-label="Instruction addresses"></ol><p>The disassembler may display <code>li t0,3</code> instead of <code>addi t0,x0,3</code>. These are two names for the same instruction here. The next lesson explains this.</p></div>
    </div>
    <p id="machine-observation" role="status">Start stepping to observe the initial state.</p>
    ${openingStepDetailMarkup()}
    <p id="machine-output" hidden><strong>Console output</strong> <span></span></p>
   </section>` : instructionLesson || focus || independent ? `<section id="instruction-state" aria-labelledby="instruction-state-heading">
    <h2 id="instruction-state-heading">${independent ? "Registers and machine instructions" : "Machine instructions"}</h2>
    <p>${instructionLesson?"Count the instruction rows under each source line. The highlighted row is next.":"GNU objdump disassembly (aliases disabled). Bytes appear in memory address order."}</p>
    <dl class="instruction-registers"><dt>PC</dt><dd><code data-instruction-register="pc">—</code></dd><dt>t0</dt><dd><code data-instruction-register="t0">—</code></dd><dt>t1</dt><dd><code data-instruction-register="t1">—</code></dd><dt>t2</dt><dd><code data-instruction-register="t2">—</code></dd>${independent ? '<dt>t3</dt><dd><code data-instruction-register="t3">—</code></dd>' : ""}</dl>
    <p id="instruction-observation" role="status">Start stepping to build and observe the current program.</p>
    ${openingStepDetailMarkup()}${focus ? '\n    <p>Linked <code>inspect_result</code> address <code id="instruction-checkpoint">—</code></p>' : ""}
    <div id="instruction-listing" role="region" aria-label="Mapped machine instructions" tabindex="0"></div>
    <p id="instruction-output" hidden><strong>Console output</strong> <span></span></p>
   </section>` : programStructure ? `<section id="program-state" aria-labelledby="program-state-heading">
  <h2 id="program-state-heading">Program structure and observed state</h2>
  <fieldset class="program-breakpoints"><legend>Pause before a system call</legend>
    <label><input id="program-break-write" type="checkbox"> First ecall (intended write) <code id="program-address-write">Not resolved</code></label>
    <label><input id="program-break-exit" type="checkbox"> Second ecall (intended exit) <code id="program-address-exit">Not resolved</code></label>
  </fieldset>
  <p>Addresses come from the linked instructions. Editing source reselects the two call lines; actual service roles depend on observed a7.</p>
  <p id="program-observation" role="status">Choose Start debugging to observe the current program.</p>
  ${openingStepDetailMarkup()}
  <div class="program-details">
  <div><h3>Entry and stack</h3><dl><dt>ELF entry</dt><dd><code id="program-elf-entry">—</code></dd><dt>Initial PC</dt><dd><code id="program-initial-pc">—</code></dd><dt>Initial sp</dt><dd><code id="program-initial-sp">—</code></dd><dt>PC at observed pause</dt><dd><code id="program-pc">—</code></dd><dt>sp</dt><dd><code id="program-sp">—</code></dd></dl></div>
  <div><h3>Registers at the observed pause</h3>
  <p>The starter sets these registers before write. For write, a1 holds the address, not the message; a2 is the byte count. a7 selects the xv6 service (16 for write, 2 for exit).</p>
  <table class="program-parameters"><thead><tr><th scope="col">Register</th><th scope="col">Value</th><th scope="col">Role</th></tr></thead><tbody>
  <tr><th scope="row">a0</th><td><code id="program-a0">—</code></td><td id="program-a0-role">Value</td></tr>
  <tr><th scope="row">a1</th><td><code id="program-a1">—</code></td><td id="program-a1-role">Address</td></tr>
  <tr><th scope="row">a2</th><td><code id="program-a2">—</code></td><td id="program-a2-role">Value</td></tr>
  <tr class="program-selector"><th scope="row">a7</th><td><code id="program-a7">—</code></td><td id="program-a7-role">Value</td></tr>
  </tbody></table></div>
  </div>
  <h3>Program output</h3><pre id="program-observed-output" aria-label="Actual program output"></pre><p id="program-output-detail"></p>
  <h3>Message data</h3>
  <dl><dt>Linked message address</dt><dd><code id="program-message-address">—</code></dd><dt>Observed bytes (hex, address order)</dt><dd><code id="program-bytes">Not observed</code></dd><dt>ASCII (LF marks newline)</dt><dd><code id="program-ascii">Not observed</code></dd></dl><p id="program-byte-count"></p>

</section>
` : addReference ? addReferenceMarkup() : "",
 })}${xiProgram(lesson)?classificationMarkup(lesson)+(["elf-load-stack","ecall-write","exceptions-interrupts","timer-context-switch"].includes(lesson.id)?recordedMarkup(lesson.id==="elf-load-stack"?"elf":lesson.id==="ecall-write"?"ecall":"timer",recordedXi[lesson.id==="elf-load-stack"?"elf":lesson.id==="ecall-write"?"ecall":"timer"]):""):""}${lesson.id === "two-harts-shared-word" ? sharedCounterMarkup(lesson) : ""}${lesson.id === "add-subtract" ? '<p class="optional-guide">Optional guide: <a href="../../using-the-workbench/">Using the workbench</a></p>' : ""}${composition?"\n"+(numberModel?scratchPracticeMarkup(lesson):"")+ (notation||machine||instructionLesson?"":`<section class="reference-followup" aria-label="Explore the program"><h2>Explore the program</h2>${signedReference||independent?paragraphs([...lesson.before,lesson.firstRun,lesson.firstObservation]):lesson.encodingMode?paragraphs([...lesson.before,lesson.firstRun.replace(/^Leave .*? selected\. /,""),lesson.firstObservation]):lesson.arithmeticMode?paragraphs([lesson.firstObservation])+ (lesson.algorithmHints?'<ol class="algorithm-hints" role="list">'+lesson.algorithmHints.map((hint,i)=>'<li><details><summary>Hint '+(i+1)+'</summary><p>'+escape(hint)+'</p></details></li>').join("")+'</ol>':""):paragraphs(lesson.projectDrafts?.explore?.buildOptions?[lesson.firstObservation]:[...lesson.before,lesson.firstRun])}</section>`):""}
${programStructure ? `  <figure id="program-boundary" class="program-boundary" aria-labelledby="program-boundary-caption">
    <figcaption id="program-boundary-caption">Conceptual explanation: user program and xv6 inside the emulated machine</figcaption>
    <div class="program-boundary-grid"><strong>User program</strong><span class="program-flow-spacer" aria-hidden="true"></span><strong>xv6 operating system</strong>
      <span class="program-user-write">write request</span><svg class="program-flow-arrow" viewBox="0 0 28 16" aria-hidden="true" focusable="false"><path d="M2 8h23m-7-6 7 6-7 6"/></svg><span>Perform write</span>
      <span class="program-user-return">Return to user instruction</span><svg class="program-flow-arrow" viewBox="0 0 28 16" aria-hidden="true" focusable="false"><path d="M26 8H3m7-6-7 6 7 6"/></svg><span>Return value</span>
      <span class="program-user-exit">exit request</span><svg class="program-flow-arrow" viewBox="0 0 28 16" aria-hidden="true" focusable="false"><path d="M2 8h23m-7-6 7 6-7 6"/></svg><span>Finish process; no user return</span>
    </div>
    <p>Arrows explain the direction of requests and return; kernel internals are not observed here. Highlighting indicates an observed user pause, not an observed kernel state.</p>
  </figure>
<section class="lesson-explanation" aria-labelledby="program-reading-heading"><h2 id="program-reading-heading">Read the complete program</h2>${paragraphs(lesson.before.slice(1))}</section>
` : ""} ${independent ? independentProgramPractice(lesson,"debug") : `<section class="lesson-explanation" aria-labelledby="explanation-heading"><h2 id="explanation-heading">What the instructions do</h2>${paragraphs(lesson.explanation)}</section>
 ${numberReadings && lesson.chapterDrafts.comparison ? numberPracticeMarkup(lesson,"comparison") : ""}
 ${`<section id="experiment" class="next-step"><div><h2>Change it and run again</h2><p>${inline(lesson.experiment.task)}</p><details><summary>A hint</summary><p>${inline(lesson.experiment.hint)}</p></details>${opening ? '<p><a href="#workbench">Back to the editor</a></p>' : ""}</div></section>`}
 ${lesson.workedCases ? `<section class="next-step" id="arithmetic-worked-cases"><div><h2>Compare the cases</h2>${caseTable(lesson.workedCases.columns,lesson.workedCases.rows,lesson.ecallWriteReference?"Expected user write result":lesson.asciiReference?"Expected output bytes and count":lesson.loopLabel?"Expected sums":lesson.branchReference?"Expected branch paths and readings":lesson.arithmeticMode==="jump"?"Expected jump results":lesson.chapterFourMemory?"Expected memory and register readings":"Expected arithmetic readings",lesson.chapterFourMemory&&lesson.workedCases.columns.length>5?"chapter4-wide":lesson.arithmeticMode)}</div></section>` : ""}
 ${lesson.followups?.map((item,index)=>`<section class="next-step" id="arithmetic-followup-${index+1}"><div><h2>${inline(item.title)}</h2><p>${inline(item.task)}</p><details><summary>A hint</summary><p>${inline(item.hint)}</p></details><p><a href="#workbench">Back to the editor</a></p></div></section>`).join("")??""}
 ${lesson.fpReference ? fpPracticeMarkup(lesson)+(lesson.fpConceptual??"") : lesson.typedPortReference ? portPracticeMarkup(lesson) : lesson.statsReference ? statsPracticeMarkup(lesson) : lesson.assessmentWorksheet ? worksheetPracticeMarkup(lesson) : lesson.baremetalReference ? `<section class="next-step" id="baremetal-cases"><div><h2>Compare the cases</h2>${caseTable(lesson.caseColumns,lesson.cases,typedBaremetalObservation(lesson)?"Supported ordinary cases":lesson.trapReference?"Expected preserved register":"Expected serial byte counts")}</div></section>` : numberReadings ? (lesson.asciiReference || lesson.algorithmHints || lesson.chapterFourMemory || lesson.callStackReference || lesson.projectReference ? numberPracticeMarkup(lesson) : numberPracticeMarkup(lesson,"exercise") + (lesson.chapterDrafts.elapsed ? numberPracticeMarkup(lesson,"elapsed") : "") + Object.entries(lesson.chapterDrafts).filter(([,d])=>d.objectiveFollowup).map(([key])=>numberPracticeMarkup(lesson,key)).join("")) : lesson.challenge ? `<details id="challenge" class="challenge-section"><summary>Optional exercise <span>Practise on fresh inputs</span></summary><div id="exercise-preview" class="exercise-body"><p id="exercise-task">${inline(lesson.challenge.task)}</p><p>Load exercise opens your exercise draft or its starter. Return to example brings back your separate example draft.</p><button id="start-challenge">Load exercise</button></div></details>` : `<section id="independent-task" class="next-step"><div><h2>${opening ? "Practical check" : "Write your own program"}</h2><ol>${lesson.independentTask.map((step) => `<li>${inline(step)}</li>`).join("")}</ol>${lesson.openingTakeaway?`<p><strong>Takeaway:</strong> ${inline(lesson.openingTakeaway)}</p>`:""}${opening ? '<p><a href="#workbench">Back to the editor</a></p>' : ""}</div></section>`}`}
 ${lesson.afterActivities ? `<section class="lesson-explanation" id="after-activities"><h2>Alignment, bounds and accessibility</h2>${paragraphs(lesson.afterActivities)}</section>` : ""}${lesson.bootTransfer ? `<section id="boot-transfer" class="lesson-explanation">
 <h2>Boot in QEMU</h2>
 <p>${inline(lesson.bootTransfer.qemuIntro)}</p>
 <pre><code>${escape(lesson.bootTransfer.qemuCommand)}</code></pre>
 <p>${inline(lesson.bootTransfer.qemuCheck)} <a href="../../course/bare-metal.ld" download>Download the linker script</a>.</p>
 <h2>Run it on a Raspberry Pi Pico 2</h2>
 <p>${inline(lesson.bootTransfer.board)}</p>
 <p><a href="../../pico2/trip-archive.html">Open the historical Pico 2 trip archive</a></p>
 </section>` : ""}
 ${lesson.c ? `<details id="lesson-c-intent" class="explanation"><summary>Compare the C intent</summary><p>The C expresses the starter’s intent. The assembly was written for this lesson.</p><div class="paired-listing"><div><h3>C intent</h3><pre>${escape(lesson.c)}</pre></div><div><h3>Starter assembly</h3><pre id="c-intent-assembly">${escape(lesson.starter)}</pre></div></div></details>` : ""}
 ${["carry-overflow","word-results"].includes(lesson.id)?'<p class="optional-guide">Optional conceptual transfer: <a href="../../using-the-workbench/#arm-comparison">Compare AArch64 and RV64</a>.</p>':""}
 ${["record-layout","argument-return-convention"].includes(lesson.id)?'<p class="optional-guide">Optional independent transfer: <a href="../../playground/#optional-record-transfer">Select records and scale the total in the Playground</a>.</p>':""}
 ${lesson.id==="port-statistics"?'<p class="optional-guide">External own port: <a href="../../using-the-workbench/#own-port-debugger">Verify your own exported ELF at inspect_result</a>. Optional separate external transfer: <a href="../../using-the-workbench/#optional-baremetal-readings">Filter readings and print a decimal total</a>.</p>':""}
 ${lesson.id==="c-assembly-interoperability"?'<p class="optional-guide">Continue defined unsigned C range checks in <a href="../mixed-project-repair/#chapter-saturationPolicy">6.7 saturation policy</a>.</p>':""}
 ${lesson.id==="loop-sum"?'<p class="optional-guide">Compare the ordinary zero-count path in <a href="../debug-statistics/">14.3</a>.</p>':""}
 ${machine||instructionLesson?programResourcesMarkup(lesson):""}${machine||instructionLesson?`<details class="explanation resource-row opening-extra">${resourceSummary(machine?"Register names, widths and machine parts":"Browser build: files and instruction encodings",machine?"book":"code")}<div class="explanation-body">${paragraphs(lesson.openingDetail)}`:""}${instructionLesson ? ` <figure class="instruction-build-path">
  <figcaption>Browser build: from assembly source to a loaded program</figcaption>
  <ol>
    <li><strong>Source text</strong><p>The assembly text you edit.</p><svg class="instruction-path-arrow" aria-hidden="true" focusable="false" viewBox="0 0 28 16"><path d="M2 8h23m-7-6 7 6-7 6"/></svg></li>
    <li><strong>Object file</strong><p>Assembler output.</p><code id="instruction-object">—</code><svg class="instruction-path-arrow" aria-hidden="true" focusable="false" viewBox="0 0 28 16"><path d="M2 8h23m-7-6 7 6-7 6"/></svg></li>
    <li><strong>Linked executable</strong><p>The linker’s Executable and Linkable Format (ELF) output.</p><code id="instruction-elf">—</code><svg class="instruction-path-arrow" aria-hidden="true" focusable="false" viewBox="0 0 28 16"><path d="M2 8h23m-7-6 7 6-7 6"/></svg></li>
    <li><strong>Loaded process</strong><p>The xv6 loader loads the executable and starts it at its entry address.</p><code id="instruction-entry">—</code></li>
  </ol>
 </figure>\n` : ""}${machine||instructionLesson?"</div></details>":programResourcesMarkup(lesson)}
 <details id="lesson-references" class="explanation resource-row">${resourceSummary("References", "book", escape([...new Set([...lesson.references, "assembler"])].map((key) => REFERENCES[key][0]).join(" · ")))}<ul>${sourceReferences(lesson)}<li><a href="../../NOTICE.md">Runtime, source and licensing record</a></li></ul></details></section>
 <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>${adjacent(lesson.id)}
 </main></div>`;
  const dir = new URL(`lessons/${lesson.id}/`, root);
  await mkdir(dir, { recursive: true });
  const payload = JSON.stringify(lesson).replaceAll("<", "\\u003c");
  await writeFile(
    new URL("index.html", dir),
    document(courseNavigation.label(lesson.id), body, {
      composition, asciiComposition:xiProgram(lesson),
      ...(lesson.id==="two-harts-shared-word"?{script:"../../course/shared-counter-reference-page.js"}:{}),
      styles:
        lesson.baremetalReference ? ["../../course/machine-state.css","../../course/reference-workbench.css","../../course/project-reference.css"] : numberReadings ? ["../../course/machine-state.css", "../../course/source-folding.css", "../../course/number-readings.css", ...(lesson.statsReference?["../../course/array-statistics.css"]:[]), ...(xiProgram(lesson)?["../../course/ascii-output.css","../../course/chapter11-classification.css"]:[]), ...(lesson.elfStackReference?["../../course/elf-stack-observation.css"]:[]), ...(lesson.referenceShell?["../../course/reference-workbench.css"]:[]), ...(lesson.fpReference?["../../course/fp-reference.css","../../course/floating-reference.css"]:[]), ...(lesson.branchReference?["../../course/branch-reference.css"]:[]), ...(lesson.encodingMode?["../../course/encoding.css"]:[]), ...(lesson.inspectObject?["../../course/pseudo-link.css"]:[]), ...(lesson.fetchModel?["../../course/fetch-observation.css"]:[]), ...(lesson.datapathModel?["../../course/datapath-observation.css"]:[]), ...(lesson.multicycleModel?["../../course/multicycle-observation.css"]:[]), ...((lesson.memoryReference||lesson.chapterFourMemory)?["../../course/ldst-reference.css"]:[]), ...(lesson.callStackReference?["../../course/call-stack-reference.css"]:[]), ...(lesson.projectReference?["../../course/project-reference.css"]:[]), ...(lesson.id==="two-harts-shared-word"?["../../course/ordering-reference.css","../../course/shared-counter-reference.css"]:[]), ...(lesson.loopTrace?["../../course/loop-decode-observation.css"]:[])] : independent ? ["../../course/machine-state.css", "../../course/source-instructions.css", "../../course/independent-program.css", "../../course/reference-workbench.css"] : focus ? ["../../course/machine-state.css", "../../course/source-instructions.css", "../../course/source-folding.css", "../../course/reference-workbench.css"] : addReference ? ["../../course/machine-state.css", "../../course/add-reference.css", "../../course/reference-workbench.css"] : programStructure ? ["../../course/machine-state.css", "../../course/program-structure.css", "../../course/reference-workbench.css"] : instructionLesson ? ["../../course/machine-state.css", "../../course/source-instructions.css", "../../course/reference-workbench.css"] : machine ? ["../../course/machine-state.css", "../../course/reference-workbench.css"] : [],
      data: `<script type="application/json" id="lesson-data">${payload}</script>`,
    }),
  );
  if (!independent) await writeFile(
    new URL(lesson.language === "c" ? "lesson.c" : "lesson.s", dir),
    lesson.starter,
  );
}
const transferDir = new URL(`lessons/${transferLesson.id}/`, root);
await mkdir(transferDir, { recursive: true });
await writeFile(new URL("index.html", transferDir), document(courseNavigation.label(transferLesson.id),
  programTransferMarkup({...transferLesson,title:courseNavigation.label(transferLesson.id)}, courseNavigation.neighbors(transferLesson.id).previous, courseNavigation.navigation(transferLesson.id), adjacent(transferLesson.id)), {
    script: "../../course/program-transfer.js",
    styles: ["../../course/program-transfer.css"],
    composition: true,
  }));
await writeFile(new URL("sum.s", transferDir), independentLesson.referenceSource);
const linkerScript = await readFile(new URL("course/user.ld", root), "utf8");
const transferReadme = await readFile(new URL("../content/opening/xv6-reference-readme.txt", import.meta.url), "utf8");
const transferBundle = sourceZip({
  "sum.s": independentLesson.referenceSource,
  "user.ld": linkerScript,
  "README.txt": transferReadme,
  "prepare-xv6-image.mjs": await readFile(new URL("../content/opening/prepare-xv6-image.mjs", import.meta.url), "utf8"),
  "filesystem.mjs": await readFile(new URL("filesystem.js", root), "utf8"),
  "LICENSE-xv6-lab.txt": await readFile(new URL("vendor/LICENSE-xv6-lab", root), "utf8"),
});
await writeFile(new URL("xv6-reference.zip", transferDir), new Uint8Array(await transferBundle.arrayBuffer()));
const helloTemplate = await readFile(new URL("../content/opening/hello-world.html", import.meta.url), "utf8");
const helloContext = { ...openingLesson, kind: "program", language: "asm",
  starter: await readFile(new URL("hello.s", root), "utf8"), sourceName: "hello.s",
  observe: [], result: "a0", data: [], ui: { stack: false, signed: false, hex: false },
  referenceShell: "output", referenceComposition: true };
const helloPico = picoCompanionMarkup("hello-world", picoCompanions["hello-world"], "../../", {opening:true});
const helloWorkbench = workbenchMarkup(helloContext, { identity:toolCopy.identity, feedback:toolCopy.lessonFeedback, picoControls:{inline:helloPico.buttons, inlineFeedback:helloPico.feedback} }).replace(/^[ \t]+$/gm, "");
// The authored opening page supplies teaching copy; the one common controller
// supplies its actual editable, output-only code workbench.
const helloCommonPage = helloTemplate
  .replaceAll(escape(openingLesson.title), escape(courseNavigation.label(openingLesson.id)))
  .replace('<!-- hello-workbench -->', helloWorkbench)
  .replace('<!-- learning-check -->', inline(learningDesign['hello-world'].check))
  .replace('<!-- opening-pico -->', helloPico.resources)
  .replace('<!-- hello-resources -->', programResourcesMarkup(helloContext))
  .replace('<!-- hello-help-summary -->', resourceSummary("Browser build, limits and debugging tools","guide"))
  .replace('<!-- hello-reference-summary -->', resourceSummary("References, source and licences","book"))
  .replace('</body>', `<script type="application/json" id="lesson-data">${JSON.stringify(helloContext).replaceAll("<", "\\u003c")}</script></body>`);
await writeFile(new URL("lessons/hello-world/index.html", root),
  helloCommonPage.replace("<!-- course-navigation -->", courseNavigation.navigation(openingLesson.id))
    .replace("<!-- lesson-navigation -->", adjacent(openingLesson.id)));
async function softwareComparison(lesson){
 const info=comparisonManifest[lesson.id];
 if(!info)return null;
 const starter=await comparisonSource(lesson.id);
 const regs=info.outputs.map(o=>o.register);
 return {...lesson,kind:"program",language:"asm",starter,observe:regs,result:regs.at(-1),referenceShell:"result",referenceComposition:true,chapterResultLabel:"inspect_result",numberReadings:"arithmetic",ui:{stack:false,signed:true,hex:true},data:[],references:["integer","rv64"],softwareComparison:true};
}
function softwareComparisonMarkup(lesson){
 if(!lesson)return "";
 return `<section class="next-step"><div><h2>Optional: execute the software model</h2><p>${escape(comparisonManifest[lesson.id].scope)} Run to result and read ${escape(comparisonManifest[lesson.id].outputs.map(o=>o.register+" ("+o.label+")").join(", "))}. Compile for Pico 2 to see the same selected readings over USB serial. These are software results, not hardware measurements.</p></div></section>${workbenchMarkup(lesson,{identity:toolCopy.identity,feedback:toolCopy.lessonFeedback})}${programResourcesMarkup(lesson)}<details id="lesson-references" class="explanation resource-row"><summary>Program references</summary><ul>${sourceReferences(lesson)}</ul></details></section>`;
}
for(const lesson of chapterSeven){
 const optional=lesson.kind!=="program"?await softwareComparison(lesson):null;
 const program=lesson.kind==="program", pipeline=lesson.model.type==="pipeline";
 const actual=program?workbenchMarkup(lesson,{
  identity:toolCopy.identity,feedback:toolCopy.lessonFeedback,
  sourceControls:pipeline?chapterSourceControls(lesson):"",
  liveSummary:pipeline?"":liveStepSummaryMarkup("performance"),
  overview:`<section id="number-observation" class="number-observation compact-register-observation" aria-labelledby="number-observation-heading">
   <h2 id="number-observation-heading">Actual browser execution</h2><p id="number-observation-status" role="status">Choose ${pipeline?"Run to result":"Start debugging"} to observe the current source.</p>
   <div class="number-registers">${lesson.observe.map(reg=>`<div class="number-register" data-number-register="${escape(reg)}"><div class="compact-reading"><strong><code>${escape(reg)}</code></strong><span>${pipeline?"Unsigned":"Signed"} <code data-read="${pipeline?"unsigned":"signed"}">—</code></span></div></div>`).join("")}</div>
   <p>Actual paused browser register values, not hardware timing. Continue finishes the browser run.</p></section>`
 }):"";
 const sourceResources=program?programResourcesMarkup(lesson)+`<details id="lesson-references" class="explanation resource-row"><summary>References</summary><ul>${sourceReferences(lesson)}</ul></details></section>`:"";
 const context=pipeline?"A five-stage pipeline overlaps independent instructions. One model cycle per stage; one new instruction can enter per cycle.":lesson.model.type==="cache-mapping"?"Compare one versus two slots per set with exact least-recently-used (LRU) eviction.":lesson.summary;
 const tasks={
  "clock-latency-throughput":"Start debugging. Step four instructions to inspect_result. Use the captured count below.",
  "data-hazards-forwarding":"Start debugging at load_begin. Step the LD and two ADDs to inspect_result.",
  "control-hazards-flush":"Start debugging at loop. Step to inspect_result; use loop count 1–8.",
  "sequential-strided-arrays":"Start debugging at loop. Step to inspect_result; keep count 4, stride 8/16/32.",
  "superscalar-renaming-ooo":"Start debugging at begin. Step four body instructions to inspect_result.",
  "integrated-performance-comparison":"Debug the four-load loop (stride 8/16/32). Step to inspect_result, repair SUB to ADD and recapture."
 };
 const task=pipeline?"Run to result and inspect actual t0–t3 (3, 4, 5, 6). The model below is separate.":tasks[lesson.id];
 const manualChoices=program&&!pipeline?(lesson.chapterDrafts.reference?chapterSourceControls(lesson):`<details class="explanation performance-manual"><summary>Manual breakpoint choices</summary>${chapterSourceControls(lesson)}</details>`):"";
 const body=`<div class="course-layout"><main id="main" class="machine-lesson ${program?"performance-pipeline":"performance-cache"}${program&&!pipeline?" performance-trace-lesson":""}">${courseNavigation.navigation(lesson.id)}
  <div class="intro"><h1>${escape(courseNavigation.label(lesson.id))}</h1></div>${["integrated-performance-comparison","cache-write-policies"].includes(lesson.id)?"":`<section class="reference-introduction" aria-label="Context"><div class="reference-introduction-copy"><p>${escape(context)}</p></div></section>`}
  ${program?`<p class="reference-first-action">${inline(task)}</p>`:""}${actual}
  ${manualChoices}
  ${program?traceCaptureMarkup(lesson):""}
  ${program?(pipeline?pipelineMarkup(lesson):tracePerformanceMarkup(lesson)):purePerformanceMarkup(lesson)}
  <details class="explanation"><summary>Read the model explanation</summary>${paragraphs(lesson.before)}${program?paragraphs([lesson.firstRun,lesson.firstObservation]):""}</details>
  <section class="next-step"><div><h2>Change it and compare</h2><p>${inline(lesson.experiment.task)}</p><details><summary>A hint</summary><p>${inline(lesson.experiment.hint)}</p></details>
  ${lesson.experiment.selfCheck?`<section id="performance-self-check" aria-labelledby="performance-self-check-heading"><h3 id="performance-self-check-heading">Check your work</h3><ol>${lesson.experiment.selfCheck.map(criterion=>`<li>${escape(criterion)}</li>`).join("")}</ol></section>`:""}${lesson.model.caseColumns&&lesson.model.cases?`<div class="performance-case-region" role="region" aria-label="Conceptual and actual comparison cases" tabindex="0">${caseTable(lesson.model.caseColumns,lesson.model.cases.map(row=>row.map(v=>Array.isArray(v)?v.join(", "):String(v))),"Conceptual / actual comparison as labelled")}</div>`:""}
  ${lesson.actualExecution?.caseColumns?`<div class="performance-case-region" role="region" aria-label="Expected actual register readings" tabindex="0">${caseTable(lesson.actualExecution.caseColumns,lesson.actualExecution.cases,"Expected actual register readings")}</div>`:""}
  ${Object.keys(lesson.chapterDrafts??{}).length?numberPracticeMarkup(lesson):""}
  ${program?'<a href="#workbench">Return to the actual program</a>':""}</div></section>${sourceResources}${softwareComparisonMarkup(optional)}
  <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>${adjacent(lesson.id)}</main></div>`;
 const dir=new URL(`lessons/${lesson.id}/`,root);
 await mkdir(dir,{recursive:true});
 await writeFile(new URL("index.html",dir),document(courseNavigation.label(lesson.id),body,{
  composition:true,script:program?"../../course/pipeline-reference-page.js":optional?"../../course/lesson.js":"../../course/cache-reference-page.js",
  styles:["../../course/performance-reference.css",...(program||optional?["../../course/number-readings.css","../../course/reference-workbench.css"]:[])],
  data:`<script type="application/json" id="lesson-data">${JSON.stringify(optional??lesson).replaceAll("<","\\u003c")}</script>`
 }));
 if(program)await writeFile(new URL("lesson.s",dir),lesson.starter);
}
for(const lesson of localOrdering){
 const optional=await softwareComparison(lesson);
 const context=lesson.id==="rvwmo-message-passing"
  ?"Conceptual model, not a CPU run. H0 writes data then flag. H1 reads data only if flag=1."
  :"Conceptual model, not a CPU run. Coherence orders each address, not all addresses.";
 const message=lesson.id==="rvwmo-message-passing"?await (async()=>{
  const dir=new URL("../content/chapter-10/rvwmo-message-passing/",import.meta.url);
  const files=await Promise.all(["lesson.s","lab.ld"].map(async name=>({name,source:await readFile(new URL(name,dir),"utf8")})));
  const starter=files[0].source;
  await writeFile(new URL("lessons/rvwmo-message-passing/lesson.s",root),starter);
  return {...lesson,kind:"program",language:"asm",starter,target:"bare-metal",memory:"data",foldSource:false,referenceShell:"result",projectReference:true,hartPairReference:true,numberReadings:"arithmetic",chapterResultLabel:"inspect_result",observe:["s0","t2"],result:"t2",chapterDrafts:{},references:["rv64","qemu-virt"],projectDrafts:{explore:{entry:"lesson.s",files,boundaries:[],debugLabels:["_start"],results:["t2"],dataLabels:["payload","flag","received","done"],artifactFocus:"elf",buildOptions:{target:"bare-metal",hartCount:2,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}}}};
 })():null;
 const activity=message?`<section class="next-step"><div><h2>Optional: run the ordered case</h2><p>Hart 0 writes the payload, fences, then sets the flag. Hart 1 waits for the flag, fences, then reads the payload. Change MESSAGE to 42, -7 or 99. Predict received value, then run here or build for Pico 2. Compare only when both completion words are 1. The browser reports the received value and completion words, not a trace of all flag/payload accesses. This finite run does not prove the memory model or demonstrate a weak outcome.</p></div></section>${workbenchMarkup(message,{identity:toolCopy.identity,feedback:toolCopy.lessonFeedback,overview:projectReferenceMarkup(message),sourceControls:chapterSourceControls(message),liveSummary:liveStepSummaryMarkup("encoding").replace('<a href="#number-observation">','<label id="pair-select-label" hidden>Inspect hart <select id="pair-hart-select" disabled><option value="0">Hart 0</option><option value="1">Hart 1</option></select></label><a href="#number-observation">')})}${programResourcesMarkup(message)}<details id="lesson-references" class="explanation resource-row"><summary>Program references</summary><ul>${sourceReferences(message)}</ul></details></section>`:"";
 const body=`<div class="course-layout"><main id="main" class="machine-lesson performance-cache ordering-lesson">${courseNavigation.navigation(lesson.id)}
  <div class="intro"><h1>${escape(courseNavigation.label(lesson.id))}</h1></div>
  <p class="ordering-limit">${escape(context)}</p>
  ${orderingMarkup(lesson)}
  ${activity}${softwareComparisonMarkup(optional)}
  <details class="explanation"><summary>Change it and compare</summary><p>${inline(lesson.experiment.task)}</p><p>${inline(lesson.experiment.hint)}</p><ul>${lesson.referenceVersions.map(ref=>`<li><a href="${escape(ref.url)}">${escape(ref.title)}</a></li>`).join("")}</ul></details>
  <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>
  ${adjacent(lesson.id)}</main></div>`;
 await writeFile(new URL("lessons/"+lesson.id+"/index.html",root),document(courseNavigation.label(lesson.id),body,{
  composition:true,script:message||optional?"../../course/lesson.js":"../../course/ordering-reference-page.js",styles:["../../course/performance-reference.css","../../course/ordering-reference.css",...(message||optional?["../../course/reference-workbench.css","../../course/number-readings.css"]:[])],
  data:`<script type="application/json" id="lesson-data">${JSON.stringify(message??optional??lesson).replaceAll("<","\\u003c")}</script>`
 }));
}
for(const lesson of chapterEight.filter(l=>!l.fpReference)){
 const midpoint=lesson.id==="precision-binary64-rounding";
 const fields=lesson.id==="read-binary32"||midpoint ? {...lesson,kind:"program",language:"asm",starter:await fpRead(midpoint?"binary64-midpoint-integer.s":"read-binary32-fields.s"),observe:midpoint?["t2","t3","t4"]:["t1","t2","t3"],result:midpoint?"t4":"t3",referenceShell:"result",referenceComposition:true,fpConceptual:true,chapterResultLabel:"inspect_result",numberReadings:"arithmetic",ui:{stack:false,signed:true,hex:true},data:[],references:["integer","rv64"]} : null;
 const fieldActivity=fields? `<section class="next-step"><div>${midpoint?"<h2>Optional: decide a positive midpoint tie with integers</h2><p>LOW is the lower binary64 encoding’s low word, not a floating number. The exact midpoint is that represented value plus 2^-53. For the starter even tie in RNE, predict no increment. Try the odd tie (LOW=1); predict the increment and rounded low word in RNE or RUP. Choose Inspect registers and read t2 and t4 in hex; join their last eight digits each. t3 is the increment, 0 or 1. MODE chooses software branches, not frm. This is only the positive tie illustration, not F/D execution or flags.</p>":"<h2>Optional: extract the fields with integer instructions</h2><p>Change the raw hexadecimal literal. Predict sign (t1), exponent (t2) and fraction bits (t3), then Run to result or build for Pico 2. Enter the same pattern in the model above to interpret it. This does not execute floating-point instructions.</p>"}</div></section>${workbenchMarkup(fields,{identity:toolCopy.identity,feedback:toolCopy.lessonFeedback})}${programResourcesMarkup(fields)}<details id="lesson-references" class="explanation resource-row"><summary>Program references</summary><ul>${sourceReferences(fields)}</ul></details></section>`:"";
 const body=`<div class="course-layout"><main id="main" class="machine-lesson">${courseNavigation.navigation(lesson.id)}
 <div class="intro"><h1>${escape(courseNavigation.label(lesson.id))}</h1></div>
 <section class="reference-introduction" aria-label="Conceptual model"><div class="reference-introduction-copy"><p>${escape(lesson.summary)} — no CPU execution.</p></div></section>
 ${floatingReferenceMarkup(lesson)}
 <details class="explanation"><summary>Read the representation explanation</summary>${paragraphs(lesson.before)}</details>
 <section class="next-step"><div><h2>Try it</h2><p>${escape(lesson.experiment.task)}</p><details><summary>Hint</summary><p>${escape(lesson.experiment.hint)}</p></details></div></section>
 ${fieldActivity}
 <details class="explanation resource-row"><summary>References</summary><ul>${lesson.referenceVersions.map(r=>"<li><a href=\""+escape(r.url)+"\">"+escape(r.title)+"</a></li>").join("")}</ul></details>
 <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>${adjacent(lesson.id)}</main></div>`;
 await writeFile(new URL("lessons/"+lesson.id+"/index.html",root),document(courseNavigation.label(lesson.id),body,{composition:true,script:fields?"../../course/lesson.js":"../../course/floating-reference-page.js",styles:["../../course/floating-reference.css",...(fields?["../../course/reference-workbench.css","../../course/number-readings.css"]:[])],data:`<script type="application/json" id="lesson-data">${JSON.stringify(fields??lesson).replaceAll("<","\\u003c")}</script>`}));
}
for(const lesson of chapterNine.filter(lesson=>!lesson.externalOnly)){
 const actual=workbenchMarkup(lesson,{identity:toolCopy.identity,feedback:toolCopy.lessonFeedback,
  liveSummary:liveStepSummaryMarkup("mixed-width"),overview:mixedWidthMarkup()});
 const body=`<div class="course-layout"><main id="main" class="machine-lesson">${courseNavigation.navigation(lesson.id)}
 <div class="intro"><h1>${escape(courseNavigation.label(lesson.id))}</h1></div>
 ${mixedWidthIntroMarkup()}
 ${actual}${chapterSourceControls(lesson)}
 <section class="next-step"><div><h2>Edit and compare</h2>${paragraphs(lesson.before.slice(1))}<p>${inline(lesson.firstObservation)}</p>
 <p>Change the three immediate inputs in the complete program and repeat the actual steps. Compare these expected readings.</p>
 ${caseTable(lesson.caseColumns,lesson.cases,"Fresh inputs and expected t0")}
 ${numberPracticeMarkup(lesson)}<p><a href="#workbench">Return to the workbench</a></p></div></section>
 <details class="explanation"><summary>Instruction boundaries</summary>${paragraphs(lesson.before.slice(0,1))}<p>${inline(lesson.experiment.hint)}</p></details>
 ${programResourcesMarkup(lesson)}<details id="lesson-references" class="explanation resource-row"><summary>References</summary><ul>${lesson.referenceVersions.map(r=>`<li><a href="${escape(r.url)}">${escape(r.title)}</a></li>`).join("")}</ul></details></section>
 <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>${adjacent(lesson.id)}</main></div>`;
 await writeFile(new URL("index.html",mixedDir),document(courseNavigation.label(lesson.id),body,{composition:true,script:"../../course/lesson.js",
 styles:["../../course/machine-state.css","../../course/number-readings.css","../../course/reference-workbench.css","../../course/mixed-width-observation.css"],
 data:`<script type="application/json" id="lesson-data">${JSON.stringify(lesson).replaceAll("<","\\u003c")}</script>`}));
 await writeFile(new URL("lesson.s",mixedDir),lesson.starter);
}
for(const lesson of chapterNine.filter(lesson=>lesson.externalOnly)){
 const dir=new URL("lessons/"+lesson.id+"/",root);
 const body=`<div class="course-layout"><main id="main" class="machine-lesson external-isa-lesson">${courseNavigation.navigation(lesson.id)}
 <div class="intro"><h1>${escape(courseNavigation.label(lesson.id))}</h1></div>
 ${externalLessonMarkup(lesson,externalIXObservations,picoCompanionMarkup(lesson.id,picoCompanions[lesson.id]))}
 <section class="next-step" aria-label="Explanation"><div><h2>How it works</h2>${paragraphs(lesson.before)}</div></section>
 <details id="lesson-references" class="explanation resource-row"><summary>References</summary><ul>${lesson.referenceVersions.map(r=>`<li><a href="${escape(r.url)}">${escape(r.title)}</a></li>`).join("")}</ul></details>
 <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>${adjacent(lesson.id)}</main></div>`;
 await writeFile(new URL("index.html",dir),document(courseNavigation.label(lesson.id),body,{composition:true,script:"../../course/external-isa-reference.js",
 styles:["../../course/external-isa-reference.css"],
 data:`<script type="application/json" id="external-lesson-data">${JSON.stringify(lesson).replaceAll("<","\\u003c")}</script>`}));
 // Expose the same canonical complete Linux starter as the default source.
 await writeFile(new URL("lesson.s",dir),lesson.externalDrafts.explore.source);
}
for(const lesson of localTlb){
 const optional=await softwareComparison(lesson);
 const body=`<div class="course-layout"><main id="main" class="machine-lesson tlb-lesson">${courseNavigation.navigation(lesson.id)}
 <div class="intro"><h1>${escape(courseNavigation.label(lesson.id))}</h1></div>
 <p class="tlb-context">A TLB caches page translations. Two entries for 4 KiB pages, least-recently-used (LRU). Model counters, not hardware measurements.</p>
 ${tlbMarkup(lesson)}
 <details class="explanation"><summary>What the model means</summary><p>TLB means translation lookaside buffer. This fully associative model can hold any two of its fixed translations. A hit becomes newest; a full miss replaces the oldest.</p>${paragraphs(lesson.before)}<p>${inline(lesson.experiment.task)}</p><p>${inline(lesson.experiment.hint)}</p><ul>${lesson.referenceVersions.map(ref=>`<li><a href="${escape(ref.url)}">${escape(ref.title)}</a></li>`).join("")}</ul></details>
 ${softwareComparisonMarkup(optional)}
 <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>
 ${adjacent(lesson.id)}</main></div>`;
 await writeFile(new URL("index.html",tlbDir),document(courseNavigation.label(lesson.id),body,{
  composition:true,script:"../../course/lesson.js",styles:["../../course/tlb-reference.css","../../course/reference-workbench.css","../../course/number-readings.css"],
  data:`<script type="application/json" id="lesson-data">${JSON.stringify(optional??lesson).replaceAll("<","\\u003c")}</script>`
 }));
}
for(const lesson of localSv39){
 const optional=await softwareComparison(lesson);
 const body=`<div class="course-layout"><main id="main" class="machine-lesson tlb-lesson">${courseNavigation.navigation(lesson.id)}
 <div class="intro"><h1>${escape(courseNavigation.label(lesson.id))}</h1></div>
 <p class="tlb-context">Conceptual page table, not actual guest. Three 9-bit indices and a 12-bit byte offset.</p>
 ${positiveWalkMarkup(lesson.model)}
 <details class="explanation"><summary>What the model means</summary>${paragraphs(lesson.before)}<p>The model uses a fixed 4 KiB leaf; Sv39 also supports larger pages, not modelled here. The authored table entries contain V, and the leaf has these illustrative flags: ${escape(lesson.model.leafFlags.join(", "))}. This is not a memory-access or permission test.</p><ul>${lesson.referenceVersions.map(ref=>`<li><a href="${escape(ref.url)}">${escape(ref.title)}</a></li>`).join("")}</ul></details>
 ${softwareComparisonMarkup(optional)}
 <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>
 ${adjacent(lesson.id)}</main></div>`;
 await writeFile(new URL("index.html",walkDir),document(courseNavigation.label(lesson.id),body,{
  composition:true,script:"../../course/lesson.js",styles:["../../course/tlb-reference.css","../../course/sv39-positive-reference.css"],
  data:`<script type="application/json" id="lesson-data">${JSON.stringify(optional??lesson).replaceAll("<","\\u003c")}</script>`
 }));
}
if(hostChapter){
 const notices=Object.fromEntries(await Promise.all(["GCC-GPL-3.txt","GCC-runtime-exception.txt","Newlib-LICENSE.txt","Pico-SDK-LICENSE.txt","Pico-printf-MIT.txt","Picotool-LICENSE.txt"].map(async n=>[n,await readFile(new URL("../firmware/pico2-led/licenses/"+n,import.meta.url),"utf8")])));
 notices["LICENSE.txt"]=await readFile(new URL("../LICENSE",import.meta.url),"utf8");
 for(const unit of hostChapter.units){
  const dir=new URL("lessons/"+unit.id+"/",root),lesson=hostProjectLesson(unit);
  await writeFile(new URL("license-notices.zip",dir),new Uint8Array(await sourceZip(notices).arrayBuffer()));
  for(const [name,checker] of [["sum",unit.checker],["decimal",unit.decimalFollowUp?.checker]]){
   if(!checker)continue;
   const contents=Object.fromEntries(checker.files.map(f=>[f.name,f.source]));
   await writeFile(new URL(name+"-checker.zip",dir),new Uint8Array(await sourceZip(contents).arrayBuffer()));
  }
  const body=chapter13HostMarkup(unit,hostChapter,courseNavigation.navigation(unit.id),adjacent(unit.id),picoCoverage.find(row=>row.id===unit.id)?.observation,picoCompanions[unit.id]);
  await writeFile(new URL("index.html",dir),document(courseNavigation.label(lesson.id),body,{script:"../../course/host-project-page.js",styles:["../../course/host-project-reference.css"],composition:true,
   data:`<script type="application/json" id="lesson-data">${JSON.stringify(lesson).replaceAll("<","\\u003c")}</script>`}));
 }
}
const courseContents = courseNavigation.contents();
const home = `<main id="main" class="course-home"><section class="intro home-hero"><div class="home-hero-copy"><h1>Learn <span class="architecture-name">RISC-V</span> assembly by running it.</h1><p>Run complete RISC-V programs in your browser. Build the same source for Pico 2 where available; no board required.</p><h2>Before you start</h2><p>You should know basic C, including variables, if statements, loops, functions and arrays. You can read small binary numbers using place values. No assembly, hexadecimal, two’s complement or pointers are assumed. <a href="https://snowch.github.io/bit-lab/">Bit Lab</a> offers an optional binary refresher.</p><a class="primary home-start" href="./lessons/${courseNavigation.catalogue[0].id}/">Start the course →</a></div><div class="home-hero-art"><img src="./assets/riscv-hero.webp" alt="" width="1536" height="1024" fetchpriority="high" decoding="async"></div></section>${courseContents}<section class="course-introduction"><p><a href="./playground/">${escape(playgroundCopy.links.homeLabel)}</a> · ${escape(playgroundCopy.links.homeDescription)}</p><p>Optional guide: <a href="./using-the-workbench/">Using the workbench</a> · <a href="./using-the-workbench/#arm-comparison">Compare Arm and RISC-V</a>.</p><h2>Registers hold bits. Instructions decide what they mean.</h2><p>Start with a complete program in Chapter 1. Predict a result, run or step the code, and inspect actual observations. Follow the fourteen canonical chapters through complete editable source, actual scoped observations, and explicitly labelled conceptual or external activities.</p><p>In the browser, core programs run as real RV64GC xv6 (a small operating system) user processes with the standard calling convention. Later chapters distinguish scoped bare-metal and external host targets from conceptual models. Core lesson source downloads are not Pico firmware. Where available, <a href="./pico2/lesson-firmware.html">Compile for Pico 2</a> packages the same editable code as RV32 UF2 firmware. Chapter 13 also offers optional host-built board projects. RISC-V has no Arm condition flags; the arithmetic and branch lessons teach its own mechanisms.</p><p>An assembler turns assembly text into machine-code bytes. A linker joins those pieces and resolves their addresses to make an executable file. The GNU assembler and linker do that locally here. The C lessons add the pinned TinyCC compiler. Source drafts and completion marks stay in this browser; guest files are disposable. <a href="./NOTICE.md">Sources and runtime details</a>.</p></section></main>`;
await writeFile(
  new URL("index.html", root),
  document("Course", home, { prefix: "./", script: "./course/home.js" }),
);
await writeFile(
  new URL("course/catalog.json", root),
  JSON.stringify(
    courseNavigation.catalogue,
    null,
    2,
  ) + "\n",
);
console.log(`Built ${courseNavigation.catalogue.length} lessons in ${courseNavigation.groups.length} modules.`);

// Optional reference page: kept outside lesson progression and completion data.
const guide = JSON.parse(
  await readFile(
    new URL("../content/guides/workbench.json", import.meta.url),
    "utf8",
  ),
);
const addition = chapterTwo.find((lesson) => lesson.id === "add-subtract");
const guideBody = `<main id="main" class="workbench-guide"><p><a class="guide-back" href="../">← Course overview</a></p><article><div class="intro"><p class="eyebrow">Optional guide</p><h1>${escape(guide.title)}</h1><p>${inline(guide.intro)}</p></div><nav class="guide-contents" aria-label="On this page">${guide.sections.map((section) => `<a href="#${escape(section.id)}">${escape(section.title)}</a>`).join("")}${finalGuideContents(finalTransfers)}</nav>${guide.sections.map((section) => `<section id="${escape(section.id)}"><h2>${escape(section.title)}</h2>${paragraphs(section.paragraphs)}${section.example ? `<pre tabindex="0" aria-label="Addition example"><code>${escape(addition.starter)}</code></pre>` : ""}${section.rows ? `<div class="guide-table" tabindex="0" role="region" aria-label="${escape(section.title)}"><table><thead><tr>${section.headers.map((header) => `<th scope="col">${escape(header)}</th>`).join("")}</tr></thead><tbody>${section.rows.map((row) => `<tr>${row.map((cell, index) => (index === 0 ? `<th scope="row">${inline(cell)}</th>` : `<td>${inline(cell)}</td>`)).join("")}</tr>`).join("")}</tbody></table></div>` : ""}${section.link ? `<p><a class="guide-action" href="${escape(section.link.href)}">${escape(section.link.label)}</a></p>` : ""}</section>`).join("")}${finalGuideMarkup(finalTransfers)}<p class="guide-end"><a class="guide-action" href="${escape(guide.endLink.href)}">${escape(guide.endLink.label)}</a></p></article></main>`;
await mkdir(new URL("using-the-workbench/", root), { recursive: true });
await writeFile(
  new URL("using-the-workbench/index.html", root),
  document(guide.title, guideBody, {
    prefix: "../",
    script: "../course/home.js",
    styles: ["../course/guide.css"],
  }),
);

import { picoIllustrations } from "./pico2-guide-markup.js";
await import("./pico2-diagrams.js");
const picoGuide = JSON.parse(
  await readFile(new URL("../content/guides/pico2.json", import.meta.url), "utf8"),
);
const picoSource = await readFile(new URL("pico2/trip.S", root), "utf8");
const picoBuilder = `<label for="pico-source">Trip computer assembly</label>
<textarea id="pico-source" rows="17" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" disabled>${escape(picoSource)}</textarea>
<div class="pico-actions"><button class="primary" id="pico-build" disabled>Build UF2</button><button id="pico-restore" disabled>Restore starter</button><a id="pico-download" download="trip_computer.uf2" hidden>Download your UF2</a></div>
<p id="pico-status" role="status"></p><pre id="pico-diagnostics" hidden></pre>
<noscript><p>Enable JavaScript to build firmware in the browser.</p></noscript>`;
const picoGuideBody = `<main id="main" class="workbench-guide pico-guide"><p><a class="guide-back" href="../using-the-workbench/#optional-baremetal-readings">← Optional external reading-total transfer</a></p><article><div class="intro"><h1>${escape(picoGuide.title)}</h1><p>${inline(picoGuide.intro)}</p><p>Historical technical archive, not a required Chapter XIII activity. For the current optional host projects and physical setup, <a href="./">open the canonical optional Pico 2 board setup guide</a>.</p></div><nav class="guide-contents" aria-label="On this page">${picoGuide.sections.map(({ id, title }) => `<a href="#${escape(id)}">${escape(title)}</a>`).join("")}</nav>
${picoGuide.sections.map((section) => `<section id="${escape(section.id)}"><h2>${escape(section.title)}</h2>
${paragraphs(section.paragraphs)}
${picoIllustrations(section.illustrations)}
${section.id === "experiment" ? picoBuilder : ""}
${section.downloads ? `<p>${section.downloads.map(({ href, label }) => `<a href="${escape(href)}" download>${escape(label)}</a>`).join(" · ")}</p>` : ""}
${section.commands ? `<pre tabindex="0"><code>${escape(section.commands.join("\n"))}</code></pre>` : ""}
${section.steps ? `<ol>${section.steps.map((step) => `<li>${inline(step)}</li>`).join("")}</ol>` : ""}
${paragraphs(section.after)}
${section.links ? `<ul>${section.links.map(({ href, label }) => `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join("")}</ul>` : ""}</section>`).join("\n")}
</article></main>`;
await writeFile(
  new URL("pico2/trip-archive.html", root),
  document(picoGuide.title, picoGuideBody, {
    prefix: "../",
    script: "./build-page.js",
    styles: ["../course/guide.css", "./build.css", "./setup.css"],
  }),
);

const optionalPicoGuide=JSON.parse(await readFile(new URL("../content/guides/pico2-optional.json",import.meta.url),"utf8"));
const optionalPicoGuideBody=`<main id="main" class="workbench-guide pico-guide"><p><a class="guide-back" href="../lessons/board-led/">← Chapter XIII — Optional Pico 2 projects</a></p><article><div class="intro"><h1>${escape(optionalPicoGuide.title)}</h1><p>${inline(optionalPicoGuide.intro)}</p><p><a href="./lesson-firmware.html">Pico 2 lesson firmware: build and download</a> · <a href="./how-code-runs.html">Technical appendix: How code runs on Pico 2</a></p></div><nav class="guide-contents" aria-label="On this page">${optionalPicoGuide.sections.map(({id,title})=>`<a href="#${escape(id)}">${escape(title)}</a>`).join("")}</nav>
${optionalPicoGuide.sections.map(section=>`<section id="${escape(section.id)}"><h2>${escape(section.title)}</h2>
${paragraphs(section.paragraphs)}
${picoIllustrations(section.illustrations)}
${section.links?`<ul>${section.links.map(({href,label})=>`<li><a href="${escape(href)}">${escape(label)}</a></li>`).join("")}</ul>`:""}</section>`).join("\n")}
</article></main>`;
await writeFile(new URL("pico2/index.html",root),document(optionalPicoGuide.title,optionalPicoGuideBody,{
 prefix:"../",script:"../course/home.js",styles:["../course/guide.css","./setup.css"]
}));

await writeFile(new URL("pico2/lesson-coverage.json",root),JSON.stringify(picoCoverage,null,2)+"\n");
await writeFile(new URL("pico2/lesson-firmware.html",root),document("Pico 2 lesson firmware",picoCoverageMarkup(picoCoverage),{
 prefix:"../",script:"../course/home.js",styles:["../course/guide.css","./setup.css"]
}));

await writeFile(new URL("pico2/how-code-runs.html",root),document("Technical appendix — How code runs on Pico 2",picoExecutionAppendixMarkup(courseNavigation.catalogue,picoCompanions),{
 prefix:"../",script:"../course/home.js",styles:["../course/guide.css","./setup.css"]
}));

// The independent app is generated from the same workbench markup as lessons.
const { fromLesson, newProject, projectContext } =
  await import("../site/playground/projects.js");
const defaultProject = newProject("asm", "Register addition");
defaultProject.id = "default-project";
const independentCExample = historicalLessons.find(lesson=>lesson.id==="c-return-values");
const examples = [
  "add-subtract",
  "array-indexing",
  "stack-frame",
  "c-return-values",
  "ecall-write",
].map((id) => {
  const lesson = id==="c-return-values" ? independentCExample : [...chapterTwo,...chapterFour,...chapterFive,...localAscii].find((l) => l.id === id);
  const project = fromLesson(lesson, lesson.starter);
  project.id = "example-" + id;
  if(id==="c-return-values")delete project.origin;
  return project;
});
const completeExample = newProject("program", "Hello World");
completeExample.id = "example-hello-world";
completeExample.source = await readFile(new URL("hello.s", root), "utf8");
examples.push(completeExample);
const countsSource = await readFile(
  new URL("playground/complete-counts.s", root),
  "utf8",
);
const worked = {
  ...newProject("program", toolCopy.bridge.workedProject),
  id: "example-complete-counts",
  source: countsSource,
  result: "s0",
  pins: ["a0", "a1", "s0"],
};
const fresh = {
  ...worked,
  id: "example-fresh-counts",
  name: toolCopy.bridge.freshProject,
  source: countsSource.replace(".quad 19, 23", ".quad 31, 17"),
};
examples.push(worked, fresh, {...newProject("program","Record selection and scaling"),id:"example-record-transfer",source:finalTransfers.record.source,result:"a0",pins:["a0","t0","t1","t2"]});
const project = projectContext(defaultProject),
  copy = playgroundCopy,
  labels = copy.labels;
const typeOptions = copy.projectTypes
  .map((type) => `<option value="${type.id}">${escape(type.label)}</option>`)
  .join("");
const registerOptions = REGISTERS.map(
  (name) => `<option value="${name}">${name}</option>`,
).join("");
const playgroundBody = `<script type="application/json" id="playground-firmware">${JSON.stringify(playgroundFirmware).replaceAll("<", "\\u003c")}</script><main id="main" class="playground-shell"><div class="playground-intro"><div><h1>${escape(copy.title)}</h1><span id="project-kind" class="tag">Assembly fragment</span><p>${escape(copy.intro)}</p></div><a href="#playground-help">${escape(labels.help)}</a></div>
<section class="project-tools" aria-label="Project tools"><label>${escape(labels.projects)}<select id="project-picker" disabled></select></label><button id="new-project" disabled>${escape(labels.newProject)}</button><details class="project-examples"><summary>${escape(labels.examples)}</summary><div><label class="project-example-label">${escape(labels.example)}<select id="project-example">${examples.map((project) => `<option value="${project.id}">${escape(project.name)}</option>`).join("")}</select></label><button id="open-example" disabled>${escape(labels.openExample)}</button></div></details><details class="project-actions"><summary>${escape(labels.projectActions)}</summary><div><label>${escape(labels.projectName)}<input id="project-name" maxlength="80" value="${escape(defaultProject.name)}" autocomplete="off"></label><button id="copy-project">${escape(labels.saveCopy)}</button><button id="import-file">${escape(labels.import)}</button><button id="export-project">${escape(labels.export)}</button><button id="delete-project">${escape(labels.delete)}</button></div></details><input type="file" id="project-file" accept=".json,.s,.asm,.c" hidden></section>
<div class="project-origin-row"><button id="undo-delete" class="text-button" hidden>${escape(labels.undoDelete)}</button></div><p id="project-message" role="status"></p>
<details class="project-setup" id="project-setup"><summary>${escape(labels.setup)} <span id="setup-summary"></span></summary><div><p>${escape(copy.setup.intro)}</p><p id="lesson-setup-note" hidden>${escape(copy.setup.lessonHelp)}</p><form id="setup-form"><fieldset id="fragment-setup"><div class="setup-fields"><label>${escape(labels.registers)}<textarea id="project-inputs" rows="3" aria-describedby="project-input-help" placeholder="${escape(copy.setup.registerPlaceholder)}" spellcheck="false"></textarea></label><label>${escape(labels.data)}<textarea id="project-bytes" rows="3" aria-describedby="project-data-help" placeholder="${escape(copy.setup.dataPlaceholder)}" spellcheck="false"></textarea></label></div><p id="project-input-help">${escape(copy.setup.registerHelp)} ${escape(copy.setup.reservedHelp)}</p><p id="project-data-help">${escape(copy.setup.dataHelp)}</p></fieldset><p id="full-program-help" hidden>${escape(copy.setup.fullProgramHelp)}</p><div class="setup-choices"><label>${escape(labels.memoryView)}<select id="project-memory"><option value="data">${escape(labels.dataView)}</option><option value="stack">${escape(labels.stackView)}</option></select></label><label>${escape(labels.highlight)}<select id="project-result">${registerOptions}</select></label><button type="submit">${escape(labels.applySetup)}</button></div><p id="setup-memory-help">${escape(copy.setup.memoryHelp)} ${escape(copy.setup.highlightHelp)}</p><p id="setup-error" class="project-error" role="status"></p></form></div></details>
<noscript><p>JavaScript and WebAssembly are required to build and run code. <a href="../lessons/add-subtract/lesson.s">Read the addition source</a>.</p></noscript>
${workbenchMarkup(project, { prefix: "../", standalone: true, identity: toolCopy.identity, feedback: toolCopy.lessonFeedback, picoControls:picoCompanionMarkup("take-program-outside",picoCompanions["take-program-outside"],"../") })}
<div id="project-resources">${programResourcesMarkup(project, { standalone: true })}${picoBuildHelp(picoCoverage.find(row=>row.id==="take-program-outside"), {prefix:"../", inPlayground:true})}</section></div>
<details id="complete-program-guide" class="playground-help complete-program-guide"><summary>${escape(toolCopy.bridge.title)}</summary><div><p>${inline(toolCopy.bridge.intro)}</p><p><strong>${escape(toolCopy.bridge.preparationLabel)}.</strong> ${inline(toolCopy.bridge.preparationIntro)}</p><ul>${toolCopy.bridge.preparation.map((link) => `<li><a href="${escape(link.href)}">${escape(link.label)}</a></li>`).join("")}</ul><h2>${escape(toolCopy.bridge.workedTitle)}</h2><p>${inline(toolCopy.bridge.workedIntro)}</p>${paragraphs(toolCopy.bridge.workedDetails)}<button id="open-worked-counts">${escape(toolCopy.bridge.workedAction)}</button><ol>${toolCopy.bridge.workedSteps.map((step) => `<li>${inline(step)}</li>`).join("")}</ol><h2>${escape(toolCopy.bridge.freshTitle)}</h2><p>${inline(toolCopy.bridge.freshTask)}</p><p>${inline(toolCopy.bridge.freshPrediction)}</p><button id="open-fresh-counts">${escape(toolCopy.bridge.freshAction)}</button><ul>${toolCopy.bridge.freshQuestions.map((question) => `<li>${inline(question)}</li>`).join("")}</ul><p>${inline(toolCopy.bridge.success)}</p></div></details>
<details id="playground-help" class="playground-help"><summary>${escape(labels.help)}</summary><div>${copy.help.map((section) => `<section><h2>${escape(section.title)}</h2>${paragraphs(section.paragraphs)}</section>`).join("")}<p><a href="../NOTICE.md">Sources and licences</a> · <a href="../using-the-workbench/">Using the workbench</a></p></div></details>
<dialog id="new-project-dialog" aria-labelledby="new-project-heading"><form id="new-project-form"><h2 id="new-project-heading">${escape(labels.newProject)}</h2><label>${escape(labels.projectName)}<input id="new-project-name" value="Untitled project" maxlength="80" required></label><label>${escape(labels.projectType)}<select id="new-project-kind">${typeOptions}</select></label><p id="new-project-description"></p><p id="new-project-error" class="project-error" role="status"></p><div class="dialog-actions"><button type="button" data-close-dialog>${escape(labels.cancel)}</button><button type="submit" class="primary">${escape(labels.createProject)}</button></div></form></dialog>
<dialog id="import-project-dialog" aria-labelledby="import-heading"><form id="import-project-form"><h2 id="import-heading">${escape(labels.import)}</h2><label>${escape(labels.projectName)}<input id="import-project-name" maxlength="80" required></label><label>${escape(labels.importAs)}<select id="import-project-kind">${typeOptions}</select></label><pre id="import-preview" tabindex="0" aria-label="Source preview"></pre><p id="import-error" class="project-error" role="status"></p><div class="dialog-actions"><button type="button" data-close-dialog>${escape(labels.cancel)}</button><button type="submit" class="primary">${escape(labels.openImportedProject)}</button></div></form></dialog>
${recordTransferMarkup(finalTransfers.record)}
</main>`;
const sharedToolsMarkup =
  playgroundBody.slice(
    playgroundBody.indexOf('<section class="project-tools"'),
    playgroundBody.indexOf("<noscript>"),
  ) +
  playgroundBody.slice(
    playgroundBody.indexOf('<details id="complete-program-guide"'),
    playgroundBody.indexOf('<details id="playground-help"'),
  ) + playgroundBody.slice(
    playgroundBody.indexOf('<dialog id="new-project-dialog"'),
    playgroundBody.indexOf('<section id="optional-record-transfer"'),
  );
await writeFile(
  new URL("course/project-tools-config.js", root),
  "// Copyright © 2026 Christopher Snow\n// Generated by tools/build-course.js\nexport default " +
    JSON.stringify({
      defaultProject,
      examples,
      canonicalIds:courseNavigation.catalogue.map(entry=>entry.id),
      copy,
      markup: sharedToolsMarkup,
    }).replaceAll("<", "\\u003c") +
    ";\n",
);
await mkdir(new URL("playground/", root), { recursive: true });
await writeFile(
  new URL("playground/index.html", root),
  document(copy.title, playgroundBody, {
    prefix: "../",
    script: "../playground/app.js",
    styles: ["../playground/playground.css"],
    data: `<script type="application/json" id="playground-data">${JSON.stringify({ defaultProject, examples, canonicalIds:courseNavigation.catalogue.map(entry=>entry.id), copy }).replaceAll("<", "\\u003c")}</script>`,
  }),
);
