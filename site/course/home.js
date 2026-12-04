// Copyright © 2026 Christopher Snow
function preference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function setupTheme() {
  const select = document.getElementById("theme"),
    saved = preference("riscv-assembly-lab:theme");
  const set = (value) => {
    document.documentElement.dataset.theme = value;
    select.value = value;
  };
  if (["light", "dark", "system"].includes(saved)) set(saved);
  select.addEventListener("change", () => {
    set(select.value);
    try {
      localStorage.setItem("riscv-assembly-lab:theme", select.value);
    } catch {}
  });
}
let tabCompletion = null;
export function completion() {
  if (tabCompletion) return [...tabCompletion];
  try {
    const value = JSON.parse(
      preference("riscv-assembly-lab:complete:v1") || "[]",
    );
    return Array.isArray(value)
      ? value.filter((id) => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}
export function setComplete(id, done) {
  const ids = new Set(completion());
  done ? ids.add(id) : ids.delete(id);
  try {
    localStorage.setItem(
      "riscv-assembly-lab:complete:v1",
      JSON.stringify([...ids]),
    );
    tabCompletion = null;
    return true;
  } catch {
    tabCompletion = ids;
    return false;
  }
}
export function renderCompletion() {
  const ids = new Set(completion());
  const catalogue = new Set(), optional = new Set();
  document.querySelectorAll("[data-completion]").forEach((el) => {
    catalogue.add(el.dataset.completion);
    if(el.dataset.optional==="true")optional.add(el.dataset.completion);
    el.hidden = !ids.has(el.dataset.completion);
  });
  const progress = document.getElementById("course-progress");
  if (progress) {
    const count = [...catalogue].filter(id => !optional.has(id)&&ids.has(id)).length;
    const optionalDone=[...optional].filter(id=>ids.has(id)).length;
    progress.textContent = `${catalogue.size-optional.size} lessons · ${count} marked complete in this browser.`+(optional.size?` Optional Chapter XIII: ${optional.size} lessons · ${optionalDone} marked complete.`:"");
  }
}
window.addEventListener("storage", event => {
  if (event.key === "riscv-assembly-lab:complete:v1" || event.key === null)
    renderCompletion();
});
if (
  !document.getElementById("lesson-data") &&
  !document.getElementById("playground-data") &&
  !document.body.classList.contains("hello-page")
) {
  setupTheme();
  renderCompletion();
  const art = document.querySelector(".home-hero-art"),
    choices = document.getElementById("course-contents"),
    hero = document.querySelector(".home-hero");
  if (art && choices && hero) {
    const query = matchMedia("(max-width:650px)"),
      arrange = () => {
        if (query.matches) {
          choices.after(art);
          art.classList.add("after-choices");
        } else {
          hero.append(art);
          art.classList.remove("after-choices");
        }
      };
    arrange();
    query.addEventListener("change", arrange);
  }

  const revealModule = () => {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.matches(".course-module")) return;
    document.getElementById("course-contents").open = true;
    target.open = true;
    target.scrollIntoView({ block: "start" });
  };
  revealModule();
  window.addEventListener("hashchange", revealModule);
}
