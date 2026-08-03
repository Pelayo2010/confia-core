// Origen: Nokai Project — `src/core/metrics/internal/MetricSampler.ts`
// L16-103 (`SampleDecisionReason`, `SampleDecision`, `MetricSamplerStats`,
// `MetricSamplerOptions`, `MetricSampler`).
// Clasificación: implementación con estado encapsulado (propiedad de metrics,
// B04_BOUNDARY_RESOLUTION.md §3.5).
//
// Mantiene la semántica de «fallo abierto»: si una política lanza, el evento
// no se bloquea y el incidente se contabiliza. El sampler nunca propaga la
// excepción hacia arriba (ADR-004).

import type { MetricEvent } from "./metric-event.js";
import type { SamplingPolicy } from "./sampling-policy.js";
import { alwaysSampler } from "./sampling-policy.js";
import type { CardinalityPolicy } from "./cardinality-policy.js";
import { unlimitedCardinalityPolicy } from "./cardinality-policy.js";

/** Motivo de la decisión de muestreo. */
export type SampleDecisionReason =
  | "admitted"
  | "sampled_out"
  | "cardinality_evicted";

/** Decisión del sampler para un evento concreto. */
export interface SampleDecision {
  readonly allow: boolean;
  readonly reason: SampleDecisionReason;
  readonly evictedKey?: string;
}

/** Contadores acumulados del sampler. */
export interface MetricSamplerStats {
  readonly sampled: number;
  readonly droppedBySampling: number;
  readonly evictedByCardinality: number;
  readonly activeSeries: number;
  readonly droppedSeries: number;
  readonly errors: number;
}

/** Opciones de composición del sampler. */
export interface MetricSamplerOptions {
  readonly sampling?: SamplingPolicy;
  readonly cardinality?: CardinalityPolicy;
}

/** Compone muestreo y cardinalidad antes del fan-out a exportadores. */
export class MetricSampler {
  private readonly sampling: SamplingPolicy;
  private readonly cardinality: CardinalityPolicy;
  private sampled = 0;
  private droppedBySampling = 0;
  private evictedByCardinality = 0;
  private errors = 0;

  constructor(options: MetricSamplerOptions = {}) {
    this.sampling = options.sampling ?? alwaysSampler();
    this.cardinality = options.cardinality ?? unlimitedCardinalityPolicy();
  }

  /** Decide si el evento continúa; nunca lanza. */
  decide(event: MetricEvent): SampleDecision {
    try {
      if (!this.sampling.shouldSample(event)) {
        this.droppedBySampling += 1;
        return { allow: false, reason: "sampled_out" };
      }
    } catch {
      // Fallo abierto: una política defectuosa no bloquea el pipeline.
      this.errors += 1;
    }

    let evictedKey: string | undefined;
    try {
      const decision = this.cardinality.admit(event);
      if (decision.evictedKey !== undefined) {
        evictedKey = decision.evictedKey;
        this.evictedByCardinality += 1;
      }
    } catch {
      this.errors += 1;
    }

    this.sampled += 1;
    return {
      allow: true,
      reason: evictedKey !== undefined ? "cardinality_evicted" : "admitted",
      evictedKey,
    };
  }

  stats(): MetricSamplerStats {
    return Object.freeze({
      sampled: this.sampled,
      droppedBySampling: this.droppedBySampling,
      evictedByCardinality: this.evictedByCardinality,
      activeSeries: this.cardinality.activeSeries(),
      droppedSeries: this.cardinality.droppedSeries(),
      errors: this.errors,
    });
  }

  reset(): void {
    this.sampled = 0;
    this.droppedBySampling = 0;
    this.evictedByCardinality = 0;
    this.errors = 0;
  }
}
