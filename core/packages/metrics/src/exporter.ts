// Origen: Nokai Project — `src/core/metrics/MetricsExporter.ts` L26-35
// (`MetricsExporter`).
// Clasificación: contrato (puerto del backend de métricas).
//
// El puerto es propiedad de `@pelayo2010/metrics` porque describe el backend, no
// el sink que consume el Kernel (B04_BOUNDARY_RESOLUTION.md §3.5).

import type { MetricEvent } from "./metric-event.js";

/** Puerto que implementa cualquier backend de exportación de métricas. */
export interface MetricsExporter {
  /** Identificador estable; aísla fallos y evita duplicados. */
  readonly id: string;
  /** Consume un evento ya normalizado. */
  export(event: MetricEvent): void | Promise<void>;
  /** Opcional: drena buffers internos. */
  flush?(): void | Promise<void>;
  /** Opcional: cierra recursos. */
  shutdown?(): void | Promise<void>;
}
