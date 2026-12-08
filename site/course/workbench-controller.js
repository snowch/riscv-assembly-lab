import {typedPortScope} from "./port-typed-scope.js";
import {typedBaremetalObservation} from "./typed-baremetal-observation.js";
import { trapPlan } from "./trap-reference.js";
import { callStackStartLine, callStackMissingSave } from "./call-stack-observation.js";
import { loadStoreStartLine } from "./ldst-observation.js";
import { fetchStartLine } from "./fetch-observation.js";
import { pseudoStartLine } from "./pseudo-link-observation.js";
import { encodingSourceLine } from "./encoding-observation.js";
import { jumpSourceLine } from "./jump-observation.js";
import { branchSourceLine } from "./branch-observation.js";
import { chapterStartLine } from "./arithmetic-observation.js";
// Copyright © 2026 Christopher Snow
import { Session } from "./session.js";
import { runtimeRecovery } from "../runner-controls.mjs";
import { lessonDraftKeys } from "./draft-keys.js";
import { linkedInstruction } from "./debugging.js";
import { DebuggerPanel } from "./debugger.js";
import {
  REGISTERS,
  registerIndex,
  reading,
  hex,
  makeProgram,
  readState,
  learnerOutput,
  checkState,
  diagnosticLocation,
} from "./model.js";
import { sourceZip } from "./zip.js";
import { projectOptions, projectTarget, projectAssemblyIdentity, projectArchive, projectEvidenceArchive, readProjectArchive, projectDiagnosticLocation } from "./project-workspace.js";
import { createProjectCallTracker } from "./project-reference.js";
import { createSourceEditor } from "./editor.js";
import { setupWorkbench } from "./workspace.js";
import { debuggerMarkup } from "./debugger.js";
import { completion, setComplete, renderCompletion } from "./home.js";
import { focusLessonId, focusRegions, containsLine, regionLabel } from "./source-folding.js";
import { addLine } from "./add-reference.js";
import { revealReferenceFeedback } from "./reference-layout.js";
import { callLines, programRegions } from "./program-structure.js";
import { independentProgramId, resultLabel } from "./independent-program.js";
import toolCopy from "./tool-context-copy.js";
const feedback = toolCopy.lessonFeedback;
export function createWorkbench(
  initialContext,
  {
    curriculum = true,
    onDraft = () => {},
    onSnapshot = null,
    onView = () => {},
    onPinsChange = () => {},
    messages = {},
  } = {},
) {
  const $ = (id) => document.getElementById(id);
  let lesson = initialContext;
  const lessonPage = curriculum;
  let lessonSession = null;
  let activity = "explore",
    caseIndex = 0,
    state = null,
    builtSource = null,
    builtFingerprint = null,
    output = "",
    serial = "",
    paused = false,
    busy = false,
    batch = false,
    stopped = false,
    initialFixture = {},
    builtInfo = null,
    trace = [],
    activeLine = null,
    hintIndex = 0,
    undoSource = null,
    checkedSource = null,
    memoryMoment = "before",
    predictionAtRun = "",
    debugFinalState = null,
    currentPc = null,
    observationWhen = "",
    lastStep = null,
    pauseId = null;
  let stepInFlight = false;
  let resultRun = false, resultReached = false, resultRevealed = false;
  let session = null;
  const tabDrafts = new Map();
  const independentEditorStates = new Map();
  const attemptKey = `riscv-assembly-lab:${initialContext.id}:attempted:v1`;
  let independentAttempted = false, asciiRunRevision=0;
  const xiObserved=()=>Boolean(lesson.statsReference||lesson.asciiReference||lesson.elfStackReference||lesson.ecallWriteReference||lesson.processReference);
  const xiReveal=()=>xiObserved()||lesson.positiveXiReference;
  if (initialContext.id === independentProgramId || initialContext.chapterFourMemory && initialContext.id === "array-string-library" || initialContext.projectAttemptGatedReference) {
    try { independentAttempted = localStorage.getItem(attemptKey) === "1"; } catch {}
  }
  if (initialContext.id === independentProgramId) $("broken-sum-task").textContent = initialContext.debugTask;
  // Stage B: only the actual complete Hello output configuration gets these
  // policies. All other generated lessons and independent projects keep
  // their existing cancellation and completion behavior.
  let helloCompletionSaved = true;
  const isHelloOutput = () => curriculum && lesson.id === "hello-world" &&
    lesson.kind === "program" && lesson.referenceShell === "output";
  const isIndependent = () => curriculum && lesson.id === independentProgramId;
  const projectReferenceGated = key => [lesson.projectAttemptGatedReference].flat().includes(key);
  const hasAttemptGatedReference = () => curriculum && lesson.chapterFourMemory && lesson.id === "array-string-library";
  const isChapterDraft = () => curriculum && Boolean(lesson.chapterDrafts);
  const activeObjective = () => isChapterDraft() && lesson.chapterDrafts[activity]?.objectiveFollowup;
  const completeOutputDraft = () => isChapterDraft() && Boolean(lesson.chapterDrafts[activity]?.completeOutput);
  const fpContextCheckpoints = () => isProjectReference() && lesson.fpReference==="abi" ? projectDraft()?.contextCheckpoints : null;
  const resultCheckpoint = () => activeObjective() ? resultLabel : fpContextCheckpoints()?.[0] ?? lesson.chapterResultLabel??resultLabel;
  const supportsFolding = () => lesson.id === focusLessonId || (curriculum && lesson.foldSource);
  const draftLabel = () => activity === "challenge" ? "Exercise" :
    isIndependent() ? (activity === "broken-sum" ? "Debug a broken sum" : "Your program") : isChapterDraft() ? (lesson.chapterDrafts[activity]?.title ?? lesson.chapterExploreLabel ?? "Example") : "Example";
  const draftStarter = () => activity === "challenge" ? lesson.challenge.starter :
    activity === "broken-sum" ? lesson.debugSource : lesson.projectDrafts?.[activity]?.files.find(f=>f.name===projectFile)?.source ?? lesson.chapterDrafts?.[activity]?.starter ?? lesson.starter;
  const isProjectReference = () => curriculum && Boolean(lesson.projectDrafts);
  const projectDraft = () => lesson.projectDrafts?.[activity];
  const hostOnly=()=>isProjectReference()&&Boolean(projectDraft()?.hostProfile);
  let projectFile=initialContext.projectDrafts?.explore?.entry??null, parkObservation=null, uartObservation=null, projectTracker=null;
  let projectAssembly=null, capturedAssemblyKey=null;
  const projectKey=(name,which=activity)=>lessonDraftKeys(lesson.id,which+":file:"+name);
  const editorStateKey=()=>isProjectReference()?activity+":"+projectFile:activity;
  const currentLanguage=()=>isProjectReference()?(projectFile?.endsWith(".c")?"c":hostOnly()&&!projectFile?.endsWith(".S")?"linker":projectFile?.endsWith(".ld")?"linker":"asm"):lesson.language;
  const caseRecords = new Map();
  const workbench = setupWorkbench();
  $("source").disabled = false;
  const mountEditor = () =>
    createSourceEditor($("source"), {
      language: currentLanguage(),
      breakpoints: !isHelloOutput()&&!isProjectReference(),
      foldRegions: supportsFolding() ? text=>focusRegions(text, resultCheckpoint()) : undefined,
      onFoldsChanged() {
        renderFoldingControls();
        sizeEditor();
      },
      onChange: onSourceChange,
      onToggleBreakpoint(line) {
        if (busy || batch) return;
        debuggerPanel.toggleLine(line);
        if (!supportsFolding()) workbench.inspect("debugger");
      },
    });
  const mountDebugger = () =>
    new DebuggerPanel($("debugger-panel"), {
      stackRoot: $("inspect-stack"),
      lesson,
      onBreakpoints(selection) {
        session?.setBreakpoints(selectedBreakpoints(selection));
        lineNumbers();
        if (lesson.branchReference || ["program-structure", "add-inside-processor"].includes(lesson.id)) publishView();
      },
      onWatches(watches) {
        session?.setWatches(watches);
      },
      onInspect() {
        if (paused) session?.inspect();
      },
      onPins() {
        renderRegisters();
        publishView();
        onPinsChange([...debuggerPanel.pins]);
      },
    });
  let source = mountEditor();
  let debuggerPanel = hostOnly()?null:mountDebugger();
  const key = () => isProjectReference()?projectKey(projectFile).source:lessonDraftKeys(lesson.id, activity).source;
  const undoKey = () => isProjectReference()?projectKey(projectFile).undo:lessonDraftKeys(lesson.id, activity).undo;
  const fixture = () =>
    activity === "challenge" ? lesson.challenge.cases[caseIndex] : {};
  function storedProjectFile(file){
    const k=projectKey(file.name).source;
    if(tabDrafts.has(k))return tabDrafts.get(k);
    try{return localStorage.getItem(k)??file.source;}catch{return file.source;}
  }
  const explicitOptions=()=>isProjectReference()&&Boolean(projectDraft()?.buildOptions);
  const optionsKeys=()=>lessonDraftKeys(lesson.id,activity+":build-options");
  function readOptions(previous=false){
    const p=projectDraft(), k=optionsKeys()[previous?"undo":"source"];
    let raw=tabDrafts.get(k);
    if(!tabDrafts.has(k)){try{raw=localStorage.getItem(k);}catch{}}
    if(raw!=null){try{return projectOptions(JSON.parse(raw),p.files);}catch{}}
    return previous?null:projectOptions(p.buildOptions,p.files);
  }
  function writeOptions(current,previous){
    const k=optionsKeys();
    const next=JSON.stringify(current),undo=previous?JSON.stringify(previous):null;
    tabDrafts.set(k.source,next);tabDrafts.set(k.undo,undo);
    try{localStorage.setItem(k.source,next);if(undo===null)localStorage.removeItem(k.undo);else localStorage.setItem(k.undo,undo);}
    catch{$("save-state").textContent="Draft is tab-only · download to keep it";}
  }
  function refreshProjectOptions(){
    if(!explicitOptions()||!$("project-assembler-relax"))return;
    const options=readOptions();
    $("project-assembler-relax").checked=options.assemblerRelax;
    $("project-linker-relax").checked=options.linkerRelax;
    $("project-script-name").textContent=options.linkerScript;
    if($("project-hart-count")){
      $("project-hart-count").value=String(options.hartCount);
      $("project-hart-availability").textContent=options.hartCount===2
        ?(lesson.hartPairReference?"Selected two-hart reference: serialized actual ISA steps.":"Two-hart execution is not qualified for this activity. Assemble or link only.")
        :lesson.id==="boot-print"&&lesson.baremetalReference?"Selected one-hart UART profile.":lesson.singleReservationReference&&activity==="single"?"Selected one-hart reservation profile.":lesson.staticFenceReference?"Selected one-hart static instruction-fetch profile.":typedBaremetalObservation(lesson)?"Selected ordinary one-hart profile; only the specified edits qualify to Run.":"Execution acceptance pending. Assemble or link only.";
    }
    $("project-assembler-relax").disabled=projectTarget(options)==="bare-metal";
    $("project-linker-relax").disabled=projectTarget(options)==="bare-metal";
    $("project-options-restore").textContent=readOptions(true)?"Undo options restore":"Restore build options";
  }
  function projectSnapshot(){
    const p=projectDraft();
    return {entry:p.entry,files:p.files.map(f=>({name:f.name,source:f.name===projectFile?source.value:storedProjectFile(f)})),
      ...(p.buildOptions?{buildOptions:readOptions()}: {}),...(p.hostProfile?{hostProfile:p.hostProfile}:{})};
  }
  function assemblyKey(snapshot=projectSnapshot()){
    return projectAssemblyIdentity(snapshot);
  }
  const currentCapture=()=>explicitOptions()&&session?.hasProjectCapture&&capturedAssemblyKey===assemblyKey();
  function discardProjectCapture(){
    if(explicitOptions()&&session?.hasProjectCapture)session.stop();
    projectAssembly=null;capturedAssemblyKey=null;
  }
  function updateProjectOptions(next,previous){
    if(!explicitOptions())return;
    const normalized=projectOptions(next,projectDraft().files),old=readOptions();
    const snapshot=projectSnapshot();
    const assemblerChanged=projectAssemblyIdentity({...snapshot,buildOptions:old})!==projectAssemblyIdentity({...snapshot,buildOptions:normalized});
    if(busy||paused||assemblerChanged) {
      cancelExecution();discardProjectCapture();
    }
    writeOptions(normalized,previous);
    refreshProjectOptions();debuggerPanel.sourceChanged();
    clearState("Build options changed. Build again to observe current results.");
    completeSource();status("Build options changed. Build again or relink current captured objects.","Ready");
    controls();
  }

  const fingerprint = () => JSON.stringify([isProjectReference()?projectSnapshot():source.value, activity, caseIndex]);
  function selectedBreakpoints(selection = debuggerPanel.getBreakpoints()) {
    if(lesson.processReference && $("chapter-breakpoint")?.checked)return {...selection,symbols:["parent_before","child_after","parent_after","inspect_result"]};
    if(lesson.ecallWriteReference && $("chapter-breakpoint")?.checked)return {...selection,symbols:["call_write","after_write","inspect_result"]};
    if(isProjectReference()){
      const symbols=[...(projectDraft().debugLabels??[]),...projectDraft().boundaries,resultCheckpoint()];
      if(lesson.trapReference){
        const plan=trapPlan(projectSnapshot().files.find(f=>f.name==="lesson.s").source,lesson.starter);
        return {symbols,...(plan?{lines:[plan.frame,plan.mret]}:{})};
      }
      return {symbols,addresses:[...(explicitOptions()?(selection.addresses??[]):[]),...(projectTracker?.addresses()??[])]};
    }
    if ((isIndependent() && $("independent-breakpoint").checked) || (isChapterDraft() && $("chapter-breakpoint").checked))
      return { ...selection, symbols: [resultCheckpoint()] };
    const startBreakpoint=lesson.chapterDrafts?.[activity]?.startBreakpoint??lesson.chapterStartBreakpoint;
    if(isChapterDraft() && startBreakpoint && $("chapter-start-breakpoint")?.checked){
      if(startBreakpoint.symbol)
        return {...selection,symbols:[startBreakpoint.symbol]};
      if (lesson.loopLabel && !lesson.chapterDrafts?.[activity]?.startBreakpoint)
        return { ...selection, symbols: [lesson.loopLabel, lesson.chapterResultLabel] };
      const line=lesson.callStackReference?callStackStartLine(source.value,lesson,activity):lesson.memoryReference?loadStoreStartLine(source.value):lesson.fetchModel?fetchStartLine(source.value):lesson.inspectObject?pseudoStartLine(source.value):lesson.encodingMode?encodingSourceLine(source.value,lesson.encodingMode):lesson.branchReference?branchSourceLine(source.value):lesson.arithmeticMode==="jump"?jumpSourceLine(source.value):chapterStartLine(source.value,startBreakpoint.instruction);
      if(line!==null)return {...selection,lines:[...(selection.lines??[]),line],...(lesson.branchReference||startBreakpoint.includeResult?{symbols:[resultCheckpoint()]}:{})};
    }
    return selection;
  }
  function updateIndependentDraft() {
    if (!isIndependent()) return;
    const broken = activity === "broken-sum";
    $("independent-draft-tools").hidden = !broken;
    $("open-broken-sum").disabled = !independentAttempted || broken;
    $("broken-sum-availability").hidden = independentAttempted;
  }
  function referenceActivityShell() {
    if (!curriculum || !lesson.referenceComposition) return lesson.referenceShell;
    if(isProjectReference())return !resultRun&&(paused||busy||stepInFlight)?"step":"result";
    if (isIndependent()) return activity === "broken-sum" ? "step" : "result";
    if (lesson.callStackReference) {
      if(callStackMissingSave(source.value,lesson)!==null)return "step";
      // An intentional manual Debug/Step session keeps the Step-primary row;
      // ordinary successful drafts start with Run to result as primary.
      return !resultRun && (paused||busy||stepInFlight) ? "step" : "result";
    }
    if (lesson.memoryReference) return "step";
    if (isChapterDraft() && lesson.encodingMode) return "step";
    if (isChapterDraft() && lesson.arithmeticMode && activity !== "explore")
      return lesson.chapterDrafts[activity]?.startAtBranch ? "step" : "result";
    return lesson.referenceShell;
  }
  function updateChapterDraft() {
    const controls = $("chapter-draft-controls");
    if (!controls) return;
    controls.hidden = !isChapterDraft() || (lesson.referenceComposition && (lesson.referenceShell === "result" || lesson.arithmeticMode) && activity === "explore");
    if ($("chapter-manual-breakpoint")) $("chapter-manual-breakpoint").hidden = !isChapterDraft()||isProjectReference();
    if (!isChapterDraft()) return;
    const task = $("chapter-active-task");
    const draft = lesson.chapterDrafts[activity];
    // The displayed primary worked example is not a claim about the separate
    // helper's output or result. Reuse the named draft task while it is active.
    if(Object.values(lesson.chapterDrafts).some(d=>d.completeOutput))
      for(const node of document.querySelectorAll(".reference-first-action,.reference-followup,.lesson-explanation,#experiment,#arithmetic-worked-cases"))
        node.hidden=completeOutputDraft();
    const startLabel=$("chapter-start-breakpoint")?.closest("label");
    if(startLabel){
      startLabel.hidden=Boolean(activeObjective())&&!draft?.startBreakpoint;
      if((lesson.chapterFourMemory?.alignment||draft?.startBreakpoint||lesson.chapterDrafts?.["early-zero-halving"]) && startLabel.lastChild?.nodeType===3)
        startLabel.lastChild.textContent=" "+(draft?.startBreakpoint??lesson.chapterStartBreakpoint).label;
    }
    const manualLabel=$("chapter-breakpoint")?.closest("label")?.querySelector("code");
    if(manualLabel)manualLabel.textContent=resultCheckpoint();
    const reservationDiagnostic=lesson.id==="reservation-retry"&&lesson.chapterDrafts?.diagnostic;
    if(reservationDiagnostic){
      const cue=document.querySelector(".reference-first-action");
      if(cue)cue.textContent=activity==="diagnostic"?reservationDiagnostic.cue:activity==="single"?lesson.chapterDrafts.single.cue:lesson.firstRun;
    }
    task.hidden = !draft || Boolean(reservationDiagnostic&&["diagnostic","single"].includes(activity));
    task.textContent = draft?.task ?? "";
    const cases = $("chapter-active-cases");
    if (cases) {
      cases.hidden = !draft?.cases || Boolean(activeObjective()) || Boolean(lesson.chapterFourMemory);
      if(completeOutputDraft())cases.hidden=true;
      cases.textContent = draft?.cases && !activeObjective() ? (fpContextCheckpoints()?"Edit a fresh case; Run to first checkpoint, then Continue and compare actual named pauses.":draft.caseColumns?.length>2 ? "Use the fresh cases in the activity table below. Run to result and compare the actual readings." : "Fresh cases (" + (isProjectReference()&&draft.caseColumns?.length===2?draft.caseColumns.join(" → "):"input t0 → expected t2") + "): " + draft.cases.map(([a,b])=>`${a} → ${b}`).join("; ") + ". Run to result; Continue after each case.") : "";
    }
    for(const note of document.querySelectorAll("#project-reference-availability,[data-project-reference-availability]"))note.hidden=independentAttempted;
    for (const button of document.querySelectorAll("[data-chapter-draft]"))
      button.disabled = button.dataset.chapterDraft === activity || (hasAttemptGatedReference() && button.dataset.chapterDraft === "reference" && !independentAttempted || projectReferenceGated(button.dataset.chapterDraft)&&!independentAttempted);
    if ($("chapter-reference-availability")) $("chapter-reference-availability").hidden = independentAttempted;
  }
  function recordProjectAttempt(event){
    if(!lesson.projectAttemptGatedReference||activity!==(lesson.projectAttemptActivity??"explore")||independentAttempted||builtFingerprint!==fingerprint())return;
    const checkpoint=linkedInstruction(builtInfo,resultCheckpoint());
    if(!checkpoint||BigInt(event.pc)!==BigInt(checkpoint.address)||(event.state?.pairObservation&&event.state.pairObservation.selectedHart!==0))return;
    independentAttempted=true;
    try{localStorage.setItem(attemptKey,"1");}catch{}
    updateChapterDraft();
  }
  function recordIndependentAttempt() {
    if (!(isIndependent() || hasAttemptGatedReference()) || activity !== "explore" || independentAttempted || !builtSource?.trim()) return;
    independentAttempted = true;
    try { localStorage.setItem(attemptKey, "1"); } catch {}
    updateIndependentDraft();
    updateChapterDraft();
  }
  function clearIndependentCompletion() {
    if (!isIndependent() || activity !== "explore" || !$("lesson-complete").checked) return;
    $("lesson-complete").checked = false;
    setComplete(lesson.id, false);
    renderCompletion();
  }
  function status(message, badge = "Ready", error = false) {
    $("run-status").textContent = message;
    $("state-badge").textContent = badge;
    $("run-status").classList.toggle("error", error);
  }
  function saveDraft() {
    if (!curriculum) {
      onDraft(source.value, lesson);
      return;
    }
    tabDrafts.set(key(), source.value);
    tabDrafts.set(undoKey(), undoSource);
    try {
      // Save the previous draft before replacing the current durable draft.
      if (undoSource !== null) localStorage.setItem(undoKey(), undoSource);
      localStorage.setItem(key(), source.value);
      if (undoSource === null) localStorage.removeItem(undoKey());
      $("save-state").textContent = "Draft saved in this browser";
    } catch {
      $("save-state").textContent = "Draft is tab-only · download to keep it";
    }
  }
  function restoreUndo() {
    try {
      undoSource = tabDrafts.has(undoKey())
        ? tabDrafts.get(undoKey())
        : localStorage.getItem(undoKey());
    } catch {
      undoSource = null;
    }
    updateRestoreLabel();
  }
  function updateRestoreLabel() {
    $("restore").textContent =
      undoSource !== null
        ? "Undo restore"
        : curriculum
          ? (isProjectReference() ? "Restore file" : isIndependent() ? "Reset draft" : "Restore starter")
          : "Restore loaded source";
  }
  function updateExercise() {
    if (!$("exercise-work")) return;
    const active = curriculum && activity === "challenge";
    $("exercise-work").hidden = !active;
    $("challenge-controls").hidden = !active;
    $("check-cases").hidden = !active;
    $("run").classList.toggle("primary", !active);
    const task = $("exercise-task");
    $(active ? "exercise-work" : "exercise-preview").prepend(task);
    $("start-challenge").textContent = active
      ? "Go to exercise editor"
      : "Load exercise";
  }
  function updateCaseResultContext() {
    const note = $("case-result-context");
    if (note)
      note.hidden = checkedSource === null || checkedSource === source.value;
  }
  function restoreDraft(fallback) {
    if (!curriculum) return fallback;
    if (tabDrafts.has(key())) return tabDrafts.get(key());
    try {
      return (
        localStorage.getItem(key()) ??
        (lesson.id === "addition" && activity === "explore"
          ? localStorage.getItem("riscv-assembly-lab:addition-source:v1")
          : null) ??
        fallback
      );
    } catch {
      $("save-state").textContent = "Draft is tab-only · download to keep it";
      return fallback;
    }
  }
  function refreshProjectPicker(){
    if(!isProjectReference())return;
    const picker=$("project-file-picker"),files=projectDraft().files;
    picker.replaceChildren(...files.map(f=>{const option=document.createElement("option");option.value=f.name;option.textContent=f.name;return option;}));
    picker.value=projectFile;
    $("source-heading").textContent=projectFile;
    if(hostOnly()){
      $("project-language").textContent="RV32 · pinned SDK host";
      $("source-help").textContent="Editable complete host source";
      $("source").setAttribute("aria-label","Project source: "+projectFile);
      $("download").textContent="Download current source ZIP";
      $("editor-context").textContent=lesson.hostActivityLabels?.[activity]??"Example";
      if($("host-project-activity"))$("host-project-activity").value=activity;
      for(const section of document.querySelectorAll("[data-host-activity]"))section.hidden=section.dataset.hostActivity!==activity;
      for(const section of document.querySelectorAll("[data-host-checker]"))section.hidden=section.dataset.hostChecker!==(activity==="explore"?"sum":"decimal");
      return;
    }
    const typedBare=explicitOptions()&&projectTarget(readOptions())==="bare-metal";
    $("project-language").textContent=currentLanguage()==="linker"?(lesson.baremetalReference?"GNU linker · lab.ld":"Linker script"):typedBare?"Browser: RV64IMA/Zicsr/Zifencei · LP64":lesson.baremetalReference?"Browser: RV64IMA · LP64":currentLanguage()==="c"?"Browser: TinyCC · RV64":"Browser: RV64GC · xv6";
    if(explicitOptions())$("source-help").textContent=currentLanguage()==="linker"?"Editable linker script (GNU ld input)":currentLanguage()==="c"?"Editable C source":"Editable assembly source";
    if(lesson.baremetalReference) $("source-help").textContent=currentLanguage()==="linker"?"Editable complete linker script":"Editable complete assembly source";
    refreshProjectOptions();
    $("source").setAttribute("aria-label","Project source: "+projectFile);
    $("download").textContent="Download project ZIP";
  }
  function remountProjectEditor(value,previous){
    if(previous?.doc.toString()===value)source.restoreDraftState(previous);
    else source.value=value;
    source.setLanguage(currentLanguage(),"Project source: "+projectFile);
    refreshProjectPicker();
  }
  function switchProjectFile(next){
    if(!isProjectReference()||next===projectFile||!projectDraft().files.some(f=>f.name===next))return;
    workbench.preservePosition(()=>{
      saveDraft();independentEditorStates.set(editorStateKey(),source.draftState);
      projectFile=next;restoreUndo();
      const value=restoreDraft(draftStarter()),previous=independentEditorStates.get(editorStateKey());
      remountProjectEditor(value,previous);completeSource();controls();
    });
    $("project-file-picker").focus({preventScroll:true});
  }
  $("project-file-picker")?.addEventListener("change",event=>switchProjectFile(event.target.value));
  if(hostOnly()){
    // Reuse the existing file picker, editor, per-file draft/undo keys and
    // archive handlers, without constructing a runtime Session or Run actions.
    source.value=restoreDraft(draftStarter());refreshProjectPicker();restoreUndo();completeSource();
    source.setLanguage(currentLanguage(),"Project source: "+projectFile);
    $("restore").addEventListener("click",restoreSource);bindSourceTransfers();
    $("expand-editor").addEventListener("click",()=>{
      const expanded=$("source-editor").classList.toggle("expanded");
      $("expand-editor").setAttribute("aria-expanded",String(expanded));
      $("expand-editor").textContent=expanded?"Collapse editor":"Expand editor";
    });
    $("host-project-activity")?.addEventListener("change",event=>{
      const next=event.target.value;
      if(next===activity||!lesson.projectDrafts[next]?.hostProfile)return;
      workbench.preservePosition(()=>{
        saveDraft();independentEditorStates.set(editorStateKey(),source.draftState);
        activity=next;projectFile=projectDraft().entry;restoreUndo();
        const value=restoreDraft(draftStarter()),previous=independentEditorStates.get(editorStateKey());
        remountProjectEditor(value,previous);completeSource();
      });
    });
    const instructions=$("host-build-instructions"),toggle=$("host-instructions-toggle");
    toggle.addEventListener("click",()=>{
      instructions.open=!instructions.open;
      if(instructions.open)instructions.scrollIntoView({block:"nearest"});
    });
    instructions.addEventListener("toggle",()=>toggle.setAttribute("aria-expanded",String(instructions.open)));
    const complete=$("lesson-complete");
    if(complete){
      complete.checked=completion().includes(lesson.id);
      complete.addEventListener("change",()=>{const saved=setComplete(lesson.id,complete.checked);renderCompletion();
        $("transfer-completion-status").textContent=saved?"Completion saved in this browser.":"Completion is tab-only.";});
    }
    window.addEventListener("resize",sizeEditor);
    document.fonts.ready.then(sizeEditor);
    const api={snapshot:()=>({curriculum:true,lesson,activity,source:source.value,project:projectSnapshot()}),
      closeWorkspace:()=>workbench.close()};
    window.riscvWorkbench=api;window.dispatchEvent(new Event("riscv-workbench-ready"));
    return api;
  }

  for(const id of ["project-assembler-relax","project-linker-relax"])$(id)?.addEventListener("change",()=>{
    if(!explicitOptions())return;
    updateProjectOptions({...readOptions(),assemblerRelax:$("project-assembler-relax").checked,linkerRelax:$("project-linker-relax").checked},readOptions(true));
  });
  $("project-hart-count")?.addEventListener("change",()=>{
    if(explicitOptions())updateProjectOptions({...readOptions(),hartCount:Number($("project-hart-count").value)},readOptions(true));
  });
  $("pair-hart-select")?.addEventListener("change",()=>{
    if(paused&&!busy&&state?.pairObservation){
      const picker=$("pair-hart-select"),next=Number(picker.value);
      picker.value=String(state.pairObservation.selectedHart);picker.disabled=true;
      session.selectHart(next);
    }
  });
  $("project-options-restore")?.addEventListener("click",()=>{
    if(explicitOptions())updateProjectOptions(readOptions(true)??projectDraft().buildOptions,readOptions());
  });
  $("project-assemble")?.addEventListener("click",()=>{if(explicitOptions()&&!busy&&!paused)runOnce({mode:"assemble"}).catch(()=>{});});
  $("project-link")?.addEventListener("click",()=>{if(explicitOptions()&&!busy&&!paused)runOnce({mode:"link",relink:currentCapture()}).catch(()=>{});});

  function lineNumbers(revealLine = paused ? activeLine : null) {
    if (supportsFolding() && revealLine) {
      const folds = source.folds;
      const hidden = folds.find(region => region.folded && containsLine(region, revealLine));
      if (hidden) {
        source.setFolds(folds.filter(region => region.folded && region !== hidden).map(region => region.id));
        $("source-fold-status").textContent = `${hidden.label} expanded to show the next instruction.`;
      }
    }
    source.renderState({
      activeLine:isProjectReference()&&currentLanguage()==="linker"?null:activeLine,
      breakpoints: debuggerPanel.getBreakpoints().lines,
      disabled: busy || batch,
      regions: lesson.id === "program-structure" ? programRegions(source.value) : [],
    });
    renderFoldingControls(revealLine);
  }
  function renderFoldingControls(revealLine = paused ? activeLine : null) {
    const controls = $("source-folding");
    if (!controls) return;
    controls.hidden = !supportsFolding();
    $("focus-source").hidden = controls.hidden;
    if (controls.hidden) return;
    const regions = source.folds;
    const toggle = $("focus-source");
    const folded = regions.some(region => region.folded);
    toggle.setAttribute("aria-pressed", String(folded));
    toggle.disabled = !regions.length;
    for (const id of ["entry","exit"]) {
      const button = $("fold-" + id);
      const region = regions.find(candidate => candidate.id === id);
      button.hidden = !region;
      if (!region) continue;
      const current = containsLine(region, revealLine);
      button.setAttribute("aria-expanded", String(!region.folded));
      button.setAttribute("aria-disabled", String(current));
      button.textContent = `${region.folded ? "Expand" : "Fold"} ${regionLabel(region)}${current ? " · next instruction" : ""}`;
    }
    $("source-fold-unavailable").hidden = Boolean(regions.length);
  }
  function sizeEditor() {
    const style = getComputedStyle(source.contentDOM);
    const height =
      source.visibleLineCount * parseFloat(style.lineHeight) +
      parseFloat(style.paddingTop) +
      parseFloat(style.paddingBottom) +
      2;
    $("source-editor").style.setProperty(
      "--editor-content-height",
      `${Math.ceil(height)}px`,
    );
  }
  function stale() {
    const sourceChanged =
      builtFingerprint !== null && fingerprint() !== builtFingerprint;
    $("snapshot-note").hidden = !sourceChanged;
    $("download-elf").disabled = sourceChanged || !builtInfo?.elf;
  }
  function publishView(program = makeProgram(source.value, lesson, fixture())) {
    onView({
      program,
      source: source.value,
      activity,
      ...(isProjectReference()?{projectFile,projectTrace:projectTracker?.rows()??[],projectAssembly,...(lesson.baremetalReference?{parkObservation,uartObservation}:{})}:{}),
      resultRun,
      chapterStart: Boolean(isChapterDraft() && $("chapter-start-breakpoint")?.checked),
      context: lesson,
      build: builtInfo,
      buildSource: builtSource,
      output,
      pc: currentPc,
      stale: builtFingerprint !== null && fingerprint() !== builtFingerprint,
      pins: [...debuggerPanel.pins],
      state,
      lastStep,
      pauseId,
      ...(xiObserved()?{runRevision:asciiRunRevision}:{}),
      breakpoints: debuggerPanel.getBreakpoints(),
      effectiveBreakpoints: lesson.branchReference ? selectedBreakpoints() : undefined,
      observationWhen,
      paused,
      busy,
      badge: $("state-badge").textContent,
      readingMode: $("reading").value,
    });
  }
  function completeSource() {
    if(hostOnly()){sizeEditor();$("host-source-status").textContent=lesson.hostPicoBuild?"Current editable source · Build Pico 2 or download the source ZIP. Recorded evidence is historical.":"Current editable source · download these files and build on your computer. Recorded evidence is historical.";window.dispatchEvent(new Event("riscv-workbench-source-changed"));return;}
    const program = makeProgram(source.value, lesson, fixture());
    const bareMetal = lesson.target === "bare-metal";
    $("download-elf").hidden = !bareMetal && !explicitOptions() && !lesson.statsReference && !lesson.elfStackReference && !lesson.ecallWriteReference && !lesson.processReference && !["source-to-machine", focusLessonId].includes(lesson.id);
    const outputLabel = bareMetal ? "UART output" : "Program output";
    $("program-output-label").textContent = outputLabel;
    $("console").setAttribute("aria-label", outputLabel);
    $("program-output-help").textContent = bareMetal
      ? (isProjectReference() ? "Observed supported UART text; other nonzero bytes are escaped, NUL is not observable." : "Bytes sent by your program")
      : "Your code’s console text";
    $("serial-log-label").textContent = bareMetal
      ? "Raw UART log"
      : "xv6 serial log";
    $("serial-log-help").textContent = bareMetal
      ? "Includes carriage returns"
      : "Boot, program and shell";
    $("complete-source-help").textContent =
      lesson.kind === "program"
        ? "The complete source matches the editor. It defines its own entry and initialisation."
        : "This includes the supplied entry, capture and exit code.";
    $("elf-layout-help").textContent = bareMetal
      ? "The ELF describes where to load the image. The startup code sets the stack pointer."
      : "xv6 loads the ELF regions and sets the initial stack before entering the program.";
    if(isProjectReference()){
      $("complete-source-help").textContent="All explicit current project files are shown below; this listing is for reading, not a combined executable.";
      $("complete-description").textContent="All explicit project files";
      const project=projectSnapshot();
      $("complete-source").textContent=project.files.map(f=>f.name+"\n"+f.source).join("\n\n")+(project.buildOptions?"\n\nproject-options.json\n"+JSON.stringify({schema:1,entry:project.entry,buildOptions:project.buildOptions},null,2):"");
      $("download-complete").textContent="Download project ZIP";
    }else $("complete-source").textContent = program.source;
    if ($("complete-c-source"))
      $("complete-c-source").textContent = source.value;
    updateCaseResultContext();
    sizeEditor();
    lineNumbers();
    stale();
    publishView(program);
    onSnapshot?.({
      source: source.value,
      lesson,
      fixture: fixture(),
      activity: activity === "challenge" || activity === "exercise" ? "exercise" : "example",
    });
    window.dispatchEvent(new Event("riscv-workbench-source-changed"));
  }
  function controls() {
    if(hostOnly())return;
    for (const button of document.querySelectorAll(
      ".project-tools button,.project-tools select,#setup-form button",
    )) {
      if (batch) {
        if (!button.hasAttribute("data-batch-disabled"))
          button.dataset.batchDisabled = String(button.disabled);
        button.disabled = true;
      } else if (button.hasAttribute("data-batch-disabled")) {
        button.disabled = button.dataset.batchDisabled === "true";
        delete button.dataset.batchDisabled;
      }
    }
    // The separate broken-sum activity teaches stepping, not the primary
    // independent result check. Reuse the same approved step action row.
    if (curriculum && lesson.referenceComposition && ((isProjectReference()&&lesson.baremetalReference) || isIndependent() || (isChapterDraft() && lesson.arithmeticMode))) {
      const shell = referenceActivityShell();
      $("workbench").dataset.referenceShell = shell;
      $("workbench").dataset.referenceStart = shell === "step" ? (isIndependent() ? "step" : "debug") : "run";
    }
    const referenceStep = curriculum && $("workbench").dataset.referenceShell === "step";
    if(lesson.fpReference==="abi")$("workbench").dataset.fpContext=String(Boolean(fpContextCheckpoints()));
    $("workbench").dataset.referencePaused=String(Boolean(paused || stepInFlight));
    $("workbench").dataset.referenceActive=String(curriculum);
    if($("workbench").dataset.referenceShell==="result")$("run").textContent=fpContextCheckpoints()?"Run to first checkpoint":curriculum&&!completeOutputDraft()?"Run to result":"Build & Run";
    else if(curriculum&&lesson.performanceTrace)$("run").textContent="Run to result";
    else if(curriculum&&lesson.referenceComposition&&lesson.arithmeticMode)$("run").textContent="Build & Run";
    if(referenceStep){
      const primary=paused||stepInFlight||$("workbench").dataset.referenceStart==="step"?"step":"debug";
      for(const id of ["run","debug","step"])$(id).classList.toggle("primary",id===primary);
    } else if($("workbench").dataset.referenceShell){
      for(const id of ["run","debug","step"])$(id).classList.toggle("primary",id==="run");
    }
    const typedBare=explicitOptions()&&projectTarget(readOptions())==="bare-metal";
    const singleReservation=lesson.singleReservationReference&&activity==="single";
    const portScope=lesson.typedPortReference?typedPortScope(projectSnapshot()):null;
    if(lesson.typedPortReference)$("port-run-availability").textContent=portScope?"Qualified current "+portScope.id+" pair · Run available.":"Current draft: build/export-only. Run requires an exact qualified pair.";
    const executionUnavailable=(lesson.typedPortReference&&!portScope)||typedBare&&(readOptions().hartCount===2?(!lesson.hartPairReference||singleReservation):!singleReservation&&!lesson.staticFenceReference&&!typedBaremetalObservation(lesson)&&(lesson.id!=="boot-print"||!lesson.baremetalReference));
    $("run").disabled = busy || batch || executionUnavailable;
    $("debug").disabled = isHelloOutput() || busy || batch || executionUnavailable;
    debuggerPanel.setBusy({ busy, paused, batch });
    lineNumbers();
    // Keep keyboard focus while preparing the runner or executing one step,
    // but expose and visibly indicate the unavailable action until a real pause.
    const retainedStep = (isChapterDraft() || referenceStep) && stepInFlight && busy && !paused && !batch;
    const heldStatic=Boolean(paused&&(lesson.staticFenceReference&&state?.staticFence?.atResult||lesson.typedStorageReference&&state?.storageObservation?.held));
    const parked=state?.pairObservation&&builtInfo?.symbols?.some(s=>s.name==="park"&&BigInt(s.address)===BigInt(state.pairObservation.harts[state.pairObservation.selectedHart].pc));
    $("step").disabled = heldStatic||Boolean(parked)||executionUnavailable || isHelloOutput() || (!retainedStep && ((busy && !paused) || batch));
    if (retainedStep) {
      $("step").setAttribute("aria-disabled", "true");
      $("step").setAttribute("aria-busy", "true");
    } else {
      $("step").removeAttribute("aria-disabled");
      $("step").removeAttribute("aria-busy");
    }
    $("step").textContent = retainedStep ? (stepInFlight === "start" ? "Preparing…" : "Stepping…")
      : paused ? "Step instruction" : "Start stepping";
    $("continue").hidden = curriculum && (!paused||heldStatic);
    $("continue").disabled = heldStatic||isHelloOutput() || !paused || batch;
    if (lesson.loopLabel) {
      const loop = linkedInstruction(builtInfo, lesson.loopLabel);
      const done = linkedInstruction(builtInfo, lesson.chapterResultLabel);
      const atDone = done && currentPc != null && BigInt(done.address) === BigInt(currentPc);
      $("continue").textContent = paused && loop && done && !atDone &&
        $("chapter-start-breakpoint")?.checked ? "Next iteration" : "Continue";
    } else $("continue").textContent = "Continue";
    $("stop").disabled = !busy && !paused && !batch && !currentCapture();
    for(const id of ["project-assemble","project-link"])if($(id))$(id).disabled=busy||paused||batch;
    if($("project-link"))$("project-link").textContent=currentCapture()?"Relink captured objects":"Assemble and link only";
    source.readOnly = batch;
    if (isIndependent()) $("independent-breakpoint").disabled = busy || batch;
    if (isChapterDraft()) {
      $("chapter-breakpoint").disabled = busy || batch || (referenceActivityShell() === "result" && resultRun && paused);
      if ($("chapter-start-breakpoint")) $("chapter-start-breakpoint").disabled = busy || batch;
    }
    if ($("prediction")) $("prediction").readOnly = busy || paused || batch;
    document
      .querySelectorAll("#case-picker button, #case-results button")
      .forEach((button) => {
        button.disabled = busy || paused || batch;
      });
    for (const id of [
      "return-example",
      "restore",
      "start-challenge",
      "check-cases",
      "use-reference",
    ])
      if ($(id)) $(id).disabled = batch;
  }
  function showHelloCompletion(current = false) {
    if (!isHelloOutput()) return;
    const check = $("opening-check-status");
    if (!check) return;
    check.textContent = !completion().includes(lesson.id) ? "" : current
      ? `Practical check complete for this run · ${helloCompletionSaved ? "saved in this browser" : "tab only"}`
      : `Previously completed · ${helloCompletionSaved ? "saved in this browser" : "tab only"}`;
  }
  function finishHelloOutput() {
    if (!isHelloOutput() || builtFingerprint === null || fingerprint() !== builtFingerprint) return;
    if (output === "Assembly works!\n") {
      if (!completion().includes(lesson.id)) {
        helloCompletionSaved = setComplete(lesson.id, true);
        renderCompletion();
      }
      showHelloCompletion(true);
    } else showHelloCompletion();
    $("hello-next-edit").hidden = output !== "Hello, RISC-V!\n";
    const finishedFingerprint = builtFingerprint;
    requestAnimationFrame(() => {
      if (isHelloOutput() && builtFingerprint === finishedFingerprint &&
          fingerprint() === finishedFingerprint && $("state-badge").textContent === "Finished")
        revealReferenceFeedback($("run"), $("hello-next-edit").hidden ? $("opening-check-status").textContent ? $("opening-check-status") : $("console") : $("hello-next-edit"), $("source-editor"));
    });
  }
  function clearState(
    note = "Run your code to capture the actual register values.",
  ) {
    state = null;
    observationWhen = "";
    if ($("observation-note")) $("observation-note").hidden = true;
    debuggerPanel.clear();
    currentPc = null;
    comparisonState = null;
    activeLine = null;
    $("register-note").textContent = note;
    renderRegisters();
    renderMemory();
    renderBits();
    lineNumbers();
    publishView();
  }
  function observed() {
    return [
      ...new Set([
        ...REGISTERS,
        ...(activity === "challenge"
          ? Object.keys(fixture().expect ?? {})
          : []),
      ]),
    ];
  }
  let comparisonState = null;
  function renderRegisters(previous = undefined) {
    if (previous !== undefined) comparisonState = previous;
    previous = comparisonState;
    const mode = $("reading").value;
    $("registers").replaceChildren(
      ...observed().map((name) => {
        const canonical = REGISTERS[registerIndex(name)],
          value = state?.registers[canonical],
          card = document.createElement("div");
        card.className =
          "register" + (name === lesson.result ? " destination" : "");
        card.dataset.register = canonical;
        if (!curriculum && debuggerPanel.pins.has(canonical))
          card.classList.add("pinned");
        if (
          value &&
          previous?.registers[canonical] &&
          value !== previous.registers[canonical]
        )
          card.classList.add("changed");
        const title = document.createElement("h3");
        title.textContent = name;
        if (!curriculum) {
          const physical = document.createElement("span");
          physical.textContent = `x${registerIndex(name)}`;
          title.append(physical);
        }
        if (name === lesson.result) {
          const label = document.createElement("span");
          label.textContent = "Result";
          title.append(label);
        }
        const decimal = document.createElement("p");
        decimal.className = "register-value";
        decimal.id = name + "-decimal";
        decimal.textContent = value ? reading(value, mode) : "—";
        const bitPattern = document.createElement("p");
        bitPattern.className = "register-hex";
        bitPattern.id = name + "-hex";
        bitPattern.textContent = value ? hex(value) : "Not run yet";
        bitPattern.hidden = false;
        card.append(title, decimal, bitPattern);
        return card;
      }),
    );
  }
  function showState(next, when) {
    const switched=next.pairObservation&&state?.pairObservation&&next.pairObservation.selectedHart!==state.pairObservation.selectedHart;
    const previous = switched?null:state;
    if(switched)debuggerPanel.clear();
    state = next;
    observationWhen = when;
    debuggerPanel.update(next, { pc: currentPc, when });
    renderRegisters(previous);
    memoryMoment = "after";
    renderMemory();
    renderBits();
    if ($("observation-note")) {
      $("observation-note").textContent = when;
      $("observation-note").hidden = false;
    }
    $("register-note").textContent =
      when.replace(/\.$/, "") +
      ". Decimal readings interpret the same 64 bits.";
    publishView();
  }
  function renderMemory() {
    if (!lesson.memory) return;
    if(lesson.typedBootReference||typedBaremetalObservation(lesson)){$("memory-grid").replaceChildren();$("memory-note").textContent="This scoped reference shows its actual named observations and linked ELF; no additional generic runtime memory inspection.";return;}
    if(lesson.staticFenceReference){$("memory-grid").replaceChildren();$("memory-note").textContent="This static fixture uses linked ELF instructions; no runtime memory inspection.";return;}
    const after =
      lesson.kind === "program" ||
      lesson.memory === "stack" ||
      memoryMoment === "after";
    const raw = fixture().data ?? lesson.data ?? [];
    const bytes = after
      ? state?.memory.bytes
      : [...raw, ...Array(64 - raw.length).fill(0)];
    if ($("memory-before")) {
      $("memory-before").parentElement.hidden =
        lesson.kind === "program" || lesson.memory === "stack";
      $("memory-before").setAttribute("aria-pressed", String(!after));
      $("memory-after").setAttribute("aria-pressed", String(after));
    }
    $("memory-grid").replaceChildren();
    $("byte-inspection").textContent = "Choose a byte to inspect this view.";
    if (!bytes) {
      $("memory-note").textContent = "Run or step to observe these bytes.";
      return;
    }
    $("memory-note").textContent = after
      ? `${lesson.memory === "stack" ? "Stack" : "Data"} bytes observed at ${state.memory.address}. Cells show hexadecimal bytes; row offsets are decimal byte counts.`
      : "Supplied bytes before execution. Cells are hexadecimal; offsets are decimal byte counts from lesson_data.";
    for (let offset = 0; offset < 64; offset += 8) {
      for (const label of lesson.memoryLabels ?? [])
        if (label.offset >= offset && label.offset < offset + 8) {
          const note = document.createElement("div");
          note.className = "memory-label";
          note.textContent = `+${label.offset}: ${label.label}`;
          $("memory-grid").append(note);
        }
      const row = document.createElement("div");
      row.className = "memory-row";
      const address = document.createElement("span");
      address.className = "memory-offset";
      address.textContent = "+" + offset;
      row.append(address);
      for (let i = 0; i < 8; i++) {
        const position = offset + i,
          value = bytes[position],
          cell = document.createElement("button");
        cell.className = "memory-byte";
        cell.textContent =
          value === null ? "??" : value.toString(16).padStart(2, "0");
        cell.setAttribute(
          "aria-label",
          `Byte offset ${position}, ${value === null ? "unmapped" : value}`,
        );
        if (after && lesson.memory === "data" && value !== (raw[position] ?? 0))
          cell.classList.add("changed");
        cell.addEventListener("click", () => {
          $("memory-grid")
            .querySelectorAll("[aria-pressed]")
            .forEach((el) => el.removeAttribute("aria-pressed"));
          cell.setAttribute("aria-pressed", "true");
          const address = after
            ? hex(BigInt(state.memory.address) + BigInt(position))
            : `lesson_data + ${position}`;
          $("byte-inspection").textContent =
            value === null
              ? `${address}: not readable.`
              : `${address}: decimal ${value}, hex 0x${value.toString(16).padStart(2, "0")}, bits ${value.toString(2).padStart(8, "0")}${value >= 32 && value <= 126 ? `, ASCII “${String.fromCharCode(value)}”` : ""}.`;
        });
        row.append(cell);
      }
      $("memory-grid").append(row);
    }
  }
  function renderBits() {
    const name = $("bit-register").value,
      value = state?.registers[REGISTERS[registerIndex(name)]];
    $("bits").replaceChildren();
    if ($("floating-reading"))
      $("floating-reading").textContent = "Run or step to observe a pattern.";
    if (!value) {
      $("bit-reading").textContent =
        "Run or step before inspecting a register pattern.";
      return;
    }
    $("bit-reading").textContent =
      `${name}: signed ${reading(value)} · unsigned ${reading(value, "unsigned")} · ${hex(value)}`;
    const bits = BigInt(value).toString(2).padStart(64, "0");
    for (let start = 0; start < 64; start += 4) {
      const group = document.createElement("div");
      group.className = "bit-group";
      for (let i = 0; i < 4; i++) {
        const n = start + i,
          cell = document.createElement("span");
        cell.className = "bit" + (bits[n] === "1" ? " one" : "");
        const label = document.createElement("small");
        label.textContent = 63 - n;
        cell.append(label, document.createTextNode(bits[n]));
        group.append(cell);
      }
      $("bits").append(group);
    }
    if ($("floating-reading")) {
      const observed = state.registers.t1,
        buffer = new ArrayBuffer(4),
        view = new DataView(buffer);
      view.setUint32(0, Number(BigInt(observed) & 0xffffffffn), true);
      const number = view.getFloat32(0, true);
      $("floating-reading").textContent =
        `Observed t1 low 32 bits interpreted as binary32: ${Object.is(number, -0) ? "-0" : String(number)}.`;
    }
  }
  function startingState() {
    if (!$("starting-state")) return;
    $("case-picker")
      ?.querySelectorAll("button")
      .forEach((button, index) =>
        button.setAttribute("aria-pressed", String(index === caseIndex)),
      );
    $("starting-state").replaceChildren();
    const title = document.createElement("p");
    title.textContent =
      activity === "challenge"
        ? `Starting inputs · ${fixture().name}`
        : "Starting inputs";
    $("starting-state").append(title);
    if (lesson.kind === "program") {
      const note = document.createElement("p");
      note.textContent =
        "A complete assembly program supplies its own initialisation and data. Set those values in the source.";
      $("starting-state").append(note);
      return;
    }
    const values = { ...(lesson.inputs ?? {}), ...(fixture().inputs ?? {}) };
    if (!Object.keys(values).length) {
      const note = document.createElement("p");
      note.textContent =
        "Fresh machine each run. Working registers start at zero.";
      $("starting-state").append(note);
    }
    for (const [name, value] of Object.entries(values)) {
      const code = document.createElement("code");
      code.textContent = `${name} = ${value}`;
      $("starting-state").append(code);
    }
    if (Object.keys(values).length) {
      const note = document.createElement("p");
      note.textContent =
        "Fresh machine each run. Other working registers start at zero.";
      $("starting-state").append(note);
    }
    if (lesson.memory === "stack") {
      const note = document.createElement("p");
      note.textContent =
        "The lab supplies a 16-byte-aligned stack pointer with 64 mapped inspection bytes.";
      $("starting-state").append(note);
    }
  }
  function diagnostics(message, error = false) {
    $("diagnostic-lines").replaceChildren();
    for (const line of (
      message || "Assembly and linking completed without warnings."
    ).split("\n")) {
      const location = explicitOptions() ? (builtFingerprint===fingerprint()?projectDiagnosticLocation(line,projectSnapshot()):null) : diagnosticLocation(
          line,
          builtSource ?? source.value,
          lesson,
          initialFixture,
        ),
        el = document.createElement(location ? "button" : "p");
      el.textContent = location?.label ?? line;
      if (location) {
        el.className = "diagnostic-link";
        el.addEventListener("click", () => {
          if (explicitOptions()?fingerprint()!==builtFingerprint:source.value !== builtSource) {
            status(
              "This message belongs to an earlier source snapshot. Build again to check your edits.",
              "Source changed",
            );
            return;
          }
          if(location.file)switchProjectFile(location.file);
          const lines = source.value.split("\n"),
            number = Math.max(1, Math.min(lines.length, location.line));
          const start = lines
            .slice(0, number - 1)
            .reduce((n, line) => n + line.length + 1, 0);
          source.focus();
          source.setSelectionRange(start, start + lines[number - 1].length);
          source.scrollToLine(number);
          lineNumbers();
        });
      }
      $("diagnostic-lines").append(el);
    }
    $("diagnostics").open = error || !!message;
    if (error || (message&&!lesson.hartPairReference&&!lesson.typedBootReference&&!typedBaremetalObservation(lesson))) workbench.inspect("diagnostics");
    $("diagnostics-summary").textContent = error
      ? "Check messages"
      : message
        ? "Messages available"
        : "Built";
  }
  function updateLayout(segments) {
    $("elf-layout").replaceChildren(
      ...segments.map((segment) => {
        const el = document.createElement("div");
        el.className = "segment";
        const title = document.createElement("strong");
        title.textContent = `${segment.flags & 4 ? "R" : ""}${segment.flags & 2 ? "W" : ""}${segment.flags & 1 ? "X" : ""}`;
        el.append(
          title,
          document.createElement("br"),
          document.createTextNode(hex(segment.address)),
          document.createElement("br"),
          document.createTextNode(
            `${segment.fileSize} file bytes · ${segment.memorySize} memory bytes`,
          ),
        );
        return el;
      }),
    );
  }
  function checkPrediction() {
    if (!curriculum) return;
    if (activity !== "explore" || !state) return;
    const raw = predictionAtRun.trim();
    const mode = lesson.prediction.reading ?? "signed";
    const value =
      state.registers[REGISTERS[registerIndex(lesson.prediction.register)]];
    const resultText = (key) =>
      feedback[key]
        .replace("{register}", lesson.prediction.register)
        .replace("{value}", reading(value, mode))
        .replace(
          "{reading}",
          mode === "hex" ? "hexadecimal" : lesson.ui.signed ? mode : "decimal",
        );
    if (!raw) {
      $("prediction-feedback").textContent = resultText("noPrediction");
      return;
    }
    try {
      const clean = raw.replaceAll("−", "-").replace(/[\s,_]/g, ""),
        negative = clean.startsWith("-"),
        text = negative ? clean.slice(1) : clean;
      if (!text) throw new SyntaxError("A prediction needs digits.");
      let guessed = (negative ? -1n : 1n) * BigInt(text);
      if (/^0[xb]/i.test(text))
        guessed = BigInt(reading(guessed, mode === "hex" ? "unsigned" : mode));
      const actual =
        mode === "hex" ? BigInt(value) : BigInt(reading(value, mode));
      $("prediction-feedback").textContent =
        guessed === actual
          ? "Your prediction matches the executed result."
          : resultText("predictionMismatch");
    } catch {
      $("prediction-feedback").textContent =
        "Use a whole decimal number, 0x hexadecimal or 0b binary for the prediction.";
    }
  }
  function predictionUnavailable() {
    if (curriculum && lesson.prediction && activity === "explore")
      $("prediction-feedback").textContent = feedback.predictionUnavailable;
  }
  session = new Session((event) => {
    if (event.type === "phase") {
      paused = event.phase === "paused";
      if(paused)stepInFlight=false;
      busy = !paused;
      controls();
      status(
        isHelloOutput() && event.phase === "running" ? "Running your program…" : event.message,
        {
          loading: "Loading",
          building: "Building",
          running: "Running",
          paused: "Paused",
        }[event.phase],
      );
      publishView();
      // The worker sends its snapshot before the paused phase. Only reveal
      // after the latter has rendered real live values, not placeholder rows.
      // Optional branch inspection is a real Debug/Step path within a
      // result-first follow-up. Keep its actual next-PC feedback adjacent
      // without changing the ordinary Run-to-result or other lesson routes.
      const objectiveBranchStep = !resultRun && ["priority-conditions","unsigned-maximum","exclusive-count","early-zero-halving"].includes(activeObjective()?.id);
      const memoryActivityStep = !resultRun && lesson.chapterDrafts?.[activity]?.memoryObservation?.widenedArray;
      if (paused && curriculum && ($("workbench").dataset.referenceShell === "step" || objectiveBranchStep || memoryActivityStep ||
          (resultRun && resultReached && !resultRevealed) || fpContextCheckpoints() || lesson.staticFenceReference || lesson.typedBootReference || typedBaremetalObservation(lesson) || xiReveal())) {
        resultRevealed = resultReached;
        requestAnimationFrame(() => {
          if (!paused || builtFingerprint !== fingerprint()) return;
          const target = xiReveal() ? document.querySelector("#chapter-live-step:not([hidden]) [data-live-step=interpretation]:not([hidden])") : (lesson.typedBootReference||typedBaremetalObservation(lesson)||lesson.staticFenceReference||lesson.singleReservationReference&&activity==="single") ? document.querySelector('#chapter-live-step [data-live-step="interpretation"]') : lesson.hartPairReference ? $("pair-select-label") : lesson.id === "add-inside-processor"
            ? $("add-immediate")?.hidden ? $("add-observation") : $("add-immediate")
            : document.querySelector("#number-step-summary:not([hidden])")
              ?? document.querySelector("#chapter-live-step[data-opening-summary]:not([hidden]) [data-live-step=current]:not([hidden])")
              ?? document.querySelector("#chapter-live-step:not([hidden]) [data-live-step=destination]:not([hidden])")
              ?? (lesson.chapterFourMemory ? document.querySelector("#chapter-live-step:not([hidden]) [data-live-step=inputs]:not([hidden])") : null)
              ?? document.querySelector("#chapter-live-step:not([hidden]) [data-live-step=current]")
              ?? $("number-observation");
          revealReferenceFeedback(objectiveBranchStep || memoryActivityStep ? $("step") : document.querySelector(".build-toolbar .primary"), target, $("source-editor"));
        });
      }
    } else if (event.type === "project-ready") {
      busy=paused=false;stepInFlight=false;
      projectAssembly=event.assembly;
      capturedAssemblyKey=explicitOptions()?assemblyKey():null;
      const linked=event.stage==="linked";
      clearState(linked?"Linked only; no CPU execution yet.":"Objects assembled; no CPU execution or executable yet.");
      status(linked?"Linked current project. No CPU execution yet.":"Assembled current objects. No linked executable yet.",linked?"Linked":"Assembled");
      controls();stale();publishView();
    } else if (event.type === "built") {
      recordIndependentAttempt();
      builtInfo = event;
      if(explicitOptions()&&event.project?.artifact){projectAssembly={...event.project.artifact,commands:event.project.commands};capturedAssemblyKey=assemblyKey();}
      debuggerPanel.setBuild(event, builtSource);
      lineNumbers();
      diagnostics(event.diagnostics);
      $("diagnostics-summary").textContent = event.diagnostics
        ? "Messages available"
        : `Built · ${event.bytes.toLocaleString()} bytes`;
      updateLayout(event.segments);
      stale();
      if (lesson.language === "c") {
        $("compiled-source").textContent = builtSource;
        $("compiled-assembly").textContent = event.disassembly
          .map((i) => `${i.address.toString(16)}: ${i.text}`)
          .join("\n");
      }
      publishView();
    } else if (event.type === "serial") {
      serial += event.text;
      $("serial").textContent = serial;
    } else if (event.type === "output") {
      output += event.text;
      if(isProjectReference()&&event.uartObservation)uartObservation=event.uartObservation;
      $("console").textContent =
        lesson.kind === "program" ? output : learnerOutput(output, true);
    } else if (event.type === "park") {
      if(isProjectReference()){parkObservation=event;publishView();}
    } else if (event.type === "snapshot") {
      currentPc = event.pc;
      if(isProjectReference()&&!resultRun&&projectTracker){
        projectTracker.observe(event,builtInfo);
        session.setBreakpoints(selectedBreakpoints());
      }
      pauseId = event.pauseId;
      lastStep = event.trace ?? null;
      const target=resultRun?linkedInstruction(builtInfo,resultCheckpoint()):null;
      const atResult=Boolean(target&&BigInt(event.pc)===BigInt(target.address)&&(!event.state.pairObservation||event.state.pairObservation.selectedHart===0));
      if(atResult)resultReached=true;
      if(isProjectReference()||lesson.performanceTrace)recordProjectAttempt(event);
      if(lesson.statsReference&&event.state.statsOutput?.runRevision===asciiRunRevision&&event.state.statsOutput.pauseId===event.pauseId)recordProjectAttempt(event);
      if(lesson.asciiReference&&event.state.asciiOutput?.runRevision===asciiRunRevision&&event.state.asciiOutput.pauseId===event.pauseId)recordProjectAttempt(event);
      if (event.complete) debugFinalState = event.state;
      showState(event.state, event.when);
      $("step-observations").hidden = false;
      if (event.trace) {
        trace.push(event.trace);
        if (trace.length > 80) trace.shift();
      }
      $("current-instruction").textContent = event.complete
        ? "Your code has reached the reporting checkpoint."
        : (event.nextInstruction ?? `Next instruction address: ${event.pc}`);
      const instruction = builtInfo?.disassembly.find(
        (i) => BigInt(i.address) === BigInt(event.pc),
      );
      activeLine =
        lesson.language === "c"
          ? null
          : instruction?.sourceLine
            ? instruction.sourceLine - builtInfo.lineOffset
            : null;
      const sourceOperation =
        activeLine > 0 ? builtSource.split("\n")[activeLine - 1] : null;
      $("sticky-operation").textContent = event.complete
        ? "Lesson code finished; the supplied reporter runs next."
        : sourceOperation
          ? `Next machine step for source line ${activeLine}: ${sourceOperation.trim()}`
          : `Next machine instruction: ${instruction?.text ?? event.nextInstruction ?? event.pc}`;
      $("sticky-operation").hidden = false;
      $("step-location").textContent = event.complete
        ? `Lesson code ended at PC ${event.pc}. The supplied reporting code runs next.`
        : `PC ${event.pc}${activeLine && activeLine > 0 ? ` · ${curriculum ? "lesson" : "project"} source line ${activeLine}` : ""}. One source line may expand into several machine instructions.`;
      if (!curriculum)
        $("run-status").textContent = event.complete
          ? "Your code finished. The supplied reporter runs next."
          : `Paused · PC ${event.pc} · ${instruction?.text ?? event.nextInstruction ?? ""}`;
      lineNumbers(activeLine);
      if (activeLine > 0)
        source.scrollToLine(activeLine, { contained: !curriculum || Boolean(lesson.referenceShell) });
      $("trace-list").replaceChildren(
        ...trace.map((item) => {
          const li = document.createElement("li");
          li.textContent = `${item.from} → ${item.to} · ${item.instruction}`;
          return li;
        }),
      );
      stale();
      if(atResult){status("Paused at inspect_result · actual current source result","Paused");}
      if(event.state.pairObservation&&paused)controls();
      publishView();
    } else if (event.type === "done") {
      stepInFlight=false;
      busy = false;
      paused = false;
      $("sticky-operation").hidden = true;
      controls();
      const result = lesson.kind === "program" ? null : readState(output);
      if (result) {
        const complete =
          debugFinalState &&
          REGISTERS.every(
            (name) =>
              debugFinalState.registers[name] === result.registers[name],
          );
        if (complete) {
          result.stack = debugFinalState.stack;
          result.watches = debugFinalState.watches;
        }
        showState(result, "Captured after your code completed");
        checkPrediction();
        status(
          curriculum
            ? activity === "challenge"
              ? feedback.finishedExercise
              : feedback.finishedLesson
            : feedback.finishedProject,
          "Finished",
        );
      } else if (lesson.kind === "program") {
        if (state)
          showState(
            state,
            messages.lastPausedObservation ??
              messages.lastPause ??
              "Last observed at a pause before the program finished. These are not exit register values",
          );
        else
          clearState(
            messages.noPausedObservation ??
              messages.notObserved ??
              "Start stepping or Start debugging to observe this program’s registers.",
          );
        status(
          isHelloOutput() ? "Run finished. Edit the message and build again." : completeOutputDraft() ? "Program finished. Actual console output is shown below; no live register readings." : lesson.target === "bare-metal"
            ? (typedBaremetalObservation(lesson)?"Reached actual park. Inspect the bounded current observation.":"Reached park. Inspect the bytes your program sent to the UART.")
            : resultRun?(resultReached?(output.trim()?"Finished · console output available in Tools. Live register readings cleared.":"Finished · no console output. Live register readings cleared."):"Finished · result checkpoint not reached. No result observed."):(messages.programFinished ??
              "Program finished. Inspect Output, or start stepping to capture register observations."),
          "Finished",
        );
      } else {
        predictionUnavailable();
        clearState(
          "No register snapshot was produced. Your code may have exited or faulted before reporting. Inspect the program output and serial log.",
        );
        status(
          "The process ended before producing a state report.",
          "No snapshot",
          true,
        );
      }
      renderOutput();
      stale();
      publishView();
      finishHelloOutput();
      const counterPark=lesson.id==="uart-timer-counter"&&lesson.typedTimerInterruptReference&&resultReached&&Boolean(parkObservation?.timerInterruptObservation);
      if((completeOutputDraft() && !resultRun || counterPark) && builtFingerprint===fingerprint()){
        const finishedFingerprint=builtFingerprint;
        requestAnimationFrame(()=>{
          if((completeOutputDraft() || counterPark)&&builtFingerprint===finishedFingerprint&&fingerprint()===finishedFingerprint&&$("state-badge").textContent==="Finished")
            revealReferenceFeedback($("run"),document.querySelector(counterPark?'#chapter-live-step:not([hidden]) [data-live-step="interpretation"]:not([hidden])':'[data-live-step="destination"]'),$("source-editor"));
        });
      }
    } else if (event.type === "error") {
      if(explicitOptions()){projectAssembly=null;capturedAssemblyKey=null;builtInfo=null;}
      stepInFlight=false;
      if (!event.runtimeLoad) recordIndependentAttempt();
      if (event.runtimeLoad && previousRun && isHelloOutput()) {
        // Restore only prior output identity, not the source or undo record:
        // a learner may have edited while the submitted tools were loading.
        ({ builtInfo, builtSource, builtFingerprint, output, serial } = previousRun);
        busy = paused = false;
        $("console").textContent = output;
        $("serial").textContent = serial;
        controls();
        diagnostics(event.message, true);
        status(builtSource === null
          ? "Runner files could not be loaded. Your source is kept."
          : "Earlier result restored. Run again to use your current source.",
          builtSource === null ? "Could not start" : previousRun.badge, true);
        stale();
        publishView();
        runtimeRecovery.open();
        return;
      }
      if (event.runtimeLoad && previousRun) {
        restoreReading(previousRun);
        diagnostics(event.message, true);
        status(
          "Runner files could not be loaded. Your earlier result is kept.",
          "Could not start",
          true,
        );
        return;
      }
      busy = false;
      paused = false;
      $("sticky-operation").hidden = true;
      controls();
      predictionUnavailable();
      clearState("No completed register snapshot. Check the diagnostics.");
      diagnostics(event.message, true);
      status(lesson.id==="lock-acquire-release"&&/bounded two-hart step limit|30 seconds of active execution/.test(event.message)?event.message+" No result checkpoint observed; start a fresh normal run.":resultRun && event.message.includes("No unique linked inspect_result")
        ? event.message : isHelloOutput() ? "See Build and execution messages below for the error." : feedback.errorStatus, "Error", true);
      if (isHelloOutput()) {
        const failedFingerprint = builtFingerprint;
        requestAnimationFrame(() => {
          if (builtFingerprint !== failedFingerprint || fingerprint() !== failedFingerprint || $("state-badge").textContent !== "Error") return;
          revealReferenceFeedback($("run"), $("diagnostic-lines").querySelector(".diagnostic-link") ?? $("diagnostic-lines").firstElementChild, $("source-editor"));
        });
      }
      publishView();
    } else if (event.type === "stopped") {
      if(isProjectReference()){parkObservation=null;uartObservation=null;}
      if(explicitOptions()){projectAssembly=null;capturedAssemblyKey=null;builtInfo=null;}
      stepInFlight=false;
      busy = false;
      paused = false;
      $("sticky-operation").hidden = true;
      controls();
      predictionUnavailable();
      status(
        "Stopped. Build or start stepping for a fresh machine.",
        "Stopped",
      );
      publishView();
    }
  });
  let previousRun;
  async function runOnce({
    debug = false,
    startAtBreakpoint = false,
    requireResult = false,
    code = source.value,
    test = fixture(),
    mode="run",relink=false,
  } = {}) {
    resultRun=requireResult;resultReached=false;resultRevealed=false;
    if(xiObserved())asciiRunRevision++;
    previousRun = readingSnapshot();
    if (isHelloOutput()) {
      previousRun.badge = $("state-badge").textContent;
      showHelloCompletion();
      $("hello-next-edit").hidden = true;
    }
    const submittedProject=isProjectReference()?projectSnapshot():null;
    parkObservation=null;
    uartObservation=submittedProject?{observedBytes:0,supported:true}:null;
    const reuse=Boolean(submittedProject?.buildOptions&&currentCapture()&&(relink||mode==="run"));
    if(!reuse){projectAssembly=null;capturedAssemblyKey=null;}
    projectTracker=submittedProject&&!lesson.baremetalReference?createProjectCallTracker(projectDraft().boundaries):null;
    builtSource = submittedProject?submittedProject.files.find(f=>f.name===submittedProject.entry).source:code;
    builtFingerprint = fingerprint();
    initialFixture = test;
    output = "";
    serial = "";
    builtInfo = null;
    debugFinalState = null;
    trace = [];
    lastStep = null;
    pauseId = null;
    activeLine = null;
    paused = false;
    busy = true;
    // This submission owns the status immediately, before asynchronous runner
    // acquisition or worker loading. A prior Finished must never be mistaken
    // for completion of the current program while its worker is still loading.
    status(mode === "run" ? "Preparing to build and run…" : "Preparing current build artifacts…", "Starting");
    predictionAtRun = $("prediction")?.value ?? "";
    $("console").textContent = "";
    $("serial").textContent = "";
    $("sticky-operation").hidden = true;
    $("diagnostic-lines").replaceChildren();
    $("diagnostics-summary").textContent = "Building…";
    $("elf-layout").replaceChildren();
    if ($("compiled-source"))
      $("compiled-source").textContent = "Not compiled yet.";
    if ($("compiled-assembly"))
      $("compiled-assembly").textContent = "Not compiled yet.";
    $("diagnostics").open = false;
    $("step-observations").hidden = true;
    if ($("prediction-feedback"))
      $("prediction-feedback").textContent =
        "Checking against actual execution…";
    clearState(mode==="run"?"Building and running your code…":"Inspecting actual build artifacts; no CPU execution.");
    controls();
    stale();
    if (isHelloOutput()) workbench.inspect("output");
    await (reuse?session.relinkProject.bind(session):session.start.bind(session))({
      source: builtSource,
      ...(submittedProject?lesson.baremetalReference&&!submittedProject.buildOptions?{linkerSource:submittedProject.files.find(f=>f.name==="lab.ld").source}:{project:submittedProject,...(submittedProject.buildOptions?{projectMode:mode}:{})}:{}),
      lesson,
      fixture: test,
      debug,
      ...(lesson.fpReference?{observeUserFp:true}:{}),
      startAtBreakpoint,
      requiredResult:requireResult,
      breakpoints: requireResult?{symbols:[resultCheckpoint()]}:selectedBreakpoints(),
      watches: debuggerPanel.getWatches(),
      ...(xiObserved()?{asciiRunRevision}:{}),
    }, { showIntro: !isHelloOutput() });
    return captureRecord();
  }
  function renderOutput() {
    $("console").textContent =
      (lesson.kind === "program" ? output : learnerOutput(output)) ||
      (lesson.kind === "program"
        ? isHelloOutput() ? "(The program finished without console output.)" : "No console text from this program."
        : "No console text from your code. The state report is in the serial log.");
  }
  function captureRecord(error = null) {
    return { state: readState(output), output, serial, builtInfo, error };
  }
  function cancelExecution() {
    stepInFlight=false;
    if (busy || paused || (explicitOptions()&&session.hasProjectCapture)) session.stop();
    activeLine = null;
    $("sticky-operation").hidden = true;
    $("step-observations").hidden = true;
    lineNumbers();
  }
  function inspectRecord(index, submitted) {
    if (busy || paused || batch) return;
    const record = caseRecords.get(index);
    caseIndex = index;
    initialFixture = fixture();
    builtSource = submitted;
    builtFingerprint = JSON.stringify([submitted, activity, index]);
    output = record.output;
    serial = record.serial;
    builtInfo = record.builtInfo;
    cancelExecution();
    if (builtInfo) debuggerPanel.setBuild(builtInfo, submitted);
    startingState();
    completeSource();
    clearState("This recorded case did not produce a complete state report.");
    if (record.state)
      showState(record.state, "Observed during the last challenge check");
    renderOutput();
    $("serial").textContent = serial;
    updateLayout(builtInfo?.segments ?? []);
    diagnostics(record.error ?? builtInfo?.diagnostics, !!record.error);
    if (lesson.language === "c") {
      $("compiled-source").textContent = builtInfo
        ? submitted
        : "Not compiled yet.";
      $("compiled-assembly").textContent = builtInfo
        ? builtInfo.disassembly
            .map((i) => `${i.address.toString(16)}: ${i.text}`)
            .join("\n")
        : "Not compiled yet.";
    }
    status(
      `Recorded case: ${fixture().name}. Run again for a fresh machine.`,
      "Recorded case",
    );
    stale();
  }
  function startRun(debug = false, startAtBreakpoint = false, requireResult = false, retainStepFocus = false) {
    if (batch || (isHelloOutput() && debug)) return;
    if (busy && !paused) return;
    if(!currentCapture()||busy||paused)cancelExecution();
    if (retainStepFocus) stepInFlight = "start";
    runOnce({ debug, startAtBreakpoint, requireResult }).catch(() => {});
  }
  // The independent broken-sum draft has a Step shell, but its optional
  // Tools Run to result must still resolve the actual inspect_result label.
  $("run").addEventListener("click", () => fpContextCheckpoints()?startRun(true,true,false):curriculum&&!completeOutputDraft()&&(isIndependent()||lesson.performanceTrace||referenceActivityShell()==="result")?startRun(true,true,true):startRun());
  $("debug").addEventListener("click", () => {
    if (!isChapterDraft() && !["program-structure", "add-inside-processor", focusLessonId, independentProgramId].includes(lesson.id)) workbench.inspect("debugger");
    startRun(true, !lesson.elfStackReference);
  });
  $("step").addEventListener("click", () => {
    // ARIA-disabled buttons remain focusable; ignore their activation too.
    if ($("step").disabled || $("step").getAttribute("aria-disabled") === "true" || batch || (busy && !paused)) return;
    if (paused) {
      stepInFlight=(isChapterDraft() || (curriculum && $("workbench").dataset.referenceShell === "step")) ? "step" : false;
      busy = true;
      paused = false;
      controls();
      status("Executing one machine instruction…", "Running");
      session.step();
    } else startRun(true,false,false,curriculum && $("workbench").dataset.referenceShell === "step");
  });
  $("continue").addEventListener("click", () => {
    if (paused) {
      paused = false;
      busy = true;
      $("sticky-operation").hidden = true;
      controls();
      session.continue();
    }
  });
  $("stop").addEventListener("click", () => {
    stopped = true;
    batch = false;
    session.stop();
    controls();
  });
  function selectProgramBreakpoints() {
    if(isProjectReference())return;
    const lines = lesson.id === "program-structure" ? callLines(source.value) :
      lesson.id === "add-inside-processor" ? [addLine(source.value)].filter(Boolean) : [];
    for (const line of lines)
      if (!debuggerPanel.getBreakpoints().lines.includes(line)) debuggerPanel.toggleLine(line);
  }
  for (const [index, name] of ["write", "exit"].entries()) {
    $("program-break-" + name)?.addEventListener("change", () => {
      if (lesson.id !== "program-structure") return;
      const line = callLines(source.value)[index];
      if (line) debuggerPanel.toggleLine(line);
      publishView();
    });
  }
  $("add-break-before")?.addEventListener("change", () => {
    if (lesson.id !== "add-inside-processor") return;
    const line = addLine(source.value);
    if (line) debuggerPanel.toggleLine(line);
    publishView();
  });
  $("focus-source")?.addEventListener("click", () => {
    if (!supportsFolding()) return;
    const regions = source.folds;
    const opening = regions.some(region => region.folded);
    source.setFolds(opening ? [] : regions.filter(region =>
      !paused || !containsLine(region, activeLine)).map(region => region.id));
    $("source-fold-status").textContent = opening ? "Full source expanded." :
      regions.some(region => paused && containsLine(region, activeLine))
        ? "The region containing the next instruction stays expanded." : "Entry and exit folded.";
    renderFoldingControls();
  });
  for (const id of ["entry","exit"])
    $("fold-" + id)?.addEventListener("click", () => {
      if (!supportsFolding()) return;
      const regions = source.folds;
      const region = regions.find(candidate => candidate.id === id);
      if (!region || (paused && containsLine(region, activeLine))) return;
      source.setFolds(regions.filter(candidate => candidate.id === id ? !candidate.folded : candidate.folded).map(candidate => candidate.id));
      $("source-fold-status").textContent = `${region.label} ${region.folded ? "expanded" : "folded"}.`;
      renderFoldingControls();
    });
  function onSourceChange() {
    if(hostOnly()){updateRestoreLabel();saveDraft();completeSource();return;}
    showHelloCompletion();
    clearIndependentCompletion();
    if (supportsFolding()) {
      source.setFolds([]);
      $("source-fold-status").textContent = "";
    }
    // Hello's submitted full program may finish while a newer draft is
    // edited. The existing fingerprint marks its output stale and prevents
    // automatic completion for the newer source. Debugger lessons stop as before.
    if ((busy || paused || (explicitOptions()&&session.hasProjectCapture)) && !isHelloOutput()) {
      session.stop();
      activeLine = null;
    }
    if(explicitOptions()){projectAssembly=null;capturedAssemblyKey=null;}
    debuggerPanel.sourceChanged();
    selectProgramBreakpoints();
    if (!curriculum) undoSource = null;
    updateRestoreLabel();
    saveDraft();
    completeSource();
    if(lesson.callStackReference||lesson.typedPortReference)controls();
    if ($("prediction-feedback"))
      $("prediction-feedback").textContent =
        "Run the edited code to check a fresh prediction.";
  }
  $("expand-editor").addEventListener("click", () => {
    const expanded = $("source-editor").classList.toggle("expanded");
    $("expand-editor").setAttribute("aria-expanded", String(expanded));
    $("expand-editor").textContent = expanded
      ? "Collapse editor"
      : "Expand editor";
  });
  document
    .querySelector('.lab-help a[href="#complete-program"]')
    .addEventListener("click", async (event) => {
      event.preventDefault();
      await workbench.close();
      const program = $("complete-program");
      // Complete-source reference lessons intentionally hide the duplicate
      // read-only listing. Return to the actual editable source instead of
      // opening and focusing an invisible summary.
      if (curriculum && lesson.kind === "program" && !program.getClientRects().length) {
        const editor = $("source-editor");
        location.hash = "source-editor";
        source.focus({ preventScroll: true });
        editor.scrollIntoView({ block: "start" });
        return;
      }
      program.open = true;
      location.hash = "complete-program";
      program.querySelector("summary").focus({ preventScroll: true });
      program.scrollIntoView({ block: "start" });
    });
  window.addEventListener("resize", sizeEditor);
  document.fonts.ready.then(sizeEditor);
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      const referenceStep = curriculum && $("workbench").dataset.referenceShell === "step";
    if(lesson.fpReference==="abi")$("workbench").dataset.fpContext=String(Boolean(fpContextCheckpoints()));
      const action = referenceStep
        ? paused || $("workbench").dataset.referenceStart === "step" ? "step" : "debug"
        : ["meet-the-machine", "source-to-machine", focusLessonId].includes(lesson.id) ? "step" : "run";
      $(action).click();
    }
  });
  if (curriculum && lesson.challenge) {
    function switchActivity(next) {
      if (batch) return;
      if (activity === next) return;
      const editor = $("source-editor");
      if (
        !workbench.expanded &&
        !editor.style.getPropertyValue("--editor-fixed-height")
      ) {
        editor.style.setProperty(
          "--editor-fixed-height",
          `${editor.getBoundingClientRect().height}px`,
        );
      }
      workbench.preservePosition(() => {
        if (busy || paused) session.stop();
        saveDraft();
        activity = next;
        caseIndex = 0;
        restoreUndo();
        debuggerPanel.sourceChanged();
        source.value = restoreDraft(
          activity === "challenge" ? lesson.challenge.starter : lesson.starter,
        );
        $("editor-context").textContent =
          activity === "challenge" ? "Exercise" : "Example";
        $("return-example").hidden = activity !== "challenge";
        updateExercise();
        $("prediction-block").hidden = activity !== "explore";
        clearState();
        startingState();
        completeSource();
        status(
          activity === "challenge"
            ? "Write the requested code, then check all cases."
            : "Example draft restored. Build and run for a fresh machine.",
        );
        controls();
      });
    }
    $("return-example").addEventListener("click", () => {
      switchActivity("explore");
      $("editor-context").focus({ preventScroll: true });
    });
    $("start-challenge").addEventListener("click", (event) => {
      switchActivity("challenge");
      $("workbench").scrollIntoView({ block: "start", behavior: "instant" });
      if (event.detail === 0) source.focus({ preventScroll: true });
      else $("editor-context").focus({ preventScroll: true });
    });
    $("case-picker").replaceChildren(
      ...lesson.challenge.cases.map((test, index) => {
        const button = document.createElement("button");
        button.textContent = test.name;
        button.setAttribute("aria-pressed", String(index === caseIndex));
        button.addEventListener("click", () => {
          if (busy || paused || batch) return;
          cancelExecution();
          debuggerPanel.sourceChanged();
          caseIndex = index;
          clearState();
          startingState();
          completeSource();
        });
        return button;
      }),
    );
    $("check-cases").addEventListener("click", async () => {
      if (batch) return;
      if (busy || paused) session.stop();
      batch = true;
      stopped = false;
      controls();
      const submitted = source.value;
      checkedSource = submitted;
      updateCaseResultContext();
      debuggerPanel.sourceChanged();
      caseRecords.clear();
      $("case-results").replaceChildren();
      let passed = 0;
      let executionErrors = 0;
      for (let index = 0; index < lesson.challenge.cases.length; index++) {
        if (stopped) break;
        caseIndex = index;
        startingState();
        completeSource();
        const test = fixture(),
          item = document.createElement("li");
        item.textContent = `${test.name}: running…`;
        $("case-results").append(item);
        $("challenge-status").textContent =
          `Checking case ${index + 1} of ${lesson.challenge.cases.length}. Stop to edit the code.`;
        let verdict, result;
        try {
          result = await runOnce({ code: submitted, test });
          verdict = checkState(result.state, test);
        } catch (error) {
          executionErrors++;
          result = captureRecord(error.message);
          verdict = {
            pass: false,
            messages: [`Could not run. ${error.message}`],
          };
        }
        if (stopped) {
          item.textContent = `${test.name}: stopped before checking finished.`;
          break;
        }
        if (verdict.pass) passed++;
        item.className = verdict.pass ? "passed" : "failed";
        item.textContent = `${test.name}: ${verdict.pass ? "passed" : verdict.messages.join(" ")}`;
        caseRecords.set(index, result);
        const inspect = document.createElement("button");
        inspect.className = "text-button";
        inspect.textContent = "Inspect this case";
        inspect.disabled = true;
        inspect.addEventListener("click", () =>
          inspectRecord(index, submitted),
        );
        item.append(inspect);
      }
      batch = false;
      controls();
      const total = lesson.challenge.cases.length;
      $("challenge-status").textContent = stopped
        ? "Checking stopped. Your source is unchanged."
        : `${passed} of ${total} cases passed.${executionErrors ? ` Could not run ${executionErrors}.` : ""}`;
      if (stopped) status("Stopped.", "Stopped");
      else if (executionErrors)
        status(
          "Some cases could not run. Inspect the error in the case results.",
          "Error",
          true,
        );
      else if (passed === total)
        status(
          "Every case passed. You can mark the lesson complete.",
          "Passed",
        );
      else
        status(
          "Some outputs differ from the exercise requirements. Inspect the case observations.",
          "Try again",
          true,
        );
    });
  }
  function switchIndependentDraft(next) {
    const allowed = isIndependent() && independentAttempted || isChapterDraft() &&
      (next === "explore" || Object.hasOwn(lesson.chapterDrafts,next));
    if (!allowed || next === activity || (hasAttemptGatedReference() && next === "reference" && !independentAttempted) || (projectReferenceGated(next)&&!independentAttempted)) return;
    workbench.preservePosition(() => {
      cancelExecution();
      saveDraft();
      independentEditorStates.set(editorStateKey(), source.draftState);
      activity = next;
      if(isProjectReference()){projectFile=projectDraft().entry;parkObservation=null;uartObservation=null;projectTracker=null;projectAssembly=null;capturedAssemblyKey=null;}
      if (isChapterDraft() && lesson.chapterStartBreakpoint) {
        const start = (next === "explore" && lesson.chapterStartBreakpoint.startInExample !== false) || Boolean(lesson.chapterDrafts[next]?.startAtBranch) || Boolean(lesson.memoryReference) || Boolean(lesson.callStackReference);
        $("chapter-start-breakpoint").checked = start;
        $("chapter-breakpoint").checked = !start;
      }
      restoreUndo();
      const nextSource = restoreDraft(draftStarter());
      const previous = independentEditorStates.get(editorStateKey());
      if(isProjectReference())remountProjectEditor(nextSource,previous);
      else if (previous?.doc.toString() === nextSource) source.restoreDraftState(previous);
      else source.value = nextSource;
      builtInfo = null;
      builtSource = null;
      builtFingerprint = null;
      output = serial = "";
      debuggerPanel.sourceChanged();
      $("console").textContent = "Not run yet.";
      $("serial").textContent = "Not started yet.";
      $("diagnostic-lines").replaceChildren();
      $("diagnostics-summary").textContent = "Not built yet";
      $("elf-layout").textContent = "Build once to inspect its actual load segments.";
      $("step-location").textContent = "";
      $("editor-context").textContent = draftLabel();
      updateIndependentDraft();
      updateChapterDraft();
      clearState();
      completeSource();
      status(isChapterDraft() ? draftLabel()+ (fpContextCheckpoints()?" draft opened. Run to first checkpoint, then Continue.":completeOutputDraft() ? " draft opened. Build & Run to completion, or Start debugging." : referenceActivityShell() === "result" ? " draft opened. Choose Run to result." : " draft opened. Start debugging at the selected breakpoint.") : next === "broken-sum" ? "Broken sum draft opened. Choose Start stepping." : "Your program draft restored.");
      controls();
    });
    source.focus();
    $("source-editor").scrollIntoView({ block: "nearest" });
  }
  $("independent-breakpoint")?.addEventListener("change", () => {
    if (isIndependent()) session.setBreakpoints(selectedBreakpoints());
  });
  $("chapter-breakpoint")?.addEventListener("change", () => {
    if (isChapterDraft()) { if (!resultRun || referenceActivityShell() !== "result") session.setBreakpoints(selectedBreakpoints()); publishView(); }
  });
  $("chapter-start-breakpoint")?.addEventListener("change", () => {
    if (isChapterDraft()) { session.setBreakpoints(selectedBreakpoints()); publishView(); }
  });
  for(const button of document.querySelectorAll("[data-chapter-draft]"))
    button.addEventListener("click", () => switchIndependentDraft(button.dataset.chapterDraft));
  $("open-broken-sum")?.addEventListener("click", () => switchIndependentDraft("broken-sum"));
  $("return-independent-draft")?.addEventListener("click", () => switchIndependentDraft("explore"));
  function restoreSource(){
    showHelloCompletion();
    if(!hostOnly()){cancelExecution();debuggerPanel.sourceChanged();}
    const fallback = draftStarter();
    if (undoSource !== null || source.value !== fallback) clearIndependentCompletion();
    if (undoSource !== null) {
      source.value = undoSource;
      undoSource = null;
    } else if (source.value !== fallback) {
      undoSource = source.value;
      source.value = fallback;
    }
    selectProgramBreakpoints();
    updateRestoreLabel();
    saveDraft();
    completeSource();
    if(lesson.typedPortReference)controls();
  }
  $("restore").addEventListener("click",restoreSource);
  if (curriculum && lesson.challenge) {
    $("next-hint").addEventListener("click", () => {
      if (hintIndex >= lesson.challenge.hints.length) return;
      const li = document.createElement("li");
      li.textContent = lesson.challenge.hints[hintIndex++];
      $("challenge-hints").append(li);
      $("next-hint").disabled = hintIndex >= lesson.challenge.hints.length;
    });
    $("use-reference").addEventListener("click", () => {
      cancelExecution();
      debuggerPanel.sourceChanged();
      if (source.value !== lesson.challenge.reference)
        undoSource = source.value;
      source.value = lesson.challenge.reference;
      updateRestoreLabel();
      saveDraft();
      completeSource();
      source.focus();
    });
  }
  if (curriculum && lesson.prediction) {
    $("prediction-hint-button").addEventListener("click", () => {
      const show = $("prediction-hint").hidden;
      $("prediction-hint").hidden = !show;
      $("prediction-hint-button").setAttribute("aria-expanded", String(show));
    });
    $("prediction").addEventListener("input", () => {
      if (state && activity === "explore")
        $("prediction-feedback").textContent =
          "This result used the prediction entered before the run. Choose Build & Run to check the current prediction.";
    });
  }
  $("reading").value =
    lesson.prediction?.reading === "unsigned" ? "unsigned" : "signed";
  $("reading").addEventListener("change", () => {
    renderRegisters();
    publishView();
  });
  $("bit-register").replaceChildren(
    ...REGISTERS.map((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      return option;
    }),
  );
  $("bit-register").value = lesson.result;
  $("bit-register").addEventListener("change", renderBits);
  $("bits-high").addEventListener("click", () => {
    $("bits-scroller").scrollLeft = 0;
  });
  $("bits-low").addEventListener("click", () => {
    $("bits-scroller").scrollLeft = $("bits-scroller").scrollWidth;
  });
  $("memory-before")?.addEventListener("click", () => {
    memoryMoment = "before";
    renderMemory();
  });
  $("memory-after")?.addEventListener("click", () => {
    memoryMoment = "after";
    renderMemory();
  });
  function download(blob, name) {
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function downloadProject(){
    download(projectArchive(projectSnapshot()),hostOnly()?projectDraft().hostProfile.id+"-source.zip":lesson.id+"-"+activity+".zip");
  }
  function bindSourceTransfers(){
  $("download").addEventListener("click", () => {
    if(isProjectReference()){try{downloadProject();}catch(error){if(hostOnly())$("host-source-status").textContent=error.message;else throw error;}}
    else download(new Blob([source.value], {type:"text/plain"}),lesson.sourceName??(lesson.language==="c"?"lesson.c":"lesson.s"));
  });
  $("project-import-button")?.addEventListener("click",()=>$("project-import-input").click());
  $("project-import-input")?.addEventListener("change",async event=>{
    const file=event.target.files?.[0];event.target.value="";
    if(!file||!isProjectReference())return;
    const which=activity,importLesson=lesson;
    try{
      const selected=projectDraft();
      const {files:imported,buildOptions}=await readProjectArchive(file,selected);
      if(which!==activity||importLesson!==lesson)throw new Error("Project changed while the archive was read.");
      if(!hostOnly())cancelExecution();saveDraft();parkObservation=null;uartObservation=null;projectTracker=null;
      for(const f of projectSnapshot().files){
        const k=projectKey(f.name);
        if(f.source===imported[f.name])continue;
        tabDrafts.set(k.undo,f.source);tabDrafts.set(k.source,imported[f.name]);
        independentEditorStates.delete(activity+":"+f.name);
        try{localStorage.setItem(k.undo,f.source);localStorage.setItem(k.source,imported[f.name]);}catch{}
      }
      if(buildOptions)writeOptions(buildOptions,readOptions());
      projectAssembly=null;capturedAssemblyKey=null;
      restoreUndo();remountProjectEditor(restoreDraft(draftStarter()),null);
      builtInfo=builtFingerprint=builtSource=null;if(!hostOnly())clearState();completeSource();controls();
      $("project-import-status").textContent="All project files imported. Undo restore can recover each previous file."+(buildOptions?" Build options imported; undo options restore is available.":"");
    }catch(error){$("project-import-status").textContent=error.message;}
  });
  }
  bindSourceTransfers();
  $("project-download-evidence")?.addEventListener("click",()=>{
    if(!isProjectReference()||!builtInfo?.project?.artifact||fingerprint()!==builtFingerprint)return;
    try{download(projectEvidenceArchive(projectSnapshot(),builtInfo,lesson.toolchainPins),lesson.id+"-build-evidence.zip");}
    catch(error){$("project-evidence-status").textContent=error.message;}
  });
  $("download-elf").addEventListener("click", () => {
    if (builtInfo?.elf && fingerprint() === builtFingerprint)
      download(
        new Blob([builtInfo.elf], { type: "application/octet-stream" }),
        (isProjectReference()&&lesson.baremetalReference) ? "lab.elf" : lesson.target === "bare-metal" ? "trip.elf" : lesson.id + ".elf",
      );
  });
  $("download-complete").addEventListener("click", async () => {
    if(isProjectReference()){downloadProject();return;}
    const snapshot = source.value;
    const program = makeProgram(snapshot, lesson, fixture()).source;
    if (lesson.language !== "c") {
      download(
        new Blob([program], { type: "text/plain" }),
        lesson.id + "-complete.s",
      );
      return;
    }
    try {
      const response = await fetch(new URL("./user.ld", import.meta.url));
      if (!response.ok) {
        status(
          "Could not download the linker script. Try again.",
          "Error",
          true,
        );
        return;
      }
      download(
        sourceZip({
          "lesson.c": snapshot,
          "support.s": program,
          "user.ld": await response.text(),
          "README.txt":
            "This is an xv6 RISC-V user program, not a Linux executable.\nCompile lesson.c as a freestanding RV64GC/LP64D object, assemble support.s with GNU as, then link both with user.ld.\nFor example: riscv64-linux-gnu-gcc -march=rv64gc -mabi=lp64d -ffreestanding -fno-common -fno-stack-protector -c lesson.c -o lesson.o\nriscv64-linux-gnu-as -march=rv64gc -mabi=lp64d -mno-relax support.s -o support.o\nriscv64-linux-gnu-ld --no-relax -T user.ld support.o lesson.o -o lesson.elf\nInstall the ELF as a user program in xv6. The page itself uses the pinned TinyCC compiler; another C compiler may generate different instructions.\n",
        }),
        lesson.id + "-complete.zip",
      );
    } catch {
      status(
        "Could not download the complete program. Check your connection and try again.",
        "Error",
        true,
      );
    }
  });
  if (isHelloOutput()) {
    if (completion().includes(lesson.id)) showHelloCompletion();
    // The actual automatic completion is driven only by the done branch.
    if ($("lesson-complete")) {
      $("lesson-complete").checked = completion().includes(lesson.id);
      $("lesson-complete").disabled = true;
    }
  } else if (curriculum) {
    $("lesson-complete").checked = completion().includes(lesson.id);
    $("lesson-complete").addEventListener("change", () => {
      const saved = setComplete(lesson.id, $("lesson-complete").checked);
      renderCompletion();
      if (!saved)
        $("lesson-complete").closest("div").querySelector("p").textContent =
          "This mark is tab-only because browser storage is unavailable.";
    });
  }
  source.value = restoreDraft(lesson.starter);
  refreshProjectPicker();
  if(isProjectReference())source.setLanguage(currentLanguage(),"Project source: "+projectFile);
  if (isIndependent() || lesson.chapterExploreLabel) $("editor-context").textContent = draftLabel();
  updateIndependentDraft();
  updateChapterDraft();
  selectProgramBreakpoints();
  if (curriculum) restoreUndo();
  if (lesson.id === "system-calls" || (lesson.kind === "program" && !isChapterDraft() && !["meet-the-machine", "source-to-machine", "program-structure", "add-inside-processor", focusLessonId, independentProgramId].includes(lesson.id)))
    workbench.inspect("output");
  startingState();
  completeSource();
  clearState();
  controls();
  status(
    curriculum && lesson.referenceShell === "result" ? "Ready. Run to result to build and pause at inspect_result."
      : curriculum && lesson.referenceShell === "step" ? `Ready. ${lesson.referenceStart === "step" ? "Start stepping" : "Start debugging"} to observe the real CPU.`
      : isHelloOutput() ? "Ready to build. Choose Build & Run to execute your program."
      : messages.ready ?? "Ready. Build and run locally, or start stepping through real machine instructions.",
  );

  function updateContextUI() {
    if (!lessonPage) return;
    document.body.classList.toggle("project-active", !curriculum);
    $("return-lesson").hidden = curriculum;
    if ($("prediction-block"))
      $("prediction-block").hidden = !curriculum || activity !== "explore";
    updateExercise();
    $("workspace-kind").textContent = curriculum
      ? toolCopy.identity.lessonKind
      : toolCopy.identity.projectKind;
    $("workspace-name").textContent = curriculum ? lesson.title : lesson.name;
    $("editor-context").textContent = curriculum ? draftLabel() : "Project";
    if (!curriculum && $("independent-draft-tools")) $("independent-draft-tools").hidden = true;
    updateIndependentDraft();
    updateChapterDraft();
    document.querySelector(".workspace-identity").dataset.context = curriculum
      ? "lesson"
      : "project";
  }
  function replaceContext(next) {
    cancelExecution();
    independentEditorStates.clear();
    source.destroy();
    lesson = next;
    activity = "explore";
    caseIndex = 0;
    undoSource = null;
    builtSource = null;
    builtFingerprint = null;
    builtInfo = null;
    currentPc = null;
    memoryMoment = "before";
    $("source").value = next.starter;
    $("source").setAttribute(
      "aria-label",
      next.language === "c"
        ? "C source"
        : curriculum
          ? "Lesson assembly source"
          : "Project assembly source",
    );
    $("source-heading").textContent =
      next.sourceName ?? (next.language === "c" ? "lesson.c" : "lesson.s");
    $("source-editor").classList.toggle(
      "breakpoint-editor",
      next.language !== "c",
    );
    $("source-editor").classList.remove("expanded");
    $("expand-editor").textContent = "Expand editor";
    $("expand-editor").setAttribute("aria-expanded", "false");
    $("restore").textContent = curriculum
      ? "Restore starter"
      : "Restore loaded source";
    $("debugger-panel").outerHTML = debuggerMarkup(next, {
      separateStack: true,
    });
    source = mountEditor();
    debuggerPanel = mountDebugger();
    $("compiled-listing").hidden = next.language !== "c";
    if ($("complete-c-block"))
      $("complete-c-block").hidden = next.language !== "c";
    $("bit-register").value = next.result;
    $("memory-heading").textContent =
      next.memory === "stack" ? "Stack bytes" : "Memory bytes";
    $("console").textContent = "Not run yet.";
    $("serial").textContent = "Not started yet.";
    $("diagnostic-lines").replaceChildren();
    $("diagnostics-summary").textContent = "Not built yet";
    $("elf-layout").textContent =
      "Build once to inspect its actual load segments.";
    $("step-location").textContent = "";
    startingState();
    completeSource();
    clearState();
    controls();
    // Keep the active tool and its feedback visible across deliberate context changes.
    status(
      messages.projectOpened ??
        "Project opened. Build or start stepping for a fresh machine.",
    );

    $("reading").value =
      next.prediction?.reading === "unsigned" ? "unsigned" : "signed";
    document.querySelector(".editor-panel .tag").textContent =
      next.language === "c"
        ? "Browser: TinyCC · RV64"
        : next.target === "bare-metal"
          ? "RV64GC · Bare metal"
          : "Browser: RV64GC · xv6";
  }
  function readingSnapshot() {
    return {
      curriculum,
      lesson,
      lessonSession,
      activity,
      caseIndex,
      source: source.value,
      prediction: $("prediction")?.value,
      undoSource,
      state,
      builtInfo,
      builtSource,
      builtFingerprint,
      initialFixture,
      output,
      serial,
      trace,
      lastStep,
      predictionAtRun,
      debugFinalState,
      currentPc,
      observationWhen,
      checkedSource,
      pins: [...debuggerPanel.pins],
      caseRecords: [...caseRecords],
      tabDrafts: [...tabDrafts],
      diagnosticText: $("diagnostic-lines").textContent,
      displayedOutput: $("console").textContent,
    };
  }
  function restoreReading(value) {
    if (!value) return;
    showHelloCompletion();
    cancelExecution();
    curriculum = value.curriculum;
    lessonSession = value.lessonSession;
    if (value.lesson.id !== lesson.id || value.lesson.kind !== lesson.kind)
      replaceContext(value.lesson);
    activity = value.activity;
    caseIndex = value.caseIndex;
    undoSource = value.undoSource;
    source.value = value.source;
    if ($("prediction")) $("prediction").value = value.prediction || "";
    ({
      state,
      builtInfo,
      builtSource,
      builtFingerprint,
      initialFixture,
      output,
      serial,
      trace,
      lastStep,
      predictionAtRun,
      debugFinalState,
      currentPc,
      observationWhen,
      checkedSource,
    } = value);
    for (const [key, item] of value.caseRecords || [])
      caseRecords.set(key, item);
    for (const [key, item] of value.tabDrafts || []) tabDrafts.set(key, item);
    debuggerPanel.pins = new Set(value.pins);
    if (builtInfo) debuggerPanel.setBuild(builtInfo, builtSource);
    busy = false;
    paused = false;
    batch = false;
    selectProgramBreakpoints();
    activeLine = null;
    $("editor-context").textContent = draftLabel();
    if ($("return-example"))
      $("return-example").hidden = activity !== "challenge";
    if ($("prediction-block"))
      $("prediction-block").hidden = activity !== "explore";
    updateExercise();
    updateContextUI();
    completeSource();
    controls();
    if (state) {
      renderRegisters();
      renderMemory();
      renderBits();
    }
    renderOutput();
    $("serial").textContent = serial || "Not started yet.";
    if (isHelloOutput()) {
      // Preserve the current reading rather than manufacturing a finished
      // message for a never-started or failed build.
      $("console").textContent = value.displayedOutput;
      saveDraft();
      updateRestoreLabel();
      workbench.inspect("output");
      if (value.diagnosticText) diagnostics(value.diagnosticText);
    }
    stale();
    publishView();
    if (builtInfo || (isHelloOutput() && builtSource !== null))
      status(
        "Earlier result restored. Build & Run to check this course version.",
        "Earlier result",
      );
  }
  const api = {
    isBusy: () => busy || paused || batch,
    readingSnapshot,
    restoreReading,
    refreshReading() {
      if (state) {
        renderRegisters();
        renderMemory();
        renderBits();
      }
      stale();
      publishView();
    },
    closeWorkspace() {
      return workbench.close();
    },
    togglePin(name) {
      if (debuggerPanel.pins.has(name)) debuggerPanel.pins.delete(name);
      else debuggerPanel.pins.add(name);
      debuggerPanel.renderRegisters();
      renderRegisters();
      publishView();
      onPinsChange([...debuggerPanel.pins]);
    },
    snapshot() {
      return {
        curriculum,
        draft: activity,
        project: isProjectReference() ? projectSnapshot() : undefined,
        source: source.value,
        pins: [...debuggerPanel.pins],
        lesson,
        fixture: fixture(),
        activity: activity === "challenge" || activity === "exercise" ? "exercise" : "example",
      };
    },
    loadProject(next) {
      if (batch)
        throw new Error("Stop checking cases before switching projects.");
      if (curriculum) {
        saveDraft();
        lessonSession = {
          context: lesson,
          activity,
          caseIndex,
          source: source.value,
          prediction: $("prediction")?.value ?? "",
        };
      }
      curriculum = false;
      workbench.preservePosition(() => {
        replaceContext(next);
        updateContextUI();
      });
    },
    returnToLesson() {
      if (batch) return;
      if (!lessonSession) return;
      const saved = lessonSession;
      curriculum = true;
      workbench.preservePosition(() => {
        replaceContext(saved.context);
        activity = saved.activity;
        caseIndex = saved.caseIndex;
        restoreUndo();
        source.value = saved.source;
        if ($("prediction")) $("prediction").value = saved.prediction;
        $("editor-context").textContent = draftLabel();
        $("return-example").hidden = activity !== "challenge";
        clearState();
        startingState();
        completeSource();
        controls();
        updateContextUI();
        status("Lesson draft restored. Build or step to inspect a fresh run.");
      });
    },
    stop() {
      session.stop();
    },
  };
  window.riscvWorkbench = api;
  window.dispatchEvent(new Event("riscv-workbench-ready"));
  return api;
}
