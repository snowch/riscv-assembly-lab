#!/usr/bin/env python3
"""Bounded external learner workflow: actual native GNU/GDB/QEMU, no browser execution.

Only canonical ordinary positive complete Linux lesson sources are inspected.
The guest runs normally; debugger reads named result/iteration locations.
No runtime changes, invalid execution or direct vector-state/OS support claim.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "content/chapter-9"
PREFIX = os.getenv("RISCV_GNU_PREFIX", "riscv64-linux-gnu-")
QEMU = os.getenv("RISCV_QEMU", "qemu-riscv64")
GDB = os.getenv("RISCV_GDB", "gdb-multiarch")
NATIVE_ENV = dict(os.environ)
if os.getenv("RISCV_GNU_LIB"):
    NATIVE_ENV["LD_LIBRARY_PATH"] = os.environ["RISCV_GNU_LIB"]
def command(args, env=None):
    result = subprocess.run(args, text=True, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, env=env, check=True, timeout=30)
    return result.stdout

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def positive(label, name, cpu, inspect, expected, *, iteration=False, source_text=None, csr_expected=None):
    with tempfile.TemporaryDirectory(prefix="ix-positive-") as folder:
        folder = Path(folder)  # private 0700 directory; no public TCP debugger listener
        source = SOURCE / name
        if source_text is not None:
            source = folder / name
            source.write_text(source_text)
        obj, elf, sock = folder / "program.o", folder / "program.elf", folder / "guest.sock"
        march=("rv64gcv" if "v=true" in cpu else "rv64gc_zbb" if "zbb=true" in cpu and "scalar" not in label else "rv64gc")
        command([PREFIX+"as", "-march="+march, "-mabi=lp64d", "-mno-relax", "-g", "-o", str(obj), str(source)], NATIVE_ENV)
        command([PREFIX+"ld", "-m", "elf64lriscv", "--no-relax", "-e", "_start", "-o", str(elf), str(obj)], NATIVE_ENV)
        meta = command([PREFIX+"readelf", "-h", "-A", str(elf)], NATIVE_ENV)
        assert "RISC-V" in meta and "ELF64" in meta and "double-float ABI" in meta, meta
        assert "zbb1p0" in meta if "zbb=true" in cpu and "scalar" not in label else True
        assert "v1p0" in meta if "v=true" in cpu else True
        listing = command([PREFIX+"objdump", "-d", str(elf)], NATIVE_ENV)
        print("BUILD", json.dumps({"label": label,"sourceSHA256":digest(source),"elfSHA256":digest(elf),"cpu":cpu,"march":march}, sort_keys=True))
        print("ELF", meta.strip(), sep="\n")
        print("LINKED", listing.strip(), sep="\n")
        gdb = folder / "inspect.gdb"
        program = ["set pagination off", "set architecture riscv:rv64", f"target remote {sock}"]
        if iteration:
            source_lines = source.read_text().splitlines()
            if isinstance(iteration,dict):
                target="advance"
                assert "advance:" in source_lines
            else:
                line = next(i+1 for i,s in enumerate(source_lines) if s.strip()=="slli t1,t0,2")
                target=f"{source}:{line}"
            program += [f"break {target}", "commands", "silent",
                        'printf "ITER %ld %ld %ld\\n", $t0, $a0-(long)&values, $a1',
                        "continue", "end"]
        if csr_expected is not None:
            lines=source.read_text().splitlines()
            starts=("vmv.v.i v8,7","vmsltu.vx v0,v9,t1","la a0,out")
            for prefix in starts:
                line=next(i+1 for i,s in enumerate(lines) if s.strip()==prefix)
                program += [f"break {source}:{line}","continue","info registers vl vtype",
                            'printf "CSR %ld 0x%lx\\n", $vl, $vtype']
        program += ["break inspect_result", "continue", *inspect, "continue"]
        gdb.write_text("\n".join(program)+"\n")
        with (folder/"qemu.log").open("w") as log:
            proc = subprocess.Popen([QEMU,"-cpu",cpu,"-g",str(sock),str(elf)], stdout=log, stderr=log)
            try:
                for _ in range(200):
                    if sock.exists():
                        break
                    if proc.poll() is not None:
                        raise RuntimeError((folder/"qemu.log").read_text())
                    time.sleep(.025)
                assert sock.is_socket()
                output=command([GDB, "-batch", str(elf), "-x", str(gdb)])
                assert proc.wait(timeout=10)==0 and "exited normally" in output, output
            finally:
                if proc.poll() is None:
                    proc.terminate()
                    proc.wait(timeout=10)
        print("ACTUAL", label, output.strip(), sep="\n")
        row = re.search(r"^OBS (.+)$", output, re.M)
        assert row, output
        values=[int(v,0) for v in row.group(1).split()]
        assert (expected(values) if callable(expected) else values==expected), (label, values, expected)
        iterations=[tuple(map(int,m.groups())) for m in re.finditer(r"^ITER (\d+) (\d+) (\d+)$", output, re.M)]
        if iteration:
            n=iteration["n"] if isinstance(iteration,dict) else 11
            stride=iteration["stride"] if isinstance(iteration,dict) else 4
            vlmax=4 if "vlen=128" in cpu else 8
            total=0
            for vl,offset,remaining in iterations:
                assert offset==total*stride and remaining==n-total and 0<vl<=remaining
                low=remaining if remaining<=vlmax else vlmax if remaining>=2*vlmax else (remaining+1)//2
                assert low<=vl<=min(remaining,vlmax)
                total+=vl
            assert total==n
        csr=[(int(m[0]),int(m[1],16)) for m in re.findall(r"^CSR (\d+) (0x[0-9a-f]+)$",output,re.M)]
        if csr_expected is not None:assert csr==csr_expected,(label,csr,csr_expected)
        record={"label":label,"values":values,"iterations":iterations,"cpu":cpu,
                "sourceSHA256":digest(source),"elfSHA256":digest(elf)}
        if csr_expected is not None:record["csr"]=csr
        print("OBSERVED",json.dumps(record,sort_keys=True))
        return record

if __name__=="__main__":
    print(command([PREFIX+"as","--version"], NATIVE_ENV).splitlines()[0])
    print(command([PREFIX+"ld","--version"], NATIVE_ENV).splitlines()[0])
    print(command([QEMU,"--version"]).splitlines()[0])
    print(command([GDB,"--version"]).splitlines()[0])
    records=[]
    elen_calibration=[]
    records.append(positive("9.2 Zbb starter","zbb-bit-operations-linux.s","rv64,zbb=true",
      ['info registers t0 t1 s0 s1 s2 s3','printf "OBS %ld %ld %ld 0x%lx 0x%lx %ld\\n", $s0,$s1,$s2,$s3,$t0,$t1'],
      [2,0,0,0xc000000000000000,0x8000000000000001,1]))
    records.append(positive("9.2 scalar comparison","zbb-bit-operations-scalar-linux.s","rv64,zbb=true",
      ['info registers t0 s0 s2','printf "OBS %ld %ld 0x%lx\\n", $s0,$s2,$t0'],[2,0,0x8000000000000001]))
    for vlen in (128,256):
        cpu=f"rv64,v=true,vlen={vlen},elen=64,vext_spec=v1.0"
        # Actual supported active length is recorded. The 256 implementation
        # may choose any legal 6..8; no fixed architectural reading is assumed.
        records.append(positive(f"9.3 length VLEN{vlen}","vector-length-linux.s",cpu,
          ['info registers t0 t1 t2 t3 t4','printf "OBS %ld %ld %ld %ld 0x%lx\\n", $t0,$t1,$t2,$t3,$t4'],
          lambda vals: vals[0]==11 and vals[2]==vlen//8 and vals[1]==vals[3] and vals[4]==0xd0 and (vals[1]==4 if vlen==128 else 6<=vals[1]<=8)))
        # Separate ordinary e64 configuration proof: no hidden wrapper or
        # broad e64 arithmetic support claim. The exact single visible source
        # edit is logged by its digest and stated in the evidence.
        e64=(SOURCE/"vector-length-linux.s").read_text().replace("e32,m1","e64,m1")
        max64=vlen//64
        elen_calibration.append(positive(f"ELEN64 configuration VLEN{vlen}","vector-length-e64.s",cpu,
          ['info registers t0 t1 t2 t3 t4','printf "OBS %ld %ld %ld %ld 0x%lx\\n", $t0,$t1,$t2,$t3,$t4'],
          [11,max64,vlen//8,max64,0xd8],source_text=e64))
        mem=lambda name,count: ", ".join(f"((int*)&{name})[{i}]" for i in range(count))
        fmt=lambda n:" ".join(["%d"]*n)
        records.append(positive(f"9.4 loads VLEN{vlen}","vector-load-add-store-linux.s",cpu,
          ['info registers t1','x/4dw &a','x/4dw &b','x/4dw &out','x/4xw &out','x/1xw &guard',
           f'printf "OBS %ld {fmt(12)} 0x%x\\n", $t1, {mem("a",4)}, {mem("b",4)}, {mem("out",4)}, *(unsigned int*)&guard'],
          [4,1,-2,3,2147483647,10,20,-30,1,11,18,-27,-2147483648,0x13579bdf]))
        records.append(positive(f"9.5 mask VLEN{vlen}","vector-mask-strip-mining-linux.s",cpu,
          ['info registers a0 a1 t0','x/11dw &values','x/1xw &guard',
           f'printf "OBS %ld %ld {fmt(11)} 0x%x\\n", $a1,$a0-(long)&values,{mem("values",11)},*(unsigned int*)&guard'],
          [0,44,7,0,2,9,5,2,7,0,8,9,0,0x13579bdf], iteration=True))
        records.append(positive(f"9.6 repaired array add VLEN{vlen}","scalar-vector-add-reference-linux.s",cpu,
          ['info registers a3','x/11dw &scalar_out','x/11dw &vector_out','x/1xw &guard_scalar','x/1xw &guard_vector',
           f'printf "OBS %ld {fmt(22)} 0x%x 0x%x\\n", $a3,{mem("scalar_out",11)},{mem("vector_out",11)},*(unsigned int*)&guard_scalar,*(unsigned int*)&guard_vector'],
          [0]+[12]*22+[0x13579bdf,0x2468ace0]))
    print("ELEN_CALIBRATION",json.dumps(elen_calibration,sort_keys=True))
    print("SUMMARY",json.dumps(records,sort_keys=True))
