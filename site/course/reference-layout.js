// Copyright © 2026 Christopher Snow
// One existing action row, relocated in logical DOM order. No cloned controls.
export function placeReferenceAction(editor, toolbar, footer = null) {
  if(!editor||!toolbar)return;
  (footer??editor).after(toolbar);
}

// Keep the learner's action and genuine result in the same viewport. Scroll
// only as far as necessary; never scroll the editor's internal document here.
export function revealReferenceFeedback(action, result, editor) {
  if (!action || !result || !action.getClientRects().length || !result.getClientRects().length) return;
  const a = action.getBoundingClientRect(), r = result.getBoundingClientRect();
  const e = editor?.getBoundingClientRect();
  const margin = 8;
  const coreTop = Math.min(a.top, r.top), bottom = Math.max(a.bottom, r.bottom);
  const sourceTop = e ? Math.min(coreTop, e.bottom - Math.min(80,e.height)) : coreTop;
  const top = bottom - sourceTop <= innerHeight - 2 * margin ? sourceTop : coreTop;
  if (bottom - top > innerHeight - 2 * margin) return;
  const delta = top < margin ? top - margin : bottom > innerHeight - margin ? bottom - innerHeight + margin : 0;
  if (delta) window.scrollBy({top:delta,behavior:"instant"});
}
