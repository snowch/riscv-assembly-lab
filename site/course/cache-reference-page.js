// Copyright © 2026 Christopher Snow
import { setupTheme, renderCompletion, completion, setComplete } from "./home.js";
import { setupCourseNavigation } from "./navigation.js";
import { mountPerformanceReference } from "./performance-reference.js";
setupTheme();
setupCourseNavigation();
renderCompletion();
const checkbox = document.getElementById("lesson-complete");
checkbox.checked = completion().includes("cache-mapping-lru");
checkbox.addEventListener("change", () => {
  setComplete("cache-mapping-lru", checkbox.checked);
  renderCompletion();
});
mountPerformanceReference();
