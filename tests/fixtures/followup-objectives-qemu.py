"""Independent actual Linux-user QEMU comparison.

Never a learner-facing program: replace ONLY the visible xv6 exit epilogue in
temporary test source with explicit register assertions and Linux exit(93).
The entire authored body and edited LI inputs are unchanged. A nonzero status
is expected only for the specified faulty sources.
"""
import json, os, pathlib, re, subprocess, tempfile
root = pathlib.Path(__file__).resolve().parents[2] / "content/chapter-2/followup-objectives"
manifest = json.loads((root / "manifest.json").read_text())
prefix = os.environ.get("RISCV_NATIVE_PREFIX", "riscv64-linux-gnu-")
qemu = os.environ.get("RISCV_QEMU", "qemu-riscv64")
def bits(x):
    return int(x, 0) % (1 << 64)
def edit(text, registers, values):
    for reg, value in zip(registers, values):
        text, n = re.subn(r"^    li " + reg + r",[^\n]+", f"    li {reg},{value}", text, count=1, flags=re.M)
        assert n == 1
    return text
def expected(f, c):
    n = len(f["inputs"])
    out = {"zero": "0"}
    out.update({r:v for r,v in zip(f["inputs"],c[:n]) if r not in f["results"]})
    out.update({r:v for r,v in zip(f["results"],c[n:]) if v != "unobserved"})
    return out
def run(src, expected_values, want, temp):
    suffix = "inspect_result:\n    li a0,0\n    li a7,2\n    ecall\n"
    assert src.endswith(suffix)
    checks = "".join(f"    li t6,{v}\n    bne {r},t6,fixture_fail\n" for r,v in expected_values.items())
    test = src[:-len(suffix)] + "inspect_result:\n" + checks + "    li a0,0\n    j fixture_exit\nfixture_fail:\n    li a0,1\nfixture_exit:\n    li a7,93\n    ecall\n"
    s, o, elf = (temp / "fixture.s",temp / "fixture.o",temp / "fixture.elf")
    s.write_text(test)
    subprocess.run([prefix+"as","-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax","-o",o,s],check=True)
    subprocess.run([prefix+"ld","--no-relax","-Ttext=0x10000","-o",elf,o],check=True)
    outcome = subprocess.run([qemu,elf],timeout=5).returncode
    assert outcome == want, (expected_values,outcome,want)
with tempfile.TemporaryDirectory() as work:
    temp=pathlib.Path(work)
    positives=negatives=repairs=0
    for f in manifest["followups"]:
        src=(root/f["sourceFile"]).read_text()
        n=len(f["inputs"])
        for c in f["cases"]:
            run(edit(src,f["inputs"],c[:n]),expected(f,c),0,temp); positives+=1
            print("QEMU_POSITIVE",f["id"],c)
        for fault in f["faults"]:
            c=next(c for c in f["cases"] if all(bits(a)==bits(b) for a,b in zip(c[:n],fault["inputs"])))
            expected_result={"t2":c[n]}
            wrong_src=edit((root/fault["sourceFile"]).read_text(),f["inputs"],fault["inputs"])
            run(wrong_src,expected_result,1,temp); negatives+=1
            # The same faulty body must also produce the specified exact wrong values.
            run(wrong_src,expected(f,fault["inputs"]+fault["wrongResults"]),0,temp)
            print("QEMU_EXACT_WRONG",fault["sourceFile"],fault["wrongResults"])
            run(edit(src,f["inputs"],fault["inputs"]),expected_result,0,temp); repairs+=1
            print("QEMU_NEGATIVE_REPAIR",fault["sourceFile"],fault["inputs"])
    print(f"Independent QEMU actual: {positives} correct, {negatives} expected incorrect, {repairs} repaired.")
