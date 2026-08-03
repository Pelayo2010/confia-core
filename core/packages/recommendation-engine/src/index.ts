// @pelayo2010/recommendation-engine — motor de recomendaciones del Core.
//
// Completamente agnóstico del dominio: opera sobre Entity, EntityKind,
// Provider, Catalog, Context, Signals, Policies, Capabilities y Configuration.
// Sin estado global, sin reloj implícito, sin `throw` (ADR-004).

export type {
  EntityKind,
  EntityId,
  ProviderId,
  CapabilityId,
  AttributeValue,
  AttributeBag,
  Entity,
  Provider,
  Catalog,
} from "./types.js";
export { readAttribute, buildCatalog } from "./types.js";

export type { RecommendationContext } from "./context.js";
export { effectiveLimit, contextDigestInput } from "./context.js";

export type { RecommendationCapability } from "./capability.js";
export { capabilitiesOf, missingCapabilities } from "./capability.js";

export type {
  SignalId,
  SignalNormalization,
  SignalSource,
  SignalDefinition,
  Signal,
  SignalSet,
} from "./signals.js";
export { computeSignals, signalValue } from "./signals.js";

export type { PolicyStage, PolicyOutcome, PolicyInput, RecommendationPolicy } from "./policy.js";
export { ALLOW, deny, policyApplies } from "./policy.js";

export type {
  ExplanationCode,
  MatchingRuleExplanation,
  MatchingExplanation,
  RankingFactorExplanation,
  RankingExplanation,
  PolicyExplanation,
  RecommendationExplanation,
} from "./explanation.js";
export { mergeCodes } from "./explanation.js";

export type { MatchOperator, MatchingRule, MatchingConfig, MatchingResult, MatchingEngine } from "./matching.js";
export { matchEntity, createMatchingEngine } from "./matching.js";

export type {
  RankingFactorSource,
  RankingFactor,
  RankingConfig,
  RankingInput,
  RankingResult,
  RankingEngine,
} from "./ranking.js";
export { rankEntity, compareRanked, createRankingEngine } from "./ranking.js";

export type { TrustAssessment, TrustProvider } from "./trust.js";
export { createTrustProvider, fromPercentScore } from "./trust.js";

export type { TrustConfig, RecommendationConfiguration } from "./configuration.js";
export { validateConfiguration, hasTrust } from "./configuration.js";

export type {
  RecommendationResult,
  DiscardedCandidate,
  StageTrace,
  Diagnostic,
  RecommendationPlan,
} from "./result.js";

export type { PipelineStage, PipelineInput } from "./pipeline.js";
export { PIPELINE_STAGES, runPipeline } from "./pipeline.js";

export type { RecommendationRequest, RecommendationEngine } from "./engine.js";
export { createRecommendationEngine } from "./engine.js";

export type { AuditStage, RecommendationAuditEvent, RecommendationAuditor, CollectingAuditor } from "./audit.js";
export { createNoopAuditor, createCollectingAuditor } from "./audit.js";

export {
  canonicalize,
  stableStringify,
  fingerprint,
  serializePlan,
  planFingerprint,
  parsePlan,
} from "./serializer.js";

export type { EntityAdapterDefinition, EntityAdapter } from "./adapters-base.js";
export { defineEntityAdapter, composeCatalog, toAttributeBag } from "./adapters-base.js";