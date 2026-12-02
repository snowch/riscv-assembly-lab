"""Independent native GNU/Linux-user QEMU. Only explicit test-side exit/assertion
epilogue differs from actual visible xv6 program; no learner-source changes."""
# Copyright © 2026 Christopher Snow
import json,pathlib,re,tempfile,subprocess,os,hashlib
root=pathlib.Path(__file__).resolve().parents[2]
prefix=os.getenv("RISCV_NATIVE_PREFIX","riscv64-linux-gnu-"); qemu=os.getenv("RISCV_QEMU","qemu-riscv64")
def path(n,name): return root/"content"/f"chapter-{n}"/name
def load(n,name): return path(n,"followup-objectives/"+name+".s").read_text()
def cfg(n,name): return json.loads(path(n,"followup-objectives/"+name+".json").read_text())
def sha(x): return hashlib.sha256(x.encode() if isinstance(x,str) else x).hexdigest()
def number(x): return int(str(x),0)
def pack(words): return [b for w in words for b in number(w).to_bytes(4,"little")]
def check(tmp,source,regs,mem,name,fail=False):
    replacement=[]
    for reg,value in regs.items(): replacement += [f"    li a4,{value}",f"    bne {reg},a4,fixture_bad"]
    for label,values in mem.items():
        replacement += [f"    la a4,{label}"]
        for i,value in enumerate(values):
            replacement += [f"    lbu a5,{i}(a4)",f"    li a6,{value}","    bne a5,a6,fixture_bad"]
    epilogue="\n".join(replacement+["    li a0,0","    j fixture_exit","fixture_bad:","    li a0,1","fixture_exit:","    li a7,93","    ecall",""])
    original="    li a0,0\n    li a7,2\n    ecall\n"
    if original not in source: original="    addi a0, x0, 0\n    addi a7, x0, 2\n    ecall\n"
    assert source.count(original)==1
    body=source.replace(original,epilogue)
    src,obj,elf=(tmp/f for f in ["case.s","case.o","case.elf"])
    src.write_text(body)
    subprocess.run([prefix+"as","-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax","-o",obj,src],check=True,timeout=5)
    subprocess.run([prefix+"ld","--no-relax","-Ttext=0x10000","-o",elf,obj],check=True,timeout=5)
    r=subprocess.run([qemu,elf],capture_output=True,timeout=5)
    assert r.returncode==int(fail),(name,r.returncode,r.stderr)
    assert r.stdout==r.stderr==b""
    print(name,json.dumps(dict(regs=regs,status=r.returncode,sourceSHA256=sha(source),testSideSHA256=sha(body),elfSHA256=sha(elf.read_bytes()))))
def array_edit(s,c):
    words=iter(c["words"])
    return re.sub(r"^    \.word .*$",lambda _: "    .word "+next(words),s,flags=re.M).replace("li t1,4","li t1,"+c["n"]).replace("li t2,2","li t2,"+c["index"])
def signed32(w):
    return w-(1<<32) if w&0x80000000 else w
def array_expected(c,selected,sum_bad):
    w=list(map(number,c["words"])); n=number(c["n"]); i=number(c["index"])
    return [((signed32(w[i]) if selected else w[i]) if i<n else 0),int(i<n),n,sum(signed32(x) if sum_bad else x for x in w[:n])]
def arr_regs(c,vals):
    return dict(zip(["t1","t2","s1","s2","t3","t4"],[c["n"],c["index"],*map(str,vals)]))
def halve_edit(s,v,c): return s.replace("li t0,8","li t0,"+v).replace("li t1,-1","li t1,"+c)
def half_regs(e): return dict(zip(["t0","t1","t2"],e))
if __name__=="__main__":
    print(subprocess.check_output([prefix+"as","--version"],text=True).splitlines()[0])
    print(subprocess.check_output([qemu,"--version"],text=True).splitlines()[0])
    with tempfile.TemporaryDirectory() as d:
        tmp=pathlib.Path(d)
        f=cfg(4,"widened-unsigned-array"); s=load(4,"widened-unsigned-array"); bad=load(4,"widened-unsigned-array-exercise")
        for c in [f["worked"],*f["cases"]]:
            check(tmp,array_edit(s,c),arr_regs(c,c["expected"]),{"samples":pack(c["words"])},"WIDE_OK")
            if c["expected"][0] in ["2147483648","4294967295"]:
                for a,b in [(True,False),(False,True),(True,True)]:
                    fault=(bad if a and b else s.replace("lwu s1","lw s1") if a else s.replace("lwu t6","lw t6"))
                    check(tmp,array_edit(fault,c),arr_regs(c,c["expected"]),{"samples":pack(c["words"])},"WIDE_EXPECTED_WRONG",True)
                    check(tmp,array_edit(fault,c),arr_regs(c,array_expected(c,a,b)),{"samples":pack(c["words"])},"WIDE_WRONG_OBSERVED")
                check(tmp,array_edit(bad.replace("lw s1","lwu s1").replace("lw t6","lwu t6"),c),arr_regs(c,c["expected"]),{"samples":pack(c["words"])},"WIDE_REPAIRED")
        f=cfg(2,"early-zero-halving"); s=load(2,"early-zero-halving"); bad=load(2,"early-zero-halving-exercise")
        for v,c,*expected in [f["worked"],*f["cases"]]:
            check(tmp,halve_edit(s,v,c),half_regs(expected),{},"HALVE_OK")
        for fault in f["faults"]:
            v,c=fault["inputs"]; correct=next(x[2:] for x in f["cases"] if x[:2]==[v,c])
            check(tmp,halve_edit(bad,v,c),half_regs(correct),{},"HALVE_EXPECTED_WRONG",True)
            check(tmp,halve_edit(bad,v,c),half_regs(fault["wrongResults"]),{},"HALVE_WRONG_OBSERVED")
            check(tmp,halve_edit(bad.replace("loop:\n","loop:\n    beqz t0,inspect_result\n"),v,c),half_regs(correct),{},"HALVE_REPAIRED")
        # Enormous wrong count deliberately excluded from any completion run.
        s=path(4,"bounded-strings.s").read_text()
        p=re.sub(r"^source: \.byte .*$","source: .byte 195,169,0,4,5,6,7,8",s,flags=re.M).replace("li t3,8","li t3,3")
        check(tmp,p,{"t4":2,"t6":0},{"source":[195,169,0,4,5,6,7,8],"dest":[195,169,0,170,170,170,170,170],"guard":[204]},"UTF8_OK")
        # Architect scoped distinct normal-memory objective regressions; no inaccessible-address cases.
        l=(root/"tests/fixtures/chapter4-equivalence/unsigned-byte-offset.s").read_text()
        h=(root/"tests/fixtures/chapter4-equivalence/narrow-halfword-roundtrip.s").read_text()
        for data in [[7,250,3],[9,0,4],[3,128,5]]:
            p=l.replace(".byte 7,250,3",".byte "+",".join(map(str,data)))
            check(tmp,p,{"t2":data[1]},{"lesson_data":data},"OFFSET_ONE_OK")
        for v,e,a,b in [("0x12345678",0x5678,120,86),("0",0,0,0),("-1",65535,255,255)]:
            p=h.replace("li t1,0x12345678","li t1,"+v)
            check(tmp,p,{"t1":v,"t2":e},{"lesson_data":[161,178,a,b,229,246]},"SH_LHU_OK")
        p=path(4,"load-store-eight-bytes.s").read_text().replace("0x1122334455667788","0xffffffffffffffff")
        check(tmp,p,{"t1":"-1"},{"lesson_data":[8,7,6,5,4,3,2,1]+[255]*16},"LD_SD_ALL_ONES_OK")
