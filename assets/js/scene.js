import * as THREE from "../vendor/three/three.module.min.js";
import { buildChamber } from "./scene/chamber.js";
import { buildCard, buildPhone, buildReader } from "./scene/device-models.js";
import { buildMaterials, clamp, glowTexture } from "./scene/primitives.js";
import { buildSignal } from "./scene/signal-system.js";
import { interpolateArray, stageSample, STAGES } from "./scene/timeline.js";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const mobileViewport = window.matchMedia("(max-width: 760px)");
const finePointer = window.matchMedia("(pointer: fine)");

export function initScene() {
  const canvas = document.querySelector("#signal-canvas");
  if (!canvas) return;
  const initialScroll = window.scrollY;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !mobileViewport.matches,
      alpha: false,
      powerPreference: "high-performance"
    });
  } catch (error) {
    console.info("WebGL scene unavailable; using the CSS fallback.", error);
    document.documentElement.classList.add("webgl-fallback");
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050608);
  scene.fog = new THREE.FogExp2(0x050608, mobileViewport.matches ? 0.047 : 0.034);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 70);
  const rig = new THREE.Group();
  const materials = buildMaterials();
  const glow = glowTexture();
  const phoneParts = buildPhone(materials, glow);
  const card = buildCard(materials, glow);
  const readerParts = buildReader(materials, glow);
  const signal = buildSignal(materials, glow);
  const chamberParts = buildChamber();

  rig.add(
    phoneParts.phone,
    card,
    readerParts.reader,
    signal.guide,
    signal.packets,
    signal.pulse,
    signal.field,
    ...signal.cardWaves,
    ...signal.readerWaves
  );
  scene.add(chamberParts.chamber, rig);

  phoneParts.phone.position.set(0, 0, 0);
  card.position.set(-3.45, 0.72, 0.58);
  card.rotation.set(-0.08, 0.55, 0.18);
  readerParts.reader.position.set(3.28, -1.18, 0.14);
  readerParts.reader.rotation.set(-0.24, 0.15, -0.16);

  scene.add(new THREE.HemisphereLight(0xd9e4ec, 0x16100c, 1.25));
  const keyLight = new THREE.SpotLight(0xf0e5c8, 620, 30, 0.52, 0.72, 1.35);
  keyLight.position.set(-4.5, 7.5, 9);
  keyLight.target.position.set(1.2, 0, 0);
  keyLight.castShadow = !mobileViewport.matches;
  if (keyLight.castShadow) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0002;
  }
  scene.add(keyLight, keyLight.target);

  const copperLight = new THREE.PointLight(0xd77c36, 95, 15, 1.7);
  copperLight.position.set(1.2, 0.6, 4.2);
  const rimLight = new THREE.PointLight(0x6e9cb2, 72, 18, 1.8);
  rimLight.position.set(5.2, 2.5, -1.8);
  const floorLight = new THREE.PointLight(0xc2a469, 42, 12, 2);
  floorLight.position.set(0, -3.1, 2.3);
  scene.add(copperLight, rimLight, floorLight);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !mobileViewport.matches;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x050608, 1);

  const readout = document.querySelector("[data-scene-readout]");
  const indexReadout = document.querySelector("[data-scene-index]");
  const stageElements = STAGES.map((stage) => (
    document.querySelector('[data-scene-stage="' + stage.key + '"]')
  ));
  const stageAnchors = new Array(STAGES.length).fill(0);
  const basePosition = new THREE.Vector3();
  const cameraLocal = new THREE.Vector3();
  const lookLocal = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();
  const targetRotation = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(2, 2);
  const currentPointer = new THREE.Vector2();

  let targetScroll = initialScroll;
  let currentScroll = targetScroll;
  let currentStage = -1;
  let animationFrame = 0;
  let running = false;

  const measureStages = () => {
    stageElements.forEach((element, index) => {
      if (!element) {
        stageAnchors[index] = index === 0 ? 0 : stageAnchors[index - 1] + window.innerHeight;
        return;
      }
      const lead = index === 0 ? 0 : Math.min(element.offsetHeight * 0.22, window.innerHeight * 0.58);
      stageAnchors[index] = element.offsetTop + lead;
    });
  };

  const setStageReadout = (index) => {
    if (index === currentStage) return;
    currentStage = index;
    document.documentElement.dataset.sceneStage = STAGES[index].key;
    if (readout) readout.textContent = STAGES[index].readout;
    if (indexReadout) indexReadout.textContent = String(index).padStart(2, "0");
  };

  const updatePackets = (elapsed, strength) => {
    for (let index = 0; index < signal.packetCount; index += 1) {
      const lane = index / signal.packetCount;
      const travel = reducedMotion.matches
        ? lane
        : (lane * 1.26 + elapsed * 0.085) % 1;
      signal.path.getPointAt(travel, signal.point);
      signal.path.getTangentAt(travel, signal.tangent);
      signal.dummy.position.copy(signal.point);
      signal.dummy.lookAt(signal.point.clone().add(signal.tangent));
      const envelope = Math.sin(Math.PI * clamp(travel)) * strength;
      const size = 0.42 + envelope * (0.42 + (index % 5) * 0.055);
      signal.dummy.scale.set(size, size, 0.65 + strength * 0.72);
      signal.dummy.updateMatrix();
      signal.packets.setMatrixAt(index, signal.dummy.matrix);
    }
    signal.packets.instanceMatrix.needsUpdate = true;

    const pulseTravel = reducedMotion.matches ? 0.66 : (elapsed * 0.14) % 1;
    signal.path.getPointAt(pulseTravel, signal.pulse.position);
    signal.pulse.material.opacity = 0.28 + strength * 0.62;
    signal.pulse.scale.setScalar(0.72 + strength * 0.55);
  };

  const updateWaves = (elapsed, strength) => {
    signal.cardWaves.forEach((wave, index) => {
      const phase = reducedMotion.matches ? (index + 1) / 5 : (elapsed * 0.42 + index / 4) % 1;
      const scale = 0.55 + phase * 2.2;
      wave.scale.setScalar(scale);
      wave.material.opacity = (1 - phase) * strength * 0.42;
    });
    signal.readerWaves.forEach((wave, index) => {
      const phase = reducedMotion.matches ? (index + 0.5) / 5 : (elapsed * 0.36 + index / 4) % 1;
      const scale = 0.45 + phase * 2.05;
      wave.scale.setScalar(scale);
      wave.material.opacity = (1 - phase) * strength * 0.5;
    });
  };

  const updateHover = (activeIndex) => {
    let hoveredLayer = "";
    if (finePointer.matches && activeIndex === 2 && !reducedMotion.matches) {
      raycaster.setFromCamera(currentPointer, camera);
      const intersections = raycaster.intersectObjects(phoneParts.interactive, false);
      hoveredLayer = intersections[0]?.object?.userData?.layer || "";
      if (!hoveredLayer && intersections[0]?.object === phoneParts.interactive[1]) {
        hoveredLayer = "backend";
      }
    }
    const appTarget = hoveredLayer === "app" ? 2.4 : 0.68;
    const boardTarget = hoveredLayer === "backend" ? 2.2 : 0.7;
    phoneParts.appPlateMaterial.emissiveIntensity += (
      appTarget - phoneParts.appPlateMaterial.emissiveIntensity
    ) * 0.08;
    phoneParts.boardMaterial.emissiveIntensity += (
      boardTarget - phoneParts.boardMaterial.emissiveIntensity
    ) * 0.08;
    document.documentElement.classList.toggle("scene-layer-hover", Boolean(hoveredLayer));
  };

  const updateComposition = (elapsed, animate) => {
    const marker = currentScroll + window.innerHeight * 0.42;
    const sample = stageSample(stageAnchors, marker);
    const from = STAGES[sample.from];
    const to = STAGES[sample.to];
    const amount = sample.mix;
    const activeIndex = amount < 0.5 ? sample.from : sample.to;
    setStageReadout(activeIndex);

    basePosition.set(
      mobileViewport.matches ? 0.5 : 2.05,
      mobileViewport.matches ? 1.25 : 0,
      0
    );
    rig.position.copy(basePosition);

    interpolateArray(from.camera, to.camera, amount, cameraLocal);
    interpolateArray(from.look, to.look, amount, lookLocal);
    interpolateArray(from.rotation, to.rotation, amount, targetRotation);

    if (mobileViewport.matches) {
      cameraLocal.z += 3.2;
      cameraLocal.y += 0.2;
    }
    camera.position.copy(basePosition).add(cameraLocal);
    camera.position.x += currentPointer.x * (mobileViewport.matches ? 0 : 0.28);
    camera.position.y += currentPointer.y * (mobileViewport.matches ? 0 : 0.18);
    cameraTarget.copy(basePosition).add(lookLocal);
    camera.lookAt(cameraTarget);

    rig.rotation.set(
      targetRotation.x + (animate ? Math.sin(elapsed * 0.22) * 0.012 : 0),
      targetRotation.y + currentPointer.x * 0.045,
      targetRotation.z - currentPointer.y * 0.018
    );

    const stageScale = THREE.MathUtils.lerp(from.scale, to.scale, amount);
    rig.scale.setScalar(stageScale * (mobileViewport.matches ? 0.86 : 1));

    const explosion = THREE.MathUtils.lerp(from.explosion, to.explosion, amount);
    const approach = THREE.MathUtils.lerp(from.approach, to.approach, amount);
    const signalStrength = THREE.MathUtils.lerp(from.signal, to.signal, amount);
    const veil = THREE.MathUtils.lerp(from.veil, to.veil, amount);
    document.documentElement.style.setProperty("--scene-veil", veil.toFixed(3));

    phoneParts.appLayer.position.set(0.42 * explosion, 0.12 * explosion, 2.25 * explosion);
    phoneParts.coilLayer.position.set(0.06 * explosion, 0, 0.88 * explosion);
    phoneParts.backendLayer.position.set(-0.38 * explosion, -0.1 * explosion, -1.6 * explosion);
    phoneParts.shell.position.set(-0.1 * explosion, 0, -0.1 * explosion);

    card.position.x = THREE.MathUtils.lerp(-3.45, -2.15, approach);
    card.position.y = THREE.MathUtils.lerp(0.72, 0.38, approach);
    card.position.z = THREE.MathUtils.lerp(0.58, 1.04, approach);
    card.rotation.y = 0.55 - approach * 0.34;
    card.rotation.z = 0.18 - approach * 0.1;

    readerParts.reader.rotation.z = -0.16 + Math.sin(elapsed * 0.26) * (animate ? 0.025 : 0);
    phoneParts.phone.rotation.z = Math.sin(elapsed * 0.18) * (animate ? 0.012 : 0);
    phoneParts.coilLayer.rotation.z = animate ? Math.sin(elapsed * 0.36) * 0.018 : 0;

    signal.guideMaterial.opacity = 0.05 + signalStrength * 0.32;
    signal.packets.material.opacity = 0.24 + signalStrength * 0.72;
    signal.waveMaterial.uniforms.uTime.value = elapsed;
    signal.waveMaterial.uniforms.uStrength.value = signalStrength;
    readerParts.halo.material.opacity = 0.16 + signalStrength * 0.3;
    readerParts.readerRings.forEach((ring, index) => {
      ring.material.opacity = (0.42 - index * 0.07) * signalStrength;
      ring.rotation.z = animate ? elapsed * (0.07 + index * 0.022) * (index % 2 ? -1 : 1) : index * 0.2;
    });

    chamberParts.chamber.rotation.y = currentPointer.x * 0.012 + currentScroll * 0.000018;
    chamberParts.particles.rotation.y = animate ? -elapsed * 0.008 : 0.1;
    chamberParts.particles.position.y = animate ? Math.sin(elapsed * 0.11) * 0.08 : 0;
    chamberParts.chamberRings.forEach((ring, index) => {
      ring.rotation.z += animate ? (index % 2 ? -1 : 1) * 0.0003 : 0;
      ring.material.opacity = 0.34 + signalStrength * 0.25;
    });

    updatePackets(elapsed, signalStrength);
    updateWaves(elapsed, signalStrength);
    updateHover(activeIndex);
  };

  function renderStatic() {
    currentScroll = targetScroll;
    currentPointer.set(0, 0);
    updateComposition(1.7, false);
    renderer.render(scene, camera);
  }

  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatioLimit = mobileViewport.matches ? 1.15 : 1.55;
    measureStages();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioLimit));
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.fov = mobileViewport.matches ? 43 : 38;
    camera.updateProjectionMatrix();
    scene.fog.density = mobileViewport.matches ? 0.047 : 0.034;
    if (reducedMotion.matches) renderStatic();
  };

  const render = (time) => {
    if (!running) return;
    const elapsed = time * 0.001;
    currentScroll += (targetScroll - currentScroll) * 0.075;
    currentPointer.x += (pointer.x - currentPointer.x) * 0.055;
    currentPointer.y += (pointer.y - currentPointer.y) * 0.055;
    updateComposition(elapsed, true);
    renderer.render(scene, camera);
    animationFrame = requestAnimationFrame(render);
  };

  const start = () => {
    if (running || reducedMotion.matches || document.hidden) return;
    running = true;
    animationFrame = requestAnimationFrame(render);
  };

  const stop = () => {
    running = false;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  };

  window.addEventListener("pointermove", (event) => {
    pointer.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      -(event.clientY / window.innerHeight) * 2 + 1
    );
  }, { passive: true });
  window.addEventListener("pointerleave", () => pointer.set(2, 2), { passive: true });
  window.addEventListener("scroll", () => {
    targetScroll = window.scrollY;
    if (reducedMotion.matches) renderStatic();
  }, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("site:languagechange", () => {
    requestAnimationFrame(measureStages);
  });
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());

  const syncMotionPreference = () => {
    if (reducedMotion.matches) {
      stop();
      targetScroll = window.scrollY;
      renderStatic();
    } else {
      start();
    }
  };
  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", syncMotionPreference);
  } else {
    reducedMotion.addListener?.(syncMotionPreference);
  }

  targetScroll = initialScroll;
  currentScroll = targetScroll;
  resize();
  renderStatic();
  document.documentElement.classList.add("webgl-ready");
  start();
}
