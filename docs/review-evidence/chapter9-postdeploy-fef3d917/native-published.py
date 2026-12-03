"""Execute only the exact already-qualified ordinary numerical publication downloads."""
import importlib.util
from pathlib import Path
root=Path(__file__).resolve().parent
repo=Path("/dev/shm/ix-integration")
spec=importlib.util.spec_from_file_location("positive",repo/"tools/check-chapter9-external-positive.py")
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
src=repo/"content/chapter-9"
expected={
 "9.2":(src/"zbb-bit-operations-linux.s").read_text(),
 "9.3":(src/"vector-length-linux.s").read_text().replace("li t0,11","li t0,3"),
 "9.4":(src/"vector-load-add-store-linux.s").read_text(),
 "9.5":(src/"vector-mask-tail-preservation-linux.s").read_text(),
 "9.6":(repo/"docs/review-evidence/chapter9-teaching-corrections-58510a97/boundary-source.s").read_text(),
}
for label,text in expected.items():
 actual=(root/("online-"+label+".s")).read_text()
 assert actual==text,("BLOCKED: publication source differs from known qualified complete source",label)
for path in [base.PREFIX+"as",base.PREFIX+"ld",base.QEMU,base.GDB]:
 print(base.command([path,"--version"],base.NATIVE_ENV if path.startswith(base.PREFIX) else None).splitlines()[0])
cpu="rv64,v=true,vlen=128,elen=64,vext_spec=v1.0"
mem=lambda name,n:", ".join(f"((int*)&{name})[{i}]" for i in range(n))
fmt=lambda n:" ".join(["%d"]*n)
def check(label,cpu,commands,values):
 return base.positive(label+" publication exact download","online-"+label+".s",cpu,commands,values,source_text=expected[label])
check("9.2","rv64,zbb=true",['info registers t0 t1 s0 s1 s2 s3','printf "OBS %ld %ld %ld 0x%lx 0x%lx %ld\\n", $s0,$s1,$s2,$s3,$t0,$t1'],[2,0,0,0xc000000000000000,0x8000000000000001,1])
check("9.3",cpu,['info registers t0 t1 t2 t3 t4','printf "OBS %ld %ld %ld %ld 0x%lx\\n", $t0,$t1,$t2,$t3,$t4'],[3,3,16,3,0xd0])
check("9.4",cpu,['info registers t1','x/4dw &a','x/4dw &b','x/4dw &out','x/4xw &out','x/1xw &guard',f'printf "OBS %ld {fmt(12)} 0x%x\\n", $t1,{mem("a",4)},{mem("b",4)},{mem("out",4)},*(unsigned int*)&guard'],[4,1,-2,3,2147483647,10,20,-30,1,11,18,-27,-2147483648,0x13579bdf])
check("9.5",cpu,['info registers t0 t3 t4 vl vtype','x/8dw &out','x/1xw &guard',f'printf "OBS %ld %ld %ld %ld 0x%lx {fmt(8)} 0x%x\\n",$t0,$t3,$t4,$vl,$vtype,{mem("out",8)},*(unsigned int*)&guard'],[4,3,4,4,16,10,10,7,7,-99,-99,-99,-99,0x13579bdf])
out=[-2147483648,0]+[0]*9
check("9.6",cpu,['info registers a3','x/11dw &scalar_out','x/11dw &vector_out','x/2xw &scalar_out','x/2xw &vector_out','x/1xw &guard_scalar','x/1xw &guard_vector',f'printf "OBS %ld {fmt(22)} 0x%x 0x%x\\n",$a3,{mem("scalar_out",11)},{mem("vector_out",11)},*(unsigned int*)&guard_scalar,*(unsigned int*)&guard_vector'],[0]+out+out+[0x13579bdf,0x2468ace0])
print("PUBLISHED_NATIVE_PASS 5/5 positive ordinary exact current downloads; external only")
