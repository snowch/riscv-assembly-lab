"""Independent native GNU/Linux-user QEMU test-side ABI adaptation.
Exact visible bodies and inputs; only xv6 syscall numbers/exit checks differ.
No test code linked into learner source, no product target claim.
"""
# Copyright © 2026 Christopher Snow
import hashlib, json, os, pathlib, subprocess, tempfile
root=pathlib.Path(__file__).resolve().parents[2]
iv=root/"content/chapter-4/followup-objectives"
v=root/"content/chapter-5/followup-objectives"
prefix=os.environ.get("RISCV_NATIVE_PREFIX","riscv64-linux-gnu-")
qemu=os.environ.get("RISCV_QEMU","qemu-riscv64")
f4=json.loads((iv/"manifest.json").read_text())["followups"][0]
f5=json.loads((v/"manifest.json").read_text())["followups"][0]
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def run(temp,source,adapt,status,output):
    s,o,elf=[temp/n for n in ["fixture.s","fixture.o","fixture.elf"]]
    s.write_text(adapt)
    subprocess.run([prefix+"as","-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax","-o",o,s],check=True,timeout=5)
    subprocess.run([prefix+"ld","--no-relax","-Ttext=0x10000","-o",elf,o],check=True,timeout=5)
    result=subprocess.run([qemu,elf],timeout=5,capture_output=True)
    assert result.returncode==status,(result.returncode,status,result.stderr)
    assert result.stdout==output,(result.stdout,output)
    assert result.stderr==b""
    return {"sourceSHA256":sha(source),"testSideSHA256":sha(adapt),"elfSHA256":hashlib.sha256(elf.read_bytes()).hexdigest(),"status":result.returncode,"stdoutHex":result.stdout.hex()}
def checks(expected,extra=""):
    return "".join(f"    li t6,{value}\n    bne {reg},t6,fixture_fail\n" for reg,value in expected.items())+extra+"    li a0,0\n    j fixture_exit\nfixture_fail:\n    li a0,1\nfixture_exit:\n    li a7,93\n    ecall\n"
def count_source(source,n,expected_index,expected_total):
    s=source.replace("li t0,5","li t0,"+str(n))
    old="inspect_result:\n    li a0,0\n    li a7,2\n    ecall\n"
    assert s.endswith(old)
    return s,s[:-len(old)]+"inspect_result:\n"+checks({"t0":n,"t1":expected_index,"t2":expected_total,"zero":0})
def helper_source(source,count):
    # Actual helper, JAL/RET and message are unchanged; Linux write(64) instead
    # of xv6 write(16), visible explicit checkpoint check before Linux exit(93).
    old="inspect_result:\n    li a0,0\n    li a7,2\n    ecall\n"
    assert source.count(old)==1
    adapted=source.replace("li a7,16","li a7,64").replace(old,"inspect_result:\n    la t0,inspect_result\n    bne ra,t0,fixture_fail\n"+checks({"a0":count}))
    return adapted
if __name__=="__main__":
    print(subprocess.check_output([qemu,"--version"],text=True).splitlines()[0])
    print(subprocess.check_output([prefix+"as","--version"],text=True).splitlines()[0])
    correct=negative=repair=diagnostic=0
    with tempfile.TemporaryDirectory() as d:
        temp=pathlib.Path(d)
        s=(iv/f4["sourceFile"]).read_text();bad=(iv/f4["faults"][0]["sourceFile"]).read_text()
        for n,total,index in f4["cases"]:
            a,b=count_source(s,int(n),int(index),int(total))
            row=run(temp,a,b,0,b"");correct+=1
            print("IV_POSITIVE",n,json.dumps(row))
        for n in [0,5]:
            a,b=count_source(bad,n,n,n*(n-1)//2);row=run(temp,a,b,1,b"");negative+=1
            print("IV_NEGATIVE",n,json.dumps(row))
            a,b=count_source(bad,n,n+1,n*(n+1)//2);row=run(temp,a,b,0,b"");diagnostic+=1
            print("IV_OBSERVED_INCORRECT",n,json.dumps(row))
            a,b=count_source(s,n,n,n*(n-1)//2);row=run(temp,a,b,0,b"");repair+=1
            print("IV_REPAIR",n,json.dumps(row))
        for c in f5["cases"]:
            s=(v/c["sourceFile"]).read_text()
            row=run(temp,s,helper_source(s,c["count"]),0,c["expectedStdout"].encode());correct+=1
            print("V_POSITIVE",c["id"],json.dumps(row))
        wrong=(v/f5["faults"][0]["sourceFile"]).read_text()
        row=run(temp,wrong,helper_source(wrong,10),1,b"Lab ready");negative+=1
        print("V_NEGATIVE",json.dumps(row))
        row=run(temp,wrong,helper_source(wrong,9),0,b"Lab ready");diagnostic+=1
        print("V_OBSERVED_INCORRECT",json.dumps(row))
        s=(v/f5["sourceFile"]).read_text();row=run(temp,s,helper_source(s,10),0,b"Lab ready\n");repair+=1
        print("V_REPAIR",json.dumps(row))
    print(json.dumps({"correct":correct,"expectedWrong":negative,"observedWrong":diagnostic,"repaired":repair,"target":"Linux-user QEMU ABI adaptation, not xv6 or browser"}))
