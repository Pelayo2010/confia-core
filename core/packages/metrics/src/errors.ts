// Origen: Nokai Project — `src/core/metrics/MetricsRegistry.ts` L87-91
// (`TypeError`, `Error` de exporter duplicado), `internal/SeriesRegistry.ts`
// L22-24, `policies/SamplingPolicy.ts` L34-36, L57-59 y
// `exporters/OpenTelemetryExporter.ts` L42.
// Clasificación: contrato (tipo estructural).
//
// ADR-004: el Core no lanza excepciones ni define clases de error; toda la
// familia de fallos del origen se normaliza a códigos serializables sobre
// `CoreError`. El prefijo heredado `NOKAI_CORE_*` se descarta (ADR-007).

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error del dominio Metrics. */
export type MetricsErrorCode =
  | "METRICS_VALIDATION"
  | "METRICS_DUPLICATE_EXPORTER"
  | "METRICS_DISPOSED"
  | "METRICS_EXPORT_FAILED";

/** Error del dominio Metrics, normalizado a `CoreError` (ADR-004). */
export type MetricsError = CoreErrorOf<MetricsErrorCode>;
