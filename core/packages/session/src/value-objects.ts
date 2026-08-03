// Origen: Nokai Project — `src/core/session/sessionModel.ts` L24-53, bloque
// rotulado literalmente «── Value objects ──»: `UniversalMetric`,
// `UniversalSessionEvent`, `UniversalSessionInsight`
// (`SOURCE_READ_N1_NOKAI_PROJECT.md` §2, fila «Value objects»).
//
// Clasificación: value objects (sin identidad propia, inmutables por
// convención). Propietario semántico: `session` (ADR-003) — el origen los
// declara dentro de `src/core/session/` y ningún otro dominio los referencia.
//
// Sólo tipos: sin runtime, sin validación (ADR-002).

import type { JsonValue, Timestamp } from "@pelayo2010/types";

/** Nombre de métrica. Catálogo abierto: el Core no lo interpreta. */
export type MetricName = string;

/** Unidad de medida, opaca para el Core. */
export type MetricUnit = string;

/** Medida registrada durante una sesión. Value object. */
export interface UniversalMetric {
  readonly name: MetricName;
  readonly value: number;
  readonly unit?: MetricUnit | null;
  /** Instante de la medida, si la fuente lo aporta. */
  readonly at?: Timestamp;
}

/** Tipo de evento de sesión. Catálogo abierto. */
export type SessionEventType = string;

/**
 * Hecho observado durante la sesión. Value object, no evento de integración:
 * no se publica en ningún bus desde este paquete (el bus canónico pertenece a
 * `@pelayo2010/event-bus`).
 */
export interface UniversalSessionEvent {
  readonly type: SessionEventType;
  readonly at: Timestamp;
  /** Carga útil serializable; el Core no la interpreta. */
  readonly payload?: JsonValue;
}

/** Severidad o relevancia de una conclusión. */
export type InsightSeverity = "info" | "warning" | "critical";

/** Conclusión derivada del análisis de la sesión. Value object. */
export interface UniversalSessionInsight {
  readonly code: string;
  readonly message: string;
  readonly severity?: InsightSeverity;
  /** Confianza normalizada [0,1] cuando la fuente la aporta. */
  readonly confidence?: number;
}