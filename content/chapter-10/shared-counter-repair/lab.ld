ENTRY(_start)
SECTIONS {
  . = 0x80000000;
  .text : { *(.text*) }
  . = ALIGN(8);
  .data : { *(.data*) }
  .bss : { *(.bss*) *(COMMON) }
}
