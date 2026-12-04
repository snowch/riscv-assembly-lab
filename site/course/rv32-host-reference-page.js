// Copyright © 2026 Christopher Snow
import {setupTheme,completion,setComplete,renderCompletion} from "./home.js";
import {setupCourseNavigation} from "./navigation.js";
setupTheme();setupCourseNavigation();renderCompletion();
const id="rv32-sum",mark=document.getElementById("lesson-complete");
mark.checked=completion().includes(id);
mark.addEventListener("change",()=>{
 const saved=setComplete(id,mark.checked);
 document.getElementById("transfer-completion-status").textContent=saved?"Your completion mark is saved in this browser.":"This mark is tab-only because browser storage is unavailable.";
 renderCompletion();
});
