import {classificationMarkup,recordedMarkup} from "../site/course/chapter11-classification.js";
import {positiveXiMarkup} from "../site/course/chapter11-positive-observation.js";
import { positiveWalkConfig } from "../site/course/sv39-positive-model.js";
import { positiveWalkMarkup } from "../site/course/sv39-positive-reference.js";
import { tlbMarkup } from "../site/course/tlb-reference.js";
import { processMarkup } from "../site/course/process-observation.js";
import { ecallWriteMarkup } from "../site/course/ecall-write-observation.js";
import { elfStackMarkup } from "../site/course/elf-stack-observation.js";
import { asciiOutputMarkup } from "../site/course/ascii-output.js";
import { liveStepSummaryMarkup } from "../site/course/live-step-summary.js";
import { branchReferenceMarkup } from "./branch-reference-markup.js";
import { scratchMarkup, chapterSourceControls, numberObservationMarkup, numberPracticeMarkup, caseTable } from "./number-readings-markup.js";
import { addReferenceMarkup, addEncodingMarkup } from "./add-reference-markup.js";
// Copyright © 2026 Christopher Snow
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { loadLessons, MODULES, REFERENCES } from "./course-data.js";
import { writeReference } from "./reference-data.js";
import {
  workbenchMarkup,
  programResourcesMarkup,
} from "../site/course/workbench-markup.js";
import { REGISTERS, registerIndex } from "../site/course/model.js";
import { counterWrapMarkup } from "../site/course/counter-wrap.js";
import { transferGuideMarkup } from "../site/course/transfer-guide.js";
import { independentProgramHelp, independentProgramPractice, independentSourceControls } from "./independent-program-markup.js";
import { programTransferMarkup } from "./program-transfer-markup.js";
import { sourceZip } from "../site/course/zip.js";
import { chapterOneId, createCourseNavigation } from "./course-navigation.js";
const root = new URL("../site/", import.meta.url),
  lessons = await loadLessons();
await writeReference(lessons);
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
const chapterTwo = await Promise.all(["read-bits", "one-pattern-two-readings", "add-subtract", "carry-overflow", "word-results", "change-selected-bits", "shift-and-sign", "compare-same-bits", "branch-next-pc", "jump-next-pc", "loop-sum", "multiply-halves", "divide-and-remainder", "decimal-digit-counter"].map(async id => {
  const directory = new URL("../content/chapter-2/", import.meta.url);
  const lesson = JSON.parse(await readFile(new URL(id+".json",directory),"utf8"));
  lesson.starter = await readFile(new URL(id+".s",directory),"utf8");
  for(const draft of Object.values(lesson.chapterDrafts))
    draft.starter = await readFile(new URL(draft.sourceFile,directory),"utf8");
  return lesson;
}));
// Consolidated local review only; default catalogue remains unchanged.
if(process.argv.includes("--review-chapter-xi"))process.argv.push("--review-ascii","--review-elf-stack","--review-ecall-write","--review-process","--review-tlb","--review-sv39-positive","--review-xi-classifications");
const recordedXi=JSON.parse(await readFile(new URL("../content/chapter-11/recorded-positive-references.json",import.meta.url),"utf8"));
const localAscii=[];
const asciiDir=new URL("lessons/ascii-uppercase/",root),asciiMarker=new URL(".local-ascii-review",asciiDir);
if(process.argv.includes("--review-ascii")){
 const src=new URL("../content/chapter-11/",import.meta.url),lesson=JSON.parse(await readFile(new URL("ascii-uppercase.json",src),"utf8"));
 lesson.starter=await readFile(new URL(lesson.sourceFile,src),"utf8");
 lesson.unit="11.9";lesson.title="11.9 — "+lesson.title;lesson.asciiReference=true;lesson.foldSource=false;
 lesson.referenceShell="result";lesson.referenceStart="run";lesson.chapterResultLabel="inspect_result";lesson.numberReadings="unsigned";
 lesson.explanation=[...lesson.before,lesson.firstObservation,lesson.outputObservation.rawLimitation];
 lesson.before=[];lesson.firstRun="Run the TODO utility. Compare actual output bytes and returned count; complete the conversion. Count alone is not correctness.";
 lesson.experiment={task:"Complete the TODO loop. Edit only the visible input bytes within the allocated 32-byte output; compare actual output memory and returned count. For z{a@ compare the separate wrong draft and repair its upper bound. Reveal the reference deliberately only after your own actual attempt.",hint:lesson.experiment.hint};
 const titles={reference:"Separate complete reference",wrong:"Repair the upper bound",blank:"Independent blank draft"};
 for(const [key,draft] of Object.entries(lesson.chapterDrafts)){
  draft.starter=await readFile(new URL(draft.sourceFile,src),"utf8");draft.title=titles[key];
 }
 lesson.chapterDrafts.reference.task="After your own actual checkpoint attempt, compare the separate complete reference output bytes and count.";
 lesson.chapterDrafts.wrong.task="Edit the visible input to z{a@, Run to result, then repair the upper bound 123 to 122. Compare actual bytes and count 4.";
 lesson.workedCases={columns:["Input","Expected output","Expected count"],rows:lesson.cases.filter(row=>row[2]!=="no write")};
 lesson.references=["rv64","xv6"];lesson.chapterExploreLabel="Your incomplete utility";lesson.chapterReturnLabel="Return to my utility";
 localAscii.push(lesson);await mkdir(asciiDir,{recursive:true});await writeFile(asciiMarker,"#107 local ordinary ASCII reference\n");
}else{
 const marker=await readFile(asciiMarker,"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
 if(marker==="#107 local ordinary ASCII reference\n")await rm(asciiDir,{recursive:true,force:true});
}
const elfDir=new URL("lessons/elf-load-stack/",root),elfMarker=new URL(".local-elf-stack-review",elfDir);
if(process.argv.includes("--review-elf-stack")){
 const src=new URL("../content/chapter-11/",import.meta.url),lesson=JSON.parse(await readFile(new URL("elf-load-stack.json",src),"utf8"));
 lesson.starter=await readFile(new URL(lesson.sourceFile,src),"utf8");
 lesson.unit="11.2";lesson.title="11.2 — "+lesson.title;lesson.elfStackReference=true;lesson.foldSource=false;
 lesson.referenceShell="result";lesson.referenceStart="run";lesson.chapterResultLabel="inspect_result";lesson.numberReadings="unsigned";
 lesson.explanation=[...lesson.before,"The actual entry pointer and stack register come from the selected run; declared ELF segment flags do not demonstrate mapped permissions. The current browser does not expose mapped boundaries or arguments."];
 lesson.before=[];lesson.firstRun="Start debugging to observe entry before the first instruction, then Continue to the marker. Or Run to result. Predict the alignment and marker before editing.";
 lesson.references=["rv64","xv6"];
 localAscii.unshift(lesson);await mkdir(elfDir,{recursive:true});await writeFile(elfMarker,"#107 local ordinary ELF/stack reference\n");
}else{
 const marker=await readFile(elfMarker,"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
 if(marker==="#107 local ordinary ELF/stack reference\n")await rm(elfDir,{recursive:true,force:true});
}
const writeDir=new URL("lessons/ecall-write/",root),writeMarker=new URL(".local-ecall-write-review",writeDir);
if(process.argv.includes("--review-ecall-write")){
 const src=new URL("../content/chapter-11/",import.meta.url),lesson=JSON.parse(await readFile(new URL("ecall-write.json",src),"utf8"));
 lesson.starter=await readFile(new URL(lesson.sourceFile,src),"utf8");
 lesson.unit="11.3";lesson.title="11.3 — "+lesson.title;lesson.ecallWriteReference=true;lesson.foldSource=false;
 lesson.summary="Observe actual user write arguments, returned count and stdout; intermediate kernel trace unavailable.";
 lesson.referenceShell="result";lesson.referenceStart="run";lesson.chapterResultLabel="inspect_result";lesson.numberReadings="unsigned";
 lesson.explanation=[...lesson.before,"User call and return PCs are actual observed pauses; intermediate kernel activity is conceptual unless separately captured."];
 lesson.before=[];lesson.firstRun="Predict the returned count and stdout. Run to result, or Start debugging at call_write and Step to observe actual user return.";
 lesson.experiment={task:"Edit the ordinary message to A newline and set length 2; compare returned count and stdout. Try length 0 and length 1 with the original message. Keep the ordinary stdout descriptor 1.",hint:"User instruction stepping can skip intermediate kernel events. Only actual user observations are shown here."};
 lesson.firstObservation="Expected Hi newline and returned count 3; observe actual user PC and registers. Intermediate kernel state is unavailable.";
 lesson.cases=lesson.cases.filter(row=>row[0]!=="fd=-1");
 lesson.workedCases={columns:["Input","Requested length","Expected result"],rows:lesson.cases};
 lesson.references=["rv64","xv6"];
 localAscii.push(lesson);localAscii.sort((a,b)=>a.unit.localeCompare(b.unit));await mkdir(writeDir,{recursive:true});await writeFile(writeMarker,"#107 local ordinary user write reference\n");
}else{
 const marker=await readFile(writeMarker,"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
 if(marker==="#107 local ordinary user write reference\n")await rm(writeDir,{recursive:true,force:true});
}
const processDir=new URL("lessons/timer-context-switch/",root),processMarker=new URL(".local-process-review",processDir);
if(process.argv.includes("--review-process")){
 const src=new URL("../content/chapter-11/",import.meta.url),lesson=JSON.parse(await readFile(new URL("timer-context-switch.json",src),"utf8"));
 lesson.starter=await readFile(new URL(lesson.sourceFile,src),"utf8");
 lesson.unit="11.5";lesson.title="11.5 — "+lesson.title;lesson.processReference=true;lesson.foldSource=false;
 lesson.summary="Observe ordinary user-code parent/child checkpoints and saved fork/wait results; timer and scheduler trace unavailable.";
 lesson.referenceShell="result";lesson.referenceStart="run";lesson.chapterResultLabel="inspect_result";lesson.numberReadings="unsigned";
 lesson.explanation=[...lesson.before,"The named user labels identify the code paths, not independent kernel PIDs. Sleep and wait do not establish timer preemption."];
 lesson.before=[];lesson.firstRun="Predict parent s0/s1 after wait. Run to result, or Start debugging and Continue through the actual parent and child user checkpoints.";
 lesson.firstObservation="Expected parent 17/29 and child 99/101; compare actual saved positive fork/wait return values without assuming a PID. Child user checkpoints require manual debugging; kernel trace unavailable.";
 lesson.experiment={task:"Edit parent registers to −1/0 or 7/11, child to 13/19, and sleep to 1 or 3. Use Start debugging and Continue to compare actual user checkpoints.",hint:"Do not infer timer/preemption, physical timing or a fixed PID from these ordinary wait/sleep observations."};
 lesson.references=["rv64","xv6"];
 localAscii.push(lesson);localAscii.sort((a,b)=>a.unit.localeCompare(b.unit));await mkdir(processDir,{recursive:true});await writeFile(processMarker,"#107 local ordinary process reference\n");
}else{
 const marker=await readFile(processMarker,"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
 if(marker==="#107 local ordinary process reference\n")await rm(processDir,{recursive:true,force:true});
}
// Architect-approved normal execution + read-only classification replacements.
for(const [id,unit,title,sourceFile,observe,result,firstRun,copy,task] of [
 ["privilege-csr","11.1","Privilege levels and CSRs","privilege-csr-repair.s",["t2"],"t2","CSR = control and status register; U=user, S=supervisor, M=machine. Run ordinary arithmetic and observe t2, not privilege.","The actual user arithmetic is a positive ordinary instruction, not a CSR or privilege reading. The retained repaired source contains an ordinary ADDI; its historical label fault_here is just a label.","Change the visible arithmetic immediate 23 to 17, then to -1. Run to result and compare actual t2."],
 ["exceptions-interrupts","11.4","Exceptions and interrupts","ecall-write.s",["a0","a1","a2","a7","s0"],"s0","Normal ECALL is a synchronous exception even when it returns. Run the ordinary write. Compare the recorded timer example below.","A synchronous event arises from an instruction; timer arrival is asynchronous. Current user result and recorded historical transition are different observations.","Change the ordinary message to A newline and length to 2 while keeping stdout descriptor 1. Compare actual user return and decoded output."],
 ["guard-page-fault","11.7","Page permissions and protected boundaries","ordinary-array-load.s",["a3","a4"],"a4","Run the ordinary in-bounds array load. Observe actual a3 address and a4 value; page permissions are a separate conceptual classification.","This complete ordinary array source is reused from approved Chapter IV. The actual final a3/a4 registers are the starter's last selected element address and value; they are not a mapped page or PTE.","Keep the five-element array and count unchanged. Replace the final value 5 with 9 and observe current a3/a4. This is ordinary allocated data only."]
]){
 const dir=new URL("lessons/"+id+"/",root),marker=new URL(".local-xi-classification-review",dir);
 if(process.argv.includes("--review-xi-classifications")){
  const src=new URL("../content/chapter-11/",import.meta.url),authored=JSON.parse(await readFile(new URL(id+".json",src),"utf8"));
  const lesson={id,module:"chapter-11",unit,title:unit+" — "+title,kind:"program",language:"asm",foldSource:false,
   starter:await readFile(new URL(sourceFile,src),"utf8"),summary:copy,before:[],explanation:[copy],firstRun,firstObservation:copy,
   experiment:{task,hint:"Use only the visible ordinary example; conceptual classifications below are not actual fault or privilege tests."},
   observe,result,chapterDrafts:{},references:["rv64","xv6"],referenceVersions:authored.referenceVersions,
   referenceShell:"result",referenceStart:"run",chapterResultLabel:"inspect_result",numberReadings:"unsigned",
   ...(id==="exceptions-interrupts"?{ecallWriteReference:true}:{positiveXiReference:true})};
  localAscii.push(lesson);await mkdir(dir,{recursive:true});await writeFile(marker,"#107 local ordinary classification reference\n");
 }else{
  const old=await readFile(marker,"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
  if(old==="#107 local ordinary classification reference\n")await rm(dir,{recursive:true,force:true});
 }
}
// Local-only pure 11.8. Copy the independently accepted module bytes unchanged.
const localTlb=[];
const tlbDir=new URL("lessons/tlb-sfence/",root),tlbMarker=new URL(".local-tlb-review",tlbDir);
if(process.argv.includes("--review-tlb")){
 const src=new URL("../content/chapter-11/",import.meta.url),lesson=JSON.parse(await readFile(new URL("tlb-sfence.json",src),"utf8"));
 lesson.unit="11.8";lesson.title="11.8 — "+lesson.title;
 localTlb.push(lesson);await mkdir(tlbDir,{recursive:true});await writeFile(tlbMarker,"#107 local pure translation-cache reference\n");
 await writeFile(new URL("tlb-model.js",tlbDir),await readFile(new URL(lesson.model.implementation,src)));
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
}else{
 const marker=await readFile(tlbMarker,"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
 if(marker==="#107 local pure translation-cache reference\n")await rm(tlbDir,{recursive:true,force:true});
}
// Local-only fixed ordinary mapped 11.6; no alternate mapping or invalid-address input.
const localSv39=[];
const walkDir=new URL("lessons/sv39-page-walk/",root),walkMarker=new URL(".local-positive-walk-review",walkDir);
if(process.argv.includes("--review-sv39-positive")){
 const src=new URL("../content/chapter-11/",import.meta.url),lesson=JSON.parse(await readFile(new URL("sv39-page-walk.json",src),"utf8"));
 lesson.unit="11.6";lesson.title="11.6 — "+lesson.title;
 lesson.model=positiveWalkConfig(lesson.model);
 localSv39.push(lesson);await mkdir(walkDir,{recursive:true});await writeFile(walkMarker,"#107 local pure fixed positive walk reference\n");
}else{
 const marker=await readFile(walkMarker,"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
 if(marker==="#107 local pure fixed positive walk reference\n")await rm(walkDir,{recursive:true,force:true});
}
const courseNavigation = createCourseNavigation(openingSequence, lessons, MODULES, chapterTwo,[...localAscii,...localSv39,...localTlb].sort((a,b)=>Number(a.unit)-Number(b.unit)));
const counterWrapCopy = JSON.parse(
  await readFile(
    new URL("../content/guides/counter-wrap.json", import.meta.url),
    "utf8",
  ),
);
const transferGuide = JSON.parse(
  await readFile(
    new URL("../content/guides/moving-to-arm.json", import.meta.url),
    "utf8",
  ),
);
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
function sourceReferences(lesson) {
  const refs = [...new Set([...lesson.references, "assembler"])].map((key) => ({
    label: REFERENCES[key][0],
    href: REFERENCES[key][1],
  }));
  if (lesson.id === "riscv-and-arm")
    refs.push(...(transferGuide.references ?? []));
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
    asciiComposition=false,
  } = {},
) {
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#087e72"><meta name="description" content="Learn RISC-V by writing and running real assembly and C in your browser."><title>${escape(title)} · RISC-V Assembly Lab</title><link rel="icon" href="${prefix}icon.svg" type="image/svg+xml"><link rel="stylesheet" href="${prefix}style.css"><link rel="stylesheet" href="${prefix}course/course.css"><link rel="stylesheet" href="${prefix}course/debugger.css"><link rel="stylesheet" href="${prefix}course/workbench.css">${styles.filter(path=>!path.endsWith("/reference-workbench.css")).map((path) => `<link rel="stylesheet" href="${escape(path)}">`).join("")}<link rel="stylesheet" href="${prefix}playground/playground.css"><link rel="stylesheet" href="${prefix}course/unified-workspace.css">${styles.filter(path=>path.endsWith("/reference-workbench.css")).map(path=>`<link rel="stylesheet" href="${escape(path)}">`).join("")}<link rel="stylesheet" href="${prefix}course/calculator.css"><link rel="stylesheet" href="${prefix}course/instruction-reference.css"><link rel="stylesheet" href="${prefix}course-style.css"><link rel="stylesheet" href="${prefix}course/navigation.css"><link rel="stylesheet" href="${prefix}app-status.css"><link rel="stylesheet" href="${prefix}runtime-recovery.css"><script type="module" src="${prefix}runner-controls.mjs"></script><script type="module" src="${prefix}course/instruction-reference.js"></script><script type="module" src="${prefix}course/calculator.js"></script><script type="module" src="${script}"></script></head><body class="course-page${asciiComposition?" reference-composition ascii-reference":""}">${header(prefix)}${body}${footer(prefix)}${data}</body></html>\n`
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n");
}
function operandDiagram(lesson) {
  if (lesson.id !== "addition") return "";
  const instruction = lesson.starter
    .split("\n")
    .find((line) => /^add\s/.test(line));
  const [, destination, left, right] = instruction.match(
    /^add\s+(\w+),\s*(\w+),\s*(\w+)/,
  );
  return `<figure class="operand-diagram"><figcaption>Reading <code>${escape(instruction)}</code></figcaption><div class="operand-flow" role="img" aria-label="add reads ${left} and ${right}, then writes their sum to ${destination}."><div class="operand-box"><code>${left}</code><span>Input</span></div><span class="operand-symbol" aria-hidden="true">+</span><div class="operand-box"><code>${right}</code><span>Input</span></div><span class="operand-symbol" aria-hidden="true">→</span><div class="operand-box operand-destination"><code>${destination}</code><span>Destination</span></div></div><p>The last two operands are read. The first operand is written.</p></figure>`;
}
function validate() {
  const ids = new Set();
  for (const lesson of lessons) {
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
  for (const module of MODULES)
    if (!lessons.some((l) => l.module === module.id))
      throw new Error("Empty module " + module.id);
}
validate();
for (const lesson of [...lessons, ...openingSequence.slice(1, -1), ...chapterTwo,...localAscii]) {
  const index = lessons.indexOf(lesson);
  const machine = lesson === machineLesson;
  const instructionLesson = lesson === sourceLesson;
  const programStructure = lesson === programLesson;
  const addReference = lesson === addLesson;
  const focus = lesson === focusLesson;
  const independent = lesson === independentLesson;
  const openingIndex = openingSequence.indexOf(lesson);
  const numberReadings = Boolean(lesson.numberReadings);
  // #76 Phase A: deliberately limited reference configurations, not rollout.
  if(lesson.id==="read-bits")lesson.referenceShell="result";
  if(lesson.id==="one-pattern-two-readings"){lesson.referenceShell="step";lesson.referenceStart="step";}
  if(addReference){lesson.referenceShell="step";lesson.referenceStart="debug";}
  const opening = openingIndex > 0 || numberReadings;
  lesson.ui = {
    stack: index >= lessons.findIndex((l) => l.id === "calls-and-returns"),
    signed: numberReadings || index >= lessons.findIndex((l) => l.id === "signed-readings"),
    hex: numberReadings || index >= lessons.findIndex((l) => l.id === "hexadecimal"),
  };
  const body = `<div class="course-layout"><main id="main"${opening ? ' class="machine-lesson"' : ""}>${courseNavigation.navigation(lesson.id)}<div class="intro"><h1>${escape(lesson.title)}</h1><p${(lesson.asciiReference||lesson.elfStackReference||lesson.ecallWriteReference||lesson.processReference||lesson.positiveXiReference)?" hidden":""}>${inline(lesson.summary)}</p>${lesson.id === "addition" ? '<p class="optional-guide">Optional guide: <a href="../../using-the-workbench/">Using the workbench</a></p>' : ""}</div>
 ${lesson.id === "riscv-and-arm" ? transferGuideMarkup(transferGuide) : ""}
 ${(lesson.asciiReference||lesson.elfStackReference||lesson.ecallWriteReference||lesson.processReference||lesson.positiveXiReference)?"":`<section class="lesson-guide" aria-label="Before you run">${programStructure ? paragraphs(lesson.before.slice(0, 1)) : paragraphs(lesson.before.slice(0, 2)) + operandDiagram(lesson) + paragraphs(lesson.before.slice(2))}</section>`}
 ${numberReadings && !lesson.arithmeticMode && !lesson.asciiReference && !lesson.elfStackReference && !lesson.ecallWriteReference && !lesson.processReference && !lesson.positiveXiReference ? scratchMarkup(lesson) : ""}
 ${lesson.prediction ? `<section id="prediction-block" class="prediction-block" aria-labelledby="prediction-heading"><h2 id="prediction-heading">Predict the result</h2><p>For your first comparison, run the starting code unchanged. If the editor holds a draft, choose Restore starter. Undo restore brings back your draft.</p><p>${inline(lesson.prediction.prompt)}</p><div class="prediction-entry"><label for="prediction">Your prediction <span>(optional, ${escape(lesson.ui.signed || lesson.prediction.reading === "hex" ? (lesson.prediction.reading ?? "signed") : "decimal")} reading)</span></label><input id="prediction" inputmode="text" autocomplete="off"><button id="prediction-hint-button" type="button" aria-expanded="false" aria-controls="prediction-hint">Hint</button></div><p id="prediction-hint" hidden>${inline(lesson.prediction.hint)}</p><p id="prediction-feedback" role="status">Choose Build &amp; Run to see the CPU’s result and check your prediction.</p></section>` : ""}
 <noscript><p>Building and stepping require JavaScript and WebAssembly.${independent ? "" : ` <a href="./${lesson.language === "c" ? "lesson.c" : "lesson.s"}">Read the starting code</a>.`}</p></noscript>
${(lesson.asciiReference||lesson.elfStackReference||lesson.ecallWriteReference||lesson.processReference||lesson.positiveXiReference)?`<p class="reference-first-action">${inline(lesson.firstRun)}</p>`:opening ? ` <section class="machine-actions" aria-labelledby="machine-actions-heading">
  <h2 id="machine-actions-heading">Try it</h2>
  <p>${inline(lesson.firstRun)}</p>${independent || lesson.algorithmHints || (numberReadings && !lesson.arithmeticMode) ? `<p>${inline(lesson.firstObservation)}</p>` : ""}${lesson.algorithmHints ? `<ol class="algorithm-hints" role="list">${lesson.algorithmHints.map((hint,i)=>`<li><details><summary>Hint ${i+1}</summary><p>${escape(hint)}</p></details></li>`).join("")}</ol>` : ""}
 </section>\n` : ""} ${workbenchMarkup(lesson, {
   identity: toolCopy.identity,
   liveSummary: lesson.positiveXiReference?liveStepSummaryMarkup("positive").replace("Live machine step","Actual user checkpoint"):lesson.processReference?liveStepSummaryMarkup("process").replace("Live machine step","Actual user checkpoint"):lesson.ecallWriteReference?liveStepSummaryMarkup("write").replace("Live machine step","Actual user write"):lesson.elfStackReference?liveStepSummaryMarkup("stack").replace("Live machine step","Actual entry / stack"):lesson.asciiReference?liveStepSummaryMarkup("output").replace("Live machine step","Actual output result"):lesson.arithmeticMode ? liveStepSummaryMarkup(lesson.arithmeticMode) : "",
   feedback: toolCopy.lessonFeedback,
   sourceControls: (focus || numberReadings&&!lesson.asciiReference&&!lesson.elfStackReference&&!lesson.ecallWriteReference&&!lesson.processReference&&!lesson.positiveXiReference ? `<section id="source-folding" aria-label="Source folding">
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
   overview: lesson.positiveXiReference?positiveXiMarkup():lesson.processReference?processMarkup():lesson.ecallWriteReference?ecallWriteMarkup():lesson.elfStackReference?elfStackMarkup():lesson.asciiReference?asciiOutputMarkup():lesson.branchReference ? branchReferenceMarkup(lesson) : numberReadings ? numberObservationMarkup(lesson) : machine ? `<section id="machine-state" aria-labelledby="machine-state-heading">
    <h2 id="machine-state-heading">Processor and memory</h2>
    <p>This is a simplified machine model. The PC and register values come from the paused processor. Memory shows instruction addresses from the executable.</p>
    <div class="machine-state-grid">
      <div class="machine-state-box"><h3>Processor</h3><dl><dt>PC</dt><dd><code data-machine="pc">—</code></dd><dt>x0</dt><dd><code data-machine="zero">—</code></dd><dt>t0</dt><dd><code data-machine="t0">—</code></dd><dt>t1</dt><dd><code data-machine="t1">—</code></dd><dt>t2</dt><dd><code data-machine="t2">—</code></dd></dl><p>Arithmetic and logic unit (ALU)</p></div>
      <div class="machine-state-box"><h3>Memory</h3><ol id="machine-memory" aria-label="Instruction addresses"></ol><p>The disassembler may display <code>li t0,3</code> instead of <code>addi t0,x0,3</code>. These are two names for the same instruction here. The next lesson explains this.</p></div>
    </div>
    <p id="machine-observation" role="status">Start stepping to observe the initial state.</p>
    <p id="machine-output" hidden><strong>Console output</strong> <span></span></p>
   </section>` : instructionLesson || focus || independent ? `<section id="instruction-state" aria-labelledby="instruction-state-heading">
    <h2 id="instruction-state-heading">${independent ? "Registers and machine instructions" : "Machine instructions"}</h2>
    <p>GNU objdump disassembly (aliases disabled). Bytes appear in memory address order.</p>
    <dl class="instruction-registers"><dt>PC</dt><dd><code data-instruction-register="pc">—</code></dd><dt>t0</dt><dd><code data-instruction-register="t0">—</code></dd><dt>t1</dt><dd><code data-instruction-register="t1">—</code></dd><dt>t2</dt><dd><code data-instruction-register="t2">—</code></dd>${independent ? '<dt>t3</dt><dd><code data-instruction-register="t3">—</code></dd>' : ""}</dl>
    <p id="instruction-observation" role="status">Start stepping to build and observe the current program.</p>${focus ? '\n    <p>Linked <code>inspect_result</code> address <code id="instruction-checkpoint">—</code></p>' : ""}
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
 })}${lesson.module==="chapter-11"?classificationMarkup(lesson.id)+(["elf-load-stack","ecall-write","exceptions-interrupts","timer-context-switch"].includes(lesson.id)?recordedMarkup(lesson.id==="elf-load-stack"?"elf":lesson.id==="ecall-write"?"ecall":"timer",recordedXi[lesson.id==="elf-load-stack"?"elf":lesson.id==="ecall-write"?"ecall":"timer"]):""):""}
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
` : ""}${instructionLesson ? ` <figure class="instruction-build-path">
  <figcaption>From assembly source to a loaded program</figcaption>
  <ol>
    <li><strong>Source text</strong><p>The assembly text you edit.</p><svg class="instruction-path-arrow" aria-hidden="true" focusable="false" viewBox="0 0 28 16"><path d="M2 8h23m-7-6 7 6-7 6"/></svg></li>
    <li><strong>Object file</strong><p>Assembler output.</p><code id="instruction-object">—</code><svg class="instruction-path-arrow" aria-hidden="true" focusable="false" viewBox="0 0 28 16"><path d="M2 8h23m-7-6 7 6-7 6"/></svg></li>
    <li><strong>Linked executable</strong><p>The linker’s Executable and Linkable Format (ELF) output.</p><code id="instruction-elf">—</code><svg class="instruction-path-arrow" aria-hidden="true" focusable="false" viewBox="0 0 28 16"><path d="M2 8h23m-7-6 7 6-7 6"/></svg></li>
    <li><strong>Loaded process</strong><p>The xv6 loader loads the executable and starts it at its entry address.</p><code id="instruction-entry">—</code></li>
  </ol>
 </figure>\n` : ""} ${independent ? independentProgramPractice(lesson) : `<section class="lesson-explanation" aria-labelledby="explanation-heading"><h2 id="explanation-heading">What the instructions do</h2>${paragraphs(lesson.explanation)}${lesson.id === "addition-wraps" ? counterWrapMarkup(counterWrapCopy) : ""}</section>
 ${numberReadings && lesson.chapterDrafts.comparison ? numberPracticeMarkup(lesson,"comparison") : ""}
 ${`<section id="experiment" class="next-step"><div><h2>Change it and run again</h2><p>${inline(lesson.experiment.task)}</p><details><summary>A hint</summary><p>${inline(lesson.experiment.hint)}</p></details>${opening ? '<p><a href="#workbench">Return to the code workbench</a></p>' : ""}</div></section>`}
 ${lesson.workedCases ? `<section class="next-step" id="arithmetic-worked-cases"><div><h2>Compare the cases</h2>${caseTable(lesson.workedCases.columns,lesson.workedCases.rows,lesson.ecallWriteReference?"Expected user write result":lesson.asciiReference?"Expected output bytes and count":lesson.loopLabel?"Expected sums":lesson.branchReference?"Expected branch paths and readings":lesson.arithmeticMode==="jump"?"Expected jump results":"Expected arithmetic readings",lesson.arithmeticMode)}</div></section>` : ""}
 ${lesson.followups?.map((item,index)=>`<section class="next-step" id="arithmetic-followup-${index+1}"><div><h2>${inline(item.title)}</h2><p>${inline(item.task)}</p><details><summary>A hint</summary><p>${inline(item.hint)}</p></details><p><a href="#workbench">Return to the code workbench</a></p></div></section>`).join("")??""}
 ${numberReadings ? (lesson.asciiReference||lesson.algorithmHints ? numberPracticeMarkup(lesson) : numberPracticeMarkup(lesson,"exercise") + (lesson.chapterDrafts.elapsed ? numberPracticeMarkup(lesson,"elapsed") : "")) : lesson.challenge ? `<details id="challenge" class="challenge-section"><summary>Optional exercise <span>Practise on fresh inputs</span></summary><div id="exercise-preview" class="exercise-body"><p id="exercise-task">${inline(lesson.challenge.task)}</p><p>Load exercise opens your exercise draft or its starter. Return to example brings back your separate example draft.</p><button id="start-challenge">Load exercise</button></div></details>` : `<section id="independent-task" class="next-step"><div><h2>${opening ? "Practical check" : "Write your own program"}</h2><ol>${lesson.independentTask.map((step) => `<li>${inline(step)}</li>`).join("")}</ol>${opening ? '<p><a href="#workbench">Return to the code workbench</a></p>' : ""}</div></section>`}`}
 ${lesson.bootTransfer ? `<section id="boot-transfer" class="lesson-explanation">
 <h2>Boot in QEMU</h2>
 <p>${inline(lesson.bootTransfer.qemuIntro)}</p>
 <pre><code>${escape(lesson.bootTransfer.qemuCommand)}</code></pre>
 <p>${inline(lesson.bootTransfer.qemuCheck)} <a href="../../course/bare-metal.ld" download>Download the linker script</a>.</p>
 <h2>Run it on a Raspberry Pi Pico 2</h2>
 <p>${inline(lesson.bootTransfer.board)}</p>
 <p><a href="../../pico2/">Open the Pico 2 guide</a></p>
 </section>` : ""}
 ${lesson.c ? `<details id="lesson-c-intent" class="explanation"><summary>Compare the C intent</summary><p>The C expresses the starter’s intent. The assembly was written for this lesson.</p><div class="paired-listing"><div><h3>C intent</h3><pre>${escape(lesson.c)}</pre></div><div><h3>Starter assembly</h3><pre id="c-intent-assembly">${escape(lesson.starter)}</pre></div></div></details>` : ""}
 ${programResourcesMarkup(lesson)}
 <details id="lesson-references" class="explanation resource-row">${resourceSummary("References", "book", escape([...new Set([...lesson.references, "assembler"])].map((key) => REFERENCES[key][0]).join(" · ")))}<ul>${sourceReferences(lesson)}<li><a href="../../NOTICE.md">Runtime, source and licensing record</a></li></ul></details><a class="resource-link" href="../../using-the-workbench/">${icon("guide")}<span class="resource-label">Using the workbench</span><span class="resource-chevron" aria-hidden="true">${icon("chevron_right")}</span></a></section>
 <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>${courseNavigation.adjacent(lesson.id)}
 </main></div>`;
  const dir = new URL(`lessons/${lesson.id}/`, root);
  await mkdir(dir, { recursive: true });
  const payload = JSON.stringify(lesson).replaceAll("<", "\\u003c");
  await writeFile(
    new URL("index.html", dir),
    document(lesson.title, body, {
      asciiComposition:lesson.asciiReference===true||lesson.elfStackReference===true||lesson.ecallWriteReference===true||lesson.processReference===true||lesson.positiveXiReference===true,
      styles:
        numberReadings ? ["../../course/machine-state.css", "../../course/source-folding.css", "../../course/number-readings.css", ...((lesson.asciiReference||lesson.elfStackReference||lesson.ecallWriteReference||lesson.processReference||lesson.positiveXiReference)?["../../course/reference-composition.css","../../course/ascii-output.css"]:[]), ...(lesson.module==="chapter-11"?["../../course/chapter11-classification.css"]:[]), ...(lesson.elfStackReference?["../../course/elf-stack-observation.css"]:[]), ...(lesson.referenceShell?["../../course/reference-workbench.css"]:[]), ...(lesson.branchReference?["../../course/branch-reference.css"]:[])] : independent ? ["../../course/machine-state.css", "../../course/source-instructions.css", "../../course/independent-program.css"] : focus ? ["../../course/machine-state.css", "../../course/source-instructions.css", "../../course/source-folding.css"] : addReference ? ["../../course/machine-state.css", "../../course/add-reference.css", "../../course/reference-workbench.css"] : programStructure ? ["../../course/machine-state.css", "../../course/program-structure.css"] : instructionLesson ? ["../../course/machine-state.css", "../../course/source-instructions.css"] : machine ? ["../../course/machine-state.css"] : lesson.id === "addition-wraps"
          ? ["../../course/counter-wrap.css"]
          : lesson.id === "riscv-and-arm"
            ? ["../../course/transfer-guide.css"]
            : [],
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
await writeFile(new URL("index.html", transferDir), document(transferLesson.title,
  programTransferMarkup(transferLesson, courseNavigation.neighbors(transferLesson.id).previous, courseNavigation.navigation(transferLesson.id), courseNavigation.adjacent(transferLesson.id)), {
    script: "../../course/program-transfer.js",
    styles: ["../../course/program-transfer.css"],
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
await writeFile(new URL("lessons/hello-world/index.html", root),
  helloTemplate.replace("<!-- course-navigation -->", courseNavigation.navigation(openingLesson.id))
    .replace("<!-- lesson-navigation -->", courseNavigation.adjacent(openingLesson.id)));
for(const lesson of localTlb){
 const body=`<div class="course-layout"><main id="main" class="machine-lesson tlb-lesson">${courseNavigation.navigation(lesson.id)}
 <div class="intro"><h1>${escape(lesson.title)}</h1></div>
 <p class="tlb-context">A TLB caches page translations. Two entries for 4 KiB pages, least-recently-used (LRU). Model counters, not hardware measurements.</p>
 ${tlbMarkup(lesson)}
 <details class="explanation"><summary>What the model means</summary><p>TLB means translation lookaside buffer. This fully associative model can hold any two of its fixed translations. A hit becomes newest; a full miss replaces the oldest.</p>${paragraphs(lesson.before)}<p>${inline(lesson.experiment.task)}</p><p>${inline(lesson.experiment.hint)}</p><ul>${lesson.referenceVersions.map(ref=>`<li><a href="${escape(ref.url)}">${escape(ref.title)}</a></li>`).join("")}</ul></details>
 <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>
 ${courseNavigation.adjacent(lesson.id)}</main></div>`;
 await writeFile(new URL("index.html",tlbDir),document(lesson.title,body,{
  asciiComposition:true,script:"./model-page.js",styles:["../../course/reference-composition.css","../../course/tlb-reference.css"],
  data:`<script type="application/json" id="lesson-data">${JSON.stringify({id:lesson.id,model:lesson.model}).replaceAll("<","\\u003c")}</script>`
 }));
}
for(const lesson of localSv39){
 const body=`<div class="course-layout"><main id="main" class="machine-lesson tlb-lesson">${courseNavigation.navigation(lesson.id)}
 <div class="intro"><h1>${escape(lesson.title)}</h1></div>
 <p class="tlb-context">Conceptual page table, not actual guest. Three 9-bit indices and a 12-bit byte offset.</p>
 ${positiveWalkMarkup(lesson.model)}
 <details class="explanation"><summary>What the model means</summary>${paragraphs(lesson.before)}<p>The model uses a fixed 4 KiB leaf; Sv39 also supports larger pages, not modelled here. The authored table entries contain V, and the leaf has these illustrative flags: ${escape(lesson.model.leafFlags.join(", "))}. This is not a memory-access or permission test.</p><ul>${lesson.referenceVersions.map(ref=>`<li><a href="${escape(ref.url)}">${escape(ref.title)}</a></li>`).join("")}</ul></details>
 <div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p>Saved in this browser when storage is available.</p></div>
 ${courseNavigation.adjacent(lesson.id)}</main></div>`;
 await writeFile(new URL("index.html",walkDir),document(lesson.title,body,{
  asciiComposition:true,script:"../../course/sv39-positive-page.js",styles:["../../course/reference-composition.css","../../course/tlb-reference.css","../../course/sv39-positive-reference.css"],
  data:`<script type="application/json" id="lesson-data">${JSON.stringify({id:lesson.id,model:lesson.model}).replaceAll("<","\\u003c")}</script>`
 }));
}
const courseContents = courseNavigation.contents();
const home = `<main id="main" class="course-home"><section class="intro home-hero"><div class="home-hero-copy"><h1>Learn <span class="architecture-name">RISC-V</span> assembly by running it.</h1><p>Run a complete RISC-V assembly program in xv6.</p><h2>Before you start</h2><p>You should know basic C, including variables, if statements, loops, functions and arrays. You can read small binary numbers using place values. No assembly, hexadecimal, two’s complement or pointers are assumed. <a href="https://snowch.github.io/bit-lab/">Bit Lab</a> offers an optional binary refresher.</p><a class="primary home-start" href="./lessons/${courseNavigation.catalogue[0].id}/">Start the course →</a></div><div class="home-hero-art"><img src="./assets/riscv-hero.webp" alt="" width="1536" height="1024" fetchpriority="high" decoding="async"></div></section>${courseContents}<section class="course-introduction"><p><a href="./playground/">${escape(playgroundCopy.links.homeLabel)}</a> · ${escape(playgroundCopy.links.homeDescription)}</p><p>Optional guide: <a href="./using-the-workbench/">Using the workbench</a>.</p><h2>Registers hold bits. Instructions decide what they mean.</h2><p>Start with a complete program in Chapter 1. Predict a result, run or step the code, and inspect actual observations. Earlier course modules remain available and include fragment exercises with supplied entry and reporting code.</p><p>The target is 64-bit RISC-V with the RV64GC instruction set and the standard integer calling convention. Programs run as real xv6 user processes. RISC-V has no Arm condition flags; the arithmetic and branch lessons teach its own mechanisms.</p><p>An assembler turns assembly text into machine-code bytes. A linker joins those pieces and resolves their addresses to make an executable file. The GNU assembler and linker do that locally here. The C lessons add the pinned TinyCC compiler. Source drafts and completion marks stay in this browser; guest files are disposable. <a href="./NOTICE.md">Sources and runtime details</a>.</p></section></main>`;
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
const addition = lessons.find((lesson) => lesson.id === "addition");
const guideBody = `<main id="main" class="workbench-guide"><p><a class="guide-back" href="../">← Course overview</a></p><article><div class="intro"><p class="eyebrow">Optional guide</p><h1>${escape(guide.title)}</h1><p>${inline(guide.intro)}</p></div><nav class="guide-contents" aria-label="On this page">${guide.sections.map((section) => `<a href="#${escape(section.id)}">${escape(section.title)}</a>`).join("")}</nav>${guide.sections.map((section) => `<section id="${escape(section.id)}"><h2>${escape(section.title)}</h2>${paragraphs(section.paragraphs)}${section.example ? `<pre tabindex="0" aria-label="Addition example"><code>${escape(addition.starter)}</code></pre>` : ""}${section.rows ? `<div class="guide-table" tabindex="0" role="region" aria-label="${escape(section.title)}"><table><thead><tr>${section.headers.map((header) => `<th scope="col">${escape(header)}</th>`).join("")}</tr></thead><tbody>${section.rows.map((row) => `<tr>${row.map((cell, index) => (index === 0 ? `<th scope="row">${inline(cell)}</th>` : `<td>${inline(cell)}</td>`)).join("")}</tr>`).join("")}</tbody></table></div>` : ""}${section.link ? `<p><a class="guide-action" href="${escape(section.link.href)}">${escape(section.link.label)}</a></p>` : ""}</section>`).join("")}<p class="guide-end"><a class="guide-action" href="${escape(guide.endLink.href)}">${escape(guide.endLink.label)}</a></p></article></main>`;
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
const picoGuideBody = `<main id="main" class="workbench-guide pico-guide"><p><a class="guide-back" href="../lessons/boot-trip-computer/#boot-transfer">← Boot a bare-metal trip computer</a></p><article><div class="intro"><h1>${escape(picoGuide.title)}</h1><p>${inline(picoGuide.intro)}</p></div><nav class="guide-contents" aria-label="On this page">${picoGuide.sections.map(({ id, title }) => `<a href="#${escape(id)}">${escape(title)}</a>`).join("")}</nav>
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
  new URL("pico2/index.html", root),
  document(picoGuide.title, picoGuideBody, {
    prefix: "../",
    script: "./build-page.js",
    styles: ["../course/guide.css", "./build.css", "./setup.css"],
  }),
);

// The independent app is generated from the same workbench markup as lessons.
const { fromLesson, newProject, projectContext } =
  await import("../site/playground/projects.js");
const defaultProject = newProject("asm", "Register addition");
defaultProject.id = "default-project";
const examples = [
  "addition",
  "sum-array",
  "stack-frames",
  "c-return-values",
  "system-calls",
  "boot-trip-computer",
].map((id) => {
  const lesson = lessons.find((l) => l.id === id);
  const project = fromLesson(lesson, lesson.starter);
  project.id = "example-" + id;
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
examples.push(worked, fresh);
const project = projectContext(defaultProject),
  copy = playgroundCopy,
  labels = copy.labels;
const typeOptions = copy.projectTypes
  .map((type) => `<option value="${type.id}">${escape(type.label)}</option>`)
  .join("");
const registerOptions = REGISTERS.map(
  (name) => `<option value="${name}">${name}</option>`,
).join("");
const playgroundBody = `<main id="main" class="playground-shell"><div class="playground-intro"><div><h1>${escape(copy.title)}</h1><span id="project-kind" class="tag">Assembly fragment</span><p>${escape(copy.intro)}</p></div><a href="#playground-help">${escape(labels.help)}</a></div>
<section class="project-tools" aria-label="Project tools"><label>${escape(labels.projects)}<select id="project-picker" disabled></select></label><button id="new-project" disabled>${escape(labels.newProject)}</button><details class="project-examples"><summary>${escape(labels.examples)}</summary><div><label class="project-example-label">${escape(labels.example)}<select id="project-example">${examples.map((project) => `<option value="${project.id}">${escape(project.name)}</option>`).join("")}</select></label><button id="open-example" disabled>${escape(labels.openExample)}</button></div></details><details class="project-actions"><summary>${escape(labels.projectActions)}</summary><div><label>${escape(labels.projectName)}<input id="project-name" maxlength="80" value="${escape(defaultProject.name)}" autocomplete="off"></label><button id="copy-project">${escape(labels.saveCopy)}</button><button id="import-file">${escape(labels.import)}</button><button id="export-project">${escape(labels.export)}</button><button id="delete-project">${escape(labels.delete)}</button></div></details><input type="file" id="project-file" accept=".json,.s,.asm,.c" hidden></section>
<div class="project-origin-row"><button id="undo-delete" class="text-button" hidden>${escape(labels.undoDelete)}</button></div><p id="project-message" role="status"></p>
<details class="project-setup" id="project-setup"><summary>${escape(labels.setup)} <span id="setup-summary"></span></summary><div><p>${escape(copy.setup.intro)}</p><p id="lesson-setup-note" hidden>${escape(copy.setup.lessonHelp)}</p><form id="setup-form"><fieldset id="fragment-setup"><div class="setup-fields"><label>${escape(labels.registers)}<textarea id="project-inputs" rows="3" aria-describedby="project-input-help" placeholder="${escape(copy.setup.registerPlaceholder)}" spellcheck="false"></textarea></label><label>${escape(labels.data)}<textarea id="project-bytes" rows="3" aria-describedby="project-data-help" placeholder="${escape(copy.setup.dataPlaceholder)}" spellcheck="false"></textarea></label></div><p id="project-input-help">${escape(copy.setup.registerHelp)} ${escape(copy.setup.reservedHelp)}</p><p id="project-data-help">${escape(copy.setup.dataHelp)}</p></fieldset><p id="full-program-help" hidden>${escape(copy.setup.fullProgramHelp)}</p><div class="setup-choices"><label>${escape(labels.memoryView)}<select id="project-memory"><option value="data">${escape(labels.dataView)}</option><option value="stack">${escape(labels.stackView)}</option></select></label><label>${escape(labels.highlight)}<select id="project-result">${registerOptions}</select></label><button type="submit">${escape(labels.applySetup)}</button></div><p id="setup-memory-help">${escape(copy.setup.memoryHelp)} ${escape(copy.setup.highlightHelp)}</p><p id="setup-error" class="project-error" role="status"></p></form></div></details>
<noscript><p>JavaScript and WebAssembly are required to build and run code. <a href="../lessons/addition/lesson.s">Read the addition source</a>.</p></noscript>
${workbenchMarkup(project, { prefix: "../", standalone: true, identity: toolCopy.identity, feedback: toolCopy.lessonFeedback })}
<div id="project-resources">${programResourcesMarkup(project, { standalone: true })}</section></div>
<details id="complete-program-guide" class="playground-help complete-program-guide"><summary>${escape(toolCopy.bridge.title)}</summary><div><p>${inline(toolCopy.bridge.intro)}</p><p><strong>${escape(toolCopy.bridge.preparationLabel)}.</strong> ${inline(toolCopy.bridge.preparationIntro)}</p><ul>${toolCopy.bridge.preparation.map((link) => `<li><a href="${escape(link.href)}">${escape(link.label)}</a></li>`).join("")}</ul><h2>${escape(toolCopy.bridge.workedTitle)}</h2><p>${inline(toolCopy.bridge.workedIntro)}</p>${paragraphs(toolCopy.bridge.workedDetails)}<button id="open-worked-counts">${escape(toolCopy.bridge.workedAction)}</button><ol>${toolCopy.bridge.workedSteps.map((step) => `<li>${inline(step)}</li>`).join("")}</ol><h2>${escape(toolCopy.bridge.freshTitle)}</h2><p>${inline(toolCopy.bridge.freshTask)}</p><p>${inline(toolCopy.bridge.freshPrediction)}</p><button id="open-fresh-counts">${escape(toolCopy.bridge.freshAction)}</button><ul>${toolCopy.bridge.freshQuestions.map((question) => `<li>${inline(question)}</li>`).join("")}</ul><p>${inline(toolCopy.bridge.success)}</p></div></details>
<details id="playground-help" class="playground-help"><summary>${escape(labels.help)}</summary><div>${copy.help.map((section) => `<section><h2>${escape(section.title)}</h2>${paragraphs(section.paragraphs)}</section>`).join("")}<p><a href="../NOTICE.md">Sources and licences</a> · <a href="../using-the-workbench/">Using the workbench</a></p></div></details>
<dialog id="new-project-dialog" aria-labelledby="new-project-heading"><form id="new-project-form"><h2 id="new-project-heading">${escape(labels.newProject)}</h2><label>${escape(labels.projectName)}<input id="new-project-name" value="Untitled project" maxlength="80" required></label><label>${escape(labels.projectType)}<select id="new-project-kind">${typeOptions}</select></label><p id="new-project-description"></p><p id="new-project-error" class="project-error" role="status"></p><div class="dialog-actions"><button type="button" data-close-dialog>${escape(labels.cancel)}</button><button type="submit" class="primary">${escape(labels.createProject)}</button></div></form></dialog>
<dialog id="import-project-dialog" aria-labelledby="import-heading"><form id="import-project-form"><h2 id="import-heading">${escape(labels.import)}</h2><label>${escape(labels.projectName)}<input id="import-project-name" maxlength="80" required></label><label>${escape(labels.importAs)}<select id="import-project-kind">${typeOptions}</select></label><pre id="import-preview" tabindex="0" aria-label="Source preview"></pre><p id="import-error" class="project-error" role="status"></p><div class="dialog-actions"><button type="button" data-close-dialog>${escape(labels.cancel)}</button><button type="submit" class="primary">${escape(labels.openImportedProject)}</button></div></form></dialog>
</main>`;
const sharedToolsMarkup =
  playgroundBody.slice(
    playgroundBody.indexOf('<section class="project-tools"'),
    playgroundBody.indexOf("<noscript>"),
  ) +
  playgroundBody.slice(
    playgroundBody.indexOf('<details id="complete-program-guide"'),
    playgroundBody.lastIndexOf("</main>"),
  );
await writeFile(
  new URL("course/project-tools-config.js", root),
  "// Copyright © 2026 Christopher Snow\n// Generated by tools/build-course.js\nexport default " +
    JSON.stringify({
      defaultProject,
      examples,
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
    data: `<script type="application/json" id="playground-data">${JSON.stringify({ defaultProject, examples, copy }).replaceAll("<", "\\u003c")}</script>`,
  }),
);
