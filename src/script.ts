export const CLIENT_SCRIPT = `
(() => {
  "use strict";

  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canObserve = "IntersectionObserver" in window;
  const behavior = reduced ? "auto" : "smooth";

  const progress = document.querySelector("[data-progress]");
  const updateProgress = () => {
    if (!progress) return;
    const max = root.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ")";
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();

  const reveals = Array.from(document.querySelectorAll("[data-reveal]"));
  if (!reduced && canObserve) {
    root.classList.add("reveal-ready");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach((element) => observer.observe(element));
  } else {
    reveals.forEach((element) => element.classList.add("in"));
  }

  const chapters = Array.from(document.querySelectorAll("[data-chapter]"));
  const railLinks = new Map();
  document.querySelectorAll("[data-rail]").forEach((link) => {
    railLinks.set(link.getAttribute("data-rail"), link);
  });

  let activeIndex = -1;
  const setActive = (index) => {
    if (index === activeIndex) return;
    activeIndex = index;
    const activeId = chapters[index] ? chapters[index].id : null;
    railLinks.forEach((link, id) => {
      const on = id === activeId;
      link.classList.toggle("active", on);
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };

  const chapterIndexAt = (offset) => {
    let index = 0;
    chapters.forEach((chapter, i) => {
      if (chapter.getBoundingClientRect().top <= offset) index = i;
    });
    return index;
  };
  const focusOffset = () => window.innerHeight * 0.4;
  const syncActive = () => setActive(chapterIndexAt(focusOffset()));
  window.addEventListener("scroll", syncActive, { passive: true });
  syncActive();

  const go = (index) => {
    const target = chapters[Math.max(0, Math.min(chapters.length - 1, index))];
    if (target) target.scrollIntoView({ behavior, block: "start" });
  };

  const dialog = document.getElementById("shortcuts");
  const openHelp = () => {
    if (dialog && typeof dialog.showModal === "function") dialog.showModal();
  };
  document.querySelectorAll("[data-help]").forEach((button) => {
    button.addEventListener("click", openHelp);
  });
  if (dialog) {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest("input, textarea, select, [contenteditable]")) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (document.querySelector("dialog[open]")) return;

    switch (event.key) {
      case "j":
      case "ArrowDown":
        event.preventDefault();
        go(chapterIndexAt(focusOffset()) + 1);
        break;
      case "k":
      case "ArrowUp":
        event.preventDefault();
        go(chapterIndexAt(focusOffset()) - 1);
        break;
      case "Home":
        event.preventDefault();
        window.scrollTo({ top: 0, behavior });
        break;
      case "End": {
        event.preventDefault();
        const last = chapters[chapters.length - 1];
        if (last) last.scrollIntoView({ behavior, block: "start" });
        break;
      }
      case "?":
        event.preventDefault();
        openHelp();
        break;
      default:
        break;
    }
  });
})();
`;
