// Copyright © 2026 Christopher Snow
// One compact view of the same captured observations, not another runner or
// another model. The detailed lesson observer remains authoritative.
export function renderLiveStepSummary(data=null){
  const root=document.getElementById('chapter-live-step');if(!root)return;
  root.hidden=!data;
  for(const key of ['current','inputs','last','destination','interpretation']){
    const node=root.querySelector('[data-live-step="'+key+'"]');const value=data?.[key]??'';
    if(node.textContent!==value)node.textContent=value;
    node.hidden=!value;
  }
  const productLink=root.querySelector('a[href="#multiply-evidence"]');
  if(productLink){
    productLink.hidden=!data?.product;
    root.querySelector('a[href="#number-observation"]').hidden=Boolean(data?.product);
  }
  const divisionLink=root.querySelector('a[href="#division-evidence"]');
  if(divisionLink){
    divisionLink.hidden=!data?.division;
    root.querySelector('a[href="#number-observation"]').hidden=Boolean(data?.division);
  }
}
export function liveStepSummaryMarkup(mode){
  const jump=mode==="jump";
  return `<section id="chapter-live-step" hidden aria-labelledby="chapter-live-step-heading">
    <h3 id="chapter-live-step-heading">Live machine step</h3>
    <div class="live-step-current"><p data-live-step="current"></p><p data-live-step="inputs"></p></div>
    <div class="live-step-last" aria-live="polite" aria-atomic="true"><p data-live-step="last"></p><p data-live-step="destination"></p></div>
    <p data-live-step="interpretation"></p><a href="${jump ? "#jump-history" : "#number-observation"}">${jump ? "Jump history" : "Detailed actual observations"}</a>${mode==="multiply"?'<a href="#multiply-evidence" hidden>View product halves</a>':mode==="division"?'<a href="#division-evidence" hidden>View quotient and remainder pairs</a>':""}
  </section>`;
}
