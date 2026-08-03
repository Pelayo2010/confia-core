// Origen: Nokai Project — `src/core/metrics/health/MetricsHealthChecker.ts`
// L19-84.
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4, criterio C-4).
// Clasificación: helper con estado encapsulado.
//
// Solo expone datos: no abre servidor HTTP ni publica endpoints.

import type { Result } from "@pelayo2010/types";
import type { ObservabilityError } from "./errors.js";
import type { ExporterHealth, ExporterHealthSnapshot, ExporterHealthStatus } from "./exporter-health.js";
import { coreError, err, ok } from "./result.js";

/** Instantánea agregada de todos los exportadores registrados. */
export interface MetricsHealthSnapshot {
  readonly status: ExporterHealthStatus;
  readonly checkedAt: number;
  readonly exporters: ReadonlyArray<ExporterHealthSnapshot>;
  readonly counts: Readonly<Record<ExporterHealthStatus, number>>;
}

/** Opciones del agregador. */
export interface MetricsHealthCheckerOptions {
  /** Reloj inyectable — resultados deterministas. */
  readonly clock?: () => number;
}

/**
 * Agrega el estado de N exportadores en un único snapshot consultable.
 * Estado mutable encapsulado; sin I/O.
 */
export class MetricsHealthChecker {
  private readonly trackers = new Map<string, ExporterHealth>();
  private readonly clock: () => number;

  constructor(options: MetricsHealthCheckerOptions = {}) {
    this.clock = options.clock ?? ((): number => Date.now());
  }

  /** Registra un rastreador. Falla si el identificador ya existe (ADR-004). */
  register(tracker: ExporterHealth): Result<void, ObservabilityError> {
    if (this.trackers.has(tracker.exporterId)) {
      return err(
        coreError(
          "OBSERVABILITY_DUPLICATE_TRACKER",
          `rastreador duplicado "${tracker.exporterId}"`,
        ),
      );
    }
    this.trackers.set(tracker.exporterId, tracker);
    return ok(undefined);
  }

  /** Elimina un rastreador. Devuelve `true` si existía. */
  unregister(exporterId: string): boolean {
    return this.trackers.delete(exporterId);
  }

  /** Rastreador registrado con ese identificador, si existe. */
  get(exporterId: string): ExporterHealth | undefined {
    return this.trackers.get(exporterId);
  }

  /** Número de rastreadores registrados. */
  size(): number {
    return this.trackers.size;
  }

  /** Estado agregado: `down` domina sobre `degraded` y este sobre `healthy`. */
  snapshot(): MetricsHealthSnapshot {
    const exporters: ExporterHealthSnapshot[] = [];
    const counts: Record<ExporterHealthStatus, number> = { healthy: 0, degraded: 0, down: 0 };
    for (const tracker of this.trackers.values()) {
      const snapshot = tracker.snapshot();
      exporters.push(snapshot);
      counts[snapshot.status] += 1;
    }
    const status: ExporterHealthStatus =
      counts.down > 0 ? "down" : counts.degraded > 0 ? "degraded" : "healthy";
    return Object.freeze({
      status,
      checkedAt: this.clock(),
      exporters: Object.freeze(exporters),
      counts: Object.freeze(counts),
    });
  }

  /** Vacía el registro. */
  clear(): void {
    this.trackers.clear();
  }
}
