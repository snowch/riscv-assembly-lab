// Copyright © 2026 Christopher Snow
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {messagePassingScope} from '../site/course/message-passing-scope.js';
import {validateProjectRequest} from '../site/course/project-builder.js';
const folder=new URL('../content/chapter-10/rvwmo-message-passing/',import.meta.url);
test('ordered comparison keeps an exact two-hart browser scope',async()=>{
 const [source,linker]=await Promise.all(['lesson.s','lab.ld'].map(f=>readFile(new URL(f,folder),'utf8')));
 const project=s=>({entry:'lesson.s',files:[{name:'lesson.s',source:s},{name:'lab.ld',source:linker}],buildOptions:{target:'bare-metal',hartCount:2,march:'rv64ima_zicsr_zifencei',mabi:'lp64',assemblerRelax:false,linkerRelax:false,linkerScript:'lab.ld'}});
 const lesson={id:'rvwmo-message-passing',hartPairReference:true,target:'bare-metal',kind:'program',language:'asm'};
 for(const value of [42,-7,99]){
  const p=project(source.replace('MESSAGE,42','MESSAGE,'+value));
  assert.equal(messagePassingScope(p),true);
  assert.deepEqual(validateProjectRequest(p,lesson,'run'),p);
 }
 const other=project(source.replace('MESSAGE,42','MESSAGE,8'));
 assert.equal(messagePassingScope(other),false);
 assert.throws(()=>validateProjectRequest(other,lesson,'run'),/complete ordered comparison/);
 assert.deepEqual(validateProjectRequest(other,lesson,'link'),other);
 const edited=project(source+'\n# non-qualified changed source\n');
 assert.equal(messagePassingScope(edited),false);
});
