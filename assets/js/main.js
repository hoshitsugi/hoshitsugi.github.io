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
initScene();
document.documentElement.classList.remove("is-loading");
