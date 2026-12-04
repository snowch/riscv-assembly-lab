#!/usr/bin/env python3
"""Inspect actual SDK-produced RV32 ELF and matching RP2350 RISC-V UF2 bytes."""
from pathlib import Path
import hashlib
import importlib.util
import re
import subprocess
import sys
ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("pico_verify", ROOT / "firmware/pico2-led/verify.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
elf, uf2, toolchain, picotool = map(Path, sys.argv[1:])
entry, pages, bytes_ = mod.verify_matching(elf.read_bytes(), uf2.read_bytes())
readelf = subprocess.check_output([toolchain / "bin/riscv32-pico-elf-readelf", "-h", "-A", "-l", elf], text=True)
info = subprocess.check_output([picotool, "info", "-a", uf2], text=True)
assert 'Tag_RISCV_arch: "rv32' in readelf
# Picotool can wrap either between family/ID or before the value on a long path.
# Match whitespace at both boundaries but require the same exact RISC-V family.
for p in [r"family\s+ID\s+'rp2350-riscv'", r"target chip:\s+RP2350", r"image type:\s+RISC-V",
          r"sdk version:\s+2\.3\.1", r"pico_board:\s+pico2\s*$"]:
    assert re.search(p, info, re.MULTILINE), p
print(f"entry={entry:#x} pages={pages} bytes={bytes_} ELF={hashlib.sha256(elf.read_bytes()).hexdigest()} UF2={hashlib.sha256(uf2.read_bytes()).hexdigest()}")
