// RecommendationPolicy — elegibilidad y guardarraíles.
//
// Una política es una función pura provista por el consumidor. El motor no
// conoce su semántica: sólo acepta, rechaza o bloquea.

import type { RecommendationContext } from "./context.js";
import type { SignalSet } from "./signals.js";
import type { Entity, EntityKind } from "./types.js";

/** Naturaleza de la política: filtra candidatas o bloquea resultados. */
export type PolicyStage = "eligibility" | "guardrail";

/** Veredicto de una política. `reasonCode` es un código estable, no texto. */
export interface PolicyOutcome {
  readonly allowed: boolean;
  readonly reasonCode?: string;
}

/** Entrada de evaluación de una política. */
export interface PolicyInput {
  readonly entity: Entity;
  readonly context: RecommendationContext;
  readonly signals: SignalSet;
}

/** Política declarativa, pura y sin efectos. */
export interface RecommendationPolicy {
  readonly id: string;
  readonly stage: PolicyStage;
  /** Limita la política a ciertas clases de entidad. Ausente = todas. */
  readonly appliesToKinds?: readonly EntityKind[];
  evaluate(input: PolicyInput): PolicyOutcome;
}

/** Veredicto positivo reutilizable. */
export const ALLOW: PolicyOutcome = { allowed: true };

/** Veredicto negativo con código estable. */
export function deny(reasonCode: string): PolicyOutcome {
  return { allowed: false, reasonCode };
}

/** `true` si la política aplica a la clase de la entidad. */
export function policyApplies(policy: RecommendationPolicy, entity: Entity): boolean {
  const kinds = policy.appliesToKinds;
  if (kinds === undefined || kinds.length === 0) return true;
  return kinds.includes(entity.kind);
}