// Origen: Nokai Project — `src/core/vision/poseAngles.ts` (íntegro).
// Clasificación: helper puro (matemática 3D). Sin DOM, sin proveedor.

import {
  LANDMARK_INDEX,
  type Angles,
  type JointName,
  type JointPoint,
  type Joints,
  type PoseLandmark,
} from "./pose-types.js";

const VISIBILITY_THRESHOLD = 0.5;

/** Ángulo (grados) en el vértice `b` entre los vectores b→a y b→c, en 3D. */
export function angleAtJoint(
  a: PoseLandmark | null | undefined,
  b: PoseLandmark | null | undefined,
  c: PoseLandmark | null | undefined,
): number | null {
  if (!a || !b || !c) return null;
  const minVis = Math.min(a.visibility ?? 1, b.visibility ?? 1, c.visibility ?? 1);
  if (minVis < VISIBILITY_THRESHOLD) return null;

  const az = a.z ?? 0;
  const bz = b.z ?? 0;
  const cz = c.z ?? 0;
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v1z = az - bz;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const v2z = cz - bz;
  const dot = v1x * v2x + v1y * v2y + v1z * v2z;
  const m1 = Math.hypot(v1x, v1y, v1z);
  const m2 = Math.hypot(v2x, v2y, v2z);
  if (m1 === 0 || m2 === 0) return null;
  const cos = Math.max(-1, Math.min(1, dot / (m1 * m2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function toJoint(landmark: PoseLandmark | undefined): JointPoint | null {
  if (!landmark) return null;
  return {
    x: landmark.x,
    y: landmark.y,
    z: landmark.z ?? 0,
    visibility: landmark.visibility ?? 0,
  };
}

/** Extrae las ocho articulaciones del pipeline completo. */
export function extractJoints(
  landmarks: readonly PoseLandmark[] | undefined,
): Joints {
  const lm = landmarks ?? [];
  return {
    left_shoulder: toJoint(lm[LANDMARK_INDEX.left_shoulder]),
    right_shoulder: toJoint(lm[LANDMARK_INDEX.right_shoulder]),
    left_hip: toJoint(lm[LANDMARK_INDEX.left_hip]),
    right_hip: toJoint(lm[LANDMARK_INDEX.right_hip]),
    left_knee: toJoint(lm[LANDMARK_INDEX.left_knee]),
    right_knee: toJoint(lm[LANDMARK_INDEX.right_knee]),
    left_ankle: toJoint(lm[LANDMARK_INDEX.left_ankle]),
    right_ankle: toJoint(lm[LANDMARK_INDEX.right_ankle]),
  };
}

/** Calcula los seis ángulos 3D del pipeline completo. */
export function extractAngles(
  landmarks: readonly PoseLandmark[] | undefined,
): Angles {
  const lm = landmarks ?? [];
  const at = (i: number): PoseLandmark | undefined => lm[i];
  return {
    // cadera - rodilla - tobillo
    left_knee: angleAtJoint(
      at(LANDMARK_INDEX.left_hip),
      at(LANDMARK_INDEX.left_knee),
      at(LANDMARK_INDEX.left_ankle),
    ),
    right_knee: angleAtJoint(
      at(LANDMARK_INDEX.right_hip),
      at(LANDMARK_INDEX.right_knee),
      at(LANDMARK_INDEX.right_ankle),
    ),
    // hombro - cadera - rodilla
    left_hip: angleAtJoint(
      at(LANDMARK_INDEX.left_shoulder),
      at(LANDMARK_INDEX.left_hip),
      at(LANDMARK_INDEX.left_knee),
    ),
    right_hip: angleAtJoint(
      at(LANDMARK_INDEX.right_shoulder),
      at(LANDMARK_INDEX.right_hip),
      at(LANDMARK_INDEX.right_knee),
    ),
    // cadera - hombro - codo
    left_shoulder: angleAtJoint(
      at(LANDMARK_INDEX.left_hip),
      at(LANDMARK_INDEX.left_shoulder),
      at(LANDMARK_INDEX.left_elbow),
    ),
    right_shoulder: angleAtJoint(
      at(LANDMARK_INDEX.right_hip),
      at(LANDMARK_INDEX.right_shoulder),
      at(LANDMARK_INDEX.right_elbow),
    ),
  };
}

/** Visibilidad media de las articulaciones detectadas. */
export function visibilityAverage(joints: Joints): number {
  const names = Object.keys(joints) as JointName[];
  let sum = 0;
  let n = 0;
  for (const key of names) {
    const joint = joints[key];
    if (joint) {
      sum += joint.visibility;
      n += 1;
    }
  }
  return n === 0 ? 0 : sum / n;
}

/** Aristas del esqueleto. Dato geométrico puro, sin semántica de render. */
export const SKELETON_EDGES: readonly (readonly [JointName, JointName])[] = [
  ["left_shoulder", "right_shoulder"],
  ["left_shoulder", "left_hip"],
  ["right_shoulder", "right_hip"],
  ["left_hip", "right_hip"],
  ["left_hip", "left_knee"],
  ["left_knee", "left_ankle"],
  ["right_hip", "right_knee"],
  ["right_knee", "right_ankle"],
];
