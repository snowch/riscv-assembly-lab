// Copyright © 2026 Christopher Snow
// A complete independently written ordinary positive assessment example used only by tests.
export const ownStatsSource=(values,dataSpec)=>'.option norvc\n'+dataSpec.replace('values: .dword -3,7,2,-5,4',values.length?'values: .dword '+values.join(','):'values:')+`
.text
.globl _start
_start:
`+(values.length?'    la a0,values\n    la t0,end_values\n    sub t0,t0,a0\n    srli a1,t0,3\n':'    li a0,0\n    li a1,0\n')+`    la a2,out
    call stats
    la t0,out
    ld s0,0(t0)
    ld s1,8(t0)
    ld s2,16(t0)
inspect_result:
    li a0,0
    li a7,2
    ecall
.globl stats
stats:
    li t2,0
    li t3,0
    li t4,0
    beqz a1,store
    ld t2,0(a0)
    mv t3,t2
    mv t4,t2
    addi a0,a0,8
    addi a1,a1,-1
    beqz a1,store
again:
    ld t0,0(a0)
    bge t0,t2,notmin
    mv t2,t0
notmin:
    ble t0,t3,notmax
    mv t3,t0
notmax:
    add t4,t4,t0
    addi a0,a0,8
    addi a1,a1,-1
    bnez a1,again
store:
    sd t2,0(a2)
    sd t3,8(a2)
    sd t4,16(a2)
    ret
`;

// Explicit complete caller variant for ordinary ABI evidence; never a hidden
// learner wrapper or automatically injected solution.
export const withSavedRegisterSentinels=source=>source.replace("_start:\n","_start:\n"+
 Array.from({length:12},(_,i)=>"    li s"+i+","+(16+i)+"\n").join(""));

// The same independently written ordinary routine as a complete separate
// library file, for the explicit three-file C or two-file ABI caller tests.
export function ownStatsLibrary(dataSpec){
 const source=ownStatsSource(["9"],dataSpec);
 return ".option norvc\n.text\n"+source.slice(source.indexOf(".globl stats\n"));
}
