// Copyright © 2026 Christopher Snow
const nodes = [
  [15,27,96,"PC"], [148,27,148,"Instruction memory"], [336,27,124,"Decode"],
  [555,27,103,"PC + 4"],
  [15,109,111,"Register file"], [170,109,119,"Operand B mux"], [334,109,94,"ALU"],
  [476,109,133,"Data memory"], [672,109,179,"Writeback mux"],
  [15,204,111,"Immediate"], [170,204,119,"Equality|comparator"],
  [334,204,122,"Branch target|adder"], [672,204,179,"Next-PC mux"],
];
const wires = [
  ["all","M111 48H148"], ["all","M296 48H336"],
  ["all","M396 69V80H70V109"], ["all","M63 27V10H608V27"],
  ["add","M126 140H170"], ["add load","M126 120H147V94H381V109"],
  ["load branch","M349 69V87H9V225H15"],
  ["load","M126 220H157V166H230V151"],
  ["add load","M289 130H334"], ["load","M428 130H476"], ["load","M609 130H672"],
  ["add","M428 143H446V178H731V151"], ["add load","M790 151V298H5V139H15"],
  ["branch","M126 147H138V225H170"],
  ["branch","M126 234H153V261H395V246"],
  ["branch","M289 237H303V276H725V246"],
  ["target","M456 225H672"], ["sequential","M658 48H874V217H851"],
  ["all","M851 237H887V330H2V48H15"],
];
const controls = ["Operand B mux", "Compute", "Memory read", "Writeback mux", "Register write", "Next-PC mux"];
export function datapathMarkup(){
  return `<section id="datapath-diagram" aria-label="Conceptual ADD, LD and branch paths">
    <p id="datapath-route"></p>
    <svg class="datapath-wide" viewBox="0 0 896 350" role="img" aria-labelledby="datapath-svg-title">
      <title id="datapath-svg-title">Conceptual single-cycle datapath for ADD, LD, BEQ and BNE</title>
      <defs><marker id="datapath-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="context-stroke"/></marker></defs>
      ${wires.map(([mode,points])=>`<path data-datapath-wire="${mode}" d="${points}" marker-end="url(#datapath-arrow)"/>`).join("")}
      ${nodes.map(([x,y,width,name])=>{
        const center=x+width/2, lines=name.split("|");
        const label=lines.map((line,index)=>`<tspan x="${center}" dy="${index?15:0}">${line}</tspan>`).join("");
        return `<g class="datapath-node"><rect x="${x}" y="${y}" width="${width}" height="42" rx="5"/><text x="${center}" y="${y+(lines.length===1?26:18)}" text-anchor="middle">${label}</text></g>`;
      }).join("")}
      <text class="datapath-lane" x="440" y="292" text-anchor="middle">Selected register result → register file</text>
      <text class="datapath-lane" x="440" y="324" text-anchor="middle">Selected next PC → PC</text>
    </svg>
    <ol class="datapath-narrow" aria-label="Datapath blocks and connections">
      <li data-datapath-block="all"><strong>Read</strong> PC → instruction memory → decode</li>
      <li data-datapath-block="all"><strong>Compute</strong> Register file and immediate → ALU or branch logic</li>
      <li data-datapath-block="add load"><strong>Writeback</strong> ALU or data memory → writeback mux → register file</li>
      <li data-datapath-block="all"><strong>Next PC</strong> PC + 4 or branch target → next-PC mux → PC</li>
    </ol>
    <details><summary>Conceptual control selections</summary>
      <dl class="datapath-controls">${controls.map(name=>`<dt>${name}</dt><dd data-datapath-control></dd>`).join("")}</dl>
    </details>
  </section>`;
}
