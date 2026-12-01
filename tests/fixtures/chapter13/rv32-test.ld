/* Independent RV32 QEMU virt test fixture only; not RP2350 board firmware. */
ENTRY(_start)
SECTIONS {
  . = 0x80000000;
  .text : { *(.text*) }
  .rodata : { *(.rodata*) }
  .data : { *(.data*) }
  .bss : { *(.bss*) *(COMMON) }
  . = ALIGN(16);
  .stack (NOLOAD) : { . += 4096; stack_top = .; }
}
