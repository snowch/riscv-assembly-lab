// Copyright © 2026 Christopher Snow
import {readFile} from "node:fs/promises";
import http from "node:http";
import path from "node:path";
export async function packagedRelease(context){
  const root=path.resolve(".build/site"),mime={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
  const server=http.createServer(async(req,res)=>{
    try{const pathname=new URL(req.url,"http://local").pathname,file=pathname.endsWith("/")?pathname+"index.html":pathname;
      res.setHeader("Content-Type",mime[path.extname(file)]??"application/octet-stream");res.end(await readFile(path.join(root,file)));
    }catch{res.statusCode=404;res.end();}
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  await context.addInitScript(()=>localStorage.setItem("riscv-assembly-lab:runner-intro:1","1"));
  return {base:"http://127.0.0.1:"+server.address().port,close:async()=>{await context.setOffline(false);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}};
}
