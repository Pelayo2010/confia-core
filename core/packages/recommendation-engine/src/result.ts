// RecommendationResult y RecommendationPlan — salida del motor.

import type { Timestamp } from "@pelayo2010/types";
import type { ExplanationCode, RecommendationExplanation } from "./explanation.js";
import type { TrustAssessment } from "./trust.js";
import type { EntityId, EntityKind, ProviderId } from "./types.js";

/** Una recomendación individual, ya rankeada. */
export interface RecommendationResult {
  readonly entityId: EntityId;
  readonly kind: EntityKind;
  readonly providerId?: ProviderId;
  readonly rank: number;
  readonly matchingScore: number;
  readonly rankingScore: number;
  readonly overallScore: number;
  readonly trust?: TrustAssessment;
  readonly explanation: RecommendationExplanation;
}

/** Candidata descartada, con el motivo codificado. */
export interface DiscardedCandidate {
  readonly entityId: EntityId;
  readonly kind: EntityKind;
  readonly stage: string;
  readonly code: ExplanationCode;
  readonly reasonCode?: string;
}

/** Contadores por etapa del pipeline. */
export interface StageTrace {
  readonly stage: string;
  readonly inputCount: number;
  readonly outputCount: number;
}

/** Diagnóstico no fatal emitido durante la ejecución. */
export interface Diagnostic {
  readonly code: string;
  readonly detail?: string;
}

/** Plan de recomendación: salida completa, serializable y auditable. */
export interface RecommendationPlan {
  readonly planId: string;
  readonly requestId: string;
  readonly generatedAt: Timestamp;
  readonly configurationId: string;
  readonly configurationVersion: string;
  readonly results: readonly RecommendationResult[];
  readonly discarded: readonly DiscardedCandidate[];
  readonly trace: readonly StageTrace[];
  readonly diagnostics: readonly Diagnostic[];
  /** `true` si hubo un proveedor de confianza activo. */
  readonly trustApplied: boolean;
}