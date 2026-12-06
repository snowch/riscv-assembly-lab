import { mountPerformanceReference } from "./performance-reference.js";
import { mountPositiveWalk } from "./sv39-positive-reference.js";
import { mountTlbReference } from "./tlb-reference.js";
import { mountOrderingModel } from "./ordering-reference.js";
import {typedBaremetalObservation,mountTypedBaremetal} from "./typed-baremetal-observation.js";
import {mountPositiveXi} from "./chapter11-positive-observation.js";
import { mountProcess } from "./process-observation.js";
import { mountEcallWrite } from "./ecall-write-observation.js";
import { mountElfStack } from "./elf-stack-observation.js";
import { mountAsciiOutput } from "./ascii-output.js";
import { mountStatsOutput } from "./array-statistics-observation.js";
import { mountFloatingReference } from "./floating-reference.js";
import { mountFpReference } from "./fp-reference.js";
import { mountMixedWidth } from "./mixed-width-observation.js";
import { mountPerformanceTrace } from "./performance-trace.js";
import { mountTraceModel } from "./performance-reference.js";
import { mountTrapReference } from "./trap-reference.js";
import { mountBaremetalReference } from "./baremetal-reference.js";
import { mountProjectReference } from "./project-reference.js";
import { mountCallStack } from "./call-stack-observation.js";
import { mountChapterFour } from "./chapter4-observation.js";
import { mountLoadStore } from "./ldst-observation.js";
import { mountFetchModel } from "./fetch-observation.js";
import { mountLoopDecode } from "./loop-decode-observation.js";
import { mountPseudoLink } from "./pseudo-link-observation.js";
import { mountEncoding } from "./encoding-observation.js";
import { mountObjectiveFollowup } from "./objective-followup.js";
import { mountBranchReference } from "./branch-observation.js";
// Copyright © 2026 Christopher Snow
import { createWorkbench } from "./workbench-controller.js";
import { setupTheme, renderCompletion } from "./home.js";
import { setupCourseNavigation } from "./navigation.js";
import { createPlaygroundLayout } from "../playground/layout.js";
import { fromLesson, transferFragment } from "../playground/projects.js";
import { mountProjects } from "../playground/app.js";
import projectConfig from "./project-tools-config.js";
import { resourceSummary } from "./html.js";
import { renderSourceInstructions } from "./source-instructions.js";
import { independentProgramId } from "./independent-program.js";
import { mountAddReference } from "./add-reference.js";
import { renderProgramStructure } from "./program-structure.js";
import { renderMachineState } from "./machine-state.js";
import { mountCounterWrap } from "./counter-wrap.js";
import { mountNumberScratch, renderNumberObservation } from "./number-readings.js";
import { createOpeningStepObserver } from "./live-step-summary.js";
import { createArithmeticObserver } from "./arithmetic-observation.js";
setupTheme();
renderCompletion();
setupCourseNavigation();
const lesson = JSON.parse(document.getElementById("lesson-data").textContent);
if(lesson.fpConceptual)mountFloatingReference(document);
if(lesson.id==="rvwmo-message-passing"||lesson.id==="coherence-consistency")mountOrderingModel(document.getElementById("ordering-model"));
if(lesson.softwareComparison&&lesson.module==="chapter-7")mountPerformanceReference();
if(lesson.id==="sv39-page-walk")mountPositiveWalk(document.getElementById("sv39-model"),lesson.model);
if(lesson.id==="tlb-sfence"){
 const {createTlbTimeline}=await import("../lessons/tlb-sfence/tlb-model.js");
 mountTlbReference(document.getElementById("tlb-model"),createTlbTimeline,lesson.model);
}
mountCounterWrap(document.getElementById("counter-wrap"), lesson.id);
mountNumberScratch(document.getElementById("number-scratch"), lesson.numberReadings, document.getElementById("number-scratch-practice"));
lesson.kind ??= lesson.language === "c" ? "c" : "asm";
const requiredMemory = lesson.memory;
lesson.memory ??= "data";
const host = document.createElement("div");
host.className = "shared-project-tools";
host.innerHTML = projectConfig.markup;
for (const link of host.querySelectorAll('a[href^="../"]'))
  link.setAttribute("href", "../" + link.getAttribute("href"));
document.getElementById("workbench").closest("main").append(host);
// Keep optional guides with the other resources, before completion/navigation.
const resources = document.querySelector(".lesson-resources");
for (const [id, symbol] of [
  ["complete-program-guide", "code"],
  ["playground-help", "guide"],
]) {
  const guide = host.querySelector("#" + id);
  guide.classList.add("resource-row");
  guide.querySelector("summary").outerHTML = resourceSummary(
    guide.querySelector("summary").textContent,
    symbol,
  );
  resources.insertBefore(guide, resources.querySelector("#lesson-references"));
}
const layout = createPlaygroundLayout(projectConfig.copy.workspace);
let manager;
const machineLesson = lesson.id === "meet-the-machine";
const independentProgram = lesson.id === independentProgramId;
const instructionLesson = independentProgram || ["source-to-machine", "focus-on-instructions"].includes(lesson.id);
const programStructure = lesson.id === "program-structure";
const renderAdd = lesson.id === "add-inside-processor" ? mountAddReference() : null;
const objectiveObserver=mountObjectiveFollowup(document.getElementById("number-observation"),lesson);
const branchObserver = lesson.branchReference ? mountBranchReference(document.getElementById("number-observation"), lesson) : null;
const projectObserver=lesson.projectReference&&(!lesson.baremetalReference||lesson.typedBootReference||typedBaremetalObservation(lesson))?mountProjectReference(document.getElementById("number-observation"),lesson):null;
const callStackObserver = lesson.callStackReference ? mountCallStack(document.getElementById("number-observation"),lesson) : null;
const chapterFourObserver = lesson.chapterFourMemory ? mountChapterFour(document.getElementById("number-observation"),lesson) : null;
const loadStoreObserver = lesson.memoryReference ? mountLoadStore(document.getElementById("number-observation"), lesson) : null;
const encodingObserver = lesson.encodingMode ? mountEncoding(document.getElementById("number-observation"),lesson) : null;
const loopDecodeObserver=lesson.loopTrace?mountLoopDecode(document.getElementById("number-observation"),lesson):null;
const mixedWidthObserver=lesson.mixedWidthReference?mountMixedWidth(document.getElementById("number-observation"),lesson):null;
const fetchObserver=lesson.fetchModel?mountFetchModel(document.getElementById("number-observation"),lesson):null;
const pseudoObserver=lesson.inspectObject?mountPseudoLink(document.getElementById("number-observation"),lesson):null;
const fpObserver=lesson.fpReference?mountFpReference(document.getElementById("number-observation"),lesson):null;
const baremetalObserver=typedBaremetalObservation(lesson)?mountTypedBaremetal(document.getElementById("number-observation"),lesson):lesson.trapReference?mountTrapReference(document.getElementById("number-observation"),lesson):lesson.baremetalReference?mountBaremetalReference(document.getElementById("number-observation"),lesson):null;
const arithmeticObserver = lesson.arithmeticMode && !lesson.branchReference && !lesson.callStackReference && !lesson.projectReference && !lesson.memoryReference && !lesson.encodingMode && !lesson.inspectObject && !lesson.fetchModel && !lesson.loopTrace ? createArithmeticObserver(document.getElementById("number-observation"), lesson) : null;
const openingStep = lesson.referenceComposition && (machineLesson || instructionLesson || programStructure) ? createOpeningStepObserver(lesson.id) : null;
const performanceObserver=lesson.performanceTrace?mountPerformanceTrace(lesson,mountTraceModel(lesson)):null;
const positiveXiObserver=lesson.positiveXiReference?mountPositiveXi(lesson):null;
const processObserver=lesson.processReference?mountProcess():null;
const ecallWriteObserver=lesson.ecallWriteReference?mountEcallWrite():null;
const elfStackObserver=lesson.elfStackReference?mountElfStack():null;
const asciiObserver=lesson.asciiReference?mountAsciiOutput():null;
const statsObserver=lesson.statsReference?mountStatsOutput():null;
const xiObserver=statsObserver??positiveXiObserver??processObserver??ecallWriteObserver??elfStackObserver??asciiObserver;
const controller = createWorkbench(lesson, {
  messages: independentProgram ? {
    ready: "Write your program in the editor, then choose Run to result to pause at inspect_result.",
  } : machineLesson || instructionLesson ? {
    ready: "Choose Start stepping to pause at the first instruction.",
  } : undefined,
  onView(view) {
    layout.update(view);
    if (machineLesson) renderMachineState(view);
    if (instructionLesson) renderSourceInstructions(view, lesson.id);
    if (programStructure) renderProgramStructure(view);
    openingStep?.(view);
    renderAdd?.(view);
    if(projectObserver){projectObserver(view);if(fpObserver)fpObserver(view);if(statsObserver)statsObserver(view);if(lesson.assessmentWorksheet){loopDecodeObserver?.(view);document.getElementById("assessment-answers").hidden=view.activity!=="reference";}if(lesson.typedBootReference||typedBaremetalObservation(lesson))baremetalObserver?.(view);return;}
    if (xiObserver){xiObserver(view);return;}
    if (objectiveObserver(view)) return;
    if (fpObserver) fpObserver(view);
    else if (baremetalObserver) baremetalObserver(view);
    else if (loopDecodeObserver) loopDecodeObserver(view);
    else if (mixedWidthObserver) mixedWidthObserver(view);
    else if (fetchObserver) fetchObserver(view);
    else if (pseudoObserver) pseudoObserver(view);
    else if (encodingObserver) encodingObserver(view);
    else if (branchObserver) branchObserver(view);
    else if (loadStoreObserver) loadStoreObserver(view);
    else if (chapterFourObserver) chapterFourObserver(view);
    else if (callStackObserver) callStackObserver(view);
    else if (arithmeticObserver) arithmeticObserver(view);
    else if (lesson.numberReadings) renderNumberObservation(document.getElementById("number-observation"),view,lesson);
    performanceObserver?.(view);
  },
  onDraft: (...args) => manager?.onDraft(...args),
  onPinsChange: (pins) => manager?.onPins(pins),
  onSnapshot(snapshot) {
    if (snapshot.lesson.module === "playground") return;
    manager?.refresh();
  },
});

layout.bindPin(controller.togglePin);
layout.bindWorkspaceClose(controller.closeWorkspace);
if(!lesson.projectReference)manager = mountProjects(projectConfig, { layout, controller, lesson });
else host.hidden=true;

if (lesson.module === "debugging") layout.select("debugger");
else if (requiredMemory && !lesson.hartPairReference&&!lesson.staticFenceReference&&!lesson.typedBootReference&&!typedBaremetalObservation(lesson)&&!xiObserver) layout.select("memory");
if(lesson.hartPairReference||lesson.staticFenceReference||lesson.typedBootReference||typedBaremetalObservation(lesson)||xiObserver)layout.setToolsOpen(false);

const transferButton = document.getElementById("open-lesson-playground");
if (transferButton) {
  function refreshTransfer() {
    transferButton.disabled = !controller.snapshot().curriculum;
  }
  window.addEventListener("riscv-workbench-source-changed", refreshTransfer);
  refreshTransfer();
  transferButton.addEventListener("click", () => {
    const { lesson, source, fixture, activity, draft } = controller.snapshot();
    try {
      const project = fromLesson(lesson, source, fixture, activity);
      project.origin.draft = draft;
      location.assign("../../playground/" + transferFragment(project));
    } catch (error) {
      const message = document.getElementById("lesson-transfer-error");
      message.textContent = error.message;
      message.hidden = false;
    }
  });
}
