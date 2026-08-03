// Origen: Nokai Project — `src/core/vision/poseComparison.ts` (íntegro).
// Clasificación: helper puro / servicio de dominio (comparación determinista).

import type { SimpleAngleName, SimpleAngles } from "./simple-pose.js";

export type JointStatus = "ok" | "warning" | "error";

/** Pose de referencia: cualquier subconjunto de los seis ángulos, en grados. */
export type IdealPose = Partial<Record<SimpleAngleName, number>>;

export interface JointDeviation {
  readonly joint: SimpleAngleName;
  /** Ángulo medido (grados) o `null` si la articulación no era visible. */
  readonly user: number | null;
  /** Ángulo de referencia (grados). */
  readonly ideal: number;
  /** |user - ideal| en grados. `NaN` si `user` es `null`. */
  readonly deviation: number;
  readonly status: JointStatus;
}

export interface PoseComparisonResult {
  readonly joints: readonly JointDeviation[];
  /** Articulación más severa (desempate: mayor desviación). */
  readonly worst: JointDeviation | null;
  /** Peor estado del conjunto; `ok` si la referencia está vacía. */
  readonly overallStatus: JointStatus;
  readonly engine: "pose-comparison-v1";
}

export interface CompareOptions {
  /** Umbral de aviso en grados. Por defecto 10. */
  readonly warnDeg?: number;
  /** Umbral de error en grados. Por defecto 20. */
  readonly errorDeg?: number;
  /** Sobrescrituras por articulación. */
  readonly perJoint?: Partial<
    Record<SimpleAngleName, { readonly warnDeg: number; readonly errorDeg: number }>
  >;
}

const DEFAULT_WARN_DEG = 10;
const DEFAULT_ERROR_DEG = 20;

const STATUS_RANK: Readonly<Record<JointStatus, number>> = {
  ok: 0,
  warning: 1,
  error: 2,
};

function classify(
  deviation: number,
  warnDeg: number,
  errorDeg: number,
): JointStatus {
  if (!Number.isFinite(deviation)) return "error";
  if (deviation <= warnDeg) return "ok";
  if (deviation <= errorDeg) return "warning";
  return "error";
}

/** Compara una pose observada contra una de referencia. Función pura. */
export function comparePose(
  user: SimpleAngles,
  ideal: IdealPose,
  options: CompareOptions = {},
): PoseComparisonResult {
  const warnDeg = options.warnDeg ?? DEFAULT_WARN_DEG;
  const errorDeg = options.errorDeg ?? DEFAULT_ERROR_DEG;
  const perJoint = options.perJoint ?? {};

  const joints: JointDeviation[] = [];

  for (const key of Object.keys(ideal) as SimpleAngleName[]) {
    const idealValue = ideal[key];
    if (idealValue == null || !Number.isFinite(idealValue)) continue;

    const userValue = user[key];
    const thresholds = perJoint[key] ?? { warnDeg, errorDeg };

    if (userValue == null || !Number.isFinite(userValue)) {
      // Medición ausente: se expone como `error` para que el llamante reaccione.
      joints.push({
        joint: key,
        user: null,
        ideal: idealValue,
        deviation: Number.NaN,
        status: "error",
      });
      continue;
    }

    const deviation = Math.abs(userValue - idealValue);
    joints.push({
      joint: key,
      user: userValue,
      ideal: idealValue,
      deviation,
      status: classify(deviation, thresholds.warnDeg, thresholds.errorDeg),
    });
  }

  let worst: JointDeviation | null = null;
  for (const joint of joints) {
    if (!worst) {
      worst = joint;
      continue;
    }
    const rank = STATUS_RANK[joint.status];
    const worstRank = STATUS_RANK[worst.status];
    if (rank > worstRank) {
      worst = joint;
      continue;
    }
    if (rank === worstRank) {
      const a = Number.isFinite(joint.deviation) ? joint.deviation : -1;
      const b = Number.isFinite(worst.deviation) ? worst.deviation : -1;
      if (a > b) worst = joint;
    }
  }

  return {
    joints,
    worst,
    overallStatus: worst ? worst.status : "ok",
    engine: "pose-comparison-v1",
  };
}
