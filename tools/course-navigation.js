// Copyright © 2026 Christopher Snow
import { escape, icon } from "../site/course/html.js";

export const chapterOneId = "chapter-1";
export function createCourseNavigation(opening, lessons, legacyModules, chapterTwo = [], chapterThree = [], chapterFour = [], chapterFive = [], chapterSix = [], chapterSeven = [], chapterTwelve = [], chapterEight = [], chapterNine = [], localChapterTen = [], chapterEleven = [], chapterThirteen = [], chapterFourteen = []) {
  const groups = [
    {
      id: chapterOneId,
      title: "Chapter 1 — Meet the machine",
      summary: "Run and inspect complete programs, then write and debug your own.",
      lessons: opening.map((lesson,index) => ({ ...lesson, module: chapterOneId, unit: `1.${index+1}` })),
    },
    ...(chapterTwo.length ? [{ id: "chapter-2", title: "Chapter 2 — Integer assembly", summary: "Read register bits, then work with integer instructions.", lessons: chapterTwo.map((lesson,index)=>({...lesson,module:"chapter-2",unit:`2.${index+1}`})) }] : []),
    ...(chapterThree.length ? [{ id: "chapter-3", title: "Chapter 3 — Instruction encoding and processor", summary: "Read linked instruction encodings and connect them to processor state.", lessons: chapterThree.map((lesson,index)=>({...lesson,module:"chapter-3",unit:`3.${index+1}`})) }] : []),
    ...(chapterFour.length ? [{id:"chapter-4", title:"Chapter 4 — Memory", summary:"Follow addresses, data widths, arrays, strings and records in complete programs.", lessons:chapterFour.map(lesson=>({...lesson,unit:lesson.unit??"4.2"}))}] : []),
    ...(chapterFive.length ? [{id:"chapter-5",title:"Chapter 5 — Calls, stack and ABI",summary:"Call functions and link complete assembly and C projects.",lessons:chapterFive.map((lesson,index)=>({...lesson,unit:"5."+(index+1)}))}] : []),
    ...(chapterSix.length ? [{id:"chapter-6",title:"Chapter 6 — Assembly, linking and executable files",summary:"Build explicit projects and inspect actual objects and executables.",lessons:chapterSix.map((lesson,index)=>({...lesson,unit:"6."+(index+1)}))}] : []),
    ...(chapterSeven.length ? [{id:"chapter-7",title:"Chapter 7 — Processor performance",summary:"Compare genuine instruction traces with explicit conceptual timing, scheduling and cache models.",lessons:chapterSeven.map((lesson,index)=>({...lesson,unit:"7."+(index+1)}))}] : []),
    ...(chapterEight.length ? [{id:"chapter-8",title:"Chapter 8 — Floating-point arithmetic",summary:"Interpret floating bits, observe real FP arithmetic, ABI calls and per-process state, and compare numerical calibration.",lessons:chapterEight.map(lesson=>({...lesson,module:"chapter-8"}))}] : []),
    ...(chapterNine.length ? [{id:"chapter-9",title:"Chapter 9 — ISA extensions",summary:"Step mixed-width instructions and investigate selected Zbb and vector instructions on explicitly qualified external Linux targets.",lessons:chapterNine.map(lesson=>({...lesson,unit:lesson.unit??"9.1"}))}] : []),
    ...(localChapterTen.length ? [{id:"chapter-10",title:"Chapter 10 — Harts and atomics",summary:"Observe actual shared-word operations, reservations, locks, static instruction fetch, and distinguish conceptual memory-order models.",lessons:[...localChapterTen].sort((a,b)=>Number(a.unit.split(".")[1])-Number(b.unit.split(".")[1])).map(l=>({...l,module:"chapter-10"}))}] : []),
    ...(chapterEleven.length ? [{id:"chapter-11",title:"Chapter 11 — Operating systems",summary:"Observe ordinary user processes and compare clearly labelled recorded kernel examples and conceptual translation models.",lessons:[...chapterEleven].sort((a,b)=>Number(a.unit.split(".")[1])-Number(b.unit.split(".")[1]))}] : []),
    ...(chapterTwelve.length ? [{id:"chapter-12",title:"Chapter 12 — Bare-metal boot and I/O",summary:"Build complete bare-metal projects, observe ordinary boot/storage, UART and timer activity, and distinguish actual current evidence from conceptual or recorded references.",lessons:chapterTwelve.map(lesson=>({...lesson,module:"chapter-12",unit:lesson.unit??"12.1"}))}] : []),
    ...(chapterThirteen.length?[{id:"chapter-13",title:"Chapter 13 — Optional Pico 2 (host projects)",summary:"Optional complete RV32 board projects: edit all files and build on your own computer with the pinned SDK. No physical board required for host build or arithmetic checking.",lessons:chapterThirteen.map(lesson=>({...lesson,module:"chapter-13",optional:true}))}]:[]),
    ...(chapterFourteen.length ? [{id:"chapter-14",title:"Chapter 14 — Mastery assessments",summary:"Complete independent assessments from signed array routines to linking, debugging, performance and a qualified bare-metal port.",lessons:chapterFourteen}] : []),
    ...legacyModules.filter(module => lessons.some(lesson => lesson.module === module.id)).map(module => ({
      ...module,
      legacy: true,
      lessons: lessons.filter(lesson => lesson.module === module.id),
    })),
  ];
  const catalogue = groups.flatMap(group => group.lessons.map(({id,title,summary,unit,optional}) => ({
    id, title, summary, module:group.id, moduleTitle:group.title,
    ...(unit ? {unit} : {legacy:true}),...(optional?{optional:true}:{})
  })));
  const positions = new Map(catalogue.map((lesson,index) => [lesson.id,index]));
  if(positions.size!==catalogue.length) throw new Error("Duplicate course navigation route.");
  function neighbors(id) {
    const index=positions.get(id);
    if(index===undefined) throw new Error("Unknown course lesson "+id);
    return {previous:catalogue[index-1],next:catalogue[index+1]};
  }
  const menuMark = id => `<span data-completion="${escape(id)}" role="img" aria-label="Completed" hidden>${icon("check")}</span>`;
  const homeMark = (id,optional=false) => `<span class="completion-mark" data-completion="${escape(id)}"${optional?' data-optional="true"':""} hidden>✓ Complete</span>`;
  function menuGroup(group,current) {
    const open=group.lessons.some(lesson=>lesson.id===current);
    return `<details class="course-menu-group${group.legacy ? "" : " chapter-menu-group"}" data-course-module="${group.id}"${open ? " open" : ""}><summary>${escape(group.title)}</summary><ol>${group.lessons.map(lesson=>`<li><a href="../${lesson.id}/"${lesson.id===current?' aria-current="page"':""}>${escape(lesson.title)}</a>${menuMark(lesson.id)}</li>`).join("")}</ol></details>`;
  }
  function navigation(current) {
    const item=catalogue[positions.get(current)];
    if(!item) throw new Error("Unknown course lesson "+current);
    return `<section class="course-navigation"><div class="course-row"><button id="course-toggle" type="button" disabled aria-expanded="false" aria-controls="course-navigation">Course lessons <span class="course-chevron" aria-hidden="true">${icon("expand_more")}</span></button><nav class="lesson-breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="../../#${item.module}">${escape(item.moduleTitle)}</a></li><li><span aria-current="page">${escape(item.title)}</span></li></ol></nav></div><nav id="course-navigation" class="course-menu" aria-label="Course lessons" hidden><a class="course-overview" href="../../">Course overview</a>${groups.filter(group=>!group.legacy).map(group=>menuGroup(group,current)).join("")}<details class="course-menu-legacy"${item.legacy ? " open" : ""}><summary>Earlier course modules</summary><div class="course-outline-grid">${groups.filter(group=>group.legacy).map(group=>menuGroup(group,current)).join("")}</div></details></nav></section>`;
  }
  function adjacent(current) {
    const {previous,next}=neighbors(current);
    return `<nav class="lesson-navigation" aria-label="Lesson navigation">${previous?`<a href="../${previous.id}/"><span>← Previous lesson</span>${escape(previous.title)}</a>`:'<a href="../../"><span>Course overview</span>Choose a lesson</a>'}${next?`<a href="../${next.id}/"><span>Next lesson →</span>${escape(next.title)}</a>`:'<a href="../../"><span>Course overview</span>Choose another topic</a>'}</nav>`;
  }
  function homeGroup(group) {
    return `<details class="course-module" id="${group.id}"><summary class="module-heading"><span><strong>${escape(group.title)}</strong><span class="module-summary">${escape(group.summary)}</span></span></summary><ol>${group.lessons.map(lesson=>`<li><a href="./lessons/${lesson.id}/"><strong>${escape(lesson.title)}</strong>${lesson.summary?`<span>${escape(lesson.summary)}</span>`:""}</a>${homeMark(lesson.id,lesson.optional)}</li>`).join("")}</ol></details>`;
  }
  function contents() {
    return `<p id="course-progress" role="status"></p><details id="course-contents" class="course-contents"><summary>Course contents <span>${catalogue.length} lessons</span></summary><div class="course-contents-body">${groups.filter(group=>!group.legacy).map(homeGroup).join("")}<section class="legacy-course-modules" aria-labelledby="legacy-modules-heading"><h2 id="legacy-modules-heading">Earlier course modules</h2>${groups.filter(group=>group.legacy).map(homeGroup).join("")}</section></div></details>`;
  }
  return {groups,catalogue,neighbors,navigation,adjacent,contents};
}
