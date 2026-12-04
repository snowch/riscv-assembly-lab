// Copyright © 2026 Christopher Snow
import { setupTheme, renderCompletion, completion, setComplete } from "./home.js";
import { setupCourseNavigation } from "./navigation.js";
import { mountFloatingReference } from "./floating-reference.js";
setupTheme();
setupCourseNavigation();
renderCompletion();
const lesson=JSON.parse(document.getElementById("lesson-data").textContent);
const checkbox=document.getElementById("lesson-complete");
checkbox.checked=completion().includes(lesson.id);
checkbox.addEventListener("change",()=>{setComplete(lesson.id,checkbox.checked);renderCompletion();});
mountFloatingReference(document);
