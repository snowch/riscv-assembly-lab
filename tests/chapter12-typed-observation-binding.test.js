// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {currentTypedBaremetal} from "../site/course/typed-baremetal-observation.js";
for(const [id,flag,identity,key] of [["startup-storage","typedStorageReference","storageIdentity","storageObservation"],["timer-compare","typedTimerReference","typedTimerIdentity","timerObservation"],["trap-save-restore","typedTimerInterruptReference","timerInterruptIdentity","timerInterruptObservation"],["uart-timer-counter","typedTimerInterruptReference","timerInterruptIdentity","timerInterruptObservation"]]){
 test(id+" only displays current exact project operation, actual result or matched park",()=>{
 const l={id,[flag]:true},b={runId:"current",elfSHA256:"a".repeat(64),projectSHA256:"b".repeat(64),projectOperation:3};
 const a={...b,phase:"pause",atResult:true,pc:"0x80000020",pauseId:5};
 const view={context:l,build:{[identity]:b,project:{hartCount:1},symbols:[{name:"inspect_result",address:0x80000020}]},state:{[key]:a},paused:true,pc:a.pc,pauseId:a.pauseId,badge:"Paused"};
 assert.deepEqual(currentTypedBaremetal(view,l),{a,phase:"pause"});
 for(const delta of [{stale:true},{busy:true},{badge:"Stopped"},{pauseId:6},{pc:"0x80000024"},{state:{[key]:{...a,runId:"prior"}}},{state:{[key]:{...a,atResult:false}}},{context:{id:"other"}}])assert.equal(currentTypedBaremetal({...view,...delta},l),null);
 const p={...b,phase:"park",pc:"0x80000040",checkpointPC:a.pc,checkpointPauseId:a.pauseId},park={projectOperation:3,arrivalPC:p.pc,[key]:p};
 const done={...view,paused:false,badge:"Finished",parkObservation:park};
 assert.deepEqual(currentTypedBaremetal(done,l),{a:p,phase:"park",park,...(id==="uart-timer-counter"?{checkpoint:a}:{})});
 for(const patch of [{checkpointPauseId:4},{checkpointPC:"0x80000024"},{projectOperation:2},{elfSHA256:"c".repeat(64)}])assert.equal(currentTypedBaremetal({...done,parkObservation:{...park,[key]:{...p,...patch}}},l),null);
 assert.equal(currentTypedBaremetal({...done,stale:true},l),null);
 });
}
