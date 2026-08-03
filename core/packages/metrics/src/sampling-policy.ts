// Origen: Nokai Project — `src/core/metrics/policies/SamplingPolicy.ts`
// L14-90 (`SamplingPolicy`, `alwaysSampler`, `neverSampler`, `everyNSampler`,
// `probabilisticSampler`, `perKindSampler`).
// Clasificación: contrato + implementaciones puras (propiedad de metrics,
// B04_BOUNDARY_RESOLUTION.md §3.5).
//
// Divergencia D-M4: `everyNSampler` y `probabilisticSampler` lanzaban
// `TypeError` (L34-36, L57-59); aquí devuelven `Result` (ADR-004).

import type { Result } from "@pelayo2010/types";
import type { MetricEvent, MetricKind } from "./metric-event.js";
import type { MetricsError } from "./errors.js";
import { coreError, err, ok } from "./result.js";

/** Política de muestreo: decide si un evento continúa el pipeline. */
export interface SamplingPolicy {
  readonly id: string;
  shouldSample(event: MetricEvent): boolean;
}

/** Siempre muestrea. Equivale a la ausencia de política. */
export function alwaysSampler(): SamplingPolicy {
  return { id: "always", shouldSample: () => true };
}

/** Nunca muestrea. Desactiva sin desregistrar exportadores. */
export function neverSampler(): SamplingPolicy {
  return { id: "never", shouldSample: () => false };
}

/** Uno de cada `n` eventos, determinista y global. */
export function everyNSampler(n: number): Result<SamplingPolicy, MetricsError> {
  if (!Number.isFinite(n) || n <= 0) {
    return err(
      coreError("METRICS_VALIDATION", "n must be a positive number", { n }),
    );
  }
  const step = Math.max(1, Math.floor(n));
  let counter = 0;
  return ok({
    id: `every-${step}`,
    shouldSample(): boolean {
      counter += 1;
      return counter % step === 0;
    },
  });
}

/** Muestreo probabilístico con `p ∈ [0,1]` y `rng` inyectable. */
export function probabilisticSampler(
  p: number,
  rng: () => number = Math.random,
): Result<SamplingPolicy, MetricsError> {
  if (!Number.isFinite(p)) {
    return err(
      coreError("METRICS_VALIDATION", "p must be a finite number", { p }),
    );
  }
  const prob = Math.max(0, Math.min(1, p));
  return ok({
    id: `probabilistic-${prob}`,
    shouldSample(): boolean {
      if (prob <= 0) return false;
      if (prob >= 1) return true;
      return rng() < prob;
    },
  });
}

/** Una política distinta por `MetricKind`; la ausencia equivale a `always`. */
export function perKindSampler(
  map: Partial<Record<MetricKind, SamplingPolicy>>,
): SamplingPolicy {
  const resolved: Record<MetricKind, SamplingPolicy> = {
    counter: map.counter ?? alwaysSampler(),
    gauge: map.gauge ?? alwaysSampler(),
    histogram: map.histogram ?? alwaysSampler(),
  };
  return {
    id: `per-kind[${resolved.counter.id},${resolved.gauge.id},${resolved.histogram.id}]`,
    shouldSample(event: MetricEvent): boolean {
      return resolved[event.kind].shouldSample(event);
    },
  };
}
