// Copyright © 2026 Christopher Snow
// Fixed positive 4 KiB illustration only. No arbitrary-address or mapping API.
const hex=n=>"0x"+n.toString(16);
export function positiveWalkConfig(model){
 return {va:model.va,rootPpn:model.rootPpn,nextPpn:model.nextPpn,leafFlags:model.leafFlags};
}
export function positiveWalk(config,example,step=0){
 if(!Number.isInteger(example)||example<0||example>2||!Number.isInteger(step)||step<0||step>4)throw new RangeError("Select a fixed model example and step");
 const authored=BigInt("0x"+config.va),base=authored&~0xfffn;
 const va=[authored,base,base+0xfffn][example];
 const vpn=[30n,21n,12n].map(shift=>Number((va>>shift)&0x1ffn));
 const offset=va&0xfffn;
 let ppn=BigInt(config.rootPpn);
 const levels=vpn.map((index,i)=>{
  const entry=(ppn<<12n)+BigInt(index)*8n;
  const next=BigInt(config.nextPpn[i]);ppn=next;
  return {level:2-i,index,entry:hex(entry),ppn:hex(next),leaf:i===2};
 });
 return {va:hex(va),vpn,offset:hex(offset),offsetDecimal:Number(offset),root:config.rootPpn,levels,leafFlags:config.leafFlags.join(", "),
  pa:hex((ppn<<12n)+offset),step};
}
