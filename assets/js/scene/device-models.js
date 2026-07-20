import * as THREE from "../../vendor/three/three.module.min.js";
import {
  addEdges,
  glowSprite,
  roundedBoxGeometry,
  roundedLoop,
  seededRandom
} from "./primitives.js";

export function buildPhone(materials, glow) {
  const phone = new THREE.Group();
  const shell = new THREE.Group();
  const backendLayer = new THREE.Group();
  const coilLayer = new THREE.Group();
  const appLayer = new THREE.Group();
  phone.add(shell, backendLayer, coilLayer, appLayer);

  const frame = new THREE.Mesh(
    roundedBoxGeometry(3.05, 5.82, 0.42, 0.38),
    materials.titanium
  );
  frame.castShadow = true;
  frame.receiveShadow = true;
  addEdges(frame, 0xc7b681, 0.18);
  shell.add(frame);

  const backPanel = new THREE.Mesh(
    roundedBoxGeometry(2.83, 5.58, 0.09, 0.31),
    materials.smoked
  );
  backPanel.position.z = 0.245;
  backPanel.castShadow = true;
  shell.add(backPanel);

  const innerGlass = new THREE.Mesh(
    roundedBoxGeometry(2.67, 5.32, 0.045, 0.27, 2),
    materials.glass
  );
  innerGlass.position.z = 0.34;
  shell.add(innerGlass);

  const buttonGeometry = roundedBoxGeometry(0.08, 0.82, 0.12, 0.035, 2);
  const sideButton = new THREE.Mesh(buttonGeometry, materials.titanium);
  sideButton.position.set(1.57, 0.88, 0);
  shell.add(sideButton);
  const secondButton = sideButton.clone();
  secondButton.scale.y = 0.55;
  secondButton.position.y = -0.22;
  shell.add(secondButton);

  const cameraPlate = new THREE.Mesh(
    roundedBoxGeometry(0.78, 1.12, 0.12, 0.18, 2),
    materials.titanium
  );
  cameraPlate.position.set(-0.91, 1.95, 0.38);
  cameraPlate.castShadow = true;
  shell.add(cameraPlate);

  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.095, 32),
    materials.smoked
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.set(-0.91, 2.12, 0.49);
  shell.add(lens);
  const lensRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.23, 0.025, 8, 32),
    materials.titanium
  );
  lensRim.position.copy(lens.position);
  lensRim.position.z += 0.05;
  shell.add(lensRim);
  const sensor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.08, 20),
    materials.copper
  );
  sensor.rotation.x = Math.PI / 2;
  sensor.position.set(-0.91, 1.72, 0.48);
  shell.add(sensor);

  const board = new THREE.Mesh(
    roundedBoxGeometry(2.36, 4.58, 0.08, 0.22, 2),
    materials.board
  );
  board.position.z = -0.32;
  board.castShadow = true;
  backendLayer.add(board);

  const tracePositions = [];
  const random = seededRandom(91);
  for (let index = 0; index < 24; index += 1) {
    const x = -0.95 + random() * 1.9;
    const y = -1.85 + random() * 3.7;
    const length = 0.22 + random() * 0.65;
    tracePositions.push(x, y, -0.265, x + length, y, -0.265);
    if (index % 2 === 0) {
      tracePositions.push(x + length, y, -0.265, x + length, y + (random() - 0.5) * 0.5, -0.265);
    }
  }
  const tracesGeometry = new THREE.BufferGeometry();
  tracesGeometry.setAttribute("position", new THREE.Float32BufferAttribute(tracePositions, 3));
  const traces = new THREE.LineSegments(
    tracesGeometry,
    new THREE.LineBasicMaterial({
      color: 0xb96d34,
      transparent: true,
      opacity: 0.48
    })
  );
  backendLayer.add(traces);

  const chip = new THREE.Mesh(
    roundedBoxGeometry(0.82, 0.76, 0.11, 0.08, 2),
    materials.titanium
  );
  chip.position.set(0.42, -1.28, -0.22);
  backendLayer.add(chip);
  for (let index = 0; index < 8; index += 1) {
    const pin = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.025, 0.035),
      materials.copper
    );
    pin.position.set(0.42 + (index % 4 - 1.5) * 0.17, -0.82 - Math.floor(index / 4) * 0.92, -0.15);
    backendLayer.add(pin);
  }

  for (let index = 0; index < 4; index += 1) {
    const loop = roundedLoop(
      2.2 - index * 0.25,
      3.82 - index * 0.25,
      0.36 - index * 0.025,
      0.026,
      index === 0 ? materials.copperGlow : materials.copper
    );
    loop.position.z = 0.43 + index * 0.012;
    coilLayer.add(loop);
  }

  const coilGlow = glowSprite(glow, 0xd88a43, 4.9, 0.48);
  coilGlow.position.z = 0.31;
  coilLayer.add(coilGlow);

  const appPlateMaterial = materials.glass.clone();
  appPlateMaterial.emissive = new THREE.Color(0x263643);
  appPlateMaterial.emissiveIntensity = 0.68;
  const appPlate = new THREE.Mesh(
    roundedBoxGeometry(2.46, 4.66, 0.075, 0.24, 2),
    appPlateMaterial
  );
  appPlate.position.z = 0.58;
  appPlate.userData.layer = "app";
  appLayer.add(appPlate);
  addEdges(appPlate, 0x9eb8c2, 0.38);

  const appRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.47, 0.027, 8, 48),
    materials.copperGlow
  );
  appRing.position.set(0, 0.78, 0.67);
  appLayer.add(appRing);
  const appCore = glowSprite(glow, 0xe1b879, 1.15, 0.38);
  appCore.position.set(0, 0.78, 0.64);
  appLayer.add(appCore);

  for (let index = 0; index < 3; index += 1) {
    const bar = new THREE.Mesh(
      roundedBoxGeometry(1.35 - index * 0.16, 0.075, 0.025, 0.03, 1),
      index === 0 ? materials.ivory : materials.copper
    );
    bar.position.set(-0.22 + index * 0.09, -0.38 - index * 0.31, 0.67);
    appLayer.add(bar);
  }

  return {
    phone,
    shell,
    backendLayer,
    coilLayer,
    appLayer,
    interactive: [appPlate, board],
    appPlateMaterial,
    boardMaterial: materials.board
  };
}

export function buildCard(materials, glow) {
  const card = new THREE.Group();
  const body = new THREE.Mesh(
    roundedBoxGeometry(2.48, 1.56, 0.09, 0.14, 2),
    materials.smoked
  );
  body.castShadow = true;
  addEdges(body, 0xd9d7cd, 0.32);
  card.add(body);

  for (let index = 0; index < 3; index += 1) {
    const loop = roundedLoop(
      2.03 - index * 0.19,
      1.13 - index * 0.16,
      0.16,
      0.015,
      index === 0 ? materials.copperGlow : materials.copper
    );
    loop.position.z = 0.09;
    card.add(loop);
  }

  const stripe = new THREE.Mesh(
    roundedBoxGeometry(0.7, 0.055, 0.02, 0.02, 1),
    materials.ivory
  );
  stripe.position.set(-0.5, -0.5, 0.09);
  card.add(stripe);

  const halo = glowSprite(glow, 0xd88a43, 2.7, 0.26);
  halo.position.z = -0.02;
  card.add(halo);
  return card;
}

export function buildReader(materials, glow) {
  const reader = new THREE.Group();

  const pedestal = new THREE.Mesh(
    roundedBoxGeometry(2.42, 1.78, 0.34, 0.28),
    materials.titanium
  );
  pedestal.position.z = -0.23;
  pedestal.castShadow = true;
  reader.add(pedestal);

  const face = new THREE.Mesh(
    new THREE.CylinderGeometry(1.03, 1.16, 0.18, 64),
    materials.smoked
  );
  face.rotation.x = Math.PI / 2;
  face.position.z = 0.02;
  face.castShadow = true;
  reader.add(face);

  const faceEdge = new THREE.Mesh(
    new THREE.TorusGeometry(1.03, 0.035, 10, 64),
    materials.titanium
  );
  faceEdge.position.z = 0.13;
  reader.add(faceEdge);

  const readerRings = [];
  for (let index = 0; index < 3; index += 1) {
    const ringMaterial = materials.copperGlow.clone();
    ringMaterial.opacity = 0.64 - index * 0.14;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.73 - index * 0.19, 0.025, 8, 48),
      ringMaterial
    );
    ring.position.z = 0.17 + index * 0.012;
    reader.add(ring);
    readerRings.push(ring);
  }

  const center = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.08, 28),
    materials.ivory
  );
  center.rotation.x = Math.PI / 2;
  center.position.z = 0.21;
  reader.add(center);

  const halo = glowSprite(glow, 0xd88a43, 3.35, 0.4);
  halo.position.z = -0.02;
  reader.add(halo);

  return { reader, readerRings, halo };
}
