import * as THREE from "../../vendor/three/three.module.min.js";
import { seededRandom } from "./primitives.js";

const mobileViewport = window.matchMedia("(max-width: 760px)");

export function buildChamber() {
  const chamber = new THREE.Group();
  const random = seededRandom(405);
  const rodCount = mobileViewport.matches ? 48 : 116;
  const rodGeometry = new THREE.CylinderGeometry(0.028, 0.04, 1, 6);
  const rodMaterial = new THREE.MeshStandardMaterial({
    color: 0x3a3430,
    metalness: 0.86,
    roughness: 0.38,
    vertexColors: true
  });
  const rods = new THREE.InstancedMesh(rodGeometry, rodMaterial, rodCount);
  const dummy = new THREE.Object3D();

  for (let index = 0; index < rodCount; index += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 5.4 + random() * 4.7;
    const height = 1.4 + random() * 6.8;
    dummy.position.set(
      0.6 + Math.cos(angle) * radius,
      -0.8 + (random() - 0.5) * 5.6,
      -3.7 + Math.sin(angle) * radius * 0.72
    );
    dummy.rotation.set((random() - 0.5) * 0.08, angle, (random() - 0.5) * 0.2);
    dummy.scale.set(0.7 + random() * 0.9, height, 0.7 + random() * 0.9);
    dummy.updateMatrix();
    rods.setMatrixAt(index, dummy.matrix);
    rods.setColorAt(index, new THREE.Color(
      index % 7 === 0 ? 0x9a6941 : index % 3 === 0 ? 0x34383c : 0x1f2328
    ));
  }
  rods.instanceMatrix.needsUpdate = true;
  if (rods.instanceColor) rods.instanceColor.needsUpdate = true;
  chamber.add(rods);

  const ringMaterial = new THREE.MeshStandardMaterial({
    color: 0x34383d,
    emissive: 0x241509,
    emissiveIntensity: 0.4,
    metalness: 0.88,
    roughness: 0.33,
    transparent: true,
    opacity: 0.7
  });
  const chamberRings = [];
  for (let index = 0; index < 5; index += 1) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(5.3 + index * 0.58, 0.032 + index * 0.006, 7, 120),
      ringMaterial.clone()
    );
    ring.position.set(0.7, 0, -5.8 + index * 2.55);
    ring.rotation.set(
      Math.PI / 2 + (index - 2) * 0.035,
      (index - 2) * 0.08,
      0.12 * index
    );
    chamberRings.push(ring);
    chamber.add(ring);
  }

  const grid = new THREE.GridHelper(34, 68, 0x6e543a, 0x22282d);
  grid.position.set(0.8, -4, -2.8);
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  grid.material.depthWrite = false;
  chamber.add(grid);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshStandardMaterial({
      color: 0x06080a,
      metalness: 0.5,
      roughness: 0.58
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.8, -4.04, -2.8);
  floor.receiveShadow = true;
  chamber.add(floor);

  const particleCount = mobileViewport.matches ? 230 : 720;
  const positions = new Float32Array(particleCount * 3);
  for (let index = 0; index < particleCount; index += 1) {
    positions[index * 3] = (random() - 0.5) * 18;
    positions[index * 3 + 1] = (random() - 0.5) * 10;
    positions[index * 3 + 2] = -10 + random() * 18;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({
      color: 0xd8c9a5,
      size: mobileViewport.matches ? 0.022 : 0.018,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    })
  );
  chamber.add(particles);

  return { chamber, rods, chamberRings, particles };
}
