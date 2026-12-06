// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { escape } from "../site/course/html.js";
import { loadLessons, loadPublishedLegacyLessons, earlyRetiredLessons, chapterEightRetiredLessons, chapterElevenRetiredLessons, retiredLessonIds } from "../tools/course-data.js";
const site=new URL("../site/",import.meta.url);
const read=path => readFile(new URL(path,site),"utf8");
const chapterTwo=["read-bits","one-pattern-two-readings","add-subtract","carry-overflow","word-results","change-selected-bits","shift-and-sign","compare-same-bits","branch-next-pc","jump-next-pc","loop-sum","multiply-halves","divide-and-remainder","decimal-digit-counter"];
const chapterThree=["read-add-bits","read-immediate-offsets","read-pc-relative-offsets","read-upper-immediates","pseudo-instructions-and-linking","fetch-to-next-pc","single-cycle-datapath","multi-cycle-execution","independent-loop-decode"];
const chapterFour=["addresses-and-values","load-store-eight-bytes","memory-widths-and-endian","alignment-and-target-behavior","array-indexing","pointer-reversal","bounded-strings","record-layout","array-string-library"];
const chapterFive=["leaf-call","argument-return-convention","stack-frame","nested-call-repair","stack-arguments-recursion","c-assembly-interoperability","aggregate-layout-abi","stats-library"];
const chapterSix=["directives-sections-symbols","object-unresolved-symbols","pc-relative-relocations","linker-relaxation","elf-headers-segments","linker-scripts-placement","mixed-project-repair","rebuild-exported-source"];
const chapterSeven=["clock-latency-throughput","five-stage-pipeline","data-hazards-forwarding","control-hazards-flush","branch-prediction-model","memory-hierarchy-locality","cache-mapping-lru","cache-write-policies","sequential-strided-arrays","superscalar-renaming-ooo","integrated-performance-comparison"];
const chapterEight=["read-binary32","precision-binary64-rounding","fp-load-store","fp-arithmetic-rounding","hard-float-call","numerical-calibration"];
const chapterNine=["compressed-mixed-width","zbb-bit-operations","vector-length","vector-load-add-store","vector-mask-strip-mining","scalar-vector-add"];
const chapterTen=["two-harts-shared-word","reservation-retry","atomic-add","lock-acquire-release","rvwmo-message-passing","coherence-consistency","fence-i-local","shared-counter-repair"];
const chapterEleven=["privilege-csr","elf-load-stack","ecall-write","exceptions-interrupts","timer-context-switch","sv39-page-walk","guard-page-fault","tlb-sfence","ascii-uppercase"];
const chapterTwelve=["boot-print","startup-storage","linker-placement","mmio-poll","timer-compare","trap-save-restore","uart-timer-counter"];
const chapterThirteen=["board-led","rv32-sum","gpio-blink","button-polling","peripheral-call","timer-blink","button-irq","combined-events","multicore-counter"];
const chapterFourteen=["array-statistics","separate-caller","debug-statistics","decode-trace","performance-explanation","port-statistics"];
const opening=[
  "hello-world","meet-the-machine","source-to-machine","program-structure",
  "add-inside-processor","focus-on-instructions","write-your-own-program","take-program-outside",
];
test("the canonical course catalogue contains ordered Chapters I–XIV and every still-active legacy lesson",async()=>{
  const catalogue=JSON.parse(await read("course/catalog.json"));
  assert.deepEqual(catalogue.map(x=>x.id),[...opening,...chapterTwo,...chapterThree,...chapterFour,...chapterFive,...chapterSix,...chapterSeven,...chapterEight,...chapterNine,...chapterTen,...chapterEleven,...chapterTwelve,...chapterThirteen,...chapterFourteen]);
  assert.equal(new Set(catalogue.map(x=>x.id)).size,catalogue.length);
  assert.deepEqual(catalogue.slice(0,8).map(x=>x.unit),opening.map((_,i)=>`1.${i+1}`));
  assert.ok(catalogue.slice(0,8).every(x=>x.module==="chapter-1" && x.moduleTitle==="Chapter 1 — Meet the machine"));
  assert.deepEqual(catalogue.slice(8,8+chapterTwo.length).map(x=>x.unit),chapterTwo.map((_,i)=>`2.${i+1}`));
  assert.ok(catalogue.slice(8,8+chapterTwo.length).every(x=>x.module==="chapter-2"));
  assert.deepEqual(catalogue.slice(8+chapterTwo.length,8+chapterTwo.length+chapterThree.length).map(x=>x.unit),chapterThree.map((_,i)=>`3.${i+1}`));
  const four=catalogue.slice(8+chapterTwo.length+chapterThree.length,8+chapterTwo.length+chapterThree.length+chapterFour.length);
  assert.deepEqual(four.map(x=>x.unit),chapterFour.map((_,i)=>`4.${i+1}`));
  assert.ok(four.every(x=>x.module==="chapter-4"&&!x.legacy));
  const startFive=8+chapterTwo.length+chapterThree.length+chapterFour.length;
  const five=catalogue.slice(startFive,startFive+chapterFive.length);
  assert.deepEqual(five.map(x=>x.unit),chapterFive.map((_,i)=>`5.${i+1}`));
  assert.ok(five.every(x=>x.module==="chapter-5"&&!x.legacy));
  const startSix=startFive+chapterFive.length;
  const six=catalogue.slice(startSix,startSix+chapterSix.length);
  assert.deepEqual(six.map(x=>x.unit),chapterSix.map((_,i)=>`6.${i+1}`));
  assert.ok(six.every(x=>x.module==="chapter-6"&&!x.legacy));
  const startSeven=startSix+chapterSix.length;
  const seven=catalogue.slice(startSeven,startSeven+chapterSeven.length);
  assert.deepEqual(seven.map(x=>x.unit),chapterSeven.map((_,i)=>`7.${i+1}`));
  assert.ok(seven.every(x=>x.module==="chapter-7"&&!x.legacy));
  const startEight=startSeven+chapterSeven.length;
  const eight=catalogue.slice(startEight,startEight+chapterEight.length);
  assert.deepEqual(eight.map(x=>x.unit),chapterEight.map((_,i)=>`8.${i+1}`));
  assert.ok(eight.every(x=>x.module==="chapter-8"&&!x.legacy));
  const startNine=startEight+chapterEight.length;
  const nine=catalogue.slice(startNine,startNine+chapterNine.length);
  assert.deepEqual(nine.map(x=>x.unit),chapterNine.map((_,i)=>`9.${i+1}`));
  assert.ok(nine.every(x=>x.module==="chapter-9"&&!x.legacy));
  const startTen=startNine+chapterNine.length,ten=catalogue.slice(startTen,startTen+chapterTen.length);
  assert.deepEqual(ten.map(x=>x.unit),chapterTen.map((_,i)=>`10.${i+1}`));
  assert.ok(ten.every(x=>x.module==="chapter-10"&&!x.legacy));
  const startEleven=startTen+chapterTen.length,eleven=catalogue.slice(startEleven,startEleven+chapterEleven.length);
  assert.deepEqual(eleven.map(x=>x.unit),chapterEleven.map((_,i)=>`11.${i+1}`));
  assert.ok(eleven.every(x=>x.module==="chapter-11"&&!x.legacy));
  const startTwelve=startEleven+chapterEleven.length,twelve=catalogue.slice(startTwelve,startTwelve+chapterTwelve.length);
  assert.deepEqual(twelve.map(x=>x.unit),chapterTwelve.map((_,i)=>`12.${i+1}`));
  assert.ok(twelve.every(x=>x.module==="chapter-12"&&!x.legacy));
  const startThirteen=startTwelve+chapterTwelve.length,thirteen=catalogue.slice(startThirteen,startThirteen+chapterThirteen.length);
  assert.deepEqual(thirteen.map(x=>x.unit),chapterThirteen.map((_,i)=>`13.${i+1}`));
  assert.ok(thirteen.every(x=>x.module==="chapter-13"&&x.optional===true&&!x.legacy));
  assert.equal(catalogue.filter(x=>x.optional).length,9);
  const startFourteen=startThirteen+chapterThirteen.length,fourteen=catalogue.slice(startFourteen,startFourteen+chapterFourteen.length);
  assert.deepEqual(fourteen.map(x=>x.unit),chapterFourteen.map((_,i)=>`14.${i+1}`));
  assert.ok(fourteen.every(x=>x.module==="chapter-14"&&!x.legacy&&!x.optional));
  assert.equal(startFourteen+chapterFourteen.length,catalogue.length);
  assert.ok(catalogue.every(x=>!x.legacy));
  assert.equal(catalogue.filter(x=>!x.optional).length,109);
  assert.ok(catalogue.every(x=>!retiredLessonIds.has(x.id)));
  const routeDirs=(await readdir(new URL("lessons/",site),{withFileTypes:true})).filter(x=>x.isDirectory()).map(x=>x.name);
  assert.deepEqual(routeDirs.sort(),catalogue.map(x=>x.id).sort());
  const home=await read("index.html");
  assert.match(home,/id="chapter-1"><summary class="module-heading"><span><strong>Chapter 1 — Meet the machine<\/strong>/);
  assert.doesNotMatch(home,/Earlier course modules/);
  for(const lesson of catalogue) {
    assert.equal([...home.matchAll(new RegExp(`href="\\./lessons/${lesson.id}/"`,"g"))].length,lesson.id==="hello-world"?2:1);
    assert.equal([...home.matchAll(new RegExp(`data-completion="${lesson.id}"`,"g"))].length,1);
  }
  for(const [index,item] of catalogue.entries()){
    const html=await read(`lessons/${item.id}/index.html`);
    assert.equal([...html.matchAll(/id="course-toggle"/g)].length,1);
    assert.match(html,new RegExp(`href="../../#${item.module}"`));
    assert.match(html,new RegExp(`href="../${item.id}/" aria-current="page"`));
    const footer=html.match(/<nav class="lesson-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(footer,item.id);
    assert.match(footer,index===0?/href="..\/..\/"/:new RegExp(`href="../${catalogue[index-1].id}/"`));
    assert.match(footer,index===catalogue.length-1?/href="..\/..\/"/:new RegExp(`href="../${catalogue[index+1].id}/"`));
  }
});

test("every visible lesson label has its canonical number exactly once",async()=>{
  const catalogue=JSON.parse(await read("course/catalog.json"));
  const home=await read("index.html");
  const label=item=>escape(item.title.startsWith(item.unit+" — ") ? item.title : item.unit+" — "+item.title);
  for(const [index,item] of catalogue.entries()){
    const html=await read(`lessons/${item.id}/index.html`);
    const expected=label(item);
    assert.ok(home.includes(`href="./lessons/${item.id}/"><strong>${expected}</strong>`),item.id+" home");
    assert.ok(html.includes(`<h1>${expected}</h1>`),item.id+" heading");
    assert.ok(html.includes(`<span aria-current="page">${expected}</span>`),item.id+" breadcrumb");
    assert.ok(html.includes(`href="../${item.id}/" aria-current="page">${expected}</a>`),item.id+" menu");
    const footer=html.match(/<nav class="lesson-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    if(index>0)assert.ok(footer.includes(`</span>${label(catalogue[index-1])}</a>`),item.id+" previous");
    if(index<catalogue.length-1)assert.ok(footer.includes(`</span>${label(catalogue[index+1])}</a>`),item.id+" next");
  }
  const hello=await read("lessons/hello-world/index.html");
  for(const text of ["Your goal:","Understand the program in three parts","Before moving on","Compile for Pico 2"])
    assert.ok(hello.includes(text),text);
  assert.ok(hello.includes('data-companion="hello-world"'));
  // The first lesson must explain the same-source targets, not imply that
  // the Pico firmware runs the browser's operating system.
  assert.ok(hello.includes("Same source, two targets."));
  assert.ok(hello.includes("Pico 2 does not run xv6"));
  assert.ok(hello.includes("supplied board support code"));
  assert.ok(hello.includes("writes to USB serial and repeats the program"));
  assert.ok(hello.includes("Both builds turn the same editable assembly into machine instructions"));
  for(const label of ["Emulated RISC-V","Executable for xv6","Output panel","Physical RISC-V","UF2 firmware","USB serial"])
    assert.ok(hello.includes(label),label);
  const coverage=JSON.parse(await read("pico2/lesson-coverage.json"));
  for(const row of coverage){
    const page=await read("lessons/"+row.id+"/index.html");
    assert.equal((page.match(/id="pico-build-help"/g) || []).length, row.mode === "browser-build" && row.buildLocation !== "playground" ? 1 : 0, row.id);
    if(["planned","target-limited"].includes(row.mode))assert.equal((page.match(/Pico 2 availability — no browser build/g)||[]).length,1,row.id);
    if(row.mode==="browser-build"){
      const buildPage=row.standalone?await read("playground/index.html"):page;
      if(row.hostProject){assert.ok(buildPage.includes("No browser Run."),row.id);assert.ok(buildPage.includes("Build the current main.c and any lab.S"),row.id);}
      else if(row.buildLocation==="playground") {
        assert.ok(buildPage.includes('id="open-lesson-playground"'),row.id);
        assert.ok(buildPage.includes("Open a copy in Playground"),row.id);
        assert.ok(!buildPage.includes('id="pico-companion-build"'),row.id);
      } else if(row.id==="hello-world") assert.ok(buildPage.includes("Compile for Pico 2"));
      else if(buildPage.includes('data-reference-shell="step"')) assert.ok(buildPage.includes("pico-board-activity"),row.id);
      else {
        assert.ok(buildPage.includes("Compile for Pico 2"),row.id);
        if (!row.external && !row.standalone) {
          assert.match(buildPage, /id="run"[^>]*>[^<]*<\/button><div id="pico-companion"/, row.id);
        }
      }
      if(row.external)assert.ok(buildPage.includes("Run and inspect externally using Linux tools."),row.id);
    }
  }
  assert.ok((await read("playground/index.html")).includes('id="pico-build-help"'));
  assert.ok(!hello.includes("the last three instructions ask xv6 to end the program"));
  assert.ok((await read("pico2/trip-archive.html")).includes('id="pico-build"'));
  assert.ok((await read("pico2/trip-archive.html")).includes('href="./trip_computer.uf2" download'));
  const uf2=await readFile(new URL("pico2/trip_computer.uf2",site));
  assert.equal(uf2.readUInt32LE(0),0x0a324655);
});

test("retired mapped routes are not active pages, aliases or links; technical corpus retained",async()=>{
 const retired=[...retiredLessonIds];
 assert.equal(Object.keys(earlyRetiredLessons).length,9);
 assert.equal((await loadPublishedLegacyLessons()).length,0);
 const fixture=await loadLessons();
 assert.equal(fixture.length,60);
 for(const id of retired)assert.ok(fixture.some(l=>l.id===id),id);
 for(const id of Object.keys(earlyRetiredLessons)) {
  const old=fixture.find(l=>l.id===id);
  assert.equal(old.challenge.cases.length,3,id);
  assert.ok(old.starter && old.challenge.reference,id);
 }
 const catalogue=JSON.parse(await read("course/catalog.json"));
 for(const replacements of [...Object.values(earlyRetiredLessons),...Object.values(chapterEightRetiredLessons),...Object.values(chapterElevenRetiredLessons)]) for(const unit of replacements) assert.ok(catalogue.some(l=>l.unit===unit),unit);
 assert.equal(catalogue.filter(l=>!l.legacy).length,118);
 assert.equal(catalogue.length,118);
 assert.equal(retired.length,60);
 assert.ok(!catalogue.some(l=>["addition","constants-and-inputs","floating-point-bits"].includes(l.id)));
 assert.ok(catalogue.some(l=>l.id==="add-subtract") && !catalogue.some(l=>l.id==="addition-wraps"));
 const files=await readdir(site,{recursive:true,withFileTypes:true});
 const retiredHref=new RegExp('href="[^"]*\\/(?:'+retired.join('|')+')\\/');
 for(const f of files.filter(x=>x.isFile()&&x.name.endsWith(".html"))){
  const html=await readFile(new URL("file://"+f.parentPath+"/"+f.name),"utf8");
  assert.doesNotMatch(html,retiredHref,f.name);
 }
 const playground=await read("playground/index.html");
 assert.match(playground,/href="..\/lessons\/array-indexing\/"/);
 assert.match(playground,/href="..\/lessons\/add-subtract\/lesson.s"/);
 const guide=await read("using-the-workbench/index.html");
 assert.match(guide,/href="..\/lessons\/add-subtract\/#workbench"/);
 const guard=await read("lessons/alignment-and-target-behavior/index.html");
 assert.doesNotMatch(guard,/data-chapter-draft="guard"|Inaccessible guest guard experiment/);
 assert.match(guard,/In Chapter XI, lesson 11.7/);
});

test("each canonical lesson has reviewed preparation, earlier prerequisites and a reasoning check", async () => {
  const catalogue = JSON.parse(await read("course/catalog.json"));
  const review = JSON.parse(await read("../content/learning-design.json"));
  const positions = new Map(catalogue.map((lesson, index) => [lesson.id, index]));
  assert.deepEqual(Object.keys(review), catalogue.map(lesson => lesson.id));
  const board = JSON.parse(await read("pico2/lesson-coverage.json"));
  for (const lesson of catalogue) {
    const entry = review[lesson.id];
    const html = await read(`lessons/${lesson.id}/index.html`);
    const inline = value => escape(value).replace(/`([^`]+)`/g, "<code>$1</code>");
    assert.ok(entry.check.trim(), lesson.id);
    assert.ok(entry.prerequisites.every(id => positions.has(id) && positions.get(id) < positions.get(lesson.id)), lesson.id);
    if (lesson.id === "hello-world") {
      assert.ok(html.includes(inline(entry.check)), lesson.id);
    } else {
      const check = html.indexOf('class="learning-check"');
      assert.ok(check > 0 && check < html.indexOf('id="lesson-complete"'), lesson.id);
      assert.ok(html.includes(inline(entry.check)), lesson.id);
      if (entry.prepare) {
        const prep = html.indexOf('class="learning-preparation"');
        const firstAction = html.indexOf('class="reference-first-action"');
        assert.ok(prep > 0 && prep < check, lesson.id);
        if (firstAction !== -1) assert.ok(prep < firstAction, lesson.id);
        assert.ok(html.includes(inline(entry.prepare)), lesson.id);
      }
    }
    const target = board.find(row => row.id === lesson.id);
    assert.ok(target?.observation, lesson.id);
    if (target.buildLocation === "playground") assert.ok(html.includes('id="open-lesson-playground"'), lesson.id);
  }
});
