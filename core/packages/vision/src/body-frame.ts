// Origen: Nokai Project — `src/core/vision/bodyFrame.ts` (íntegro).
// Clasificación: helper puro (geometría normalizada, sin semántica deportiva).

import type { IdealPose } from "./pose-comparison.js";

export type IdealJointName =
  | "left_shoulder"
  | "right_shoulder"
  | "left_hip"
  | "right_hip"
  | "left_knee"
  | "right_knee"
  | "left_ankle"
  | "right_ankle";

export interface BodyPoint {
  readonly x: number;
  readonly y: number;
}

/** Plantilla de pose ideal expresada en el marco del cuerpo. */
export interface IdealPoseTemplate {
  readonly id: string;
  /** Etiqueta libre; el Core no impone idioma (D-V5). */
  readonly label: string;
  /** Posiciones articulares normalizadas en marco de cuerpo. */
  readonly joints: Readonly<Record<IdealJointName, BodyPoint>>;
  /** Ángulos de referencia en grados, consumidos por `comparePose`. */
  readonly idealAngles: IdealPose;
}

/** Anclaje del cuerpo del usuario en espacio de imagen. */
export interface UserAnchor {
  /** Centro de caderas, coordenadas normalizadas [0..1]. */
  readonly cx: number;
  readonly cy: number;
  /** Distancia hombro→cadera normalizada (unidad de escala). */
  readonly scale: number;
}

/** Calcula el anclaje a partir de hombros y caderas. Función pura. */
export function computeUserAnchor(joints: {
  readonly left_shoulder: BodyPoint | null;
  readonly right_shoulder: BodyPoint | null;
  readonly left_hip: BodyPoint | null;
  readonly right_hip: BodyPoint | null;
}): UserAnchor | null {
  const ls = joints.left_shoulder;
  const rs = joints.right_shoulder;
  const lh = joints.left_hip;
  const rh = joints.right_hip;
  if (!ls || !rs || !lh || !rh) return null;

  const hipMidX = (lh.x + rh.x) / 2;
  const hipMidY = (lh.y + rh.y) / 2;
  const shoulderMidX = (ls.x + rs.x) / 2;
  const shoulderMidY = (ls.y + rs.y) / 2;

  const dx = hipMidX - shoulderMidX;
  const dy = hipMidY - shoulderMidY;
  const scale = Math.hypot(dx, dy);
  if (scale < 1e-3) return null;

  return { cx: hipMidX, cy: hipMidY, scale };
}

/** Proyecta un punto del marco de cuerpo a espacio de imagen [0..1]. */
export function projectToImage(point: BodyPoint, anchor: UserAnchor): BodyPoint {
  return {
    x: anchor.cx + point.x * anchor.scale,
    y: anchor.cy + point.y * anchor.scale,
  };
}
