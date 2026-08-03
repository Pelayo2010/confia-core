// Origen: Nokai Project — `src/core/metrics/MetricsExporter.ts` L15-24
// (`MetricKind`, `MetricEvent`) y `framework/observability/types.ts` L19-27
// (`MetricTags`).
// Clasificación: contrato (tipo estructural).
//
// `MetricTags` pertenece semánticamente a `@pelayo2010/observability`
// (B04_BOUNDARY_RESOLUTION.md §3.4). Este paquete se migra antes que
// `observability` según el orden del baseline, por lo que declara aquí la
// forma estructural mínima; ver divergencia D-M1 e incidencia I-28.

/** Naturaleza de la medida transportada por un evento de métrica. */
export type MetricKind = "counter" | "gauge" | "histogram";

/** Etiquetas de baja cardinalidad asociadas a una serie. */
export type MetricTags = Readonly<Record<string, string | number | boolean>>;

/** Evento de métrica ya normalizado, listo para exportar. */
export interface MetricEvent {
  readonly kind: MetricKind;
  readonly name: string;
  readonly value: number;
  readonly tags?: MetricTags;
  /** epoch ms — inyectado por el registry al despachar. */
  readonly timestamp: number;
}
