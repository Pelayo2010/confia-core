// Origen: Nokai Project — `src/core/framework/observability/types.ts` L63-75.
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4).
// Clasificación: contrato (interfaz pura).

import type { HealthRegistry } from "./health.js";
import type { KernelLogger } from "./log.js";
import type { MetricsSink } from "./metrics-sink.js";
import type { Tracer } from "./tracing.js";

/**
 * Contenedor inmutable de los cuatro canales de observabilidad. El Core lo
 * acepta de forma opcional; sin él se usa `NOOP_OBSERVABILITY`.
 */
export interface Observability {
  readonly logger: KernelLogger;
  readonly metrics: MetricsSink;
  readonly tracer: Tracer;
  readonly health: HealthRegistry;
}
