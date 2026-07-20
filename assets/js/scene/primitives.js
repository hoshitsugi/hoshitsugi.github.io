import * as THREE from "../../vendor/three/three.module.min.js";

const mobileViewport = window.matchMedia("(max-width: 760px)");

export function clamp(value, minimum = 0, maximum = 1) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function smooth(value) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function roundedRectShape(width, height, radius) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const r = Math.min(radius, halfWidth, halfHeight);
  const shape = new THREE.Shape();
  shape.moveTo(-halfWidth + r, -halfHeight);
  shape.lineTo(halfWidth - r, -halfHeight);
  shape.absarc(halfWidth - r, -halfHeight + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(halfWidth, halfHeight - r);
  shape.absarc(halfWidth - r, halfHeight - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-halfWidth + r, halfHeight);
  shape.absarc(-halfWidth + r, halfHeight - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-halfWidth, -halfHeight + r);
  shape.absarc(-halfWidth + r, -halfHeight + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

export function roundedBoxGeometry(width, height, depth, radius, detail = 3) {
  const geometry = new THREE.ExtrudeGeometry(roundedRectShape(width, height, radius), {
    depth,
    bevelEnabled: true,
    bevelSegments: detail,
    bevelSize: Math.min(radius * 0.28, depth * 0.4),
    bevelThickness: Math.min(radius * 0.22, depth * 0.32),
    curveSegments: mobileViewport.matches ? 6 : 10,
    steps: 1
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function roundedRectPoints(width, height, radius, segments = 8) {
  const points = [];
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const corners = [
    [halfWidth - radius, halfHeight - radius, 0, Math.PI / 2],
    [-halfWidth + radius, halfHeight - radius, Math.PI / 2, Math.PI],
    [-halfWidth + radius, -halfHeight + radius, Math.PI, Math.PI * 1.5],
    [halfWidth - radius, -halfHeight + radius, Math.PI * 1.5, Math.PI * 2]
  ];

  corners.forEach(([centerX, centerY, start, end]) => {
    for (let index = 0; index < segments; index += 1) {
      const angle = THREE.MathUtils.lerp(start, end, index / segments);
      points.push(new THREE.Vector3(
        centerX + Math.cos(angle) * radius,
        centerY + Math.sin(angle) * radius,
        0
      ));
    }
  });
  return points;
}

export function roundedLoop(width, height, radius, tubeRadius, material) {
  const points = roundedRectPoints(width, height, radius, mobileViewport.matches ? 5 : 9);
  const curve = new THREE.CatmullRomCurve3(points, true, "centripetal");
  const geometry = new THREE.TubeGeometry(
    curve,
    mobileViewport.matches ? 72 : 128,
    tubeRadius,
    mobileViewport.matches ? 5 : 8,
    true
  );
  return new THREE.Mesh(geometry, material);
}

export function addEdges(mesh, color, opacity = 0.25, threshold = 28) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, threshold),
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false
    })
  );
  mesh.add(edges);
  return edges;
}

export function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255, 236, 180, 1)");
  gradient.addColorStop(0.13, "rgba(224, 174, 105, .72)");
  gradient.addColorStop(0.42, "rgba(193, 119, 53, .18)");
  gradient.addColorStop(1, "rgba(193, 119, 53, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function glowSprite(texture, color, scale, opacity = 0.72) {
  const material = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.setScalar(scale);
  return sprite;
}

export function buildMaterials() {
  return {
    titanium: new THREE.MeshPhysicalMaterial({
      color: 0x24272c,
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.72,
      clearcoatRoughness: 0.2
    }),
    smoked: new THREE.MeshPhysicalMaterial({
      color: 0x090c10,
      emissive: 0x0c1118,
      emissiveIntensity: 0.8,
      metalness: 0.32,
      roughness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.08
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x26313a,
      emissive: 0x101921,
      emissiveIntensity: 0.72,
      metalness: 0.18,
      roughness: 0.08,
      transparent: true,
      opacity: 0.66,
      transmission: 0.12,
      thickness: 0.35,
      clearcoat: 1
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xb96d34,
      emissive: 0x4d1e08,
      emissiveIntensity: 0.8,
      metalness: 0.88,
      roughness: 0.26
    }),
    copperGlow: new THREE.MeshBasicMaterial({
      color: 0xe2aa64,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }),
    board: new THREE.MeshStandardMaterial({
      color: 0x101a18,
      emissive: 0x07110e,
      emissiveIntensity: 0.7,
      metalness: 0.28,
      roughness: 0.48
    }),
    ivory: new THREE.MeshStandardMaterial({
      color: 0xdedbd0,
      emissive: 0x2b2921,
      emissiveIntensity: 0.18,
      metalness: 0.08,
      roughness: 0.34
    })
  };
}
