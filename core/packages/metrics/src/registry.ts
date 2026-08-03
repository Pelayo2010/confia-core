// Origen: Nokai Project — `src/core/metrics/MetricsRegistry.ts` L31-238
// (`MetricsRegistryOptions`, `MetricsRegistryStats`, `MetricsRegistry`).
// Clasificación: implementación con estado encapsulado (propiedad de metrics,
// B04_BOUNDARY_RESOLUTION.md §3.5: backend de `MetricsSink`).
//
// Divergencias respecto al origen:
//   D-M6 · `register` devolvía `this` y lanzaba en exporter inválido/duplicado
//          (L84-103); aquí devuelve `Result` (ADR-004).
//   D-M7 · se elimina la dependencia de `KernelLogger` y de
//          `MetricsHealthChecker`: logging y diagnóstico de salud pertenecen a
//          `@pelayo2010/observability` (B04 §3.4). Los fallos se contabilizan y se
//          exponen en `stats()` / `failures()`.

import type { Result } from "@pelayo2010/types";
import type { MetricEvent, MetricKind, MetricTags } from "./metric-event.js";
import type { MetricsExporter } from "./exporter.js";
import type { MetricsSinkShape } from "./sink.js";
import type { MetricsError } from "./errors.js";
import type { SamplingPolicy } from "./sampling-policy.js";
import type { CardinalityPolicy } from "./cardinality-policy.js";
import { MetricSampler, type MetricSamplerStats } from "./sampler.js";
import { coreError, err, messageOf, ok } from "./result.js";

/** Opciones de composición del registry. */
export interface MetricsRegistryOptions {
  readonly exporters?: readonly MetricsExporter[];
  /** Reloj inyectable — clave para determinismo en pruebas. */
  readonly clock?: () => number;
  /** Reloj de latencia; por defecto el mismo que `clock`. */
  readonly perfClock?: () => number;
  readonly sampling?: SamplingPolicy;
  readonly cardinality?: CardinalityPolicy;
  /** Nº máximo de fallos retenidos en memoria (por defecto 50). */
  readonly maxRetainedFailures?: number;
}

/** Contadores agregados del registry. */
export interface MetricsRegistryStats {
  readonly exportersActive: number;
  readonly sampler: MetricSamplerStats;
  readonly exportErrors: number;
  readonly avgExportLatencyMs: number;
}

const DEFAULT_MAX_FAILURES = 50;

/** Fan-out determinista de eventos de métrica a N exportadores. */
export class MetricsRegistry implements MetricsSinkShape {
  private readonly exporters: MetricsExporter[] = [];
  private readonly clock: () => number;
  private readonly perfClock: () => number;
  private readonly sampler: MetricSampler;
  private readonly maxRetainedFailures: number;
  private readonly recentFailures: MetricsError[] = [];
  private disposed = false;
  private exportErrors = 0;
  private latencyTotalMs = 0;
  private latencySamples = 0;

  constructor(options: MetricsRegistryOptions = {}) {
    this.clock = options.clock ?? ((): number => Date.now());
    this.perfClock = options.perfClock ?? this.clock;
    this.sampler = new MetricSampler({
      sampling: options.sampling,
      cardinality: options.cardinality,
    });
    this.maxRetainedFailures = Math.max(
      1,
      Math.floor(options.maxRetainedFailures ?? DEFAULT_MAX_FAILURES),
    );
    for (const exporter of options.exporters ?? []) this.register(exporter);
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  /** Registra un exportador; identificadores únicos y no vacíos. */
  register(exporter: MetricsExporter): Result<void, MetricsError> {
    if (this.disposed) {
      return err(coreError("METRICS_DISPOSED", "MetricsRegistry is disposed"));
    }
    if (typeof exporter.export !== "function" || exporter.id.length === 0) {
      return err(
        coreError("METRICS_VALIDATION", "invalid exporter: id and export() required"),
      );
    }
    if (this.exporters.some((e) => e.id === exporter.id)) {
      return err(
        coreError("METRICS_DUPLICATE_EXPORTER", `duplicate exporter "${exporter.id}"`, {
          exporterId: exporter.id,
        }),
      );
    }
    this.exporters.push(exporter);
    return ok(undefined);
  }

  /** Elimina un exportador por identificador. */
  unregister(id: string): boolean {
    const index = this.exporters.findIndex((e) => e.id === id);
    if (index < 0) return false;
    this.exporters.splice(index, 1);
    return true;
  }

  /** Exportadores registrados, en orden de registro. */
  list(): readonly MetricsExporter[] {
    return [...this.exporters];
  }

  // --------------------------- Sink de métricas ---------------------------

  counter(name: string, value = 1, tags?: MetricTags): void {
    this.dispatch("counter", name, value, tags);
  }

  gauge(name: string, value: number, tags?: MetricTags): void {
    this.dispatch("gauge", name, value, tags);
  }

  histogram(name: string, value: number, tags?: MetricTags): void {
    this.dispatch("histogram", name, value, tags);
  }

  // ------------------------------ Consulta --------------------------------

  stats(): MetricsRegistryStats {
    return Object.freeze({
      exportersActive: this.exporters.length,
      sampler: this.sampler.stats(),
      exportErrors: this.exportErrors,
      avgExportLatencyMs:
        this.latencySamples > 0 ? this.latencyTotalMs / this.latencySamples : 0,
    });
  }

  /** Últimos fallos de exportación observados (ventana acotada). */
  failures(): readonly MetricsError[] {
    return [...this.recentFailures];
  }

  // ------------------------------ Internos --------------------------------

  private dispatch(
    kind: MetricKind,
    name: string,
    value: number,
    tags?: MetricTags,
  ): void {
    if (this.disposed) return;
    if (name.length === 0) return;
    if (!Number.isFinite(value)) return;

    const event: MetricEvent = Object.freeze({
      kind,
      name,
      value,
      tags,
      timestamp: this.clock(),
    });

    if (!this.sampler.decide(event).allow) return;

    for (const exporter of this.exporters) {
      const start = this.perfClock();
      const outcome = this.runExport(exporter, event);
      if (outcome === undefined) {
        this.recordLatency(this.perfClock() - start);
        continue;
      }
      if (outcome instanceof Promise) {
        void outcome.then(
          () => {
            this.recordLatency(this.perfClock() - start);
          },
          (cause: unknown) => {
            this.recordFailure(exporter.id, "export", cause);
            this.recordLatency(this.perfClock() - start);
          },
        );
        continue;
      }
      this.recordFailure(exporter.id, "export", outcome.cause);
      this.recordLatency(this.perfClock() - start);
    }
  }

  /**
   * Ejecuta `export()` aislando el fallo. Devuelve `undefined` si fue bien de
   * forma síncrona, la promesa pendiente, o el fallo síncrono capturado.
   */
  private runExport(
    exporter: MetricsExporter,
    event: MetricEvent,
  ): undefined | Promise<void> | { readonly cause: unknown } {
    try {
      const result = exporter.export(event);
      return result instanceof Promise ? result : undefined;
    } catch (cause) {
      return { cause };
    }
  }

  private recordLatency(latencyMs: number): void {
    if (!Number.isFinite(latencyMs)) return;
    this.latencyTotalMs += Math.max(0, latencyMs);
    this.latencySamples += 1;
  }

  private recordFailure(
    exporterId: string,
    stage: "export" | "flush" | "shutdown",
    cause: unknown,
  ): void {
    this.exportErrors += 1;
    this.recentFailures.push(
      coreError(
        "METRICS_EXPORT_FAILED",
        `exporter "${exporterId}" failed on ${stage}: ${messageOf(cause)}`,
        { exporterId, stage },
      ),
    );
    if (this.recentFailures.length > this.maxRetainedFailures) {
      this.recentFailures.splice(
        0,
        this.recentFailures.length - this.maxRetainedFailures,
      );
    }
  }

  /** Drena y cierra cada exportador de forma aislada. Idempotente. */
  async dispose(): Promise<Result<void, MetricsError>> {
    if (this.disposed) return ok(undefined);
    this.disposed = true;
    for (const exporter of this.exporters) {
      await this.runStage(exporter, "flush");
      await this.runStage(exporter, "shutdown");
    }
    this.exporters.length = 0;
    return ok(undefined);
  }

  private async runStage(
    exporter: MetricsExporter,
    stage: "flush" | "shutdown",
  ): Promise<void> {
    const hook = stage === "flush" ? exporter.flush : exporter.shutdown;
    if (hook === undefined) return;
    try {
      await Promise.resolve(hook.call(exporter));
    } catch (cause) {
      this.recordFailure(exporter.id, stage, cause);
    }
  }
}

/** Factoría del registry de métricas. */
export function createMetricsRegistry(
  options?: MetricsRegistryOptions,
): MetricsRegistry {
  return new MetricsRegistry(options);
}
