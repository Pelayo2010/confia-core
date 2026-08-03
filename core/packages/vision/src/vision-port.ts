// Origen: Nokai Project — `src/core/vision/visionPort.ts` L13-40.
// Clasificación: contrato / interfaz (puerto de dominio).
//
// Divergencia D-V6: el registro singleton del origen (`setVisionPort`,
// `getVisionPort`, `hasVisionPort`, L42-61) NO se migra: es estado global
// mutable y su `getVisionPort` lanza excepción (ADR-002, ADR-004). La
// inyección de la implementación corresponde a `@pelayo2010/adapters`.
//
// `@pelayo2010/ports` declara un `VisionPort<TFrame, TAnalysis>` genérico de
// análisis. Este puerto modela el ciclo de vida del detector del origen
// (`init`/`detectForVideo`/`dispose`), que aquél no cubre.

import type { PortResult } from "@pelayo2010/ports";

/** Landmark normalizado 0..1 en espacio de imagen, agnóstico de proveedor. */
export interface VisionLandmark {
  readonly x: number;
  readonly y: number;
  readonly z?: number;
  readonly visibility?: number;
}

/** Resultado de inferencia: N poses × landmarks (convención BlazePose). */
export interface VisionDetectionResult {
  readonly landmarks: readonly (readonly VisionLandmark[])[];
  readonly worldLandmarks?: readonly (readonly VisionLandmark[])[];
}

/**
 * Fuente de imagen. Opaca para el Core: sólo el adaptador sabe si es un
 * elemento de vídeo, un mapa de bits u otra cosa.
 */
export type VisionFrameSource = unknown;

/** Contrato de detección de pose. El Core no conoce el motor de inferencia. */
export interface CoreVisionPort {
  /** Prepara el detector (descarga de modelo, aceleración…). */
  readonly init: () => PortResult<void>;
  /** Infiere sobre un fotograma situado en `timestampMs`. */
  readonly detectForVideo: (
    source: VisionFrameSource,
    timestampMs: number,
  ) => PortResult<VisionDetectionResult | null>;
  /** Libera los recursos del detector. */
  readonly dispose: () => PortResult<void>;
}
