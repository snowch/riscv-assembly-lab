// Copyright © 2026 Christopher Snow
import {escape} from "../site/course/html.js";
const inline=value=>escape(value).replace(/`([^`]+)`/g,"<code>$1</code>");
const paragraphs=values=>(values??[]).map(value=>`<p>${inline(value)}</p>`).join("");
const links=values=>(values??[]).map(({href,label})=>`<p><a href="${escape(href)}">${escape(label)}</a></p>`).join("");
const figure=({file,alt,caption,width,height})=>`<figure class="pico-figure"><img src="./diagrams/${escape(file)}" alt="${escape(alt)}" width="${width}" height="${height}"><figcaption>${inline(caption)}</figcaption></figure>`;
const text=block=>`<div>${block.heading?`<h3>${escape(block.heading)}</h3>`:""}${paragraphs(block.paragraphs)}${links(block.links)}</div>`;
export function picoIllustrations(blocks=[]){
 return blocks.map(block=>{
  switch(block.type){
   case "text":return `${block.heading?`<h3>${escape(block.heading)}</h3>`:""}${paragraphs(block.paragraphs)}${links(block.links)}`;
   case "split":return `<div class="pico-split${block.compat?" pico-compat":""}">${block.imageFirst?figure(block.figure)+text(block):text(block)+figure(block.figure)}</div>`;
   case "pair":return `<div class="pico-pair">${block.figures.map(figure).join("")}</div>`;
   case "steps":return `<ol class="pico-steps" role="list">${block.steps.map(step=>`<li><div><h3>${escape(step.heading)}</h3>${paragraphs(step.paragraphs)}${step.warning?`<p class="pico-warning"><strong>${escape(step.warning)}</strong></p>`:""}</div>${figure(step.figure)}</li>`).join("")}</ol>`;
   case "flow":return `<h3>${escape(block.heading)}</h3>${paragraphs(block.paragraphs)}<ol class="pico-flow" role="list" aria-label="From browser source to physical firmware">${block.stages.map((stage,index)=>`<li><span class="pico-flow-label">${escape(stage.location)}</span><strong>${escape(stage.title)}</strong><span>${escape(stage.description)}</span>${index<block.stages.length-1?'<span class="pico-flow-arrow" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14" focusable="false"><path d="M1 7h11M8 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>':""}</li>`).join("")}</ol>${paragraphs(block.after)}`;
   default:throw new Error("Unknown Pico guide illustration block: "+block.type);
  }
 }).join("\n");
}
