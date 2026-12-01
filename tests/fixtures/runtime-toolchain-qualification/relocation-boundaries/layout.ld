/* Technical link-only fixture; ITEM_ADDRESS is substituted explicitly. */
OUTPUT_ARCH(riscv)
ENTRY(_start)
SECTIONS {
  .text 0x10000 : { *(.text .text.*) }
  .data ITEM_ADDRESS : { *(.data .data.*) }
}
