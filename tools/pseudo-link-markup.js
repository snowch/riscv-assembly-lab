// Copyright © 2026 Christopher Snow
export function pseudoLinkMarkup(){
 const buttons=[["first","First LI"],["second","Second LI"],["la","LA"],["call","CALL"]].map(([id,label])=>`<button type="button" disabled data-pseudo-select="${id}" data-label="${label}" aria-pressed="false">${label}</button>`).join("");
 return `<section id="number-observation" class="number-observation pseudo-observation" aria-labelledby="pseudo-heading" tabindex="-1">
 <h2 id="pseudo-heading">Actual source and machine code</h2><p id="pseudo-status" role="status">Start debugging to inspect the current build.</p>
 <div id="pseudo-live" hidden><p id="pseudo-current"></p>
 <div class="pseudo-select" role="group" aria-label="Select a source statement">${buttons}</div><p id="pseudo-mapping" role="status"></p>
 <h3>Linked executable — actual debugger</h3>
 <table role="table" class="pseudo-rows"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">PC</th><th role="columnheader" scope="col">Word · bytes</th><th role="columnheader" scope="col">Instruction</th><th role="columnheader" scope="col">Pause</th></tr></thead><tbody role="rowgroup" id="pseudo-linked-rows"></tbody></table>
 <p id="pseudo-calculation"></p><p id="pseudo-symbol"></p><p id="pseudo-observed" role="status"></p>
 <details id="pseudo-object"><summary>Object before link — not running</summary><p>An object offset is relative to its section, not the final address where the CPU executes. A relocation record tells the linker what to adjust after placing sections and symbols.</p><p id="pseudo-section"></p>
 <table role="table" class="pseudo-rows"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Section offset</th><th role="columnheader" scope="col">Object word · bytes</th><th role="columnheader" scope="col">Relocation · symbol · addend</th><th role="columnheader" scope="col">Linked counterpart</th></tr></thead><tbody role="rowgroup" id="pseudo-object-rows"></tbody></table>
 </details><details><summary>Actual register readings at this pause</summary><table role="table" class="pseudo-rows"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Register</th><th role="columnheader" scope="col">Signed</th><th role="columnheader" scope="col">Hexadecimal</th></tr></thead><tbody role="rowgroup" id="pseudo-registers"></tbody></table><p>Incoming values are not assumed to be initialized.</p></details></div></section>`;
}
