// Origen: Nokai Project — `src/core/metrics/internal/SeriesRegistry.ts`
// L15-88 (`SeriesRegistry`, `seriesKey`).
// Clasificación: implementación con estado encapsulado (propiedad de metrics,
// B04_BOUNDARY_RESOLUTION.md §3.5).
//
// Divergencia D-M3: el constructor del origen lanza `TypeError` (L22-24); aquí
// la construcción pasa por una factoría que devuelve `Result` (ADR-004).

import type { Result } from "@pelayo2010/types";
import type { MetricTags } from "./metric-event.js";
import type { MetricsError } from "./errors.js";
import { coreError, err, ok } from "./result.js";

/** Resultado de marcar una serie como usada. */
export interface SeriesTouchResult {
  readonly admitted: true;
  readonly evicted?: string;
}

/** LRU determinista de series de métrica. Sin timers ni I/O. */
export class SeriesRegistry {
  private readonly max: number;
  /** `Map` preserva orden de inserción → base natural para LRU. */
  private readonly seen = new Map<string, true>();
  private droppedTotal = 0;

  /** Uso interno: construir mediante `createSeriesRegistry`. */
  constructor(maxSeries: number) {
    this.max = Math.max(1, Math.floor(maxSeries));
  }

  /** Marca la serie como usada; expulsa la más antigua si excede el límite. */
  touch(key: string): SeriesTouchResult {
    if (this.seen.has(key)) {
      this.seen.delete(key);
      this.seen.set(key, true);
      return { admitted: true };
    }
    this.seen.set(key, true);
    if (this.seen.size > this.max) {
      const oldest = this.seen.keys().next().value;
      if (oldest !== undefined) {
        this.seen.delete(oldest);
        this.droppedTotal += 1;
        return { admitted: true, evicted: oldest };
      }
    }
    return { admitted: true };
  }

  has(key: string): boolean {
    return this.seen.has(key);
  }

  size(): number {
    return this.seen.size;
  }

  droppedSeries(): number {
    return this.droppedTotal;
  }

  keys(): readonly string[] {
    return [...this.seen.keys()];
  }

  clear(): void {
    this.seen.clear();
    this.droppedTotal = 0;
  }
}

/** Construye un `SeriesRegistry` validando el límite (ADR-004). */
export function createSeriesRegistry(
  maxSeries: number,
): Result<SeriesRegistry, MetricsError> {
  if (!Number.isFinite(maxSeries) || maxSeries <= 0) {
    return err(
      coreError("METRICS_VALIDATION", "maxSeries must be a positive number", {
        maxSeries,
      }),
    );
  }
  return ok(new SeriesRegistry(maxSeries));
}

/** Clave estable de una serie a partir de `kind`, `name` y `tags`. */
export function seriesKey(
  kind: string,
  name: string,
  tags?: MetricTags,
): string {
  if (!tags) return `${kind}|${name}|`;
  const keys = Object.keys(tags).sort();
  if (keys.length === 0) return `${kind}|${name}|`;
  const parts = keys.map((k) => `${k}=${String(tags[k])}`).join(",");
  return `${kind}|${name}|${parts}`;
}
