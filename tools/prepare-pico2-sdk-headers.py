#!/usr/bin/env python3
"""Create a deterministic SDK header/config bundle from actual pinned CMake profiles."""
import argparse
import gzip
import json
import shlex
from pathlib import Path

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--led',type=Path,required=True)
parser.add_argument('--usb',type=Path,required=True)
parser.add_argument('--multicore',type=Path,required=True)
parser.add_argument('--gcc-source',type=Path,required=True)
parser.add_argument('--newlib-include',type=Path,required=True)
parser.add_argument('--output',type=Path,required=True)
args=parser.parse_args()
paths={}; files={};profiles={}
def virtual(folder):
    folder=Path(folder).resolve()
    if folder in paths:return paths[folder]
    name=f'/inc/{len(paths)}';paths[folder]=name
    for file in sorted(folder.rglob('*')):
        if not file.is_file() or file.suffix not in ('.h','.inc'):continue
        source=file.read_text()
        if file.name=='config_autogen.h':
            # CMake generated this one include with its absolute checkout path.
            # Keep the exact Pico 2 header; resolve it through the same SDK include list.
            import re
            source,n=re.subn(r'#include "[^"\n]+/boards/pico2\.h"','#include "boards/pico2.h"',source)
            if n!=1:raise ValueError('Expected the pinned Pico 2 generated config include')
        files[name+'/'+file.relative_to(folder).as_posix()]=source
    return name
for profile,build in [('led',args.led),('usb',args.usb),('multicore',args.multicore)]:
    commands=json.loads((build/'compile_commands.json').read_text()); row=next(c for c in commands if c['file'].endswith('/hardware_gpio/gpio.c'))
    tokens=shlex.split(row['command']); flags=[];i=0
    while i<len(tokens):
        token=tokens[i];i+=1
        if token.startswith('-D') and not token.startswith('-DPICO_TARGET_NAME='):flags.append(token)
        elif token=='-isystem':flags.extend(['-isystem',virtual(tokens[i])]);i+=1
        elif token.startswith('-I'):flags.extend(['-I',virtual(token[2:])])
    flags.extend(['-isystem',virtual(args.gcc_source/'gcc/ginclude'),'-isystem',virtual(args.newlib_include)])
    wrap=[t for t in shlex.split((build/'CMakeFiles/trip_computer.dir/link.txt').read_text()) if '--wrap=' in t]
    # Native driver expresses linker arguments as -Wl,--wrap=NAME.
    wrap=[t.split('--wrap=',1)[1].split(',')[0] for t in wrap]
    profiles[profile]={'flags':flags,'wrap':wrap}
body=json.dumps({'profiles':profiles,'files':sorted(files.items())},ensure_ascii=False,separators=(',',':')).encode()
args.output.write_bytes(gzip.compress(body,compresslevel=9,mtime=0))
print(f'{len(files)} exact headers, {len(paths)} include directories, {len(body)} bytes; output {args.output.stat().st_size}')
