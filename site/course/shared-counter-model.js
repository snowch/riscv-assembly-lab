// Copyright © 2026 Christopher Snow
// #103 10.1 mathematical read/add/write model, not hart execution or a trace.
const word=value=>BigInt.asUintN(64,BigInt(value));
export const signedWord=value=>BigInt.asIntN(64,value).toString();
export const modelOrders=Object.freeze([
 Object.freeze(["R0","W0","R1","W1"]),
 Object.freeze(["R1","W1","R0","W0"]),
 Object.freeze(["R0","R1","W0","W1"]),
]);
export function counterModel(initial,events=[]){
 let counter=word(initial);
 const harts=Array.from({length:2},()=>({read:null,written:null}));
 for(const event of events){
  if(!/^[RW][01]$/.test(event))throw new RangeError("Unknown conceptual event");
  const hart=harts[Number(event[1])];
  if(event[0]==="R"){
   if(hart.read!==null)throw new RangeError("This hart already read");
   hart.read=counter;
  }else{
   if(hart.read===null||hart.written!==null)throw new RangeError("Write requires one prior read");
   counter=word(hart.read+1n);
   hart.written=counter;
  }
 }
 const available=harts.flatMap((h,i)=>h.read===null?["R"+i]:h.written===null?["W"+i]:[]);
 return {counter,harts,available,complete:available.length===0};
}
