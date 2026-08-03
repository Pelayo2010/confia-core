// @pelayo2010/observability — superficie pública del paquete (nivel 5).
//
// Alcance exacto: B04_BOUNDARY_RESOLUTION.md §3.4 — contratos de logging,
// métricas, tracing y diagnóstico, más sus implementaciones noop. El backend
// de métricas (`MetricsRegistry`, exportadores) es de `@pelayo2010/metrics` (§3.5);
// los adaptadores concretos (consola, HTTP, Prometheus, OpenTelemetry) son de
// `@pelayo2010/adapters` (ADR-002).
//
// Dependencias declaradas: `@pelayo2010/types` y `@pelayo2010/runtime` (solo tipos).

export type { ObservabilityErrorCode, ObservabilityError } from "./errors.js";

export type {
  LogLevel,
  LogFields,
  LogSink,
  KernelLogger,
  KernelLoggerOptions,
} from "./log.js";
export { createKernelLogger, NOOP_LOGGER } from "./logger.js";

export type { MetricKind, MetricTags, MetricsSink } from "./metrics-sink.js";
export type { TraceSpan, Tracer } from "./tracing.js";
export type { HealthStatus, HealthReport, HealthCheck, HealthRegistry } from "./health.js";
export type { Observability } from "./observability.js";

export type { InMemoryHealthRegistryOptions } from "./noop.js";
export {
  InMemoryHealthRegistry,
  NOOP_METRICS,
  NOOP_SPAN,
  NOOP_TRACER,
  NOOP_OBSERVABILITY,
  createNoopObservability,
} from "./noop.js";

export type {
  ExporterHealthStatus,
  ExporterHealthOptions,
  ExporterHealthSnapshot,
} from "./exporter-health.js";
export { ExporterHealth, createExporterHealth } from "./exporter-health.js";

export type { MetricsHealthSnapshot, MetricsHealthCheckerOptions } from "./metrics-health.js";
export { MetricsHealthChecker } from "./metrics-health.js";

export type {
  RuntimeHealthStatus,
  RuntimeProviderHealthSnapshot,
  RuntimeHealthInput,
  RuntimeHealthSnapshot,
} from "./runtime-health.js";
export { evaluateRuntimeHealth } from "./runtime-health.js";
