// Origen: Nokai Project — `src/core/metrics/health/ExporterHealth.ts` L16-138.
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4 + criterio C-4:
// diagnóstico, no backend de métricas; la ubicación física del origen bajo
// `metrics/` no determina la propiedad — ADR-003, ambigüedad A-2).
// Clasificación: helper con estado encapsulado.
//
// Sin timers, sin I/O: pura observación sobre invocaciones registradas.

import type { Result } from "@pelayo2010/types";
import type { ObservabilityError } from "./errors.js";
import { coreError, err, messageOf, ok } from "./result.js";

/** Estado observable de un exportador. */
export type ExporterHealthStatus = "healthy" | "degraded" | "down";

/** Opciones de construcción de `ExporterHealth`. */
export interface ExporterHealthOptions {
  readonly exporterId: string;
  /** Tamaño de la ventana rodante de muestras (default 50). */
  readonly windowSize?: number;
  /** errorRate por encima del cual se considera `degraded` (default 0.1). */
  readonly warnRate?: number;
  /** errorRate a partir del cual se considera `down` (default 0.5). */
  readonly downRate?: number;
  /** Reloj inyectable — resultados deterministas. */
  readonly clock?: () => number;
}

/** Instantánea del estado de un exportador. */
export interface ExporterHealthSnapshot {
  readonly exporterId: string;
  readonly status: ExporterHealthStatus;
  readonly lastSuccessAt: number | null;
  readonly lastErrorAt: number | null;
  readonly lastError: string | null;
  readonly avgLatencyMs: number;
  readonly successCount: number;
  readonly errorCount: number;
  readonly availability: number;
  readonly sampleSize: number;
}

interface Sample {
  readonly ok: boolean;
  readonly latencyMs: number;
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

/**
 * Ventana rodante de observaciones de un exportador. Estado mutable
 * encapsulado; se construye con `createExporterHealth`.
 */
export class ExporterHealth {
  readonly exporterId: string;
  private readonly windowSize: number;
  private readonly warnRate: number;
  private readonly downRate: number;
  private readonly clock: () => number;

  private samples: Sample[] = [];
  private lastSuccessAt: number | null = null;
  private lastErrorAt: number | null = null;
  private lastError: string | null = null;
  private totalSuccess = 0;
  private totalError = 0;

  /**
   * Uso recomendado: `createExporterHealth`, que valida las opciones y
   * devuelve `Result` (ADR-004). El constructor satura los valores fuera de
   * rango en lugar de lanzar.
   */
  constructor(options: ExporterHealthOptions) {
    this.exporterId = options.exporterId;
    this.windowSize = Math.max(1, Math.floor(options.windowSize ?? 50));
    const warn = clamp01(options.warnRate ?? 0.1);
    const down = clamp01(options.downRate ?? 0.5);
    this.downRate = Math.max(warn, down);
    this.warnRate = warn;
    this.clock = options.clock ?? ((): number => Date.now());
  }

  /** Registra una exportación correcta y su latencia. */
  recordSuccess(latencyMs: number): void {
    this.pushSample({ ok: true, latencyMs: normalizeLatency(latencyMs) });
    this.lastSuccessAt = this.clock();
    this.totalSuccess += 1;
  }

  /** Registra una exportación fallida. */
  recordError(cause: unknown, latencyMs = 0): void {
    this.pushSample({ ok: false, latencyMs: normalizeLatency(latencyMs) });
    this.lastErrorAt = this.clock();
    this.lastError = messageOf(cause ?? "unknown");
    this.totalError += 1;
  }

  /** Estado actual derivado de la ventana rodante. */
  snapshot(): ExporterHealthSnapshot {
    const size = this.samples.length;
    const errors = this.samples.reduce((n, s) => n + (s.ok ? 0 : 1), 0);
    const errorRate = size === 0 ? 0 : errors / size;
    const status: ExporterHealthStatus =
      errorRate >= this.downRate ? "down" : errorRate > this.warnRate ? "degraded" : "healthy";
    const totalLatency = this.samples.reduce((n, s) => n + s.latencyMs, 0);
    const totalObserved = this.totalSuccess + this.totalError;
    return Object.freeze({
      exporterId: this.exporterId,
      status,
      lastSuccessAt: this.lastSuccessAt,
      lastErrorAt: this.lastErrorAt,
      lastError: this.lastError,
      avgLatencyMs: size === 0 ? 0 : totalLatency / size,
      successCount: this.totalSuccess,
      errorCount: this.totalError,
      availability: totalObserved === 0 ? 1 : this.totalSuccess / totalObserved,
      sampleSize: size,
    });
  }

  /** Vacía la ventana y los contadores acumulados. */
  reset(): void {
    this.samples = [];
    this.lastSuccessAt = null;
    this.lastErrorAt = null;
    this.lastError = null;
    this.totalSuccess = 0;
    this.totalError = 0;
  }

  private pushSample(sample: Sample): void {
    this.samples.push(sample);
    if (this.samples.length > this.windowSize) {
      this.samples.splice(0, this.samples.length - this.windowSize);
    }
  }
}

function normalizeLatency(latencyMs: number): number {
  return Number.isFinite(latencyMs) ? Math.max(0, latencyMs) : 0;
}

/** Valida las opciones y construye el rastreador (ADR-004). */
export function createExporterHealth(
  options: ExporterHealthOptions,
): Result<ExporterHealth, ObservabilityError> {
  if (options.exporterId.length === 0) {
    return err(coreError("OBSERVABILITY_VALIDATION", "exporterId es obligatorio"));
  }
  const warn = clamp01(options.warnRate ?? 0.1);
  const down = clamp01(options.downRate ?? 0.5);
  if (warn > down) {
    return err(coreError("OBSERVABILITY_VALIDATION", "warnRate no puede superar downRate"));
  }
  return ok(new ExporterHealth(options));
}
