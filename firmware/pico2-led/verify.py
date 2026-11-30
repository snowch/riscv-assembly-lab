#!/usr/bin/env python3
"""Verify actual RISC-V ELF/UF2 bytes; this does not test a physical board."""
import argparse
import hashlib
from pathlib import Path
import re
import struct
import subprocess

RP2350_RISCV = 0xE48BFF5A
ABSOLUTE = 0xE48BFF57
FLASH_START, FLASH_END = 0x10000000, 0x10400000  # standard 4 MiB Pico 2


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify_elf(data):
    require(len(data) >= 52 and data[:7] == b"\x7fELF\x01\x01\x01",
            "Expected little-endian ELF32")
    file_type, machine, version, entry, phoff, _, flags, _, phsize, phcount, *_ = struct.unpack_from(
        "<HHIIIIIHHHHHH", data, 16)
    require((file_type, machine, version) == (2, 243, 1), "Expected RISC-V executable")
    require(flags == 1, "Expected compressed instructions and soft-float ABI")
    require(phsize == 32 and phoff + phsize * phcount <= len(data), "Invalid program headers")
    segments = []
    entry_valid = False
    for i in range(phcount):
        kind, offset, virtual, physical, size, memory_size, permissions, _ = struct.unpack_from(
            "<8I", data, phoff + phsize * i)
        if kind != 1 or not size:
            continue
        require(size <= memory_size and offset + size <= len(data), "Invalid LOAD segment")
        require(FLASH_START <= physical and physical + size <= FLASH_END,
                "File-backed segment outside Pico 2 flash")
        segments.append((physical, data[offset:offset + size]))
        if permissions & 1 and virtual <= entry < virtual + size:
            entry_valid = True
    require(entry_valid and segments, "ELF entry is not in file-backed executable code")
    return entry, segments


def verify_uf2(data):
    require(len(data) > 0 and len(data) % 512 == 0, "Invalid UF2 block count")
    payloads = {}
    sequence = set()
    total = None
    metadata_count = 0
    for offset in range(0, len(data), 512):
        block = data[offset:offset + 512]
        magic0, magic1, flags, address, size, number, count, family = struct.unpack_from("<8I", block)
        require((magic0, magic1) == (0x0A324655, 0x9E5D5157) and
                struct.unpack_from("<I", block, 508)[0] == 0x0AB16F30, "Invalid UF2 magic")
        require(size == 256, "Expected SDK 256-byte pages")
        if family == ABSOLUTE:
            # The SDK emits an RP2350 absolute-family metadata block before the
            # flash payload. It is not the image's RISC-V family identifier.
            require(flags == 0xA000 and offset == 0 and number == 0,
                    "Unexpected absolute-family block")
            metadata_count += 1
            continue
        require(family == RP2350_RISCV and flags == 0x2000, "Not an RP2350 RISC-V flash block")
        require(FLASH_START <= address and address + size <= FLASH_END and
                address % size == 0, "UF2 flash address outside standard Pico 2 range")
        if total is None:
            total = count
        require(total == count and number < count and number not in sequence,
                "Invalid UF2 block numbering")
        require(address not in payloads, "Duplicate flash page")
        sequence.add(number)
        payloads[address] = block[32:32 + size]
    require(metadata_count == 1 and total and sequence == set(range(total)),
            "Incomplete UF2 or missing SDK metadata")
    return payloads


def verify_matching(elf, uf2):
    entry, segments = verify_elf(elf)
    pages = verify_uf2(uf2)
    # Compare every file-backed load byte against the exact UF2 physical
    # address, including initialised RAM data stored in flash.
    for address, segment in segments:
        for i, byte in enumerate(segment):
            position = address + i
            page = position & ~255
            require(page in pages and pages[page][position - page] == byte,
                    f"ELF and UF2 differ at flash address {position:#x}")
    return entry, len(pages), sum(len(segment) for _, segment in segments)


def cli():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("artifact_dir", type=Path)
    parser.add_argument("--toolchain", type=Path, required=True)
    parser.add_argument("--picotool", type=Path, required=True)
    args = parser.parse_args()
    elf, uf2 = (args.artifact_dir / name for name in ("pico2_led.elf", "pico2_led.uf2"))
    entry, pages, matched = verify_matching(elf.read_bytes(), uf2.read_bytes())
    prefix = args.toolchain / "bin" / "riscv32-pico-elf-"
    readelf = subprocess.check_output([str(prefix) + "readelf", "-h", "-A", "-l", elf], text=True)
    main = subprocess.check_output([str(prefix) + "objdump", "-d", "--disassemble=main", elf], text=True)
    info = subprocess.check_output([args.picotool, "info", "-a", uf2], text=True)
    require('Tag_RISCV_arch: "rv32' in readelf, "Missing RV32 ISA attributes")
    for pattern in [r"family ID 'rp2350-riscv'", r"target chip:\s+RP2350",
                    r"image type:\s+RISC-V", r"sdk version:\s+2\.3\.1",
                    r"pico_board:\s+pico2\s*$"]:
        require(re.search(pattern, info, re.MULTILINE), f"Unexpected picotool metadata: {pattern}")
    for pattern in [r"\bli\s+a0,25", r"\bgpio_init>", r"\blui\s+a5,0xd0000",
                    r"\blui\s+a4,0x2000", r"\bsw\s+a4,56\(a5\)",
                    r"\bsw\s+a4,24\(a5\)"]:
        require(re.search(pattern, main), f"Expected GPIO25 initialization/write not found: {pattern}")
    print(readelf, main, info, sep="\n")
    for file in (elf, uf2):
        print(hashlib.sha256(file.read_bytes()).hexdigest(), file.name)
    print(f"PASS: ELF entry {entry:#x}; {pages} RISC-V flash pages; {matched} ELF load bytes match UF2.")
    print("Physical board execution: NOT TESTED.")


if __name__ == "__main__":
    cli()
