// Copyright © 2026 Christopher Snow
// Source-only breakpoint heuristics use the RV64 path, keeping the original
// editor line numbers. The assembler still receives the complete unchanged
// source. Only the lab's explicit LAB_PICO2 condition is interpreted here;
// other conditionals remain conservative/ambiguous.
export function rv64ActiveSourceLines(source) {
  const branches=[];
  return source.split("\n").map(raw=>{
    const line=raw.split("#")[0].trim().replace(/\s+/g," ");
    if(/^\.if(?:ndef|def) LAB_PICO2$/.test(line)){
      branches.push({target:true,active:line.startsWith(".ifndef")});
      return "";
    }
    if(/^\.if(?:\s|def|ndef|eq|ne|lt|gt|le|ge|b|nb|c|nc)/.test(line)){
      branches.push({target:false,active:true});
      return branches.every(b=>b.active)?raw:"";
    }
    if(line===".else"&&branches.length){
      const top=branches.at(-1);
      if(top.target)top.active=!top.active;
      return "";
    }
    if(line===".endif"&&branches.length){branches.pop();return "";}
    return branches.every(b=>b.active)?raw:"";
  });
}
