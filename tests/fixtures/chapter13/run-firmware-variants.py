#!/usr/bin/env python3
"""Fresh complete source project variants, actual SDK builds and ELF/UF2 comparison."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib
import os
import shutil
import subprocess
import sys

root=Path(__file__).resolve().parents[3]
sdk,toolchain,picotool,cmake,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
cases=[]
def variant(id,name,file,old,new):
    cases.append((id,name,file,old,new))
variant('board-led','off','main.c','gpio_put(PICO_DEFAULT_LED_PIN, 1)','gpio_put(PICO_DEFAULT_LED_PIN, 0)')
for label,vals in [('neg','-1'),('max','INT32_MAX,1'),('min','INT32_MIN,-1'),('fresh','5,-2,9')]:
    variant('rv32-sum',label,'main.c','-3,7,2',vals)
variant('rv32-sum','empty','main.c','sum32(values,sizeof(values)/sizeof(values[0]))','sum32(0,0)')
for n in [100,500,1000]:
    variant('gpio-blink',str(n),'main.c','pulse(250); board_delay(250)',f'pulse({n}); board_delay({n})')
for n in [10,50]:
    variant('button-polling',str(n),'lab.S','li a0,20',f'li a0,{n}')
for n in [20,300]:
    variant('peripheral-call',str(n),'main.c','pulse(100)',f'pulse({n})')
for n in [100,500,1000]:
    variant('timer-blink',str(n),'main.c','add_repeating_timer_ms(250',f'add_repeating_timer_ms({n}')
variant('combined-events','gate100000','main.c','now-last_us<50000','now-last_us<100000')
for n in [0,1,5]:
    variant('multicore-counter',str(n),'main.c','#define COUNT 1000u',f'#define COUNT {n}u')

def build(case):
    id,name,file,old,new=case
    tag=id+'-'+name
    dest=out/(tag+'-source')
    build_dir=out/(tag+'-build')
    shutil.copytree(root/'content/chapter-13'/id,dest)
    path=dest/file
    src=path.read_text();assert src.count(old)==1,(tag,old)
    path.write_text(src.replace(old,new))
    env={**os.environ,'PICO_CMAKE':str(cmake),'PICO_BUILD_JOBS':'2'}
    with (out/(tag+'.log')).open('w') as log:
        subprocess.run([dest/'build.sh',sdk,toolchain,picotool,build_dir],cwd=dest,env=env,check=True,stdout=log,stderr=subprocess.STDOUT)
    prefix='pico2_led' if id=='board-led' else 'lab'
    check=subprocess.check_output([sys.executable,Path(__file__).with_name('verify-firmware.py'),build_dir/(prefix+'.elf'),build_dir/(prefix+'.uf2'),toolchain,picotool/'picotool'],text=True)
    return f"{tag} editSHA={hashlib.sha256(path.read_bytes()).hexdigest()} {check.strip()}"

with ThreadPoolExecutor(max_workers=2) as pool:
    for line in pool.map(build,cases):
        print(line,flush=True)
