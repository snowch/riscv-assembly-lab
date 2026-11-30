#!/usr/bin/env python3
# Copyright © 2026 Christopher Snow
"""Qualify the reference bundle's host-side xv6 build and shell return."""
from hashlib import sha256
from pathlib import Path
import os
import selectors
import shutil
import subprocess
import tempfile
import time
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
BUNDLE = SITE / "lessons/take-program-outside/xv6-reference.zip"
kernel = SITE / "images/kernel"
guest = SITE / "images/fs.img"


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def run(*args, cwd):
    print("$", " ".join(map(str, args)), flush=True)
    subprocess.run(args, cwd=cwd, check=True)


def read_prompt(process, limit=20):
    transcript = bytearray()
    with selectors.DefaultSelector() as selector:
        selector.register(process.stdout, selectors.EVENT_READ)
        deadline = time.monotonic() + limit
        while time.monotonic() < deadline:
            for _, _ in selector.select(timeout=.2):
                data = os.read(process.stdout.fileno(), 65536)
                if not data:
                    raise RuntimeError("QEMU stopped: " + transcript.decode(errors="replace"))
                transcript.extend(data)
                if transcript.endswith(b"$ "):
                    return bytes(transcript)
    raise TimeoutError("No xv6 shell prompt: " + transcript.decode(errors="replace"))


def check(work):
    with zipfile.ZipFile(BUNDLE) as archive:
        archive.extractall(work)
    source = work / "sum.s"
    assert source.read_bytes() == (ROOT / "content/opening/write-your-own-program-reference.s").read_bytes()
    assert (work / "user.ld").read_bytes() == (SITE / "course/user.ld").read_bytes()
    shutil.copyfile(guest, work / "fs.img")
    shutil.copyfile(kernel, work / "kernel")
    guest_hash = digest(guest)
    run("riscv64-linux-gnu-as", "--version", cwd=work)
    run("riscv64-linux-gnu-as", "-march=rv64gc", "-mabi=lp64d", "-mno-relax", "sum.s", "-o", "sum.o", cwd=work)
    run("riscv64-linux-gnu-ld", "--no-relax", "--require-defined=_start", "-T", "user.ld", "sum.o", "-o", "sum.elf", cwd=work)
    run("riscv64-linux-gnu-objdump", "-d", "sum.elf", cwd=work)
    run("riscv64-linux-gnu-readelf", "-h", "-l", "sum.elf", cwd=work)
    run("node", "prepare-xv6-image.mjs", "fs.img", "sum.elf", "sum-fs.img", cwd=work)
    assert digest(work / "fs.img") == digest(guest) == guest_hash
    print("SHA256 bundle:", digest(BUNDLE))
    print("SHA256 ELF:", digest(work / "sum.elf"))
    print("SHA256 guest:", guest_hash)
    print("SHA256 kernel:", digest(kernel))

    qemu = os.environ.get("RISCV_SYSTEM_QEMU", "qemu-system-riscv64")
    run(qemu, "--version", cwd=work)
    data = ["-L", os.environ["QEMU_DATA_DIR"]] if "QEMU_DATA_DIR" in os.environ else []
    args = [qemu, *data, "-machine", "virt", "-cpu", "rv64,pmp=false",
            "-bios", "none", "-kernel", "kernel", "-m", "16M", "-smp", "1",
            "-nographic", "-net", "none",
            "-global", "virtio-mmio.force-legacy=true",
            "-drive", "file=sum-fs.img,if=none,format=raw,id=x0",
            "-device", "virtio-blk-device,drive=x0,bus=virtio-mmio-bus.0"]
    print("$", " ".join(args), flush=True)
    process = subprocess.Popen(args, cwd=work, stdin=subprocess.PIPE,
                               stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    try:
        boot = read_prompt(process)
        print(boot.decode(errors="replace"), end="")
        process.stdin.write(b"workbench\n")
        process.stdin.flush()
        result = read_prompt(process)
        print(result.decode(errors="replace"), end="")
        assert result.replace(b"\r", b"").strip() == b"workbench\n$"
        process.stdin.write(b"\x01x")
        process.stdin.flush()
        process.wait(timeout=5)
        print("\nPASS: xv6 shell returned with no program console output; QEMU terminal exit succeeded.")
        assert digest(work / "fs.img") == digest(guest) == guest_hash
    finally:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


with tempfile.TemporaryDirectory(prefix="riscv-xv6-transfer-") as directory:
    check(Path(directory))
