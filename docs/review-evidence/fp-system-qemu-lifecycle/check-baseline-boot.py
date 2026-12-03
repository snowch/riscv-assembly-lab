#!/usr/bin/env python3
"""Read-only historical boot control on the same compatible QEMU configuration."""
import hashlib
import json
import os
import pathlib
import selectors
import subprocess
import tempfile
import time

ROOT = pathlib.Path(__file__).resolve().parents[3]
BASELINE = "6524addde99b0098876df803287ec0cf4dd1af27"
QEMU = os.environ.get("RISCV_QEMU_SYSTEM", "qemu-system-riscv64")


def original(path):
    return subprocess.check_output(["git", "-C", str(ROOT), "show", f"{BASELINE}:{path}"])


def sha(data):
    return hashlib.sha256(data).hexdigest()


with tempfile.TemporaryDirectory(prefix="xv6-qemu-baseline-") as folder:
    root = pathlib.Path(folder)
    kernel, disk = original("site/images/kernel"), original("site/images/fs.img")
    (root / "kernel").write_bytes(kernel)
    (root / "fs.img").write_bytes(disk)
    args = ["-machine", "virt", "-cpu", "rv64,pmp=false", "-accel", "tcg,thread=single",
            "-m", "128M", "-smp", "1", "-bios", "none",
            "-kernel", str(root / "kernel"), "-nographic", "-monitor", "none",
            "-global", "virtio-mmio.force-legacy=true",
            "-drive", f"file={root / 'fs.img'},if=none,format=raw,id=x0",
            "-device", "virtio-blk-device,drive=x0,bus=virtio-mmio-bus.0",
            "-icount", "shift=6,align=off"]
    with subprocess.Popen([QEMU, *args], stdout=subprocess.PIPE, stderr=subprocess.STDOUT) as process:
        try:
            output = bytearray()
            with selectors.DefaultSelector() as selector:
                selector.register(process.stdout, selectors.EVENT_READ)
                deadline = time.monotonic() + 15
                while time.monotonic() < deadline and b"$ " not in output:
                    for key, _ in selector.select(timeout=0.1):
                        part = os.read(key.fileobj.fileno(), 4096)
                        assert part, "QEMU exited before boot prompt"
                        output.extend(part)
            assert b"xv6 kernel is booting" in output and b"init: starting sh" in output and b"$ " in output
            print(json.dumps(dict(baseline=BASELINE, kernelSHA256=sha(kernel), diskSHA256=sha(disk),
                qemu=subprocess.check_output([QEMU, "--version"], text=True).splitlines()[0],
                configuration=args, actualSerial=output.decode(errors="replace"), shellBoot=True)))
        finally:
            process.kill()
