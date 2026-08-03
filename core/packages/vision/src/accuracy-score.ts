// Origen: Nokai Project — `src/core/vision/accuracyScore.ts` (íntegro).
// Clasificación: servicio de dominio puro (scoring determinista de sesión).

import type { JointStatus, PoseComparisonResult } from "./pose-comparison.js";
import type { SimpleAngleName } from "./simple-pose.js";
import { resolveJointCue, type JointCueResolver } from "./joint-cue.js";

/** Muestra por fotograma: estado de las articulaciones comparadas. */
export interface FrameSample {
  readonly joints: readonly {
    readonly joint: SimpleAngleName;
    /** `NaN` = no visible. */
    readonly deviation: number;
    readonly status: JointStatus;
  }[];
  /** Marca temporal en ms; sólo se usa para calcular la duración. */
  readonly ts: number;
}

export interface JointAccuracy {
  readonly joint: SimpleAngleName;
  /** 0–100, media de la puntuación por fotograma en los visibles. */
  readonly score: number;
  readonly meanDeviation: number;
  readonly samples: number;
  /** % de fotogramas contribuyentes en estado `error`. 0..100 */
  readonly errorPercent: number;
}

export type AccuracyVerdict = "excellent" | "good" | "acceptable" | "needs_work";

export interface MainError {
  readonly joint: SimpleAngleName;
  /** Etiqueta aportada por la vertical; ausente si no hay resolver (D-V5). */
  readonly label?: string;
  /** Mensaje aportado por la vertical; ausente si no hay resolver (D-V5). */
  readonly message?: string;
  readonly meanDeviation: number;
  readonly errorPercent: number;
}

export interface SessionAccuracy {
  readonly engine: "accuracy-v1";
  readonly score: number;
  readonly verdict: AccuracyVerdict;
  readonly joints: readonly JointAccuracy[];
  readonly mainErrors: readonly MainError[];
  readonly framesTotal: number;
  readonly framesUsed: number;
  readonly durationMs: number;
  readonly degraded: boolean;
}

const WARN_DEG = 10;
const ERROR_DEG = 20;
const MIN_FRAMES = 10;
const MIN_JOINT_SAMPLES = 5;

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

/**
 * Puntuación de una articulación en un fotograma.
 *  - ok      → 100
 *  - warning → lineal 100 (en WARN_DEG) → 60 (en ERROR_DEG)
 *  - error   → max(0, 60 − (dev − ERROR_DEG) × 3)
 *  - ausente → no contribuye (`null`)
 */
function frameJointScore(deviation: number, status: JointStatus): number | null {
  if (status === "ok") return 100;
  if (!Number.isFinite(deviation)) return null;
  if (status === "warning") {
    const t = (deviation - WARN_DEG) / Math.max(1, ERROR_DEG - WARN_DEG);
    return clamp(100 - t * 40, 60, 100);
  }
  return clamp(60 - (deviation - ERROR_DEG) * 3, 0, 60);
}

function verdictFor(score: number): AccuracyVerdict {
  if (score >= 85) return "excellent";
  if (score >= 70) return "good";
  if (score >= 55) return "acceptable";
  return "needs_work";
}

/**
 * Convierte una comparación en muestra de fotograma. `ts` es obligatorio: el
 * Core no lee el reloj del sistema (D-V3).
 */
export function comparisonToFrame(
  comparison: PoseComparisonResult,
  ts: number,
): FrameSample {
  return {
    ts,
    joints: comparison.joints.map((j) => ({
      joint: j.joint,
      deviation: j.deviation,
      status: j.status,
    })),
  };
}

interface JointAccumulator {
  sum: number;
  samples: number;
  devSum: number;
  errors: number;
}

/** Agrega los fotogramas de una sesión en una puntuación. Función pura. */
export function scoreSession(
  frames: readonly FrameSample[],
  resolver: JointCueResolver | null = null,
): SessionAccuracy {
  const framesTotal = frames.length;
  const empty: SessionAccuracy = {
    engine: "accuracy-v1",
    score: 0,
    verdict: "needs_work",
    joints: [],
    mainErrors: [],
    framesTotal,
    framesUsed: 0,
    durationMs: 0,
    degraded: true,
  };
  if (framesTotal === 0) return empty;

  let tMin = Number.POSITIVE_INFINITY;
  let tMax = Number.NEGATIVE_INFINITY;

  const acc = new Map<SimpleAngleName, JointAccumulator>();
  let framesUsed = 0;

  for (const frame of frames) {
    if (Number.isFinite(frame.ts)) {
      if (frame.ts < tMin) tMin = frame.ts;
      if (frame.ts > tMax) tMax = frame.ts;
    }
    let contributed = false;
    for (const j of frame.joints) {
      const s = frameJointScore(j.deviation, j.status);
      if (s == null) continue;
      contributed = true;
      const slot = acc.get(j.joint) ?? { sum: 0, samples: 0, devSum: 0, errors: 0 };
      slot.sum += s;
      slot.samples += 1;
      if (Number.isFinite(j.deviation)) slot.devSum += j.deviation;
      if (j.status === "error") slot.errors += 1;
      acc.set(j.joint, slot);
    }
    if (contributed) framesUsed += 1;
  }

  const durationMs =
    Number.isFinite(tMin) && Number.isFinite(tMax) ? Math.max(0, tMax - tMin) : 0;

  if (framesUsed < MIN_FRAMES || acc.size === 0) {
    return { ...empty, framesTotal, framesUsed, durationMs };
  }

  const joints: JointAccuracy[] = Array.from(acc.entries())
    .map(([joint, v]) => ({
      joint,
      score: Math.round(v.sum / v.samples),
      meanDeviation: v.samples > 0 ? Number((v.devSum / v.samples).toFixed(1)) : 0,
      samples: v.samples,
      errorPercent: Math.round((v.errors / v.samples) * 100),
    }))
    .sort((a, b) => a.score - b.score);

  let totalSum = 0;
  let totalSamples = 0;
  for (const v of acc.values()) {
    totalSum += v.sum;
    totalSamples += v.samples;
  }
  const overall = totalSamples > 0 ? Math.round(totalSum / totalSamples) : 0;
  const score = clamp(overall, 0, 100);

  const mainErrors: MainError[] = joints
    .filter((j) => j.samples >= MIN_JOINT_SAMPLES && j.score < 70)
    .slice(0, 3)
    .map((j) => {
      const cue = resolveJointCue(
        {
          joint: j.joint,
          user: 0,
          ideal: 0,
          deviation: j.meanDeviation,
          status: j.score < 50 ? "error" : "warning",
        },
        resolver,
      );
      const base = {
        joint: j.joint,
        meanDeviation: j.meanDeviation,
        errorPercent: j.errorPercent,
      };
      if (!cue) return base;
      return cue.label === undefined
        ? { ...base, message: cue.message }
        : { ...base, message: cue.message, label: cue.label };
    });

  return {
    engine: "accuracy-v1",
    score,
    verdict: verdictFor(score),
    joints,
    mainErrors,
    framesTotal,
    framesUsed,
    durationMs,
    degraded: false,
  };
}
