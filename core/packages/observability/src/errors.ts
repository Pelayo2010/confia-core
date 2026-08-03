// Origen: Nokai Project — `src/core/metrics/health/ExporterHealth.ts` L62-71
// (`TypeError`, `RangeError`) y `health/MetricsHealthChecker.ts` L39-43
// (`Error` de tracker duplicado).
// Clasificación: contrato (tipo estructural).
//
// ADR-004: el Core no lanza excepciones ni define clases de error. El prefijo
// heredado `NOKAI_CORE_*` se descarta (ADR-007).

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error del dominio Observability. */
export type ObservabilityErrorCode =
  | "OBSERVABILITY_VALIDATION"
  | "OBSERVABILITY_DUPLICATE_TRACKER"
  | "OBSERVABILITY_CHECK_FAILED";

/** Error del dominio Observability, normalizado a `CoreError` (ADR-004). */
export type ObservabilityError = CoreErrorOf<ObservabilityErrorCode>;
