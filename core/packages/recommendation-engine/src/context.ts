// RecommendationContext — entrada de una petición de recomendación.
//
// El sujeto de la recomendación es opaco: un identificador y una bolsa de
// atributos. El motor jamás interpreta su significado.

import type { Timestamp } from "@pelayo2010/types";
import type { AttributeBag, CapabilityId, EntityKind } from "./types.js";

/** Contexto de una petición. Determinista: el reloj se inyecta (`requestedAt`). */
export interface RecommendationContext {
  readonly requestId: string;
  /** Instante de la petición, provisto por el consumidor. Nunca `Date.now()`. */
  readonly requestedAt: Timestamp;
  /** Identificador opaco del sujeto (usuario, cuenta, sesión…). */
  readonly subjectId?: string;
  /** Atributos del sujeto usados por las reglas de matching. */
  readonly subjectAttributes?: AttributeBag;
  /** Clases de entidad solicitadas. Vacío o ausente = todas. */
  readonly requestedKinds?: readonly EntityKind[];
  /** Capacidades que la entidad debe declarar para ser candidata. */
  readonly requiredCapabilities?: readonly CapabilityId[];
  /** Número máximo de resultados devueltos. */
  readonly limit?: number;
  /** Datos libres a disposición de políticas del consumidor. */
  readonly parameters?: AttributeBag;
}

/** Límite efectivo: `limit` válido o el tamaño del catálogo. */
export function effectiveLimit(context: RecommendationContext, candidateCount: number): number {
  const limit = context.limit;
  if (limit === undefined || !Number.isFinite(limit) || limit < 0) return candidateCount;
  return Math.min(Math.floor(limit), candidateCount);
}

/** Proyección estable del contexto para trazas y huellas. */
export function contextDigestInput(context: RecommendationContext): Record<string, unknown> {
  return {
    requestId: context.requestId,
    requestedAt: context.requestedAt,
    subjectId: context.subjectId ?? null,
    subjectAttributes: context.subjectAttributes ?? {},
    requestedKinds: [...(context.requestedKinds ?? [])].sort(),
    requiredCapabilities: [...(context.requiredCapabilities ?? [])].sort(),
    limit: context.limit ?? null,
    parameters: context.parameters ?? {},
  };
}