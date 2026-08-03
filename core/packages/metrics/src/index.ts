// @pelayo2010/metrics — superficie pública del paquete (Nivel 5 del bootstrap).
//
// Backend de métricas del Core: agregación, políticas y exportadores
// (B04_BOUNDARY_RESOLUTION.md §3.5). Los contratos de telemetría
// (`MetricsSink`, `Tracer`, `KernelLogger`, `HealthCheck`) pertenecen a
// `@pelayo2010/observability` (§3.4) y no se declaran aquí.
//
// Dependencia permitida y única: `@pelayo2010/types`.
// Cero `throw`, cero I/O implícita, cero singletons, cero validación externa.

export type { MetricsErrorCode, MetricsError } from "./errors.js";

export type { MetricKind, MetricTags, MetricEvent } from "./metric-event.js";
export type { MetricsExporter } from "./exporter.js";

export type { SeriesTouchResult } from "./series-registry.js";
export { SeriesRegistry, createSeriesRegistry, seriesKey } from "./series-registry.js";

export type { SamplingPolicy } from "./sampling-policy.js";
export {
  alwaysSampler,
  neverSampler,
  everyNSampler,
  probabilisticSampler,
  perKindSampler,
} from "./sampling-policy.js";

export type { CardinalityPolicy, CardinalityDecision } from "./cardinality-policy.js";
export { lruCardinalityPolicy, unlimitedCardinalityPolicy } from "./cardinality-policy.js";

export type {
  SampleDecision,
  SampleDecisionReason,
  MetricSamplerStats,
  MetricSamplerOptions,
} from "./sampler.js";
export { MetricSampler } from "./sampler.js";

export type { MetricsRegistryOptions, MetricsRegistryStats } from "./registry.js";
export { MetricsRegistry, createMetricsRegistry } from "./registry.js";

export type { ConsoleExporterOptions } from "./exporters/console-exporter.js";
export { ConsoleExporter } from "./exporters/console-exporter.js";
export type {
  PrometheusExporterOptions,
  PrometheusSnapshot,
} from "./exporters/prometheus-exporter.js";
export { PrometheusExporter } from "./exporters/prometheus-exporter.js";
export type {
  OTelCounter,
  OTelUpDownCounter,
  OTelHistogram,
  OTelMeterLike,
  OpenTelemetryExporterOptions,
} from "./exporters/opentelemetry-exporter.js";
export { OpenTelemetryExporter } from "./exporters/opentelemetry-exporter.js";
