// Origen: Nokai Project — `src/core/vision/poseTypes.ts` (íntegro).
// Clasificación: tipo + constante pura (`MP_INDEX`).
// Propietario semántico: `vision` (ADR-003).

/** Punto articular normalizado en espacio de imagen. */
export interface JointPoint {
  /** 0..1 normalizado. */
  readonly x: number;
  /** 0..1 normalizado. */
  readonly y: number;
  /** Profundidad, unidades del proveedor. */
  readonly z: number;
  /** 0..1. */
  readonly visibility: number;
}

/** Articulaciones cubiertas por el pipeline completo. */
export type JointName =
  | "left_shoulder"
  | "right_shoulder"
  | "left_hip"
  | "right_hip"
  | "left_knee"
  | "right_knee"
  | "left_ankle"
  | "right_ankle";

/** Ángulos calculables por el pipeline completo. */
export type AngleName =
  | "left_knee"
  | "right_knee"
  | "left_hip"
  | "right_hip"
  | "left_shoulder"
  | "right_shoulder";

export type Joints = Readonly<Record<JointName, JointPoint | null>>;

/** Grados; `null` si la visibilidad es insuficiente. */
export type Angles = Readonly<Record<AngleName, number | null>>;

/** Instantánea de pose completa. */
export interface PoseSnapshot {
  readonly subjectId: string | null;
  /** Milisegundos desde epoch; siempre aportado por el llamante (D-V3). */
  readonly timestamp: number;
  readonly joints: Joints;
  readonly angles: Angles;
  readonly fps: number;
  readonly visibilityAverage: number;
}

/**
 * Índices de landmark de la convención BlazePose de 33 puntos. Constante pura:
 * no es dependencia de proveedor, sino la numeración del formato de entrada.
 */
export const LANDMARK_INDEX = {
  left_shoulder: 11,
  right_shoulder: 12,
  left_elbow: 13,
  right_elbow: 14,
  left_hip: 23,
  right_hip: 24,
  left_knee: 25,
  right_knee: 26,
  left_ankle: 27,
  right_ankle: 28,
} as const;

/** Landmark crudo de entrada, agnóstico de proveedor. */
export interface PoseLandmark {
  readonly x: number;
  readonly y: number;
  readonly z?: number;
  readonly visibility?: number;
}
