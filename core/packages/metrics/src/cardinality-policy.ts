// Origen: Nokai Project — `src/core/metrics/policies/CardinalityPolicy.ts`
// L20-70 (`CardinalityDecision`, `CardinalityPolicy`, `lruCardinalityPolicy`,
// `unlimitedCardinalityPolicy`).
// Clasificación: contrato + implementaciones (propiedad de metrics,
// B04_BOUNDARY_RESOLUTION.md §3.5).
//
// Divergencia D-M5: `lruCardinalityPolicy` construía `SeriesRegistry`
// directamente y heredaba su `throw`; aquí devuelve `Result` (ADR-004).

import type { Result } from "@pelayo2010/types";
import type { MetricEvent } from "./metric-event.js";
import type { MetricsError } from "./errors.js";
import { createSeriesRegistry, seriesKey } from "./series-registry.js";
import { isOk, ok } from "./result.js";

/** Decisión de admisión de una serie. */
export interface CardinalityDecision {
  readonly admitted: boolean;
  readonly evictedKey?: string;
  readonly currentSeries: number;
  readonly droppedTotal: number;
}

/** Política de control de cardinalidad de series. Nunca lanza. */
export interface CardinalityPolicy {
  readonly id: string;
  admit(event: MetricEvent): CardinalityDecision;
  activeSeries(): number;
  droppedSeries(): number;
}

/** LRU con límite duro: siempre admite y recicla el slot más antiguo. */
export function lruCardinalityPolicy(
  maxSeries: number,
): Result<CardinalityPolicy, MetricsError> {
  const created = createSeriesRegistry(maxSeries);
  if (!isOk(created)) return created;
  const registry = created.value;
  return ok({
    id: `lru-${Math.floor(maxSeries)}`,
    admit(event: MetricEvent): CardinalityDecision {
      const key = seriesKey(event.kind, event.name, event.tags);
      const r = registry.touch(key);
      return {
        admitted: r.admitted,
        evictedKey: r.evicted,
        currentSeries: registry.size(),
        droppedTotal: registry.droppedSeries(),
      };
    },
    activeSeries: () => registry.size(),
    droppedSeries: () => registry.droppedSeries(),
  });
}

/** Política nula: acepta todo y no contabiliza series. */
export function unlimitedCardinalityPolicy(): CardinalityPolicy {
  return {
    id: "unlimited",
    admit: () => ({ admitted: true, currentSeries: 0, droppedTotal: 0 }),
    activeSeries: () => 0,
    droppedSeries: () => 0,
  };
}
