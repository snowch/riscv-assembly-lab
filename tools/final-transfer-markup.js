// Copyright © 2026 Christopher Snow
// Optional transfers use the existing standalone project or documented
// external workflow. No new lesson, controller, target or simulated result.
import {readFile,writeFile} from "node:fs/promises";
import {escape} from "../site/course/html.js";
const root=new URL("../content/final-transfer/",import.meta.url);
const paragraphs=values=>(values??[]).map(v=>'<p>'+escape(v)+'</p>').join("");
const links=values=>(values??[]).map(l=>'<li><a href="'+escape(l.href)+'">'+escape(l.label)+'</a></li>').join("");
const reading=v=>Array.isArray(v)?v.join(", "):String(v);
function cases(rows){
 if(!rows?.length)return "";
 return '<details><summary>Specified cases and expected observations</summary><ul>'+rows.map(row=>'<li><strong>'+escape(row.name)+'</strong><p>'+Object.entries(row.inputs??{}).map(([key,value])=>escape(key)+': '+escape(reading(value))).join(" · ")+(row.data?'<br>Record bytes: <code>'+escape(row.data.join(", "))+'</code>':'')+'</p><p>Expected: '+escape(row.expected??Object.entries(row.expect??{}).map(([key,value])=>key+" = "+reading(value)).join(" · "))+'</p></li>').join("")+'</ul></details>';
}
const command=s=>'<pre tabindex="0"><code>'+escape(s)+'</code></pre>';
const source=(name,code)=>'<details><summary>Complete archived '+escape(name)+'</summary>'+command(code)+'</details>';
export async function loadFinalTransfers(site){
 const configs=await Promise.all(["record-transfer","baremetal-readings","arm-comparison","own-port-debugger"].map(async name=>JSON.parse(await readFile(new URL(name+".json",root),"utf8"))));
 const [record,boot,arm,debug]=configs;
 if(record.id!=="optional-record-transfer"||record.mode!=="playground"||record.sourceFile!=="record-transfer.s"||boot.id!=="optional-baremetal-readings"||boot.mode!=="external"||boot.sourceFile!=="baremetal-readings.s"||boot.linkerFile!=="baremetal-readings.ld"||arm.id!=="arm-comparison"||arm.mode!=="conceptual"||debug.id!=="own-port-debugger"||debug.mode!=="external")
  throw Error("Unexpected final approved optional transfer contract.");
 record.source=await readFile(new URL(record.sourceFile,root),"utf8");
 boot.source=await readFile(new URL(boot.sourceFile,root),"utf8");
 boot.linker=await readFile(new URL(boot.linkerFile,root),"utf8");
 for(const [path,text] of [["playground/"+record.sourceFile,record.source],["using-the-workbench/"+boot.sourceFile,boot.source],["using-the-workbench/"+boot.linkerFile,boot.linker]])
  await writeFile(new URL(path,site),text);
 return {record,boot,arm,debug};
}
const section=(cfg,inner)=>'<section id="'+escape(cfg.id)+'"><h2>'+escape(cfg.title)+'</h2><p>'+escape(cfg.summary)+'</p>'+paragraphs(cfg.before)+'<p>'+escape(cfg.exercise)+'</p>'+inner+paragraphs(cfg.after)+'</section>';
export function recordTransferMarkup(cfg){
 return '<section id="'+escape(cfg.id)+'" class="playground-help optional-transfer" aria-labelledby="record-transfer-heading"><h2 id="record-transfer-heading">'+escape(cfg.title)+'</h2><p>'+escape(cfg.summary)+'</p>'+paragraphs(cfg.before)+'<p><button type="button" id="open-record-transfer">Open independent complete readings project</button> · <a href="./'+escape(cfg.sourceFile)+'" download>Download the complete source</a></p><p>'+escape(cfg.exercise)+'</p><p>In the complete-program editor, open Tools → Debugger. Select the linked instruction at inspect_result (or its actual assembly instruction line) and Start debugging. Read literal a0 at that pause; Continue finishes the explicit exit.</p>'+cases(cfg.cases)+'</section>';
}
export function finalGuideMarkup({boot,arm,debug}){
 const bootBody='<p><a href="./'+escape(boot.sourceFile)+'" download>Download complete archived assembly</a> · <a href="./'+escape(boot.linkerFile)+'" download>Download explicit linker script</a></p>'+source(boot.sourceFile,boot.source)+source(boot.linkerFile,boot.linker)+'<h3>External build and run</h3>'+boot.commands.map(command).join("")+cases(boot.cases)+'<p>Separate historical archive: <a href="../pico2/trip-archive.html">Pico 2 trip-computer technical record</a>. The recorded baseline and expected cases are not current edited output.</p>';
 const armBody=cases(arm.cases)+'<h3>Current RISC-V activities and external references</h3><ul>'+links(arm.links)+links(arm.references)+'</ul>';
 const debugBody='<h3>Terminal 1: your local QEMU instance</h3>'+command(debug.commands[0])+'<h3>Terminal 2: the same exported ELF</h3>'+command(debug.commands[1])+'<h3>Inside that debugger</h3>'+command(debug.commands.slice(2).join("\n"));
 return section(boot,bootBody)+section(debug,debugBody)+section(arm,armBody);
}
export function finalGuideContents({boot,arm,debug}){
 return [boot,debug,arm].map(cfg=>'<a href="#'+escape(cfg.id)+'">'+escape(cfg.title)+'</a>').join("");
}
