import * as THREE from "../vendor/three/three.module.min.js";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const mobileViewport = window.matchMedia("(max-width: 760px)");

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeOrbit(radiusX, radiusY, material, rotation = [0, 0, 0]) {
  const curve = new THREE.EllipseCurve(0, 0, radiusX, radiusY, 0, Math.PI * 2, false, 0);
  const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(180));
  const line = new THREE.LineLoop(geometry, material);
  line.rotation.set(...rotation);
  return line;
}

function makeCore(geometry, accent, dark) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: dark,
    emissive: new THREE.Color(accent).multiplyScalar(0.045),
    metalness: 0.62,
    roughness: 0.36
  }));
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 18),
    new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.62 })
  );
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 20, 20),
    new THREE.MeshBasicMaterial({ color: accent })
  );
  group.add(shell, edges, center);
  return group;
}

export function initScene() {
  const canvas = document.querySelector("#signal-canvas");
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !mobileViewport.matches,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch (error) {
    console.info("WebGL scene unavailable; using the CSS fallback.", error);
    document.documentElement.classList.add("webgl-fallback");
    return;
  }

  const accent = 0xd6c591;
  const paper = 0xf1f0e9;
  const dark = 0x101115;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  const root = new THREE.Group();
  const orbitGroup = new THREE.Group();
  const coreGroup = new THREE.Group();
  scene.add(root);
  root.add(orbitGroup, coreGroup);

  const orbitMaterial = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.24 });
  orbitGroup.add(
    makeOrbit(3.45, 1.75, orbitMaterial, [0.6, 0.1, -0.1]),
    makeOrbit(2.85, 2.85, orbitMaterial, [1.05, 0.2, 0.65]),
    makeOrbit(4.15, 1.08, orbitMaterial, [-0.35, 0.7, 0.2])
  );

  const backend = makeCore(new THREE.IcosahedronGeometry(0.6, 2), accent, dark);
  const app = makeCore(new THREE.OctahedronGeometry(0.7, 2), accent, dark);
  coreGroup.add(backend, app);

  const bridgeGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.85, 0, 0),
    new THREE.Vector3(1.85, 0, 0)
  ]);
  const bridge = new THREE.Line(bridgeGeometry, new THREE.LineBasicMaterial({
    color: paper,
    transparent: true,
    opacity: 0.48
  }));
  const pulse = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 18, 18),
    new THREE.MeshBasicMaterial({ color: paper })
  );
  coreGroup.add(bridge, pulse);

  const random = seededRandom(48);
  const particleCount = mobileViewport.matches ? 220 : 520;
  const positions = new Float32Array(particleCount * 3);
  for (let index = 0; index < particleCount; index += 1) {
    const theta = random() * Math.PI * 2;
    const radius = 2.4 + random() * 3.8;
    const flatten = 0.32 + random() * 0.55;
    positions[index * 3] = Math.cos(theta) * radius;
    positions[index * 3 + 1] = (random() - 0.5) * radius * flatten;
    positions[index * 3 + 2] = Math.sin(theta) * radius * 0.65;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({
    color: paper,
    size: mobileViewport.matches ? 0.022 : 0.018,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  }));
  root.add(particles);

  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const keyLight = new THREE.PointLight(accent, 7.5, 18, 2);
  keyLight.position.set(0, 2.8, 4.5);
  scene.add(keyLight);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  let targetScroll = 0;
  let currentScroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  let currentPointerX = 0;
  let currentPointerY = 0;
  let animationFrame = 0;
  let running = false;

  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatioLimit = mobileViewport.matches ? 1.25 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioLimit));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.position.z = mobileViewport.matches ? 9.5 : 8.2;
    root.position.x = mobileViewport.matches ? 0.75 : 1.72;
    if (reducedMotion.matches) renderStatic();
  };

  const readScroll = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  };

  const updateComposition = (elapsed, animate) => {
    const heroDistance = Math.max(1, window.innerHeight * 1.15);
    const spreadProgress = reducedMotion.matches
      ? 1
      : Math.min(1, Math.max(0, (window.scrollY - window.innerHeight * 0.08) / heroDistance));
    const easedSpread = 1 - Math.pow(1 - spreadProgress, 3);
    const spread = 0.52 + easedSpread * 0.48;
    const lowerPageFade = THREE.MathUtils.smoothstep(currentScroll, 0.28, 0.56);

    backend.position.x = -1.85 * spread;
    app.position.x = 1.85 * spread;
    bridge.scale.x = spread;
    bridge.material.opacity = 0.18 + easedSpread * 0.42;
    pulse.position.x = THREE.MathUtils.lerp(-1.82 * spread, 1.82 * spread, animate ? (elapsed * 0.16) % 1 : 0.68);

    backend.rotation.x = animate ? elapsed * 0.12 : 0.32;
    backend.rotation.y = animate ? elapsed * 0.16 : 0.46;
    app.rotation.x = animate ? -elapsed * 0.1 : -0.22;
    app.rotation.y = animate ? elapsed * 0.13 : 0.38;
    orbitGroup.rotation.z = animate ? elapsed * 0.025 + currentScroll * 0.45 : 0.2;
    orbitGroup.rotation.y = currentPointerX * 0.12 + currentScroll * 0.28;
    particles.rotation.y = animate ? -elapsed * 0.012 : 0.15;
    root.rotation.z = -0.055 + currentScroll * 0.16;
    root.position.y = currentPointerY * 0.16 + (currentScroll - 0.28) * 0.55;
    canvas.style.opacity = (1 - lowerPageFade * 0.86).toFixed(3);
  };

  function renderStatic() {
    currentScroll = targetScroll;
    currentPointerX = 0;
    currentPointerY = 0;
    updateComposition(0, false);
    renderer.render(scene, camera);
  }

  const render = (time) => {
    if (!running) return;
    const elapsed = time * 0.001;
    currentScroll += (targetScroll - currentScroll) * 0.065;
    currentPointerX += (pointerX - currentPointerX) * 0.055;
    currentPointerY += (pointerY - currentPointerY) * 0.055;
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
    pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
    pointerY = -(event.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });
  window.addEventListener("scroll", () => {
    readScroll();
    if (reducedMotion.matches) renderStatic();
  }, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());

  const syncMotionPreference = () => {
    if (reducedMotion.matches) {
      stop();
      readScroll();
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

  readScroll();
  resize();
  renderStatic();
  document.documentElement.classList.add("webgl-ready");
  start();
}
