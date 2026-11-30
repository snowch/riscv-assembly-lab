// Copyright © 2026 Christopher Snow
import { REGISTERS } from './model.js';
const addr=value=>'0x'+BigInt.asUintN(64,BigInt(value)).toString(16);
export function jumpSourceLine(source){
  const lines=source.split('\n').flatMap((line,i)=>/^\s*jal\s+(?:t0|x5|zero|x0)\s*,\s*target\s*(?:#.*)?$/i.test(line)?[i+1]:[]);
  return lines.length===1?lines[0]:null;
}
// Decode linked bytes, not a source label or disassembler alias.
export function decodeJump(build,pc,state){
  const ins=build?.disassembly.find(row=>BigInt(row.address)===BigInt(pc));
  const bytes=ins?.bytes?.split(' ');
  if(bytes?.length!==4||!bytes.every(b=>/^[0-9a-f]{2}$/i.test(b)))return null;
  const w=bytes.reduce((word,b,i)=>word|(BigInt('0x'+b)<<BigInt(i*8)),0n),opcode=w&127n;
  if(opcode!==0x6fn&&(opcode!==0x67n||((w>>12n)&7n)!==0n))return null;
  const rd=REGISTERS[Number((w>>7n)&31n)],rs1=REGISTERS[Number((w>>15n)&31n)],base=BigInt(pc);
  const jal=opcode===0x6fn;
  const immediate=jal?BigInt.asIntN(21,((w>>31n)&1n)<<20n|((w>>12n)&255n)<<12n|((w>>20n)&1n)<<11n|((w>>21n)&1023n)<<1n):BigInt.asIntN(12,w>>20n);
  if(state.registers[rd]===undefined||(!jal&&state.registers[rs1]===undefined))return null;
  const source=jal?base:BigInt(state.registers[rs1]),sum=BigInt.asUintN(64,source+immediate);
  const target=jal?sum:sum&~1n;
  const name=reg=>reg==='zero'?'x0':reg;
  const rule=jal?'PC '+addr(base)+' + ('+immediate+') = '+addr(target):'('+name(rs1)+' '+addr(source)+' + ('+immediate+')) & ~1 = '+addr(target);
  return {instruction:ins.text,pc:base,rule,target,rd,source,immediate,link:base+4n,before:addr(state.registers[rd]),
    linkRule:rd==='zero'?'Link discarded (x0).':'Decoded link: PC + 4 = '+addr(base+4n)};
}
export function createJumpTracker(){
  let build=null,previous=null,traceSeen=null,rows=[];
  return (view,live)=>{
    if(view.stale||!view.build||['Stopped','Error','Finished','Earlier result'].includes(view.badge)){build=previous=traceSeen=null;rows=[];return {rows:[],pending:null};}
    if(build!==view.build){build=view.build;previous=traceSeen=null;rows=[];}
    if(!live)return {rows:[],pending:null};
    const pc=BigInt(view.pc),trace=view.lastStep;
    if(previous&&trace&&trace!==traceSeen&&BigInt(trace.from)===previous.pc&&BigInt(trace.to)===pc&&previous.jump){
      const jump=previous.jump;
      rows=[...rows,{...jump,next:pc,after:addr(view.state.registers[jump.rd])}].slice(-3);
    }
    traceSeen=trace;
    const pending=decodeJump(build,pc,view.state);
    previous={pc,jump:pending};
    return {rows,pending};
  };
}
export function jumpRowValues(row){
  return [addr(row.pc)+' · '+row.instruction,row.rule+'; '+row.linkRule,row.next==null?'Not yet observed':addr(row.next)+(row.next!==row.target?' (differs from decoded target)':''),
    (row.rd==='zero'?'x0':row.rd)+': '+row.before+' → '+(row.after??'Not yet observed')+(row.after!=null&&BigInt(row.after)!==(row.rd==='zero'?0n:row.link)?' (differs from decoded link)':'')];
}
