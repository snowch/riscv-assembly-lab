// Copyright © 2026 Christopher Snow
// Exact #97 approved positive source and the two ordinary fresh edits.
// Expected values belong to the verification harness, never learner history.
export const contextLabels=["parent_before_fork","child_inherited","child_before_sleep","child_resumed","parent_resumed"];
const changes=(s,replacements)=>replacements.reduce((source,[before,after])=>{
  if(!source.includes(before))throw new Error("Missing exact approved literal");
  return source.replace(before,after);
},s);
const parent=["3ff8000000000000","ffffffff80000000",1,8],child=["4004000000000000","ffffffff3f800000",3,1];
export function contextCases(source){
  return [
    {name:"baseline",source,parent,child},
    {name:"fresh-parent",source:changes(source,[
      ["0x3ff8000000000000","0x8000000000000000"],["li t0,0x80000000\n    fmv.w.x f2,t0","li t0,0x00000001\n    fmv.w.x f2,t0"],
      ["li t0,1\n    csrw frm","li t0,2\n    csrw frm"],["li t0,8\n    csrw fflags","li t0,16\n    csrw fflags"],
    ]),parent:["8000000000000000","ffffffff00000001",2,16],child},
    {name:"fresh-child",source:changes(source,[
      ["0x4004000000000000","0x7ff8123456789abc"],["li t0,0x3f800000","li t0,0x80000000"],
      ["li t0,3\n    csrw frm","li t0,0\n    csrw frm"],["li t0,1\n    csrw fflags","li t0,4\n    csrw fflags"],
    ]),parent,child:["7ff8123456789abc","ffffffff80000000",0,4]},
  ];
}
