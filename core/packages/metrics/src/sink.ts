// Origen: Nokai Project — `src/core/framework/observability/types.ts` L29-33
// (`MetricsSink`).
// Clasificación: contrato estructural replicado (no propiedad de este paquete).
//
// El contrato `MetricsSink` pertenece a `@pelayo2010/observability`
// (B04_BOUNDARY_RESOLUTION.md §3.4). `MetricsRegistry` es su implementación
// (§3.5) y el baseline sitúa `metrics` antes que `observability`. Para no
// invertir la propiedad semántica (ADR-003) ni adelantar trabajo del paquete
// posterior, aquí se declara únicamente la forma estructural que el registry
// satisface, sin exportarla como contrato público del Core.
// Ver divergencia D-M2 e incidencia I-28.

import type { MetricTags } from "./metric-event.js";

/** Forma estructural del sink de métricas que el registry satisface. */
export interface MetricsSinkShape {
  counter(name: string, value?: number, tags?: MetricTags): void;
  gauge(name: string, value: number, tags?: MetricTags): void;
  histogram(name: string, value: number, tags?: MetricTags): void;
}
