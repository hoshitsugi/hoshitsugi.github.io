const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(pointer: fine)");

function watchMediaQuery(query, listener) {
  if (typeof query.addEventListener === "function") query.addEventListener("change", listener);
  else query.addListener?.(listener);
}

function segmentText(text, mode, language) {
  if ("Segmenter" in Intl) {
    const granularity = mode === "chars" ? "grapheme" : "word";
    const segmenter = new Intl.Segmenter(language, { granularity });
    const rawSegments = [...segmenter.segment(text)].map(({ segment, isWordLike }) => ({
      text: segment,
      animate: mode === "chars" ? !/^\s+$/.test(segment) : Boolean(isWordLike)
    }));

    if (mode === "chars") return rawSegments;

    const merged = [];
    let prefix = "";
    for (const part of rawSegments) {
      if (/^\s+$/.test(part.text)) {
        if (prefix) {
          merged.push({ text: prefix, animate: true });
          prefix = "";
        }
        merged.push(part);
        continue;
      }

      if (part.animate) {
        const previous = merged.at(-1);
        if (previous?.joinNext) {
          previous.text += `${prefix}${part.text}`;
          delete previous.joinNext;
          prefix = "";
        } else {
          merged.push({ text: `${prefix}${part.text}`, animate: true });
          prefix = "";
        }
        continue;
      }

      const previous = merged.at(-1);
      const isOpening = /^[（(\[【「『]$/.test(part.text);
      const joinsBothSides = /^[-‑–/・]$/.test(part.text);
      if (previous?.animate && !isOpening) {
        previous.text += part.text;
        if (joinsBothSides) previous.joinNext = true;
      } else {
        prefix += part.text;
      }
    }

    if (prefix) merged.push({ text: prefix, animate: true });
    return merged;
  }

  const parts = mode === "chars" ? Array.from(text) : text.split(/(\s+)/);
  return parts.map((part) => ({ text: part, animate: !/^\s+$/.test(part) }));
}

function splitElement(element, replay = false) {
  const text = element.textContent.trim();
  const mode = element.dataset.split === "chars" ? "chars" : "words";
  const language = document.documentElement.lang || "en";
  const wasVisible = element.classList.contains("is-visible");

  element.textContent = "";
  element.setAttribute("aria-label", text);
  if (replay && wasVisible && !reducedMotion.matches) element.classList.remove("is-visible");

  let animationIndex = 0;
  segmentText(text, mode, language).forEach((part) => {
    if (!part.animate) {
      element.append(document.createTextNode(part.text));
      return;
    }

    const clip = document.createElement("span");
    const inner = document.createElement("span");
    clip.className = "split-unit";
    clip.setAttribute("aria-hidden", "true");
    inner.className = "split-unit__inner";
    inner.style.setProperty("--split-index", animationIndex);
    inner.textContent = part.text;
    clip.append(inner);
    element.append(clip);
    animationIndex += 1;
  });

  if (replay && wasVisible) requestAnimationFrame(() => element.classList.add("is-visible"));
}

export function splitText({ replay = false } = {}) {
  document.querySelectorAll("[data-split]").forEach((element) => splitElement(element, replay));
}

function initVisibilityObservers() {
  const targets = [...document.querySelectorAll("[data-reveal], [data-split]")];
  const revealAll = () => targets.forEach((element) => element.classList.add("is-visible"));
  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    revealAll();
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8%", threshold: 0.08 });

  targets.forEach((element) => observer.observe(element));
  watchMediaQuery(reducedMotion, () => {
    if (!reducedMotion.matches) return;
    revealAll();
    observer.disconnect();
  });
}

function initProgress() {
  const sections = [...document.querySelectorAll("[data-progress]")];
  const header = document.querySelector("[data-header]");
  let scheduled = false;

  const measureAndWrite = () => {
    scheduled = false;
    const viewportHeight = window.innerHeight;
    const readings = sections.map((section) => {
      const rect = section.getBoundingClientRect();
      const distance = Math.max(1, rect.height - viewportHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / distance));
      return { section, progress };
    });

    readings.forEach(({ section, progress }) => {
      section.style.setProperty("--progress", progress.toFixed(4));
    });
    header?.classList.toggle("is-scrolled", window.scrollY > 24);
  };

  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(measureAndWrite);
  };

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  schedule();
}

function initMagneticTargets() {
  const resets = [];

  document.querySelectorAll("[data-magnetic]").forEach((target) => {
    let frame = 0;
    let nextX = 0;
    let nextY = 0;
    let bounds = null;

    const write = () => {
      frame = 0;
      target.style.setProperty("--magnetic-x", `${nextX.toFixed(2)}px`);
      target.style.setProperty("--magnetic-y", `${nextY.toFixed(2)}px`);
    };

    target.addEventListener("pointerenter", () => {
      if (reducedMotion.matches || !finePointer.matches) return;
      bounds = target.getBoundingClientRect();
    });

    target.addEventListener("pointermove", (event) => {
      if (reducedMotion.matches || !finePointer.matches) return;
      const rect = bounds ?? target.getBoundingClientRect();
      nextX = (event.clientX - rect.left - rect.width / 2) * 0.08;
      nextY = (event.clientY - rect.top - rect.height / 2) * 0.08;
      target.classList.add("is-magnetic");
      if (!frame) frame = requestAnimationFrame(write);
    });

    target.addEventListener("pointerleave", () => {
      nextX = 0;
      nextY = 0;
      bounds = null;
      target.classList.remove("is-magnetic");
      if (!frame) frame = requestAnimationFrame(write);
    });

    resets.push(() => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      nextX = 0;
      nextY = 0;
      bounds = null;
      target.classList.remove("is-magnetic");
      target.style.setProperty("--magnetic-x", "0px");
      target.style.setProperty("--magnetic-y", "0px");
    });
  });

  const resetAll = () => resets.forEach((reset) => reset());
  watchMediaQuery(reducedMotion, resetAll);
  watchMediaQuery(finePointer, resetAll);
}

function initCursor() {
  const cursor = document.querySelector(".cursor");
  const dot = cursor?.querySelector(".cursor__dot");
  const ring = cursor?.querySelector(".cursor__ring");
  if (!cursor || !dot || !ring) return;

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let currentX = targetX;
  let currentY = targetY;
  let animationFrame = 0;
  let running = false;
  let hasPosition = false;

  const place = (element, x, y) => {
    element.style.transform = `translate3d(${x}px, ${y}px, 0) translate3d(-50%, -50%, 0)`;
  };

  window.addEventListener("pointermove", (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
    place(dot, targetX, targetY);
    if (!hasPosition) {
      currentX = targetX;
      currentY = targetY;
      place(ring, currentX, currentY);
      hasPosition = true;
      cursor.classList.add("has-position");
    }
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => {
    hasPosition = false;
    cursor.classList.remove("has-position", "is-active");
  }, { passive: true });

  document.querySelectorAll("a, button").forEach((target) => {
    target.addEventListener("pointerenter", () => {
      if (running) cursor.classList.add("is-active");
    });
    target.addEventListener("pointerleave", () => cursor.classList.remove("is-active"));
  });

  const render = () => {
    if (!running) return;
    currentX += (targetX - currentX) * 0.46;
    currentY += (targetY - currentY) * 0.46;
    place(ring, currentX, currentY);
    animationFrame = requestAnimationFrame(render);
  };

  const stop = () => {
    running = false;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    cursor.classList.remove("is-active");
    cursor.classList.remove("has-position");
    hasPosition = false;
    document.documentElement.classList.remove("has-custom-cursor");
  };

  const start = () => {
    if (running || reducedMotion.matches || !finePointer.matches || document.hidden) return;
    running = true;
    document.documentElement.classList.add("has-custom-cursor");
    animationFrame = requestAnimationFrame(render);
  };

  const sync = () => {
    if (reducedMotion.matches || !finePointer.matches || document.hidden) stop();
    else start();
  };

  document.addEventListener("visibilitychange", sync);
  watchMediaQuery(reducedMotion, sync);
  watchMediaQuery(finePointer, sync);
  sync();
}

export function initMotion() {
  splitText();
  initVisibilityObservers();
  initProgress();
  initMagneticTargets();
  initCursor();

  document.addEventListener("site:languagechange", () => splitText({ replay: true }));
}
