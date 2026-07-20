import * as THREE from "../../vendor/three/three.module.min.js";
import { smooth } from "./primitives.js";

export const STAGES = [
  {
    key: "hero",
    readout: "PROJECT 001 / NFC-F ON IOS",
    camera: [-1.55, 0.65, 10.8],
    look: [0.05, 0.05, 0],
    rotation: [-0.08, -0.34, 0.04],
    explosion: 0.04,
    approach: 0.08,
    signal: 0.46,
    scale: 0.92,
    veil: 0
  },
  {
    key: "handoff",
    readout: "NFC-F TYPE 3 TAG EMULATION",
    camera: [-2.45, 0.25, 7.35],
    look: [-0.15, 0.15, 0.34],
    rotation: [0.02, -0.08, -0.015],
    explosion: 0.23,
    approach: 0.82,
    signal: 1,
    scale: 1.04,
    veil: 0.04
  },
  {
    key: "projects",
    readout: "APP + BACKEND",
    camera: [5.2, 1.35, 6.65],
    look: [0.1, 0, 0.12],
    rotation: [-0.03, -0.18, -0.055],
    explosion: 1,
    approach: 0.38,
    signal: 0.72,
    scale: 0.78,
    veil: 0.06
  },
  {
    key: "tested",
    readout: "VERIFIED SETUP",
    camera: [-2.9, 4.75, 9.55],
    look: [0, -0.35, -0.12],
    rotation: [-0.4, -0.16, 0.07],
    explosion: 0.08,
    approach: 0.15,
    signal: 0.42,
    scale: 0.84,
    veil: 0.2
  },
  {
    key: "setup",
    readout: "INSTALL ORDER",
    camera: [-2.75, 0.75, 8.3],
    look: [0.12, 0, 0.22],
    rotation: [0.02, -0.29, 0],
    explosion: 0.58,
    approach: 0.68,
    signal: 1,
    scale: 0.96,
    veil: 0.15
  },
  {
    key: "limits",
    readout: "CURRENT LIMITS",
    camera: [4.55, -0.2, 7.1],
    look: [2.65, -1.05, 0.12],
    rotation: [0.04, 0.08, 0],
    explosion: 0.1,
    approach: 0.46,
    signal: 0.78,
    scale: 1,
    veil: 0.18
  },
  {
    key: "closing",
    readout: "SOURCE CODE",
    camera: [-1.1, 0.15, 12.9],
    look: [0.15, -0.05, -0.35],
    rotation: [0.015, 0.2, 0],
    explosion: 0.06,
    approach: 0.3,
    signal: 1,
    scale: 0.9,
    veil: 0.02
  }
];

export function stageSample(stageAnchors, scrollMarker) {
  if (scrollMarker <= stageAnchors[0]) return { from: 0, to: 0, mix: 0 };
  const lastIndex = stageAnchors.length - 1;
  if (scrollMarker >= stageAnchors[lastIndex]) {
    return { from: lastIndex, to: lastIndex, mix: 0 };
  }

  for (let index = 0; index < lastIndex; index += 1) {
    const start = stageAnchors[index];
    const end = stageAnchors[index + 1];
    if (scrollMarker >= start && scrollMarker <= end) {
      return {
        from: index,
        to: index + 1,
        mix: smooth((scrollMarker - start) / Math.max(1, end - start))
      };
    }
  }
  return { from: 0, to: 0, mix: 0 };
}

export function interpolateArray(from, to, amount, target) {
  target.set(
    THREE.MathUtils.lerp(from[0], to[0], amount),
    THREE.MathUtils.lerp(from[1], to[1], amount),
    THREE.MathUtils.lerp(from[2], to[2], amount)
  );
  return target;
}
