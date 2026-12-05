// Copyright © 2026 Christopher Snow
import { companionSupport } from "./companion-source.js";

// The single editor holds a user program. For the Pico target only, GNU as
// expands its xv6 write/exit ECALLs via a supplied board adapter. The user's
// source text is included unchanged; no RV64-only instruction is rewritten.
const aliases = ["zero","ra","sp","gp","tp","t0","t1","t2","s0","s1",
  "a0","a1","a2","a3","a4","a5","a6","a7","s2","s3","s4","s5","s6",
  "s7","s8","s9","s10","s11","t3","t4","t5","t6"];
const callFrame = aliases.map((_,i)=>i).filter(i=>i!==0&&i!==2);
const parentSaved = ["ra","gp","tp","s0","s1","s2","s3","s4","s5","s6","s7","s8","s9","s10","s11"];

export function picoTargetSupport(outputs, memory = []) {
  for(const o of outputs) if (!aliases.includes(o.register) || o.register==="zero")
    throw new Error("Unknown Pico 2 output register: "+o.register);
  const reporter=companionSupport(outputs, memory);
  const prefix=`# Supplied Pico 2 target adapter: implement only write/exit.
.equ LAB_PICO2, 1
.macro ecall
    .option push
    .option norelax
    .option nopic
    addi sp, sp, -128
${callFrame.map(i=>`    sw x${i}, ${4*i}(sp)`).join("\n")}
    addi t0, sp, 128
    sw t0, 8(sp)
    mv a0, sp
    call __rvlab_pico_service
${callFrame.map(i=>`    lw x${i}, ${4*i}(sp)`).join("\n")}
    addi sp, sp, 128
    .option pop
.endm
`;
  const suffix=`\n.purgem ecall
.option push
.option norelax
.option nopic
.text
.balign 4
# The SDK reporter calls this wrapper, which executes the editor's _start.
.globl pico_lesson
pico_lesson:
    addi sp, sp, -64
${parentSaved.map((reg,i)=>`    sw ${reg}, ${4*i}(sp)`).join("\n")}
    la t0, .Lboard_parent_sp
    sw sp, 0(t0)
    la t0, .Lboard_report_ready
    sw zero, 0(t0)
    call _start
    j .Lboard_return

# a0 points to the saved register frame at the call. x17 holds the service.
.globl __rvlab_pico_service
__rvlab_pico_service:
    lw t0, 68(a0)
    li t1, 2
    beq t0, t1, .Lboard_exit
    li t1, 16
    bne t0, t1, .Lboard_unsupported
    lw t0, 40(a0)
    li t1, 1
    beq t0, t1, .Lboard_write
    li t1, 2
    bne t0, t1, .Lboard_unsupported
.Lboard_write:
    lw a1, 48(a0)
    bltz a1, .Lboard_unsupported
    addi sp, sp, -16
    sw ra, 12(sp)
    sw a0, 8(sp)
    la t0, .Lboard_parent_sp
    lw t0, 0(t0)
    lw gp, 4(t0)
    lw tp, 8(t0)
    lw a0, 44(a0)
    li a2, 0
    li a3, 1
    call stdio_put_string
    lw t0, 8(sp)
    sw a0, 40(t0)
    lw ra, 12(sp)
    addi sp, sp, 16
    ret
.Lboard_unsupported:
    li t0, -1
    sw t0, 40(a0)
    ret
.Lboard_exit:
    mv t2, a0
# Copy only the declared byte ranges before returning to the SDK.
${memory.map((m,i)=>`    la t0, ${m.symbol}
    la t1, .Lboard_memory_${i}
    li t3, ${m.bytes}
.Lboard_copy_${i}:
    lbu t4, 0(t0)
    sb t4, 0(t1)
    addi t0, t0, 1
    addi t1, t1, 1
    addi t3, t3, -1
    bnez t3, .Lboard_copy_${i}`).join("\n")}
    la t0, .Lboard_report_ready
    li t1, 1
    sw t1, 0(t0)
${outputs.map((o,i)=>`    lw a${i}, ${4*aliases.indexOf(o.register)}(t2)`).join("\n")}
.Lboard_return:
    la t0, .Lboard_parent_sp
    lw sp, 0(t0)
${parentSaved.map((reg,i)=>`    lw ${reg}, ${4*i}(sp)`).join("\n")}
    addi sp, sp, 64
    ret

.bss
.balign 4
.Lboard_parent_sp: .space 4
.Lboard_report_ready: .space 4
${memory.map((m,i)=>`.Lboard_memory_${i}: .space ${m.bytes}`).join("\n")}

${reporter}
.option pop`;
  return {prefix,suffix};
}

export function sharedPicoSource(source, outputs, memory = []) {
  if(typeof source!=="string" || !source.trim()) throw new Error("Enter code in the lesson editor first.");
  const {prefix,suffix}=picoTargetSupport(outputs, memory);
  return prefix + source + "\n" + suffix + "\n";
}
