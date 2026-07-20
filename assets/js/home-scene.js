import * as THREE from "../vendor/three/three.module.min.js";

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const lerp = (from, to, amount) => from + (to - from) * amount;

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function createGlowTexture(size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  const center = size / 2;
  const gradient = context.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, "rgba(255,255,246,1)");
  gradient.addColorStop(0.06, "rgba(255,237,176,.96)");
  gradient.addColorStop(0.2, "rgba(225,196,112,.46)");
  gradient.addColorStop(0.5, "rgba(146,125,73,.12)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createFlareTexture(size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  const center = size / 2;
  const radial = context.createRadialGradient(center, center, 0, center, center, center);
  radial.addColorStop(0, "rgba(255,246,210,.96)");
  radial.addColorStop(0.08, "rgba(232,207,130,.48)");
  radial.addColorStop(0.3, "rgba(172,146,78,.08)");
  radial.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = radial;
  context.fillRect(0, 0, size, size);
  const horizontal = context.createLinearGradient(0, center, size, center);
  horizontal.addColorStop(0, "rgba(0,0,0,0)");
  horizontal.addColorStop(0.45, "rgba(224,201,132,0)");
  horizontal.addColorStop(0.5, "rgba(255,239,188,.72)");
  horizontal.addColorStop(0.55, "rgba(224,201,132,0)");
  horizontal.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = horizontal;
  context.fillRect(0, center - 3, size, 6);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createStarCore(detail = 6) {
  const uniforms = {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color("#fffdf0") },
    uColorB: { value: new THREE.Color("#c9aa58") }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vWorldPosition;
      varying float vWave;

      void main() {
        float wave = sin(position.x * 7.0 + uTime * 0.9)
          + sin(position.y * 8.0 - uTime * 0.7)
          + sin(position.z * 9.0 + uTime * 0.55);
        wave /= 3.0;
        vec3 displaced = position + normal * wave * 0.055;
        vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
        vWorldPosition = worldPosition.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vWave = wave;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vWorldPosition;
      varying float vWave;

      void main() {
        vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
        float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDirection), 0.0), 2.2);
        float grain = sin((vWorldPosition.x + vWorldPosition.y + vWorldPosition.z) * 18.0 - uTime * 1.8) * 0.045;
        vec3 color = mix(uColorA, uColorB, clamp(fresnel * 0.62 + vWave * 0.16 + grain, 0.0, 1.0));
        color += fresnel * vec3(0.38, 0.29, 0.12);
        gl_FragColor = vec4(color, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.08, detail), material);
  return { mesh, uniforms };
}

function createOrbit(radius, ratio, tilt, color, opacity) {
  const curve = new THREE.EllipseCurve(0, 0, radius, radius * ratio, 0, Math.PI * 2, false, 0);
  const points = curve.getPoints(220).map((point) => new THREE.Vector3(point.x, 0, point.y));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const line = new THREE.LineLoop(geometry, material);
  line.rotation.set(tilt[0], tilt[1], tilt[2]);
  return line;
}

function createStarField(random, count, innerRadius, outerRadius, color, size) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const warm = new THREE.Color(color);
  const cool = new THREE.Color("#a9bbd4");

  for (let index = 0; index < count; index += 1) {
    const radius = lerp(innerRadius, outerRadius, Math.pow(random(), 0.55));
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(lerp(-1, 1, random()));
    positions[index * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    positions[index * 3 + 1] = Math.cos(phi) * radius;
    positions[index * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
    const tint = warm.clone().lerp(cool, random() * 0.55);
    colors[index * 3] = tint.r;
    colors[index * 3 + 1] = tint.g;
    colors[index * 3 + 2] = tint.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    sizeAttenuation: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return new THREE.Points(geometry, material);
}

function createConstellation(random) {
  const nodes = [];
  for (let index = 0; index < 18; index += 1) {
    const angle = random() * Math.PI * 2;
    const elevation = lerp(-2.8, 3.4, random());
    const radius = lerp(7.5, 12, random());
    nodes.push(new THREE.Vector3(Math.cos(angle) * radius, elevation, Math.sin(angle) * radius));
  }

  const segments = [];
  for (let index = 0; index < nodes.length - 1; index += 1) {
    if (index % 3 !== 2 || random() > 0.42) segments.push(nodes[index], nodes[index + 1]);
  }
  segments.push(nodes[2], nodes[8], nodes[7], nodes[13], nodes[11], nodes[17]);

  const line = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(segments),
    new THREE.LineBasicMaterial({ color: 0x7d89a0, transparent: true, opacity: 0.09, depthWrite: false })
  );

  const positions = new Float32Array(nodes.length * 3);
  nodes.forEach((node, index) => node.toArray(positions, index * 3));
  const pointGeometry = new THREE.BufferGeometry();
  pointGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    pointGeometry,
    new THREE.PointsMaterial({ color: 0xd8c581, size: 0.055, transparent: true, opacity: 0.48, depthWrite: false })
  );

  const group = new THREE.Group();
  group.add(line, points);
  return group;
}

function interpolateStops(stops, progress) {
  const scaled = clamp(progress) * (stops.length - 1);
  const index = Math.min(stops.length - 2, Math.floor(scaled));
  const amount = scaled - index;
  return {
    x: lerp(stops[index].x, stops[index + 1].x, amount),
    y: lerp(stops[index].y, stops[index + 1].y, amount),
    z: lerp(stops[index].z, stops[index + 1].z, amount),
    scale: lerp(stops[index].scale, stops[index + 1].scale, amount)
  };
}

export function initHomeScene() {
  const canvas = document.querySelector("#stellar-canvas");
  if (!canvas) return () => {};

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const random = seededRandom(0x48535447);
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return () => {};
  }

  renderer.setClearColor(0x05070b, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(0, 0, 9.2);

  const world = new THREE.Group();
  const star = new THREE.Group();
  scene.add(world);
  world.add(star);

  const { mesh: core, uniforms } = createStarCore(window.innerWidth < 700 ? 5 : 6);
  star.add(core);

  const glowTexture = createGlowTexture();
  const flareTexture = createFlareTexture();
  const coronaBack = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture,
    color: 0xcdb56d,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  coronaBack.scale.setScalar(6.3);
  star.add(coronaBack);

  const coronaFront = coronaBack.clone();
  coronaFront.material = coronaBack.material.clone();
  coronaFront.material.opacity = 0.2;
  coronaFront.scale.setScalar(9.4);
  star.add(coronaFront);

  const flare = new THREE.Sprite(new THREE.SpriteMaterial({
    map: flareTexture,
    color: 0xe4cb7a,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  flare.scale.set(9.2, 9.2, 1);
  star.add(flare);

  const shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.36, 2),
    new THREE.MeshBasicMaterial({ color: 0xd9c57f, wireframe: true, transparent: true, opacity: 0.12, depthWrite: false })
  );
  shell.rotation.set(0.28, 0.45, -0.2);
  star.add(shell);

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(1.52, 64, 32),
    new THREE.MeshBasicMaterial({ color: 0xe6ca71, transparent: true, opacity: 0.035, side: THREE.BackSide, depthWrite: false })
  );
  star.add(halo);

  const orbitData = [
    { radius: 2.25, ratio: 0.54, tilt: [0.76, 0.15, 0.22], speed: 0.12, offset: 0.1 },
    { radius: 3.05, ratio: 0.68, tilt: [1.04, -0.38, -0.26], speed: -0.078, offset: 2.1 },
    { radius: 3.82, ratio: 0.42, tilt: [0.52, 0.72, 0.38], speed: 0.052, offset: 4.3 }
  ];

  orbitData.forEach((orbit, index) => {
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.set(...orbit.tilt);
    const line = createOrbit(orbit.radius, orbit.ratio, [0, 0, 0], 0xd9c57f, 0.16 - index * 0.025);
    orbitGroup.add(line);
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(index === 0 ? 0.075 : 0.052, 18, 12),
      new THREE.MeshBasicMaterial({ color: index === 1 ? 0xb9cae0 : 0xffe6a0 })
    );
    const nodeGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture,
      color: index === 1 ? 0x9eb6d2 : 0xd9c57f,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    nodeGlow.scale.setScalar(index === 0 ? 0.72 : 0.48);
    node.add(nodeGlow);
    orbitGroup.add(node);
    orbit.node = node;
    orbit.group = orbitGroup;
    star.add(orbitGroup);
  });

  const dust = createStarField(random, 520, 1.65, 4.6, "#f2d893", 0.025);
  star.add(dust);

  const farStars = createStarField(random, window.innerWidth < 700 ? 620 : 1250, 10, 29, "#d9c57f", 0.032);
  world.add(farStars);
  const constellation = createConstellation(random);
  world.add(constellation);

  const ambient = new THREE.AmbientLight(0x8ca0bd, 0.18);
  const starLight = new THREE.PointLight(0xffde89, 22, 18, 2);
  starLight.position.set(0, 0, 0.4);
  star.add(starLight);
  scene.add(ambient);

  const pointer = new THREE.Vector2();
  const pointerTarget = new THREE.Vector2();
  let scrollProgress = 0;
  let targetScrollProgress = 0;
  let frame = 0;
  let visible = true;

  const desktopStops = [
    { x: 2.55, y: 0.1, z: 0, scale: 1.08 },
    { x: -2.6, y: -0.2, z: -0.6, scale: 0.88 },
    { x: 3.1, y: 0.2, z: -1.1, scale: 0.72 },
    { x: -2.45, y: 0, z: -0.7, scale: 0.82 },
    { x: 2.2, y: -0.2, z: 0, scale: 1.02 }
  ];
  const mobileStops = [
    { x: 1.05, y: 1.55, z: -1.1, scale: 0.86 },
    { x: -0.95, y: -0.4, z: -1.7, scale: 0.66 },
    { x: 1.25, y: -0.2, z: -2.1, scale: 0.58 },
    { x: -1.05, y: 0.2, z: -1.7, scale: 0.64 },
    { x: 0.65, y: -0.35, z: -1, scale: 0.82 }
  ];

  const updateScroll = () => {
    const available = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetScrollProgress = clamp(window.scrollY / available);
  };

  const updatePointer = (event) => {
    pointerTarget.x = (event.clientX / window.innerWidth - 0.5) * 2;
    pointerTarget.y = (event.clientY / window.innerHeight - 0.5) * 2;
  };

  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 700 ? 1.5 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < 700 ? 46 : 38;
    camera.updateProjectionMatrix();
    updateScroll();
    if (reducedMotion) render(0);
  };

  const render = (time) => {
    const seconds = time * 0.001;
    if (!reducedMotion) {
      pointer.lerp(pointerTarget, 0.045);
      scrollProgress = lerp(scrollProgress, targetScrollProgress, 0.045);
    } else {
      scrollProgress = targetScrollProgress;
    }

    const stops = window.innerWidth < 900 ? mobileStops : desktopStops;
    const placement = interpolateStops(stops, scrollProgress);
    star.position.x = lerp(star.position.x, placement.x + pointer.x * 0.18, reducedMotion ? 1 : 0.055);
    star.position.y = lerp(star.position.y, placement.y - pointer.y * 0.13, reducedMotion ? 1 : 0.055);
    star.position.z = lerp(star.position.z, placement.z, reducedMotion ? 1 : 0.055);
    const scale = placement.scale * (1 + (reducedMotion ? 0 : Math.sin(seconds * 0.85) * 0.012));
    star.scale.setScalar(scale);

    if (!reducedMotion) {
      uniforms.uTime.value = seconds;
      core.rotation.y = seconds * 0.045 + scrollProgress * 1.6;
      core.rotation.x = seconds * 0.018;
      shell.rotation.y = seconds * -0.075 + scrollProgress * 2.2;
      shell.rotation.z = -0.2 + seconds * 0.028;
      halo.scale.setScalar(1 + Math.sin(seconds * 0.72) * 0.035);
      dust.rotation.y = seconds * 0.018;
      dust.rotation.x = seconds * -0.007;
      farStars.rotation.y = seconds * 0.0025 + scrollProgress * 0.08;
      constellation.rotation.y = -seconds * 0.002 + scrollProgress * -0.12;
      orbitData.forEach((orbit, index) => {
        const angle = orbit.offset + seconds * orbit.speed + scrollProgress * (index + 1) * 0.6;
        orbit.node.position.set(Math.cos(angle) * orbit.radius, 0, Math.sin(angle) * orbit.radius * orbit.ratio);
      });
      coronaBack.material.opacity = 0.44 + Math.sin(seconds * 0.9) * 0.04;
      flare.material.opacity = 0.31 + Math.sin(seconds * 1.08) * 0.035;
    }

    world.rotation.x = pointer.y * 0.018;
    world.rotation.y = pointer.x * 0.024;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };

  const tick = (time) => {
    if (visible) render(time);
    frame = window.requestAnimationFrame(tick);
  };

  document.addEventListener("visibilitychange", () => {
    visible = !document.hidden;
  });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", updateScroll, { passive: true });
  if (!reducedMotion && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", updatePointer, { passive: true });
  }

  resize();
  document.body.classList.add("scene-ready");
  if (reducedMotion) render(0);
  else frame = window.requestAnimationFrame(tick);

  return () => {
    window.cancelAnimationFrame(frame);
    renderer.dispose();
    glowTexture.dispose();
    flareTexture.dispose();
  };
}
