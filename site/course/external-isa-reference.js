// Copyright © 2026 Christopher Snow
// External-only source document. Reuse the common CodeMirror editor and draft
// identity; no worker, execution controller, target emulation or browser Run.
import {createSourceEditor} from "./editor.js";
import {lessonDraftKeys} from "./draft-keys.js";
import {setupTheme,completion,setComplete,renderCompletion} from "./home.js";
import {setupCourseNavigation} from "./navigation.js";

const $=id=>document.getElementById(id);
const lesson=JSON.parse($("external-lesson-data").textContent);
setupTheme();setupCourseNavigation();renderCompletion();
const complete=$("lesson-complete");
complete.checked=completion().includes(lesson.id);
complete.addEventListener("change",()=>{setComplete(lesson.id,complete.checked);renderCompletion();});

let activity="explore", restoring=false;
const tabDrafts=new Map(), tabUndo=new Map(), editorStates=new Map();
const keys=()=>lessonDraftKeys(lesson.id,"external-"+activity);
const saved=()=>{try{return localStorage.getItem(keys().source);}catch{return null;}};
const draft=()=>lesson.externalDrafts[activity];
const current=()=>tabDrafts.get(activity)??saved()??draft().source;
const attemptKey=lessonDraftKeys(lesson.id,"external-attempt").source;
let attempted=false;
try{attempted=localStorage.getItem(attemptKey)==="yes";}catch{}
const textarea=$("external-source");
textarea.value=current();
const editor=createSourceEditor(textarea,{language:"asm",breakpoints:false,onChange:()=>{
 if(!restoring)save();
}});
function announceReference(){
 if(!lesson.externalReferenceAttempt)return;
 const option=[...$("external-draft").options].find(o=>o.value===lesson.externalReferenceAttempt);
 option.disabled=!attempted;
 $("external-reference-note").textContent=attempted?
   "Your source attempt is recorded; the deliberate reference is available. This is not a correctness test.":
   "Edit your own attempt before unveiling the deliberate reference. An edit is not a correctness check.";
}
function save(){
 const text=editor.value;
 tabDrafts.set(activity,text);
 let persisted=true;
 try{localStorage.setItem(keys().source,text);}catch{persisted=false;}
 if(lesson.externalReferenceAttempt && activity==="explore" && text!==draft().source){
  attempted=true;try{localStorage.setItem(attemptKey,"yes");}catch{}
 }
 announceReference();renderCommands();
 window.dispatchEvent(new Event("riscv-workbench-source-changed"));
 $("external-save").textContent=persisted?"Current external source saved in this browser. Download and rebuild externally after changes.":"Current source kept in this tab only. Download before leaving.";
}
function undoValue(){
 if(tabUndo.has(activity))return tabUndo.get(activity);
 try{return localStorage.getItem(keys().undo);}catch{return null;}
}
function setUndo(text){
 tabUndo.set(activity,text);
 try{if(text===null)localStorage.removeItem(keys().undo);else localStorage.setItem(keys().undo,text);}catch{}
 $("external-restore").textContent=text!==null?"Undo restore":"Restore starter";
}
function renderCommands(){
 const scalar=activity==="scalar";
 const march=scalar?"rv64gc":lesson.externalMarch;
 const cpu=scalar?"rv64":lesson.externalCpu;
 $("external-build-command").textContent=
  "riscv64-linux-gnu-as -march="+march+" -mabi=lp64d -mno-relax -g -o lesson.o lesson.s\n"+
  "riscv64-linux-gnu-ld -m elf64lriscv --no-relax -e _start -o lesson.elf lesson.o\n"+
  "riscv64-linux-gnu-readelf -h -A lesson.elf\n"+
  "riscv64-linux-gnu-objdump -d lesson.elf\n"+
  'work=$(mktemp -d)\nprintf "%s\\n" "$work/guest.sock"\n'+
  "qemu-riscv64 -cpu "+cpu+' -g "$work/guest.sock" lesson.elf'+
  (!scalar&&lesson.unit!=="9.2"?"\n# Repeat with vlen=256 instead of vlen=128.":"");
 let commands=scalar&&lesson.unit==="9.6"?["info registers t0 s0 s2"]:lesson.externalInspect, before="";
 if(lesson.unit==="9.5"){
  const lines=editor.value.split("\n");
  const lineNumber=text=>lines.findIndex(s=>s.trim()===text)+1;
  const countWords=name=>{
   const line=lines.find(s=>s.startsWith(name+": .word "));
   const words=line?.slice((name+": .word ").length).split(",")??[];
   return words.every(s=>/^-?\d+$/.test(s.trim()))?words.length:0;
  };
  const halt=message=>{$("external-debug-command").textContent=message;};
  if(scalar){
   const count=countWords("values");
   const n=Number(lines.find(s=>/^\s*li a1,\d+$/.test(s))?.split(",")[1]);
   if(count!==5||n!==5||!lineNumber("inspect_result:")){halt("Restore the five-word scalar example and named observation checkpoint to use this guidance.");return;}
   commands=["info registers a0 a1 t0","x/5dw &values","x/1xw &guard"];
  }else if(activity==="preservation"){
   const steps=["vmv.v.i v8,7","vmsltu.vx v0,v9,t1","la a0,out"].map(lineNumber);
   if(countWords("out")!==8||steps.some(n=>n===0)||!lineNumber("inspect_result:")){
    halt("Restore the specified eight-word output and named observation steps before using this guidance.");return;
   }
   before=steps.map(n=>"(gdb) break lesson.s:"+n+"\n(gdb) continue\n(gdb) info registers vl vtype").join("\n")+"\n";
   commands=["info registers t0 t3 t4 vl vtype","x/8dw &out","x/1xw &guard"];
  }else{
   const count=countWords("values");
   const n=Number(lines.find(s=>/^\s*li a1,\d+$/.test(s))?.split(",")[1]);
   if(count<1||count>17||!Number.isInteger(n)||n<0||n>count||!lineNumber("advance:")||!lineNumber("inspect_result:")||
      !(lineNumber("li t1,0")||lineNumber("slli t1,t0,2"))){
    halt("Restore an intended zero-stride or ordinary full-word version with an explicit allocated array before using this guidance.");return;
   }
   before="(gdb) break advance\n(gdb) commands\n> silent\n"+
   '> printf "vl=%ld offset=%ld remaining=%ld\\n", $t0, $a0-(long)&values, $a1\n> continue\n> end\n';
   commands=["info registers a0 a1 t0","x/"+count+"dw &values","x/1xw &guard"];
  }
 }
 if(lesson.unit==="9.6"){
  // Display only the named output sizes used by the two explicit allocated
  // teaching cases; an editable source or blank draft is not itself validated.
  const source=editor.value;
  const countWords=name=>{
   const row=source.match(new RegExp("^"+name+": \\.word (.+)$","m"));
   const words=row?.[1].split(",")??[];
   return words.every(w=>/^-?\d+$/.test(w.trim()))?words.length:0;
  };
  const outputBytes=name=>Number(source.match(new RegExp("^"+name+": \\.zero (44|68)$","m"))?.[1]);
  const bytes=outputBytes("scalar_out"),nWords=bytes/4;
  const counts=[...source.matchAll(/^\s*li a3,(\d+)\s*$/gm)].map(m=>Number(m[1]));
  if(![44,68].includes(bytes)||bytes!==outputBytes("vector_out")||countWords("a")!==nWords||countWords("b")!==nWords||
     counts.length!==2||counts[0]!==counts[1]||counts[0]>nWords||!/^inspect_result:$/m.test(source)){
   $("external-debug-command").textContent="For the specified comparisons, use two matching allocated input and output buffers, both equal counts within the allocated length, and the visible inspect_result checkpoint. See the fresh-case procedure below.";
   return;
  }
  commands=["info registers a3","x/"+nWords+"dw &scalar_out","x/"+nWords+"dw &vector_out","x/1xw &guard_scalar","x/1xw &guard_vector"];
 }
 $("external-debug-command").textContent=
  "gdb-multiarch lesson.elf\n"+
  "(gdb) set architecture riscv:rv64\n"+
  "(gdb) target remote /path/from/terminal-one/guest.sock\n"+
  before+"(gdb) break inspect_result\n(gdb) continue\n"+commands.map(c=>"(gdb) "+c).join("\n")+"\n(gdb) continue";
}
function showDraft(){
 restoring=true;
 const value=current(), prior=editorStates.get(activity);
 if(prior?.doc.toString()===value)editor.restoreDraftState(prior);else editor.value=value;
 restoring=false;
 $("external-task").textContent=draft().task;
 for(const record of document.querySelectorAll("[data-external-recording]"))record.hidden=record.dataset.externalRecording!==activity;
 $("external-restore").textContent=undoValue()!==null?"Undo restore":"Restore starter";
 $("external-save").textContent="Current complete Linux source. Download for external execution.";
 renderCommands();announceReference();
 window.dispatchEvent(new Event("riscv-workbench-source-changed"));
}
$("external-draft").addEventListener("change",()=>{
 const next=$("external-draft").value;
 if(!Object.hasOwn(lesson.externalDrafts,next)||(next===lesson.externalReferenceAttempt&&!attempted))return;
 save();editorStates.set(activity,editor.draftState);activity=next;showDraft();
});
$("external-download").addEventListener("click",()=>{
 const url=URL.createObjectURL(new Blob([editor.value],{type:"text/plain;charset=utf-8"}));
 const link=document.createElement("a");link.href=url;link.download="lesson.s";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $("external-save").textContent="Downloaded current complete Linux source. Rebuild externally for actual observations.";
});
$("external-restore").addEventListener("click",()=>{
 const undo=undoValue();
 if(undo!==null){editor.value=undo;setUndo(null);}
 else {setUndo(editor.value);editor.value=draft().source;}
 save();
});
$("external-import").addEventListener("click",()=>$("external-file").click());
$("external-file").addEventListener("change",async()=>{
 const file=$("external-file").files?.[0];
 $("external-file").value="";
 if(!file)return;
 if(!/\.(s|asm)$/i.test(file.name)||file.size>131072){
  $("external-save").textContent="Choose an assembly source file (.s or .asm) of at most 128 KiB.";return;
 }
 const target=activity,text=await file.text();
 if(target!==activity){$("external-save").textContent="Activity changed; choose the file again.";return;}
 setUndo(editor.value);editor.value=text;save();
 $("external-save").textContent="Imported source into this external draft; nothing was executed. Download and rebuild externally.";
});
window.riscvExternalEditor={snapshot:()=>({curriculum:true,lesson,draft:activity,source:editor.value})};
announceReference();showDraft();
window.dispatchEvent(new Event("riscv-workbench-ready"));

// Only 9.3 has this bounded, explicitly conceptual novel reference.
// Actual recorded rows are in a separate fixed evidence table.
if($("external-vector-model")){
 function renderModel(){
  const vlen=Number($("model-vlen").value),m=Number($("model-lmul").value),avl=Number($("model-avl").value),max=m*vlen/32;
  const low=avl<=max?avl:avl>=2*max?max:Math.ceil(avl/2),high=Math.min(avl,max);
  $("model-range").textContent="Conceptual VLMAX = "+max+"; permitted vl = "+(low===high?low:low+"–"+high)+"; expected e32 raw vtype = 0x"+(m===1?"d0":"d1")+".";
  const groups=[];
  for(let i=0;i<max;i+=4){
   const group=document.createElement("span");group.className="external-slot-group";
   for(let j=i;j<Math.min(i+4,max);j++){
    const slot=document.createElement("span");slot.className=j<low?"slot active":j<high?"slot permitted":"slot inactive";
    slot.textContent=String(j+1);slot.setAttribute("aria-hidden","true");group.append(slot);
   }
   groups.push(group);
  }
  $("model-slots").replaceChildren(...groups);
  $("model-slots").setAttribute("aria-label",max+" conceptual slots; "+low+" guaranteed active, up to "+high+" permitted. Not actual machine state.");
 }
 for(const id of ["model-vlen","model-lmul","model-avl"])$(id).addEventListener("change",renderModel);
 renderModel();
}
