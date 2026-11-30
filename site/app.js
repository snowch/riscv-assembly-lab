// Copyright © 2026 Christopher Snow
import { completion, setComplete, renderCompletion } from "./course/home.js";
import { setupCourseNavigation } from "./course/navigation.js";
import { mountWorkbench } from "./workbench.js";
import { placeReferenceAction, revealReferenceFeedback } from "./course/reference-layout.js";

const lesson = "hello-world";
const check = document.getElementById("opening-check-status");
let completed = completion().includes(lesson);

function showCompletion(saved) {
  check.textContent = saved
    ? "Practical check complete. Saved in this browser."
    : "Practical check complete for this tab.";
}

const editorFooter = document.querySelector(".editor-footer");
placeReferenceAction(document.getElementById("source-editor"), document.querySelector(".build-toolbar"));
document.getElementById("workbench").after(editorFooter);
setupCourseNavigation();
renderCompletion();
if (completed) showCompletion(true);
await mountWorkbench({
  showRunnerIntro: false,
  onComplete(output, builtSource) {
    if (document.getElementById("source").value === builtSource) requestAnimationFrame(() => {
      if (document.getElementById("source").value === builtSource)
        revealReferenceFeedback(document.getElementById("run"), document.getElementById("console"), document.getElementById("source-editor"));
    });
    if (completed || output !== "Assembly works!\n") return;
    if (document.getElementById("source").value !== builtSource) return;
    completed = true;
    showCompletion(setComplete(lesson, true));
    renderCompletion();
  },
});
