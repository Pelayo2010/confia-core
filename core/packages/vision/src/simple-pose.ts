// Origen: Nokai Project — `src/core/vision/simplePose.ts` (íntegro).
// Clasificación: helper puro (matemática 2D, extracción rápida).

import { LANDMARK_INDEX, type PoseLandmark } from "./pose-types.js";

/** Punto articular 2D del pipeline reducido. */
export interface SimpleJoint {
  /** 0..1 normalizado en espacio de imagen. */
  readonly x: number;
  /** 0..1 normalizado en espacio de imagen. */
  readonly y: number;
  /** 0..1. */
  readonly visibility: number;
}

export type SimpleJointName =
  | "left_shoulder"
  | "right_shoulder"
  | "left_hip"
  | "right_hip"
  | "left_knee"
  | "right_knee"
  | "left_ankle"
  | "right_ankle";

export type SimpleAngleName =
  /** Flexión de tobillo en el vértice del tobillo. */
  | "left_ankle_flexion"
  | "right_ankle_flexion"
  /** Ángulo de rodilla: rodilla→cadera y rodilla→tobillo. */
  | "left_knee"
  | "right_knee"
  /** Extensión de cadera: cadera→hombro y cadera→rodilla. */
  | "left_hip_extension"
  | "right_hip_extension";

export type SimpleJoints = Readonly<Record<SimpleJointName, SimpleJoint | null>>;
export type SimpleAngles = Readonly<Record<SimpleAngleName, number | null>>;

/** Instantánea reducida de pose. */
export interface SimplePoseSnapshot {
  readonly subjectId: string | null;
  /** Milisegundos desde epoch; siempre aportado por el llamante (D-V3). */
  readonly timestamp: number;
  readonly joints: SimpleJoints;
  readonly angles: SimpleAngles;
  readonly visibilityAverage: number;
}

/** Umbral de visibilidad del pipeline reducido (velocidad > precisión). */
const MIN_VISIBILITY = 0.45;

/** Ángulo (grados) en el vértice `b` entre b→a y b→c, en 2D. */
export function angle2D(
  a: PoseLandmark | null | undefined,
  b: PoseLandmark | null | undefined,
  c: PoseLandmark | null | undefined,
): number | null {
  if (!a || !b || !c) return null;
  const minVis = Math.min(a.visibility ?? 1, b.visibility ?? 1, c.visibility ?? 1);
  if (minVis < MIN_VISIBILITY) return null;

  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const dot = v1x * v2x + v1y * v2y;
  const m1 = Math.hypot(v1x, v1y);
  const m2 = Math.hypot(v2x, v2y);
  if (m1 === 0 || m2 === 0) return null;
  const cos = Math.max(-1, Math.min(1, dot / (m1 * m2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function toSimple(landmark: PoseLandmark | undefined): SimpleJoint | null {
  if (!landmark) return null;
  return { x: landmark.x, y: landmark.y, visibility: landmark.visibility ?? 0 };
}

/** Extrae las ocho articulaciones del pipeline reducido. */
export function extractSimpleJoints(
  landmarks: readonly PoseLandmark[] | undefined,
): SimpleJoints {
  const lm = landmarks ?? [];
  return {
    left_shoulder: toSimple(lm[LANDMARK_INDEX.left_shoulder]),
    right_shoulder: toSimple(lm[LANDMARK_INDEX.right_shoulder]),
    left_hip: toSimple(lm[LANDMARK_INDEX.left_hip]),
    right_hip: toSimple(lm[LANDMARK_INDEX.right_hip]),
    left_knee: toSimple(lm[LANDMARK_INDEX.left_knee]),
    right_knee: toSimple(lm[LANDMARK_INDEX.right_knee]),
    left_ankle: toSimple(lm[LANDMARK_INDEX.left_ankle]),
    right_ankle: toSimple(lm[LANDMARK_INDEX.right_ankle]),
  };
}

/**
 * Flexión de tobillo por aproximación: ángulo entre la tibia (tobillo→rodilla)
 * y un vector sintético hacia el suelo. ~90° = neutro de pie.
 */
function ankleFlexion(
  ankle: PoseLandmark | undefined,
  knee: PoseLandmark | undefined,
): number | null {
  if (!ankle || !knee) return null;
  const minVis = Math.min(ankle.visibility ?? 1, knee.visibility ?? 1);
  if (minVis < MIN_VISIBILITY) return null;
  const ground: PoseLandmark = { x: ankle.x, y: ankle.y + 0.1, visibility: 1 };
  return angle2D(knee, ankle, ground);
}

/** Calcula los seis ángulos 2D del pipeline reducido. */
export function extractSimpleAngles(
  landmarks: readonly PoseLandmark[] | undefined,
): SimpleAngles {
  const lm = landmarks ?? [];
  const at = (i: number): PoseLandmark | undefined => lm[i];

  return {
    left_ankle_flexion: ankleFlexion(
      at(LANDMARK_INDEX.left_ankle),
      at(LANDMARK_INDEX.left_knee),
    ),
    right_ankle_flexion: ankleFlexion(
      at(LANDMARK_INDEX.right_ankle),
      at(LANDMARK_INDEX.right_knee),
    ),
    // Rodilla: cadera - rodilla - tobillo
    left_knee: angle2D(
      at(LANDMARK_INDEX.left_hip),
      at(LANDMARK_INDEX.left_knee),
      at(LANDMARK_INDEX.left_ankle),
    ),
    right_knee: angle2D(
      at(LANDMARK_INDEX.right_hip),
      at(LANDMARK_INDEX.right_knee),
      at(LANDMARK_INDEX.right_ankle),
    ),
    // Extensión de cadera: hombro - cadera - rodilla (~180° = extensión total)
    left_hip_extension: angle2D(
      at(LANDMARK_INDEX.left_shoulder),
      at(LANDMARK_INDEX.left_hip),
      at(LANDMARK_INDEX.left_knee),
    ),
    right_hip_extension: angle2D(
      at(LANDMARK_INDEX.right_shoulder),
      at(LANDMARK_INDEX.right_hip),
      at(LANDMARK_INDEX.right_knee),
    ),
  };
}

/** Visibilidad media del pipeline reducido. */
export function simpleVisibilityAverage(joints: SimpleJoints): number {
  let sum = 0;
  let n = 0;
  for (const key of Object.keys(joints) as SimpleJointName[]) {
    const joint = joints[key];
    if (joint) {
      sum += joint.visibility;
      n += 1;
    }
  }
  return n === 0 ? 0 : sum / n;
}

/**
 * Construye una instantánea reducida. `timestamp` es obligatorio: el Core no
 * lee el reloj del sistema (D-V3).
 */
export function buildSimpleSnapshot(
  landmarks: readonly PoseLandmark[] | undefined,
  subjectId: string | null,
  timestamp: number,
): SimplePoseSnapshot {
  const joints = extractSimpleJoints(landmarks);
  const angles = extractSimpleAngles(landmarks);
  return {
    subjectId,
    timestamp,
    joints,
    angles,
    visibilityAverage: Number(simpleVisibilityAverage(joints).toFixed(3)),
  };
}
