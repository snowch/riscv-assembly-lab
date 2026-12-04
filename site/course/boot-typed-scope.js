// Copyright © 2026 Christopher Snow
// Ordinary 12.1 reference: only the visible approved message changes are
// qualified for execution. Other source/options remain editable for build-only.
export function typedBootSource(project,lesson){
 const starter=lesson.projectDrafts?.explore,source=project.files.find(f=>f.name==="lesson.s")?.source,linker=project.files.find(f=>f.name==="lab.ld")?.source;
 const expected=starter?.files.find(f=>f.name==="lesson.s")?.source,expectedLinker=starter?.files.find(f=>f.name==="lab.ld")?.source;
 if(project.entry!=="lesson.s"||project.files.length!==2||project.buildOptions?.hartCount!==1||project.buildOptions.linkerScript!=="lab.ld"||!source||!expected||linker!==expectedLinker)return false;
 const msg=/^msg:\s*(.+)$/m,actual=source.match(msg)?.[1];if(!actual||source.replace(msg,"msg: MESSAGE")!==expected.replace(msg,"msg: MESSAGE"))return false;
 // Ordinary printable text, escaped CR/LF, or the exact authored A/newline
 // byte case; keep the scope finite and avoid the runtime NUL sentinel.
 if(/^\.byte\s+0x41\s*,\s*0x0a$/i.test(actual.trim()))return true;
 const text=actual.match(/^\.ascii\s+"((?:[ -!#-\x5b\x5d-~]|\\[nr])*)"$/)?.[1];
 return text!=null&&text.length<=64;
}
