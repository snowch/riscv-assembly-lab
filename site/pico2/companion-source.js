// Copyright © 2026 Christopher Snow
// The editable activity returns its result(s) in a0–a3. SDK startup calls
// main; this supplied reporter prints them repeatedly over USB serial.
const formats = new Set(["text", "signed", "unsigned", "hex"]);

export function companionSupport(outputs, memory = []) {
  if (!Array.isArray(outputs) || outputs.length > 4 ||
      outputs.some(x => !formats.has(x.format) || !/^[A-Za-z0-9 ()_/+-]{1,50}$/.test(x.label)) ||
      (outputs.some(x => x.format === "text") && outputs.length !== 1))
    throw new Error("Invalid Pico 2 companion output contract.");
  if (!Array.isArray(memory) || memory.length > 4 ||
      memory.some(m => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(m.symbol) ||
        !/^[A-Za-z0-9 ()_/+-]{1,50}$/.test(m.label) ||
        !Number.isInteger(m.bytes) || m.bytes < 1 || m.bytes > 64))
    throw new Error("Invalid Pico 2 memory report contract.");
  const text = outputs[0]?.format === "text";
  const captured = !text && (outputs.length || memory.length);
  const executeOnce = captured ? ["    call pico_lesson", ...outputs.map((_,i)=>`    mv s${i}, a${i}`)].join("\n") : "";
  const calls = text
    ? "    call pico_lesson\n    li a1, 1\n    call .Lpico_write"
    : [
        ...(captured ? ["    la t0, .Lboard_report_ready", "    lw t0, 0(t0)", "    beqz t0, .Lpico_wait"] : ["    call pico_lesson"]),
        ...outputs.flatMap((o,i)=>[
          `    la a0, .Lpico_label${i}`, "    li a1, 0", "    call .Lpico_write",
          `    mv a0, s${i}`,
          ...(o.format === "hex" ? ["    call .Lpico_hex"] :
            [`    li a1, ${o.format === "signed" ? 1 : 0}`, "    call .Lpico_decimal"])
        ]),
        ...memory.flatMap((m,i)=>[
          `    la a0, .Lpico_memory_label${i}`, "    li a1, 0", "    call .Lpico_write",
          `    la a0, .Lboard_memory_${i}`, `    li a1, ${m.bytes}`, "    call .Lpico_bytes"
        ])
      ].join("\n");
  return `# Supplied Pico 2 SDK startup/output support (not the lesson exercise).
.text
.balign 4
.globl main
.type main, @function
main:
    call stdio_init_all
${executeOnce}
.Lpico_repeat:
${calls}
.Lpico_wait:
    li a0, 1000
    call sleep_ms
    j .Lpico_repeat
.size main, . - main

# Write a NUL-terminated string; a1 selects a newline.
.Lpico_write:
    mv a2, a1
    li a1, -1
    li a3, 1
    tail stdio_put_string

# Print an RV32 word as decimal; a1=1 means signed, 0 unsigned.
.Lpico_decimal:
    addi sp, sp, -32
    sw ra, 28(sp)
    addi t0, sp, 12
    sb zero, 0(t0)
    li t3, 0
    beqz a1, .Lpico_digits
    bgez a0, .Lpico_digits
    li t3, 1
    neg a0, a0
.Lpico_digits:
    li t1, 10
.Lpico_digit:
    remu t2, a0, t1
    divu a0, a0, t1
    addi t2, t2, 48
    addi t0, t0, -1
    sb t2, 0(t0)
    bnez a0, .Lpico_digit
    beqz t3, .Lpico_decimal_done
    addi t0, t0, -1
    li t2, 45
    sb t2, 0(t0)
.Lpico_decimal_done:
    mv a0, t0
    li a1, 1
    call .Lpico_write
    lw ra, 28(sp)
    addi sp, sp, 32
    ret

# Print all eight hexadecimal digits of an RV32 word.
.Lpico_hex:
    addi sp, sp, -32
    sw ra, 28(sp)
    addi t0, sp, 10
    sb zero, 0(t0)
    li t1, 8
.Lpico_hex_digit:
    andi t2, a0, 15
    srli a0, a0, 4
    li t3, 10
    bltu t2, t3, .Lpico_hex_number
    addi t2, t2, 87
    j .Lpico_hex_store
.Lpico_hex_number:
    addi t2, t2, 48
.Lpico_hex_store:
    addi t0, t0, -1
    sb t2, 0(t0)
    addi t1, t1, -1
    bnez t1, .Lpico_hex_digit
    li t2, 120
    sb t2, 1(sp)
    li t2, 48
    sb t2, 0(sp)
    mv a0, sp
    li a1, 1
    call .Lpico_write
    lw ra, 28(sp)
    addi sp, sp, 32
    ret

${memory.length ? `# Print the captured bytes in address order, two hex digits each.
.Lpico_bytes:
    addi sp, sp, -208
    sw ra, 204(sp)
    mv t0, sp
    la t1, .Lpico_hex_digits
.Lpico_byte:
    lbu t2, 0(a0)
    srli t3, t2, 4
    add t3, t1, t3
    lbu t3, 0(t3)
    sb t3, 0(t0)
    andi t2, t2, 15
    add t2, t1, t2
    lbu t2, 0(t2)
    sb t2, 1(t0)
    addi t0, t0, 2
    addi a0, a0, 1
    addi a1, a1, -1
    beqz a1, .Lpico_bytes_done
    li t2, 32
    sb t2, 0(t0)
    addi t0, t0, 1
    j .Lpico_byte
.Lpico_bytes_done:
    sb zero, 0(t0)
    mv a0, sp
    li a1, 1
    call .Lpico_write
    lw ra, 204(sp)
    addi sp, sp, 208
    ret
` : ""}
.section .rodata
${memory.length ? '.Lpico_hex_digits: .ascii "0123456789abcdef"' : ""}
${memory.map((m,i)=>`.Lpico_memory_label${i}: .asciz "${m.label}: "`).join("\n")}
${text ? "" : outputs.map((o,i)=>`.Lpico_label${i}: .asciz "${o.label}: "`).join("\n")}
`;
}

export function fullCompanionSource(source, outputs) {
  return source.trimEnd() + "\n\n" + companionSupport(outputs);
}
