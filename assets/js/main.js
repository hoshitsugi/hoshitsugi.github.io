import { initI18n } from "./i18n.js";
import { initMotion } from "./motion.js";
import { initScene } from "./scene.js";

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const syncMotionPreference = () => {
  document.documentElement.classList.toggle("reduced-motion", motionPreference.matches);
};

document.documentElement.classList.add("is-loading");
syncMotionPreference();
if (typeof motionPreference.addEventListener === "function") {
  motionPreference.addEventListener("change", syncMotionPreference);
} else {
  motionPreference.addListener?.(syncMotionPreference);
}
initI18n();
initMotion();
document.documentElement.classList.remove("is-loading");

// Let the translated, split text complete one layout pass before the scene
// measures section anchors. The WebGL layer fades in over the CSS fallback.
requestAnimationFrame(() => {
  requestAnimationFrame(initScene);
});
