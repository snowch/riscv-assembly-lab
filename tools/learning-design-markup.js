// Copyright © 2026 Christopher Snow
// Lesson-specific preparation. Existing
// program tasks, source, target contracts and worked cases remain authoritative.
export function learningPreparation(review, renderInline) {
  if (!review?.prepare) return "";
  const explanation = renderInline(review.prepare);
  return review.opening
    ? `<p class="learning-preparation">${explanation}</p>`
    : `<details class="learning-preparation"><summary>Instructions and terms used here</summary><p>${explanation}</p></details>`;
}

export function applyLearningDesign(body, review, renderInline) {
  if (!review) return body;
  // Keep the existing lesson purpose first. Teach new terms immediately
  // before the first action, or after the introduction of specialised pages.
  if (review.prepare) {
    const preparation = learningPreparation(review, renderInline);
    const task = '<p class="reference-first-action">';
    if (body.includes(task)) {
      body = body.replace(task, preparation + task);
    } else {
      const heading = body.indexOf("</h1>");
      const introEnd = body.indexOf("</div>", heading);
      if (heading < 0 || introEnd < 0) throw new Error("Lesson introduction missing");
      body = body.slice(0, introEnd + 6) + preparation + body.slice(introEnd + 6);
    }
  }
  return body;
}
