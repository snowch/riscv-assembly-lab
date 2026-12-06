// Copyright © 2026 Christopher Snow
// One editor and a compact observation remain mounted while optional tools change.
import { placeReferenceAction } from "./reference-layout.js";
export function createUnifiedDock(root, { program, inspector, copy }) {
  const $ = (id) => document.getElementById(id);
  root.classList.add("unified-workbench");
  const outputOnly = root.dataset.referenceShell === "output";
  const tools = document.createElement("button");
  tools.id = "workspace-tools-toggle";
  tools.type = "button";
  tools.textContent = "Tools";
  tools.setAttribute("aria-expanded", "false");
  tools.setAttribute("aria-controls", "workspace-tools-dock");
  root
    .querySelector(".build-toolbar")
    .append(root.querySelector(".workspace-tools"));
  root.querySelector(".workspace-tools").prepend(tools);
  const dock = document.createElement("section");
  dock.id = "workspace-tools-dock";
  dock.setAttribute("aria-label", "Workspace tools");
  dock.hidden = true;
  root.append(dock);
  dock.append(inspector);
  const tablist = inspector.querySelector(".inspection-tabs");
  function addTab(id, title, panel) {
    const tab = document.createElement("button");
    tab.id = "tab-" + id;
    tab.type = "button";
    tab.role = "tab";
    tab.textContent = title;
    tab.setAttribute("aria-controls", panel.id);
    tab.setAttribute("aria-selected", "false");
    tab.tabIndex = -1;
    tablist.append(tab);
    panel.classList.add("inspection-view");
    panel.role = "tabpanel";
    panel.setAttribute("aria-labelledby", tab.id);
    panel.hidden = true;
    inspector.append(panel);
  }
  addTab("program", "Program", program);
  for (const [id, title] of [
    ["setup", "Setup"],
    ["projects", "Projects"],
  ]) {
    const panel = document.createElement("section");
    panel.id = "inspect-" + id;
    addTab(id, title, panel);
  }
  $("inspect-setup").append($("project-setup"));
  $("inspect-projects").append(
    document.querySelector(".project-tools"),
    document.querySelector(".project-origin-row"),
    $("project-message"),
  );
  const bits = $("bit-view");
  if (bits) $("inspect-registers").append(bits);
  const route = root.querySelector(".execution-context");
  if (route) program.prepend(route);
  const observation = root.querySelector(".phone-observation");
  root.querySelector(".workspace").append(observation);
  root.querySelector(".workspace-view-tabs").hidden = true;
  // #76 opt-in only: move the existing controls, never duplicate them.
  // DOM order follows the learner's task: source → action → observation.
  if(root.dataset.referenceShell){
    root.classList.add("reference-workbench");
    const editor=$("source-editor"),header=root.querySelector(".editor-panel .panel-heading"),
      toolbar=root.querySelector(".build-toolbar"),workspace=root.querySelector(".workspace"),
      footer=root.querySelector(".editor-footer"),setup=$("inspect-setup");
    header.querySelector(".tag")?.setAttribute("hidden","");
    const focus=$("focus-source");
    if(focus)header.append(focus);
    header.append(tools);
    if (outputOnly) tools.hidden = true;
    setup.prepend($("expand-editor"),$("fullscreen-workspace"));
    placeReferenceAction(editor,toolbar);
    const liveSummary = $("chapter-live-step");
    if (liveSummary) toolbar.after(liveSummary);
    workspace.after(footer);
    const context=root.querySelector(".workbench-context");
    if(context)footer.prepend(context);
    const bar=root.querySelector(".workbench-bar");
    bar.hidden=true;
    const folding=$("source-folding");
    if(folding)setup.append(folding);
    const draft=$("chapter-draft-controls");
    if(draft){
      if(root.dataset.referenceShell==="result"||$("chapter-manual-breakpoint")){
        workspace.before(draft);
        const manual=$("chapter-manual-breakpoint");
        if(manual)$("inspect-debugger").prepend(manual);
      }else footer.after(draft);
    }
    const independent=$("independent-source-controls");
    if(independent){
      const manual=independent.querySelector('[aria-label="Result breakpoint"]');
      if(manual)$("inspect-debugger").prepend(manual);
      workspace.before(independent);
    }
    const help=root.querySelector(".lab-help");
    if(help)setup.append(help);
    const note=$("snapshot-note");
    toolbar.append(note);
    const encoding=$("add-encoding");
    if(encoding)workspace.after(encoding);
    if (outputOnly) {
      // Keep the common output/status/diagnostic nodes in the workspace,
      // rather than duplicating an inspector or hiding stdout behind Tools.
      const result = document.createElement("section");
      result.className = "panel run-panel reference-output-observation";
      result.setAttribute("aria-labelledby", "inspection-heading");
      inspector.classList.remove("run-panel");
      const heading = inspector.querySelector(".panel-heading");
      $("inspection-heading").textContent = "Output";
      const output = $("inspect-output"), diagnostics = $("inspect-diagnostics");
      for (const panel of [output, diagnostics]) {
        panel.hidden = false;
        panel.removeAttribute("role");
        panel.removeAttribute("aria-labelledby");
        panel.removeAttribute("tabindex");
      }
      const check = document.createElement("p");
      check.id = "opening-check-status";
      check.setAttribute("role", "status");
      const next = document.createElement("p");
      next.id = "hello-next-edit";
      next.hidden = true;
      next.textContent = "Change the message on the .ascii line to Hello, assembly! (keep the quotes and \\n). Predict the output, then run again.";
      const serial = $("serial-log");
      result.append(heading, output, check, next, diagnostics, serial);
      workspace.append(result);
      $("diagnostics").open = false;
    }
  }

  function open(value) {
    if (outputOnly) value = false;
    dock.hidden = !value;
    tools.setAttribute("aria-expanded", String(value));
    root.dataset.toolsOpen = String(value);
    // Keep the disclosure label stable so opening it cannot wrap the toolbar.
    tools.textContent = "Tools";
    window.dispatchEvent(new Event("resize"));
  }
  function select(name, focus = false) {
    if (name === "code" || outputOnly) return;
    open(true);
    const id = name === "inspect" ? "registers" : name;
    const tab = $("tab-" + id);
    if (tab) {
      tab.click();
      if (focus) tab.focus({ preventScroll: true });
    }
  }
  tools.addEventListener("click", () => open(dock.hidden));
  root.addEventListener("workbench:inspect", () => open(true));
  $("tab-setup").addEventListener("click", () => {
    $("project-setup").open = true;
  });
  $("program-edit").addEventListener("click", () => {
    const editor = root.querySelector(".cm-content") ?? $("source");
    editor.focus({ preventScroll: true });
    editor.scrollIntoView({ block: "nearest" });
  });
  $("open-complete-guide").hidden = !$("complete-program-guide");
  open(false);
  return { select, open };
}
