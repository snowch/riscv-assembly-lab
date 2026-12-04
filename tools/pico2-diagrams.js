// Copyright © 2026 Christopher Snow. Original simplified instructional drawings.
// Layout reference (non-wireless Pico 2): https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html#layout_non-wireless
// Mechanical dimensions: Raspberry Pi Pico 2 Datasheet, section 3 (51 × 21 mm).
import {writeFile,mkdir} from "node:fs/promises";
const out=new URL("../site/pico2/diagrams/",import.meta.url);
await mkdir(out,{recursive:true});
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const t=(x,y,text,cls="label",anchor="start")=>`<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${esc(text)}</text>`;
const line=(d,cls="wire")=>`<path d="${d}" class="${cls}"/>`;
const panel=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" class="panel"/>`;
const defs=`<defs><style>
  svg{color-scheme:light dark;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--ink:#183431;--muted:#405e58;--paper:#f5f9f8;--panel:#fff;--line:#829b92;--wire:#275d53;--accent:#096e60;--screen:#e3f1eb}
  @media(prefers-color-scheme:dark){svg{--ink:#e0eee8;--muted:#b8ccc4;--paper:#172925;--panel:#20352f;--line:#6d8f83;--wire:#a4dfcd;--accent:#8ae0c4;--screen:#10241d}}
  .label{font-size:17px;font-weight:650;fill:var(--ink)} .small{font-size:15px;fill:var(--ink)} .tiny{font-size:13px;fill:var(--ink)} .muted{font-size:15px;fill:var(--muted)}
  .paper{fill:var(--paper)} .panel{fill:var(--panel);stroke:var(--line);stroke-width:1.4} .screen{fill:var(--screen);stroke:var(--line);stroke-width:1.5}
  .wire{fill:none;stroke:var(--wire);stroke-width:4;stroke-linecap:round;stroke-linejoin:round} .callout{fill:none;stroke:var(--line);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round} .arrow{fill:none;stroke:var(--accent);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .host{fill:var(--panel);stroke:var(--wire);stroke-width:2} .port{fill:var(--paper);stroke:var(--wire);stroke-width:2} .connector{fill:var(--panel);stroke:var(--wire);stroke-width:1.8}
  .board{fill:#176749;stroke:#0b4734;stroke-width:1.5}.pad{fill:#d4ab56;stroke:#8a6526;stroke-width:.5}.mount{fill:#faf5dd;stroke:#ba9142;stroke-width:1.2}.chip{fill:#223f39;stroke:#a9c7b7;stroke-width:1}.usb{fill:#dce4e0;stroke:#61756d;stroke-width:1.2}.button{fill:#f0ebcf;stroke:#655f4b;stroke-width:1}.led{fill:#e7eed3;stroke:#735b27;stroke-width:1}.lit{fill:#f5cb45;stroke:#7b5e1c;stroke-width:1.2}.boardtext{fill:#f0ffeb;font-size:12px;font-weight:700}.brandtext{fill:#f0ffeb;font-size:14px;font-weight:700}
</style>
<g id="board">
 <rect class="board" x="0" y="0" width="84" height="204" rx="3"/>
 ${[0,1].flatMap(side=>Array.from({length:20},(_,i)=>`<rect class="pad" x="${side?77:0}" y="${14+i*9.2}" width="7" height="5.5" rx="1"/><circle cx="${side?80.5:3.5}" cy="${16.75+i*9.2}" r="1.45" fill="#e5efde"/>`)).join("")}
 ${[[16,9],[68,9],[16,193],[68,193]].map(([x,y])=>`<circle class="mount" cx="${x}" cy="${y}" r="4.2"/>`).join("")}
 <rect class="usb" x="27" y="-3" width="30" height="14" rx="2"/><path d="M29 1h26" stroke="#61756d" stroke-width="2"/>
 <rect class="led" x="11" y="20" width="7" height="5" rx="1"/>
 <rect class="button" x="19" y="35" width="17" height="13" rx="2"/><circle cx="27.5" cy="41.5" r="4" fill="#c1bc99"/>
 <rect class="chip" x="28" y="84" width="31" height="31" rx="2"/><rect x="48" y="49" width="15" height="20" rx="1" class="chip"/>
 <rect x="12" y="62" width="13" height="16" rx="2" class="chip"/>
 <path d="M37 199v5m5-5v5m5-5v5" stroke="#d4ab56" stroke-width="2"/>
 <text x="42" y="153" text-anchor="middle" class="brandtext">Pico 2</text>
</g>
<g id="micro-plug"><path class="connector" d="M0 -8h14l5 4v8l-5 4H0z"/><path d="M6 -4h10v8H6" fill="#dce4e0" stroke="#61756d" stroke-width="1"/></g>
<g id="c-plug"><rect class="connector" width="18" height="13" y="-6.5" rx="6.5"/><rect x="2" y="-3" width="13" height="6" rx="3" fill="#dce4e0" stroke="#61756d"/></g>
<g id="a-plug"><rect class="connector" width="20" height="15" y="-7.5" rx="1"/><rect x="2" y="-4.5" width="15" height="9" fill="#dce4e0" stroke="#61756d"/><path d="M6 -2v4m5-4v4" stroke="#61756d" stroke-width="1.5"/></g>
<g id="a-socket"><rect class="port" width="19" height="20" y="-10" rx="2"/><rect x="2" y="-6" width="15" height="12" fill="#61756d"/><path d="M5 2h9" stroke="#dce4e0" stroke-width="3"/></g>
<g id="laptop"><rect x="0" y="0" width="82" height="52" rx="5" class="host"/><rect x="7" y="7" width="68" height="38" class="screen" rx="2"/><path d="M0 52h82l12 7H-12z" class="host"/></g>
<g id="mobile"><rect x="0" y="0" width="73" height="52" rx="8" class="host"/><rect x="8" y="6" width="56" height="40" rx="4" class="screen"/><rect x="73" y="21" width="5" height="10" class="port" rx="2"/></g>
</defs>`;
function svg(w,h,title,description,body){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(description)}</desc>${defs}<rect width="${w}" height="${h}" rx="9" class="paper"/>${body}</svg>\n`;}
const use=(id,transform)=>`<use href="#${id}" transform="${transform}"/>`;
const board=(x,y,scale=1)=>use("board",`translate(${x} ${y}) scale(${scale})`);
const boardSide=(x,y,scale=.58)=>use("board",`translate(${x} ${y}) rotate(-90) scale(${scale})`);
const arrow=(x1,y1,x2,y2)=>line(`M${x1} ${y1} L${x2} ${y2} m-7 -5 7 5 -7 5`,"arrow");
const files={};
files["board.svg"]=svg(400,255,"Identify the non-wireless Raspberry Pi Pico 2","Original simplified top view: Micro-USB B at top edge, LED to left, BOOTSEL button below USB toward left, RP2350 near middle, 20 pins on each long edge.",
  board(158,24)+line("M200 22 H246","callout")+t(252,27,"Micro-USB B")+
  line("M169 46 H115 L108 40 H15","callout")+t(15,33,"On-board LED")+t(15,57,"GP25","small")+
  line("M177 65 H114","callout")+t(13,80,"BOOTSEL")+t(13,103,"button","small")+
  line("M218 120 H250","callout")+t(257,118,"RP2350")+t(257,142,"microcontroller","small")+
  t(200,248,"Pico 2 • non-wireless","label","middle"));
function connection(kind,host,port){
  const mobile=kind!=="computer",hostX=mobile?15:19,hostY=mobile?64:49,portX=mobile?93:108,boardX=283,boardY=113.1;
  const a=port==="USB-A",plug=a?"a-plug":"c-plug";
  return svg(420,170,`${host} with ${port} data cable to Pico 2`,
    `One ${port}-to-Micro-B data cable connects the USB host to the Pico 2 USB device. Both power and data use the same cable.`,
    t(16,24,host)+t(230,47,"Power + data","label","middle")+
    use(mobile?"mobile":"laptop",`translate(${hostX} ${hostY})`)+(mobile?"":`<rect x="101" y="84" width="7" height="12" class="port" rx="${a?0:3.5}"/>`)+
    line(`M${portX+18} 90 H${boardX-19}`)+use(plug,`translate(${portX+1} 90)`)+
    use("micro-plug",`translate(${boardX-19} 90)`)+boardSide(boardX,boardY,.95*0.58)+
    line(`M${portX+8} 99 V115`,"callout")+t(portX+8,133,port+" plug","small","middle")+
    line(`M${boardX-9} 100 V115`,"callout")+t(boardX-9,133,"Micro-B plug","small","middle")+
    t(19,156,"USB host","muted")+t(365,156,"Pico 2","label","middle"));
}
files["computer-a.svg"]=connection("computer","Computer","USB-A");
files["computer-c.svg"]=connection("computer","Computer","USB-C");
files["android-direct.svg"]=connection("mobile","Android phone / tablet","USB-C");
files["ios-direct.svg"]=connection("mobile","USB-C iPhone / iPad","USB-C");
files["android-otg.svg"]=svg(420,204,"Android via USB-C host adapter","USB-C male plug to Android host; adapter ends in a USB-A female socket, accepting the USB-A male plug of a USB-A-to-Micro-B data cable. Micro-B male plugs into the Pico 2.",
  t(16,24,"Android phone / tablet")+t(222,49,"Power + data","label","middle")+
  use("mobile","translate(8 61)")+use("c-plug","translate(86 87)")+line("M104 87 H114")+
  panel(114,73,42,28)+t(135,93,"OTG","small","middle")+use("a-socket","translate(156 87)")+
  use("a-plug","translate(175 87)")+line("M195 87 H264")+use("micro-plug","translate(264 87)")+boardSide(283,110.1,.55)+
  line("M96 96 V127 H72","callout")+t(72,144,"USB-C male","small","middle")+
  line("M165 98 V149 H143","callout")+t(143,166,"USB-A female","small","middle")+
  line("M188 95 V149 H223","callout")+t(223,187,"USB-A male","small","middle")+
  line("M274 96 V126","callout")+t(274,143,"Micro-B male","small","middle")+
  t(374,151,"Pico 2","label","middle"));
files["flash-connect.svg"]=svg(400,210,"Hold BOOTSEL while connecting the previously disconnected board","The Pico 2 starts disconnected. Hold the BOOTSEL button shown on the board while plugging the Micro-B data cable in. Release when the RP2350 volume appears.",
  board(251,42,.72)+line("M17 23 H110 V7 H281")+use("micro-plug","translate(281 7) rotate(90)")+
  line("M281 27 V36 m-4 -5 4 5 4 -5","arrow")+t(16,58,"1. Disconnect first")+t(16,86,"Hold BOOTSEL")+
  line("M158 89 H215 L264 72","callout")+'<circle cx="271" cy="72" r="10" fill="none" stroke="#ba9142" stroke-width="3"/>'+
  t(16,118,"Connect data cable","small")+t(16,143,"Release on RP2350","small")+t(16,163,"volume","small")+t(311,202,"Pico 2","label","middle"));
function copy(name){return svg(400,150,"Copy "+name+" to RP2350","Illustration of a file manager and RP2350 mass-storage volume. Copying the UF2 overwrites the existing firmware.",
  panel(9,15,168,88)+t(22,37,"File manager")+line("M22 45 H164","callout")+
  '<path d="M80 51h18l7 7v18H80z" class="screen"/>'+t(93,94,name,"tiny","middle")+
  arrow(188,64,222,64)+panel(232,15,159,88)+t(311,38,"RP2350","label","middle")+
  '<rect x="259" y="52" width="105" height="35" rx="5" class="screen"/>'+t(312,74,"Copy UF2","small","middle")+
  t(200,132,"Overwrites existing firmware","label","middle"));}
files["flash-copy-trip.svg"]=copy("trip_computer.uf2");
files["flash-copy-led.svg"]=copy("pico2_led.uf2");
files["flash-reboot.svg"]=svg(400,145,"Board restarts and RP2350 volume disappears","The same USB data cable stays connected. The volume disappears as the Pico 2 restarts and the installed firmware runs.",
  panel(9,18,141,83)+t(79,42,"File manager","label","middle")+t(79,68,"RP2350 absent","small","middle")+
  line("M150 79 H270")+use("micro-plug","translate(270 79)")+boardSide(289,100,.50)+
  t(203,60,"Same cable","small","middle")+t(341,120,"Firmware runs","small","middle")+t(79,124,"Volume gone","muted","middle"));
function serial(mobile,hostOnly=false){return svg(400,177,mobile?"Expected USB CDC serial output on Android":"Expected USB CDC serial output on a computer",hostOnly?"Illustration, not captured hardware output. The same USB cable connects the running Pico 2 to a USB CDC terminal on the host. Calculate expected text for your current selected source.":"Illustration, not captured hardware output. The same USB cable connects the running Pico 2 to a USB CDC terminal on the host. Expected trip total is 42 km.",
  panel(8,11,242,124)+t(20,35,mobile?"Android terminal":"Computer terminal")+t(20,57,mobile?"USB access · DTR if needed":"COMx / ttyACM0 / usbmodem","tiny")+
  '<rect x="19" y="68" width="219" height="54" rx="4" class="screen"/>'+t(29,87,"Expected output","tiny")+t(29,108,hostOnly?"Your expected line":"Trip total: 42 km","label")+
  line("M250 90 H275")+use("micro-plug","translate(275 90)")+boardSide(294,110.6,.49)+
  t(200,159,"USB CDC serial · same cable","small","middle"));}
files["serial-computer.svg"]=serial(false);files["serial-android.svg"]=serial(true);
files["serial-host-computer.svg"]=serial(false,true);files["serial-host-android.svg"]=serial(true,true);
files["led-result.svg"]=svg(400,180,"Expected steady on-board LED","Illustration only. After copying pico2_led.uf2 to a non-wireless Pico 2, expect the on-board LED to remain lit. No USB serial output is expected.",
  board(249,16,.74)+'<circle class="lit" cx="259.7" cy="32.7" r="6"/>'+
  t(15,46,"Expected LED lit")+line("M168 40 H222 L253 33","callout")+t(15,77,"Steady illumination","small")+t(15,101,"No USB serial output","small")+t(15,126,"Not a captured test","muted"));
for(const [file,contents] of Object.entries(files))await writeFile(new URL(file,out),contents);
console.log("Wrote",Object.keys(files).length,"Pico 2 original instructional SVGs.");
