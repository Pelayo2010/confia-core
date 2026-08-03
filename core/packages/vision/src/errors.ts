// Códigos de error del dominio Vision (ADR-004). Sólo tipos.
// El origen lanzaba `Error` en `getVisionPort()`; aquí no hay excepciones.
// Clasificación: tipo.

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios del dominio Vision. */
export type VisionErrorCode =
  | "vision/detector-unavailable"
  | "vision/not-initialized"
  | "vision/frame-rejected"
  | "vision/inference-failed"
  | "vision/provider-unavailable";

/** `CoreError` restringido a los códigos de este dominio. */
export type VisionError = CoreErrorOf<VisionErrorCode>;
