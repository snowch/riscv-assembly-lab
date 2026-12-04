// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {readFile,readdir} from "node:fs/promises";
import {test} from "node:test";
import {createHash} from "node:crypto";
const root=new URL("../site/pico2/",import.meta.url),read=path=>readFile(new URL(path,root),"utf8");
const names=["board.svg","computer-a.svg","computer-c.svg","android-direct.svg","android-otg.svg","ios-direct.svg","flash-connect.svg","flash-copy-trip.svg","flash-copy-led.svg","flash-reboot.svg","serial-computer.svg","serial-android.svg","serial-host-computer.svg","serial-host-android.svg","led-result.svg"];
test("Pico drawings are original local accessible SVGs sharing one verified non-wireless board model",async()=>{
  assert.deepEqual((await readdir(new URL("diagrams/",root))).sort(),[...names].sort());
  let board;
  for(const name of names){
    const svg=await read("diagrams/"+name);
    assert.match(svg,/<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 \d+ \d+" role="img" aria-labelledby="title desc">/);
    assert.match(svg,/<title id="title">[^<]+<\/title><desc id="desc">[^<]+<\/desc>/);
    assert.doesNotMatch(svg,/mermaid|<script|<image|href="(?!#)/i);
    const shape=svg.match(/<g id="board">([\s\S]*?)<\/g>/)?.[1];
    assert.ok(shape);assert.equal([...shape.matchAll(/class="pad"/g)].length,40);assert.equal([...shape.matchAll(/class="mount"/g)].length,4);
    const hash=createHash("sha256").update(shape).digest("hex");board??=hash;assert.equal(hash,board,name);
  }
  assert.match(await read("diagrams/board.svg"),/RP2350/);
  assert.match(await read("diagrams/android-otg.svg"),/USB-A female/);
  assert.match(await read("diagrams/flash-copy-trip.svg"),/trip_computer\.uf2/);
  assert.match(await read("diagrams/flash-copy-led.svg"),/pico2_led\.uf2/);
  assert.match(await read("diagrams/led-result.svg"),/No USB serial output/);
});
test("historical guide archive preserves real source/build/downloads and illustrated technical evidence",async()=>{
  const html=await read("trip-archive.html"),source=await read("trip.S");
  const guide=JSON.parse(await readFile(new URL("../content/guides/pico2.json",import.meta.url),"utf8"));
  assert.equal(guide.sections[0].id,"setup");assert.ok(html.indexOf('id="setup"')<html.indexOf('id="download"'));
  assert.equal([...html.matchAll(/<img src="\.\/diagrams\/[^"]+" alt="[^"]+" width="\d+" height="\d+">/g)].length,11);
  assert.equal([...html.matchAll(/<li><div><h3>/g)].length,3);
  assert.equal([...html.matchAll(/class="pico-flow-label"/g)].length,6);
  assert.match(html,/href="\.\/trip_computer\.uf2" download/);assert.match(html,/id="pico-build"/);assert.match(html,/This overwrites the existing firmware/);assert.match(html,/not a captured test/i);assert.match(html,/USB serial app compatibility is separate and not guaranteed/);
  const textarea=html.match(/<textarea id="pico-source"[^>]*>([\s\S]*?)<\/textarea>/)[1];
  assert.equal(textarea.replaceAll("&quot;",'"').replaceAll("&#39;","'").replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&amp;","&"),source);
  const led=await readFile(new URL("../firmware/pico2-led/README.md",import.meta.url),"utf8");assert.match(led,/flash-copy-led\.svg/);assert.match(led,/led-result\.svg/);assert.doesNotMatch(led,/serial-computer\.svg|serial-android\.svg|flash-copy-trip\.svg/);
});

test("canonical optional board setup preserves safe diagrams and current host artifacts without archive task",async()=>{
 const html=await read("index.html");
 assert.match(html,/<h1>Optional Pico 2 board setup<\/h1>/);
 assert.match(html,/href="..\/lessons\/board-led\/"/);
 assert.match(html,/pico2_led\.elf and pico2_led\.uf2/);assert.match(html,/lab\.elf and lab\.uf2/);
 assert.match(html,/This overwrites the existing firmware/);assert.match(html,/physical pin 20/);assert.match(html,/GND physical pin 18/);
 assert.match(html,/disconnect the USB cable/);assert.match(html,/serial-host-computer\.svg/);assert.match(html,/serial-host-android\.svg/);
 assert.match(html,/href="\.\/trip-archive\.html"/);
 assert.doesNotMatch(html,/id="pico-build"|id="pico-source"|href="\.\/trip_computer\.uf2"|href="..\/lessons\/boot-trip-computer/);
});
