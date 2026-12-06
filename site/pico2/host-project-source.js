// Copyright © 2026 Christopher Snow
// The optional board project supplies main itself: no lesson exit reporter.
export function picoHostProjectSource(project,profile){
 if(!['led','usb','multicore'].includes(profile)||!Array.isArray(project?.files))throw new Error('Invalid pinned SDK project profile.');
 const cSources=project.files.filter(f=>/^[A-Za-z0-9_-]+\.c$/.test(f.name)).map(f=>({name:f.name,source:f.source}));
 const assemblySources=project.files.filter(f=>/^[A-Za-z0-9_-]+\.S$/.test(f.name)).map(f=>({name:f.name,source:f.source}));
 if(project.entry!=='main.c'||cSources.length!==1||cSources[0].name!=='main.c')throw new Error('Use the supplied SDK project with current main.c and lab.S.');
 return {hostProfile:profile,cSources,assemblySources,asmSources:[],filename:'main-compiled.s',assemblerRelax:false,linkerRelax:false};
}

export function picoSdkConfig(bundle, profileName){
 const profile=bundle?.profiles?.[profileName];
 if(!profile||!['led','usb','multicore'].includes(profileName))throw new Error('Unsupported pinned SDK profile.');
 return {files:bundle.files,flags:[...profile.flags,`-DPICO_TARGET_NAME="${profileName==='led'?'pico2_led':'lab'}"`,'-march=rv32imac_zicsr_zifencei','-mstrict-align','-ftls-model=local-exec','-ffunction-sections','-fdata-sections'],wrap:profile.wrap};
}
