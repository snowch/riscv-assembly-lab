// Copyright © 2026 Christopher Snow
// One existing action row, relocated in logical DOM order. No cloned controls.
export function placeReferenceAction(editor, toolbar, footer = null) {
  if(!editor||!toolbar)return;
  (footer??editor).after(toolbar);
}
