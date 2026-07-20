import { initHomeI18n } from "./home-i18n.js";
import { initHomeScene } from "./home-scene.js";

document.documentElement.classList.add("js");

function initReveals() {
  const elements = [...document.querySelectorAll("[data-reveal]")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -10%", threshold: 0.08 });

  elements.forEach((element, index) => {
    element.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
    observer.observe(element);
  });
}

function initHeader() {
  const header = document.querySelector("[data-header]");
  if (!header) return;
  const update = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
  window.addEventListener("scroll", update, { passive: true });
  update();
}

function initProjectHover() {
  const project = document.querySelector(".featured-project");
  if (!project || !window.matchMedia("(pointer: fine)").matches) return;

  project.addEventListener("pointermove", (event) => {
    const bounds = project.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    project.style.setProperty("--project-x", `${x * 10}px`);
    project.style.setProperty("--project-y", `${y * 6}px`);
  });

  project.addEventListener("pointerleave", () => {
    project.style.setProperty("--project-x", "0px");
    project.style.setProperty("--project-y", "0px");
  });
}

initHomeI18n();
initHeader();
initReveals();
initProjectHover();
initHomeScene();
