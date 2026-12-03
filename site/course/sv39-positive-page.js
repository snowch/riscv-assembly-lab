// Copyright © 2026 Christopher Snow
import {setupTheme,renderCompletion,completion,setComplete} from "./home.js";
import {setupCourseNavigation} from "./navigation.js";
import {mountPositiveWalk} from "./sv39-positive-reference.js";
setupTheme();setupCourseNavigation();renderCompletion();
const lesson=JSON.parse(document.getElementById("lesson-data").textContent),done=document.getElementById("lesson-complete");
done.checked=completion().includes(lesson.id);
done.addEventListener("change",()=>{setComplete(lesson.id,done.checked);renderCompletion();});
mountPositiveWalk(document.getElementById("sv39-model"),lesson.model);
