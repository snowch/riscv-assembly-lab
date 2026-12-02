// Copyright © 2026 Christopher Snow
// Display metadata only: these are linked byte-window bounds, not permission
// to access guest memory. A zero-sized assembly label is not an ELF object.
const integer = value => Number.isSafeInteger(value) && value >= 0;
const type = symbol => symbol.info & 15;
const named = symbol => Boolean(symbol.name) && ![3,4].includes(type(symbol)) &&
  !/^\$(?:d|x)(?:\.|$)/.test(symbol.name);

// Use the actual symbol table (not a name-to-symbol Map that loses duplicates)
// and its current file-backed writable section. Next label or section end is
// only an upper bound on an untyped object's extent, never a declared size.
export function linkedDataWindows(elf,names) {
  const symbols=[...elf.tables.values()].flat().filter(named);
  return [...new Set(names)].flatMap(name=>{
    const candidates=symbols.filter(s=>s.name===name);
    if(candidates.length!==1)return [];
    const symbol=candidates[0],section=elf.sections[symbol.section],address=symbol.value;
    if(!section || section.type!==1 || (section.flags&3)!==3 ||
      !integer(address)||!integer(section.address)||!integer(section.size))return [];
    const sectionEnd=section.address+section.size;
    if(!integer(sectionEnd)||address<section.address||address>=sectionEnd)return [];
    const peers=symbols.filter(s=>s!==symbol&&s.section===symbol.section&&integer(s.value)&&s.value>=section.address&&s.value<sectionEnd);
    // Aliased starts or a preceding explicitly sized object overlapping the
    // label leave the semantic interpretation ambiguous.
    if(peers.some(s=>s.value===address||
      s.value<address&&type(s)===1&&integer(s.size)&&s.size>address-s.value))return [];
    const next=peers.reduce((end,s)=>s.value>address?Math.min(end,s.value):end,sectionEnd);
    if(type(symbol)===1&&integer(symbol.size)&&symbol.size>0){
      const end=address+symbol.size;
      if(!integer(end)||end>next)return [];
      return [{name,address,end,bound:"object-size"}];
    }
    if(![0,1].includes(type(symbol)))return [];
    return [{name,address,end:next,bound:next<sectionEnd?"next-label":"section-end"}];
  });
}

// Apply the teaching window cap, current build metadata and actual writable
// file-backed segment independently. Never fall back to a raw segment as a
// named range or extend beyond the current linked bound.
export function boundedDataWindow(build,name,requested) {
  if(!integer(requested)||requested===0)return null;
  const candidates=build?.dataSymbols?.filter(s=>s.name===name)??[];
  if(candidates.length!==1)return null;
  const {address,end,bound}=candidates[0];
  if(!integer(address)||!integer(end)||end<=address||
     !["object-size","next-label","section-end"].includes(bound))return null;
  const length=Math.min(requested,end-address);
  if(!build.segments?.some(s=>(s.flags&2)&&integer(s.address)&&integer(s.fileSize)&&
     integer(s.address+s.fileSize)&&address>=s.address&&address+length<=s.address+s.fileSize))return null;
  return {address:BigInt(address),length,bound,extent:end-address};
}

export function windowEvidence({length,bound,extent}) {
  if(bound==="object-size")return length===extent?"ELF-declared object size":"partial window of ELF-declared object";
  return "linked byte window bounded by "+(bound==="next-label"?"next label":"section end")+"; object size not declared";
}
