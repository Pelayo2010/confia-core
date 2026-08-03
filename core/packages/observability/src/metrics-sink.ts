// Origen: Nokai Project — `src/core/framework/observability/types.ts` L19-33.
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4).
// Clasificación: contrato (tipos e interfaz pura).
//
// Este paquete posee el **contrato**; las implementaciones que agregan y
// exportan (`MetricsRegistry`, exportadores) son de `@pelayo2010/metrics`
// (B04 §3.5). No se importa `@pelayo2010/metrics` para no invertir la dirección
// de dependencia declarada (`metrics → observability`).

/** Naturaleza de la medida transportada por una métrica. */
export type MetricKind = "counter" | "gauge" | "histogram";

/** Etiquetas dimensionales de una métrica. Valores primitivos serializables. */
export type MetricTags = Readonly<Record<string, string | number | boolean>>;

/**
 * Sink de métricas. Las llamadas son fire-and-forget desde la perspectiva del
 * Core: bufferizar o agrupar es responsabilidad de la implementación.
 */
export interface MetricsSink {
  counter(name: string, value?: number, tags?: MetricTags): void;
  gauge(name: string, value: number, tags?: MetricTags): void;
  histogram(name: string, value: number, tags?: MetricTags): void;
}
