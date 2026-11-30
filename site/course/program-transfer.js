// Copyright © 2026 Christopher Snow
import { completion, setComplete, renderCompletion } from "./home.js";
import { setupCourseNavigation } from "./navigation.js";
setupCourseNavigation();

const lesson = "take-program-outside";
const mark = document.getElementById("lesson-complete");
mark.checked = completion().includes(lesson);
mark.addEventListener("change", () => {
  const saved = setComplete(lesson, mark.checked);
  document.getElementById("transfer-completion-status").textContent = saved
    ? "Your completion mark is saved in this browser."
    : "This mark is tab-only because browser storage is unavailable.";
  renderCompletion();
});
