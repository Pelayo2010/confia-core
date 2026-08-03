// Adaptador del dominio Vision. El motor de inferencia (MediaPipe/BlazePose u
// otro) se inyecta como forma estructural: la librería concreta no se importa
// (ADR-002, incidencia I-47). Sustituye al registro singleton del origen
// (`setVisionPort`/`getVisionPort`), no migrado por D-V6.

import type { AsyncResult } from "@pelayo2010/types";
import type {
  CoreVisionPort,
  VisionDetectionResult,
  VisionFrameSource,
  VisionLandmark,
} from "@pelayo2010/vision";
import type { AdapterError } from "../errors.js";
import { coreError, err, messageOf, ok } from "../result.js";

/** Detector de pose del proveedor. */
export interface PoseDetectorClient {
  initialize?(): void | Promise<void>;
  detectForVideo(source: VisionFrameSource, timestampMs: number): unknown;
  close?(): void | Promise<void>;
}

function toLandmark(raw: unknown): VisionLandmark | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const record = raw as Readonly<Record<string, unknown>>;
  const { x, y, z, visibility } = record;
  if (typeof x !== "number" || typeof y !== "number") return undefined;
  const landmark: VisionLandmark = {
    x,
    y,
    ...(typeof z === "number" ? { z } : {}),
    ...(typeof visibility === "number" ? { visibility } : {}),
  };
  return landmark;
}

function toLandmarkSets(raw: unknown): readonly (readonly VisionLandmark[])[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const sets: (readonly VisionLandmark[])[] = [];
  for (const set of raw) {
    if (!Array.isArray(set)) return undefined;
    const landmarks: VisionLandmark[] = [];
    for (const item of set) {
      const landmark = toLandmark(item);
      if (landmark === undefined) return undefined;
      landmarks.push(landmark);
    }
    sets.push(landmarks);
  }
  return sets;
}

/** Normaliza la salida del proveedor al contrato del Core (ADR-002). */
export function toVisionDetectionResult(raw: unknown): VisionDetectionResult | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Readonly<Record<string, unknown>>;
  const landmarks = toLandmarkSets(record["landmarks"]);
  if (landmarks === undefined) return null;
  const world = toLandmarkSets(record["worldLandmarks"]);
  return world === undefined ? { landmarks } : { landmarks, worldLandmarks: world };
}

/** Construye un `CoreVisionPort` sobre el detector inyectado. */
export function createVisionPortAdapter(detector: PoseDetectorClient): CoreVisionPort {
  const fail = (stage: string, cause: unknown): AdapterError =>
    coreError("ADAPTER_FAILED", `vision ${stage} failed: ${messageOf(cause)}`, { stage });

  const init = async (): AsyncResult<void> => {
    try {
      if (detector.initialize !== undefined) await Promise.resolve(detector.initialize());
      return ok(undefined);
    } catch (cause) {
      return err(fail("init", cause));
    }
  };

  const detectForVideo = async (
    source: VisionFrameSource,
    timestampMs: number,
  ): AsyncResult<VisionDetectionResult | null> => {
    try {
      const raw = await Promise.resolve(detector.detectForVideo(source, timestampMs));
      return ok(toVisionDetectionResult(raw));
    } catch (cause) {
      return err(fail("detectForVideo", cause));
    }
  };

  const dispose = async (): AsyncResult<void> => {
    try {
      if (detector.close !== undefined) await Promise.resolve(detector.close());
      return ok(undefined);
    } catch (cause) {
      return err(fail("dispose", cause));
    }
  };

  return { init, detectForVideo, dispose };
}