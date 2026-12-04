// Copyright © 2026 Christopher Snow. Small uncompressed ZIP writer for source downloads.
const encode = (s) => new TextEncoder().encode(s);
function crc32(bytes) {
  let c = 0xffffffff;
  for (const byte of bytes) {
    c ^= byte;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}
export function sourceZip(files, { comment = "" } = {}) {
  return zipBytes(Object.fromEntries(Object.entries(files).map(([name,source])=>[name,encode(source)])),comment);
}
// Separate build-evidence download, not an importable source project archive.
export function artifactZip(files) {
  return zipBytes(Object.fromEntries(Object.entries(files).map(([name,value])=>{
    if(typeof value==="string")return [name,encode(value)];
    if(value instanceof Uint8Array)return [name,value];
    throw new Error("Invalid build evidence entry.");
  })));
}
function zipBytes(files,comment="") {
  const commentBytes=encode(comment);
  if(commentBytes.length>256)throw new Error("Source archive profile comment is too long.");
  const chunks = [],
    directory = [];
  let position = 0,
    dirSize = 0;
  for (const [name, data] of Object.entries(files)) {
    const filename = encode(name),
      crc = crc32(data);
    const local = new Uint8Array(30 + filename.length),
      v = new DataView(local.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint32(14, crc, true);
    v.setUint32(18, data.length, true);
    v.setUint32(22, data.length, true);
    v.setUint16(26, filename.length, true);
    local.set(filename, 30);
    chunks.push(local, data);
    const central = new Uint8Array(46 + filename.length),
      d = new DataView(central.buffer);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint32(16, crc, true);
    d.setUint32(20, data.length, true);
    d.setUint32(24, data.length, true);
    d.setUint16(28, filename.length, true);
    d.setUint32(42, position, true);
    central.set(filename, 46);
    directory.push(central);
    position += local.length + data.length;
    dirSize += central.length;
  }
  const end = new Uint8Array(22+commentBytes.length),
    e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, directory.length, true);
  e.setUint16(10, directory.length, true);
  e.setUint32(12, dirSize, true);
  e.setUint32(16, position, true);
  e.setUint16(20,commentBytes.length,true);
  end.set(commentBytes,22);
  return new Blob([...chunks, ...directory, end], { type: "application/zip" });
}

// Read exactly the bounded, uncompressed source archives this writer emits.
// Never extract to a filesystem; the caller validates the selected project's
// filename set before replacing any draft.
export async function readSourceZip(blob, { explicitProject = false, hostManifest = null, profileComment = "" } = {}) {
  if (!blob || blob.size < 22 || blob.size > 600000)
    throw new Error("Choose a source ZIP exported by this project (at most 600 KB).");
  const bytes = new Uint8Array(await blob.arrayBuffer()), v = new DataView(bytes.buffer);
  const u16 = p => v.getUint16(p,true), u32 = p => v.getUint32(p,true);
  const comment=encode(profileComment),end=bytes.length-22-comment.length;
  if (end<0||u32(end)!==0x06054b50 || u16(end+4)||u16(end+6)||u16(end+20)!==comment.length||
      comment.some((byte,i)=>bytes[end+22+i]!==byte))
    throw new Error(hostManifest?"Choose a source ZIP exported by this selected host project.":"Expected a plain exported source ZIP.");
  const count=u16(end+10), directory=u32(end+16);
  if ((hostManifest?count!==hostManifest.length:(count<(explicitProject?3:2)||count>(explicitProject?9:8)))||u16(end+8)!==count||directory+u32(end+12)!==end)
    throw new Error("Invalid or unsupported source archive directory.");
  const decode=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}), files=Object.create(null);
  let p=0,d=directory;
  for(let i=0;i<count;i++){
    if(p+30>directory||d+46>end||u32(p)!==0x04034b50||u32(d)!==0x02014b50||
       u16(p+6)||u16(p+8)||u16(p+28)||u16(d+8)||u16(d+10)||u16(d+30)||u16(d+32)||
       u32(d+42)!==p)throw new Error("Only plain, uncompressed exported sources are supported.");
    const n=u16(p+26), size=u32(p+18),start=p+30+n,finish=start+size;
    if(!n||n>80||size>65536||finish>directory||u32(p+22)!==size||
       d+46+n>end||u16(d+28)!==n||u32(d+20)!==size||u32(d+24)!==size||
       u32(d+16)!==u32(p+14))throw new Error("Invalid source archive entry.");
    const name=decode.decode(bytes.subarray(p+30,start));
    if(!(hostManifest?hostManifest.includes(name):explicitProject ? (/^[a-zA-Z0-9_-]+\.(?:s|c|ld)$/.test(name)||name==="project-options.json") : /^[a-zA-Z0-9_-]+\.(?:s|c|ld)$/.test(name))||Object.hasOwn(files,name)||
       decode.decode(bytes.subarray(d+46,d+46+n))!==name)
      throw new Error(hostManifest?"Expected exact unique files from this host project manifest.":explicitProject ? "Expected unique simple .s, .c, .ld files and project-options.json." : "Source filenames must be unique simple .s, .c or .ld names.");
    const data=bytes.subarray(start,finish);
    if(crc32(data)!==u32(p+14))throw new Error("Source archive checksum mismatch.");
    files[name]=decode.decode(data);
    p=finish;d+=46+n;
  }
  if(p!==directory||d!==end)throw new Error("Unexpected bytes in source archive.");
  return files;
}
