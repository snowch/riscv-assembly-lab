// Copyright © 2026 Christopher Snow
// Lesson-specific preparation and independent reasoning prompts. Existing
// program tasks, source, target contracts and worked cases remain authoritative.
import { escape } from "../site/course/html.js";

export function learningPreparation(review, renderInline) {
  if (!review?.prepare) return "";
  const explanation = renderInline(review.prepare);
  return review.opening
    ? `<p class="learning-preparation">${explanation}</p>`
    : `<details class="learning-preparation"><summary>Instructions and terms used here</summary><p>${explanation}</p></details>`;
}

export function learningCheck(review, renderInline) {
  if (!review?.check) return "";
  const refresher = review.prerequisiteLinks?.length
    ? `<p class="learning-refresher">Need a refresher? ${review.prerequisiteLinks.map(lesson =>
        `<a href="../${escape(lesson.id)}/" aria-label="Review ${escape(lesson.unit)} — ${escape(lesson.title)}">Lesson ${escape(lesson.unit)}</a>`
      ).join(" · ")}</p>`
    : "";
  return `<section class="learning-check" aria-label="Before moving on"><p><strong>Before moving on:</strong> ${renderInline(review.check)}</p>${refresher}</section>`;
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
  // A fresh reasoning check belongs before the learner records completion.
  const completion = '<div class="lesson-completion">';
  const next = '<nav class="lesson-navigation"';
  const transfer = '<fieldset class="transfer-checks">';
  const marker = body.includes(completion) ? completion : body.includes(transfer) ? transfer : next;
  if (review.check) {
    if (!body.includes(marker)) throw new Error("Lesson completion/navigation missing");
    body = body.replace(marker, learningCheck(review, renderInline) + marker);
  }
  return body;
}
