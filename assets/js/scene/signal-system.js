import * as THREE from "../../vendor/three/three.module.min.js";
import { glowSprite, seededRandom } from "./primitives.js";

const mobileViewport = window.matchMedia("(max-width: 760px)");

export function buildSignal(materials, glow) {
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.35, 0.75, 0.78),
    new THREE.Vector3(-2.05, 0.58, 0.94),
    new THREE.Vector3(-0.72, 0.25, 0.7),
    new THREE.Vector3(0.02, 0.1, 0.32),
    new THREE.Vector3(1.35, -0.18, 0.28),
    new THREE.Vector3(2.45, -0.72, 0.34),
    new THREE.Vector3(3.28, -1.2, 0.42)
  ], false, "centripetal");

  const guideMaterial = new THREE.MeshBasicMaterial({
    color: 0xc98547,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const guide = new THREE.Mesh(
    new THREE.TubeGeometry(path, mobileViewport.matches ? 90 : 180, 0.012, 6, false),
    guideMaterial
  );

  const packetCount = mobileViewport.matches ? 56 : 99;
  const packets = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.035, 0.035, 0.13),
    new THREE.MeshBasicMaterial({
      color: 0xf1d8a3,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }),
    packetCount
  );
  packets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const random = seededRandom(99);
  for (let index = 0; index < packetCount; index += 1) {
    packets.setColorAt(index, new THREE.Color(
      random() > 0.35 ? 0xe3ab66 : 0xe8e5d9
    ));
  }
  if (packets.instanceColor) packets.instanceColor.needsUpdate = true;

  const pulse = glowSprite(glow, 0xffc978, 0.78, 0.9);
  const dummy = new THREE.Object3D();
  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();

  const cardWaves = [];
  const readerWaves = [];
  for (let index = 0; index < 4; index += 1) {
    const materialA = materials.copperGlow.clone();
    const waveA = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.018, 6, 56),
      materialA
    );
    waveA.rotation.y = Math.PI / 2;
    waveA.position.set(-2.15, 0.56, 0.62);
    cardWaves.push(waveA);

    const materialB = materials.copperGlow.clone();
    const waveB = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.018, 6, 56),
      materialB
    );
    waveB.rotation.set(0.2, 0.16, 0);
    waveB.position.set(3.22, -1.17, 0.48);
    readerWaves.push(waveB);
  }

  const waveMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uStrength: { value: 0.5 },
      uColor: { value: new THREE.Color(0xc77d3b) }
    },
    vertexShader: [
      "varying vec2 vUv;",
      "void main() {",
      "  vUv = uv;",
      "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform float uTime;",
      "uniform float uStrength;",
      "uniform vec3 uColor;",
      "varying vec2 vUv;",
      "void main() {",
      "  vec2 p = vUv - 0.5;",
      "  float radius = length(p);",
      "  float envelope = smoothstep(0.49, 0.12, radius);",
      "  float bands = pow(0.5 + 0.5 * sin(radius * 78.0 - uTime * 4.2), 10.0);",
      "  float axis = 0.44 + 0.56 * abs(cos(atan(p.y, p.x) * 2.0));",
      "  float alpha = envelope * bands * axis * uStrength * 0.32;",
      "  gl_FragColor = vec4(uColor, alpha);",
      "}"
    ].join("\n"),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  const field = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), waveMaterial);
  field.position.set(-0.15, 0.22, -0.42);

  return {
    path,
    guide,
    guideMaterial,
    packets,
    packetCount,
    pulse,
    dummy,
    point,
    tangent,
    cardWaves,
    readerWaves,
    field,
    waveMaterial
  };
}
