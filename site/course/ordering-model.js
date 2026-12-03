// Copyright © 2026 Christopher Snow
// Bounded conceptual models for #103 10.5 and 10.6; not an RVWMO enumerator,
// CPU scheduler, or cache protocol simulator.
export const initialMessage = Object.freeze({ data:42, reversed:false, producer:false, consumer:false });
export function messageObservations({ data, reversed, producer, consumer }) {
  if (![42,-7,99].includes(data) || [reversed,producer,consumer].some(x=>typeof x!=="boolean")) throw new RangeError("Unknown model case");
  const ordered = !reversed && producer && consumer;
  const stores = ["W data="+data, "W flag=1"];
  if(reversed) stores.reverse();
  // The rows enumerate this specified subset, not measurements.
  return {
    ordered,
    writer: producer ? [stores[0],"fence rw,w",stores[1]] : stores,
    reader: consumer ? ["R flag","if 1: fence r,rw","R data"] : ["R flag","if 1: R data"],
    rows: [
      {flag:0,data:null,allowed:true,source:"Initial flag"},
      {flag:1,data:0,allowed:!ordered,source:"H0 flag · initial data"},
      {flag:1,data,allowed:true,source:"H0 flag and data"},
    ],
  };
}
export const coherentWrites = Object.freeze({X:Object.freeze([0,1,2]),Y:Object.freeze([0,1])});
export function coherenceView(events) {
  const views=Array.from({length:2},()=>({X:[],Y:[]}));
  const timeline=[];
  for(const {observer,address,value} of events){
    const writes=coherentWrites[address];
    if (![0,1].includes(observer)||!writes||!writes.includes(value)) throw new RangeError("Unknown observer/read");
    const reads=views[observer][address], previous=reads.at(-1);
    const allowed=previous===undefined||writes.indexOf(value)>=writes.indexOf(previous);
    if(allowed)reads.push(value);
    timeline.push({observer,address,value,previous,allowed});
  }
  return {views,timeline};
}
