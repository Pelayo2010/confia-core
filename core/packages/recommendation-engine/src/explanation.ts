// RecommendationExplanation — explicabilidad por códigos cerrados.
//
// Nunca texto libre y nunca vocabulario de dominio: el consumidor traduce los
// códigos a copy en su capa de presentación.

import type { CapabilityId, EntityId, EntityKind } from "./types.js";

/** Catálogo cerrado de códigos de explicación del motor. */
export type ExplanationCode =
  | "kind.requested"
  | "kind.notRequested"
  | "capability.satisfied"
  | "capability.missing"
  | "policy.eligible"
  | "policy.rejected"
  | "guardrail.blocked"
  | "matching.ruleMatched"
  | "matching.ruleUnmatched"
  | "matching.requiredRuleUnmatched"
  | "matching.noRulesApplied"
  | "ranking.factorApplied"
  | "ranking.factorSkipped"
  | "trust.applied"
  | "trust.unavailable"
  | "selection.included"
  | "selection.truncated";

/** Contribución de una regla de matching. */
export interface MatchingRuleExplanation {
  readonly ruleId: string;
  readonly code: Extract<
    ExplanationCode,
    "matching.ruleMatched" | "matching.ruleUnmatched" | "matching.requiredRuleUnmatched"
  >;
  readonly matched: boolean;
  readonly required: boolean;
  readonly weight: number;
  readonly contribution: number;
}

/** Explicación completa del matching de una entidad. */
export interface MatchingExplanation {
  readonly entityId: EntityId;
  readonly score: number;
  readonly appliedRules: number;
  readonly rules: readonly MatchingRuleExplanation[];
  readonly codes: readonly ExplanationCode[];
}

/** Contribución de un factor de ranking. */
export interface RankingFactorExplanation {
  readonly factorId: string;
  readonly code: Extract<ExplanationCode, "ranking.factorApplied" | "ranking.factorSkipped">;
  readonly weight: number;
  readonly value: number;
  readonly contribution: number;
}

/** Explicación completa del ranking de una entidad. */
export interface RankingExplanation {
  readonly entityId: EntityId;
  readonly score: number;
  readonly factors: readonly RankingFactorExplanation[];
  readonly codes: readonly ExplanationCode[];
}

/** Traza de la evaluación de una política. */
export interface PolicyExplanation {
  readonly policyId: string;
  readonly code: Extract<
    ExplanationCode,
    "policy.eligible" | "policy.rejected" | "guardrail.blocked"
  >;
  readonly reasonCode?: string;
}

/** Explicación agregada de una recomendación. */
export interface RecommendationExplanation {
  readonly entityId: EntityId;
  readonly kind: EntityKind;
  readonly codes: readonly ExplanationCode[];
  readonly matching: MatchingExplanation;
  readonly ranking: RankingExplanation;
  readonly policies: readonly PolicyExplanation[];
  readonly missingCapabilities: readonly CapabilityId[];
}

/** Une listas de códigos preservando el orden de aparición y sin duplicados. */
export function mergeCodes(...groups: readonly (readonly ExplanationCode[])[]): readonly ExplanationCode[] {
  const seen = new Set<ExplanationCode>();
  const out: ExplanationCode[] = [];
  for (const group of groups) {
    for (const code of group) {
      if (seen.has(code)) continue;
      seen.add(code);
      out.push(code);
    }
  }
  return out;
}