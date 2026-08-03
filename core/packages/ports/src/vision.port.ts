// Origen: Nokai Project — `src/core/vision/visionPort.ts` y
// `src/core/vision/jointCuePort.ts`.
// Propietario semántico: `vision`. Los modelos de pose (`poseTypes.ts`,
// `bodyFrame.ts`) pertenecen a ese paquete y entran como genéricos (ADR-003).

import type { PortResult } from "./common.js";

/** Analítica de visión sobre un fotograma o secuencia. */
export interface VisionPort<TFrame, TAnalysis> {
  readonly analyze: (frame: TFrame) => PortResult<TAnalysis>;
  readonly analyzeSequence: (
    frames: readonly TFrame[],
  ) => PortResult<readonly TAnalysis[]>;
}

/** Solicitud de indicación técnica sobre una articulación. */
export interface JointCueQuery<TAnalysis> {
  readonly joint: string;
  readonly analysis: TAnalysis;
}

/** Emisión de indicaciones técnicas derivadas del análisis de visión. */
export interface JointCuePort<TAnalysis, TCue> {
  readonly getCue: (query: JointCueQuery<TAnalysis>) => PortResult<TCue | null>;
}