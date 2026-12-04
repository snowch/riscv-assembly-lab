#!/usr/bin/env python3
"""Approved #99 9.5 safe in-bounds zero-stride and actual store preservation.
No historical halfword-stride fixture, invalid access or direct vector read.
"""
import importlib.util
import json
from pathlib import Path
import re

module=Path(__file__).with_name("check-chapter9-external-positive.py")
spec=importlib.util.spec_from_file_location("external_positive",module)
base=importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
SOURCE=base.SOURCE
def read(name):return (SOURCE/name).read_text()
def array(source,values):return re.sub(r"^values: \.word .*$","values: .word "+",".join(map(str,values)),source,flags=re.M)
def mem(name,count):return ", ".join(f"((int*)&{name})[{i}]" for i in range(count))
def fmt(n):return " ".join(["%d"]*n)
def inspect_buffer(name,count,offset):
    if offset:
        return ['info registers a0 a1 t0',f"x/{count}dw &{name}",'x/1xw &guard',
                f'printf "OBS %ld %ld {fmt(count)} 0x%x\\n", $a1,$a0-(long)&{name},{mem(name,count)},*(unsigned int*)&guard']
    return ['info registers t0 t3 t4 vl vtype',f"x/{count}dw &{name}",'x/1xw &guard',
            f'printf "OBS %ld %ld %ld %ld 0x%lx {fmt(count)} 0x%x\\n", $t0,$t3,$t4,$vl,$vtype,{mem(name,count)},*(unsigned int*)&guard']

if __name__=="__main__":
    for tool in [base.PREFIX+"as",base.PREFIX+"ld"]:
        print(base.command([tool,"--version"],base.NATIVE_ENV).splitlines()[0])
    for tool in [base.QEMU,base.GDB]:print(base.command([tool,"--version"]).splitlines()[0])
    records=[]
    original=[-3,0,2,-1,5,-8,7,0,-2,9,-10]
    correct_name="vector-mask-strip-mining-advance-linux.s"
    zero_name="vector-mask-strip-mining-zero-stride-linux.s"
    preserve_name="vector-mask-tail-preservation-linux.s"
    for vlen in (128,256):
        cpu=f"rv64,v=true,vlen={vlen},elen=64,vext_spec=v1.0"
        maxvl=vlen//32
        # The deliberately wrong zero stride still accesses only the same
        # beginning of the allocated eleven-word array; the remaining count
        # decreases normally. Never execute the archived halfword variant.
        wrong=[7,0,2,9,5,-8,7,0,-2,9,-10] if vlen==128 else [7,0,2,9,5,2,7,0,-2,9,-10]
        records.append(base.positive(f"9.5 zero-stride VLEN{vlen}",zero_name,cpu,inspect_buffer("values",11,True),
                                     [0,0]+wrong+[0x13579bdf],iteration={"n":11,"stride":0}))
        for n in (11,0,1,5,17):
            values=list(range(-1,-18,-1)) if n==17 else original
            out=[x+10 if i<n and x<0 else x for i,x in enumerate(values)]
            source=read(correct_name)
            if n!=11:
                source=array(source,values).replace("li a1,11","li a1,"+str(n))
            records.append(base.positive(f"9.5 corrected n{n} VLEN{vlen}",correct_name,cpu,
                inspect_buffer("values",len(values),True),
                [0,n*4]+out+[0x13579bdf],iteration={"n":n,"stride":4},
                source_text=source if n!=11 else None))
        starter=read(preserve_name)
        variants=[
            ("starter",starter,3,[10,10]),
            ("fresh A",starter.replace("li t1,2","li t1,1").replace("vadd.vi v8,v8,3","vadd.vi v8,v8,-2"),3,[5]),
            ("fresh B",starter.replace("li t2,3","li t2,2").replace("vadd.vi v8,v8,3","vadd.vi v8,v8,5"),2,[12,12])]
        for label,source,reduced,updated in variants:
            out=updated+[7]*(maxvl-len(updated))+[-99]*(8-maxvl)
            records.append(base.positive(f"9.5 preservation {label} VLEN{vlen}",preserve_name,cpu,
                inspect_buffer("out",8,False),
                [maxvl,reduced,maxvl,maxvl,0x10]+out+[0x13579bdf],
                source_text=source if label!="starter" else None,
                csr_expected=[(maxvl,0x10),(reduced,0x10),(maxvl,0x10)]))
    print("SAFE95_SUMMARY",json.dumps(records,sort_keys=True))
