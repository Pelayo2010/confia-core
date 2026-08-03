// Origen: Nokai Project — `src/core/framework/observability/types.ts` L49-61.
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4).
// Clasificación: contrato (interfaces puras).
//
// Superficie mínima, compatible en espíritu con OpenTelemetry pero sin
// adoptarla: la integración concreta es de `@pelayo2010/adapters` (ADR-002).

import type { MetricTags } from "./metrics-sink.js";

/** Span mínimo de trazado. */
export interface TraceSpan {
  setAttribute(key: string, value: string | number | boolean): void;
  recordException(err: unknown): void;
  end(): void;
}

/** Emisor de spans. */
export interface Tracer {
  startSpan(name: string, attrs?: MetricTags): TraceSpan;
}
