// Copyright © 2026 Christopher Snow
const nodes = [
  [25,18,128,"Current PC"], [202,18,149,"Instruction memory"], [400,18,126,"Decode"],
  [25,98,110,"Register file"], [176,118,150,"Operand B mux"], [362,98,94,"ALU"],
  [500,98,126,"Data memory"], [710,98,140,"Writeback mux"],
  [25,161,110,"Signed|I immediate"],
  [25,250,145,"Current PC"], [253,251,170,"PC + 4"],
  [25,310,145,"Signed branch|offset"], [253,306,170,"Branch target adder"],
  [25,376,145,"Register file|rs1 and rs2"], [253,376,170,"Equality comparator"],
];
// Named signal ports in the next-PC section repeat signals from the read section.
// Compute routes and candidate selections are independent classes.
const wires = [
  ["pc-fetch","all","M153 39H202"], ["fetch-decode","all","M351 39H400"],
  ["decode-registers","all","M463 60V78H80V98"],
  ["alu-rs1","add load","M135 108H362"],
  ["alu-rs2","add","M135 132H176"], ["alu-offset","load","M135 182H153V152H176"],
  ["alu-mux","add load","M326 139H362"],
  ["alu-out","add load","M456 119H476"],
  ["load-address","load","M476 119H500"], ["load-value","load","M626 119H710"],
  ["alu-value","add","M476 119V182H780V140"],
  ["writeback","add load","M850 119H878V212H13V130H25"],
  ["pc-four-input","all","M170 271H253"],
  ["branch-pc-input","branch","M198 271V320H253"],
  ["branch-offset-input","branch","M170 331H222V336H253"],
  ["branch-operands","branch","M170 397H253"],
  ["branch-control","branch","M423 397H752V352"],
  ["sequential-candidate","sequential","M423 272H674"],
  ["target-candidate","target","M423 327H674"],
  ["sequential-selected","sequential","M674 272H717L790 300"],
  ["target-selected","target","M674 327H717L790 300"],
  ["pc-output","all","M790 300H879"],
];
const controls = ["Operand B mux", "Compute", "Memory read", "Writeback mux", "Register write", "Next-PC mux"];
const labels = [
  [242,100,"rs1"], [156,125,"rs2"],
  [442,203,"Selected register result → register file"],
  [750,238,"Next-PC mux"], [826,288,"Next PC"], [837,318,"to PC"],
  [542,263,"Sequential candidate"], [542,318,"Target candidate"],
  [566,388,"Condition controls mux selection"], [209,389,"rs1, rs2"],
];
export function datapathMarkup(){
  return `<section id="datapath-diagram" aria-label="Conceptual ADD, LD and branch paths">
    <p id="datapath-route"></p>
    <svg class="datapath-wide" viewBox="0 0 900 430" role="img" aria-labelledby="datapath-svg-title">
      <title id="datapath-svg-title">Conceptual single-cycle datapath for ADD, LD, BEQ and BNE</title>
      <desc>Repeated named ports represent the same current PC or register values. The target adder adds the signed branch offset to the current PC. The comparator compares rs1 and rs2, and its condition controls the next-PC mux. Only one candidate becomes the next PC.</desc>
      <defs><marker id="datapath-arrow" markerWidth="9" markerHeight="8" markerUnits="userSpaceOnUse" refX="8" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="context-stroke"/></marker></defs>
      <text class="datapath-lane" x="540" y="34">Follow the highlighted data routes.</text>
      <text class="datapath-lane" x="540" y="52">Named ports repeat the same signal.</text>
      <rect class="datapath-mux" x="674" y="245" width="166" height="107" rx="7"/>
      ${wires.map(([signal,mode,points])=>`<path data-signal="${signal}" data-datapath-wire="${mode}" d="${points}"${["alu-out","sequential-selected","target-selected"].includes(signal)?"":" marker-end=\"url(#datapath-arrow)\""}/>`).join("")}
      <circle class="datapath-junction" cx="198" cy="271" r="3"/>
      <circle class="datapath-junction" cx="476" cy="119" r="3"/>
      <circle class="datapath-junction" cx="790" cy="300" r="3"/>
      ${nodes.map(([x,y,width,name])=>{
        const center=x+width/2, lines=name.split("|");
        const label=lines.map((line,index)=>`<tspan x="${center}" dy="${index?15:0}">${line}</tspan>`).join("");
        return `<g class="datapath-node"><rect x="${x}" y="${y}" width="${width}" height="42" rx="5"/><text x="${center}" y="${y+(lines.length===1?26:18)}" text-anchor="middle">${label}</text></g>`;
      }).join("")}
      ${labels.map(([x,y,label])=>`<text class="datapath-lane" x="${x}" y="${y}" text-anchor="middle">${label}</text>`).join("")}
    </svg>
    <ol class="datapath-narrow" aria-label="Datapath blocks and connections">
      <li data-datapath-block="all"><strong>Read</strong> · Current PC → instruction memory → decode</li>
      <li data-datapath-block="add load"><strong>Writeback</strong> · rs1 and selected operand (rs2 or signed I immediate) → ALU → writeback mux (via memory for LD) → register file</li>
      <li data-datapath-block="all"><strong>Sequential candidate</strong> · Current PC + 4</li>
      <li data-datapath-block="branch"><strong>Branch target</strong> · Current PC + signed branch offset → target adder</li>
      <li data-datapath-block="branch"><strong>Branch control</strong> · Register file rs1 and rs2 → equality comparator → condition controls next-PC mux</li>
      <li data-datapath-block="all"><strong>Selected next PC</strong> · <span data-datapath-next></span> → next-PC mux → PC</li>
    </ol>
    <details><summary>Conceptual control selections</summary>
      <dl class="datapath-controls">${controls.map(name=>`<dt>${name}</dt><dd data-datapath-control></dd>`).join("")}</dl>
    </details>
  </section>`;
}
