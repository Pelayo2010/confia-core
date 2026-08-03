// RecommendationPipeline — orquestación por etapas, pura y determinista.
//
// signals → triggers → eligibility → guardrails → matching → ranking →
// trust → selection → plan

import type { RecommendationContext } from "./context.js";
import { contextDigestInput, effectiveLimit } from "./context.js";
import type { RecommendationAuditor } from "./audit.js";
import { createNoopAuditor } from "./audit.js";
import { missingCapabilities } from "./capability.js";
import type { RecommendationConfiguration } from "./configuration.js";
import { round6 } from "./core-result.js";
import type { ExplanationCode, PolicyExplanation } from "./explanation.js";
import { mergeCodes } from "./explanation.js";
import type { MatchingEngine } from "./matching.js";
import { policyApplies } from "./policy.js";
import type { RankingEngine } from "./ranking.js";
import { compareRanked } from "./ranking.js";
import type {
  DiscardedCandidate,
  Diagnostic,
  RecommendationPlan,
  RecommendationResult,
  StageTrace,
} from "./result.js";
import { planFingerprint, stableStringify } from "./serializer.js";
import { computeSignals } from "./signals.js";
import type { TrustAssessment } from "./trust.js";
import type { Catalog, Entity } from "./types.js";

/** Nombres canónicos de las etapas, en orden de ejecución. */
export const PIPELINE_STAGES = [
  "signals",
  "triggers",
  "eligibility",
  "guardrails",
  "matching",
  "ranking",
  "trust",
  "selection",
] as const;

/** Etapa del pipeline. */
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

/** Entrada de una ejecución del pipeline. */
export interface PipelineInput {
  readonly configuration: RecommendationConfiguration;
  readonly matching: MatchingEngine;
  readonly ranking: RankingEngine;
  readonly catalog: Catalog;
  readonly context: RecommendationContext;
  readonly auditor?: RecommendationAuditor;
}

interface Candidate {
  readonly entity: Entity;
  readonly codes: readonly ExplanationCode[];
  readonly missing: readonly string[];
}

/** Ejecuta el pipeline completo y devuelve el plan. Puro y determinista. */
export function runPipeline(input: PipelineInput): RecommendationPlan {
  const { configuration, catalog, context } = input;
  const auditor = input.auditor ?? createNoopAuditor();
  const trace: StageTrace[] = [];
  const discarded: DiscardedCandidate[] = [];
  const diagnostics: Diagnostic[] = [];
  const at = context.requestedAt;

  const emit = (stage: PipelineStage, inputCount: number, outputCount: number): void => {
    trace.push({ stage, inputCount, outputCount });
    auditor.record({
      requestId: context.requestId,
      configurationId: configuration.id,
      stage,
      at,
      inputCount,
      outputCount,
    });
  };

  // 1. signals
  const signals = computeSignals(configuration.signals ?? [], context);
  emit("signals", configuration.signals?.length ?? 0, Object.keys(signals).length);

  // 2. triggers: clase solicitada + capacidades exigidas
  const declaredKinds = new Set(configuration.entityKinds);
  const requestedKinds = context.requestedKinds ?? [];
  for (const kind of requestedKinds) {
    if (!declaredKinds.has(kind)) {
      diagnostics.push({ code: "kind.unknown", detail: kind });
    }
  }
  const declaredCapabilities = new Set((configuration.capabilities ?? []).map((c) => c.id));
  for (const capability of context.requiredCapabilities ?? []) {
    if (!declaredCapabilities.has(capability)) {
      diagnostics.push({ code: "capability.undeclared", detail: capability });
    }
  }

  const sourceEntities = [...catalog.entities].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let candidates: Candidate[] = [];
  for (const entity of sourceEntities) {
    if (!declaredKinds.has(entity.kind)) {
      discarded.push({ entityId: entity.id, kind: entity.kind, stage: "triggers", code: "kind.notRequested" });
      continue;
    }
    if (requestedKinds.length > 0 && !requestedKinds.includes(entity.kind)) {
      discarded.push({ entityId: entity.id, kind: entity.kind, stage: "triggers", code: "kind.notRequested" });
      continue;
    }
    const missing = missingCapabilities(entity, context.requiredCapabilities ?? []);
    if (missing.length > 0) {
      discarded.push({ entityId: entity.id, kind: entity.kind, stage: "triggers", code: "capability.missing" });
      continue;
    }
    candidates.push({
      entity,
      codes: mergeCodes(
        requestedKinds.length > 0 ? (["kind.requested"] as const) : [],
        (context.requiredCapabilities ?? []).length > 0 ? (["capability.satisfied"] as const) : [],
      ),
      missing,
    });
  }
  emit("triggers", sourceEntities.length, candidates.length);

  // 3 y 4. políticas de elegibilidad y guardarraíles
  const policyTraces = new Map<string, PolicyExplanation[]>();
  for (const stage of ["eligibility", "guardrails"] as const) {
    const policies = (configuration.policies ?? []).filter(
      (p) => p.stage === (stage === "eligibility" ? "eligibility" : "guardrail"),
    );
    const before = candidates.length;
    const survivors: Candidate[] = [];
    for (const candidate of candidates) {
      let allowed = true;
      const traces = policyTraces.get(candidate.entity.id) ?? [];
      for (const policy of policies) {
        if (!policyApplies(policy, candidate.entity)) continue;
        const outcome = policy.evaluate({ entity: candidate.entity, context, signals });
        if (outcome.allowed) {
          traces.push({ policyId: policy.id, code: "policy.eligible" });
          continue;
        }
        const code = stage === "eligibility" ? ("policy.rejected" as const) : ("guardrail.blocked" as const);
        traces.push(
          outcome.reasonCode === undefined
            ? { policyId: policy.id, code }
            : { policyId: policy.id, code, reasonCode: outcome.reasonCode },
        );
        discarded.push({
          entityId: candidate.entity.id,
          kind: candidate.entity.kind,
          stage,
          code,
          reasonCode: outcome.reasonCode,
        });
        allowed = false;
        break;
      }
      policyTraces.set(candidate.entity.id, traces);
      if (allowed) survivors.push(candidate);
    }
    candidates = survivors;
    emit(stage, before, candidates.length);
  }

  // 5. matching
  const matched = candidates
    .map((candidate) => ({ candidate, matching: input.matching.match(candidate.entity, context) }))
    .filter(({ candidate, matching }) => {
      if (!matching.eliminated) return true;
      discarded.push({
        entityId: candidate.entity.id,
        kind: candidate.entity.kind,
        stage: "matching",
        code: "matching.requiredRuleUnmatched",
      });
      return false;
    });
  emit("matching", candidates.length, matched.length);

  // 6. trust (opcional; sin proveedor el motor se comporta igual)
  const trustProvider = configuration.trust?.provider;
  const trustRequired = configuration.trust?.required === true;
  const assessed = matched
    .map((row) => {
      const trust: TrustAssessment | undefined =
        trustProvider === undefined ? undefined : trustProvider.assess(row.candidate.entity);
      return { ...row, trust };
    })
    .filter((row) => {
      if (!trustRequired || row.trust !== undefined) return true;
      discarded.push({
        entityId: row.candidate.entity.id,
        kind: row.candidate.entity.kind,
        stage: "trust",
        code: "trust.unavailable",
      });
      return false;
    });
  emit("trust", matched.length, assessed.length);

  // 7. ranking
  const ranked = assessed.map((row) => {
    const ranking = input.ranking.rank({
      entity: row.candidate.entity,
      matchingScore: row.matching.score,
      signals,
      trust: row.trust,
    });
    return { ...row, ranking, score: ranking.score, entityId: row.candidate.entity.id };
  });
  emit("ranking", assessed.length, ranked.length);

  // 8. selection
  const ordered = [...ranked].sort(compareRanked);
  const limit = effectiveLimit(
    context.limit === undefined && configuration.defaultLimit !== undefined
      ? { ...context, limit: configuration.defaultLimit }
      : context,
    ordered.length,
  );
  const selected = ordered.slice(0, limit);
  for (const dropped of ordered.slice(limit)) {
    discarded.push({
      entityId: dropped.entityId,
      kind: dropped.candidate.entity.kind,
      stage: "selection",
      code: "selection.truncated",
    });
  }
  emit("selection", ordered.length, selected.length);

  const results: RecommendationResult[] = selected.map((row, index) => {
    const trustCodes: readonly ExplanationCode[] =
      trustProvider === undefined
        ? ["trust.unavailable"]
        : row.trust === undefined
          ? ["trust.unavailable"]
          : ["trust.applied"];
    const base: RecommendationResult = {
      entityId: row.entityId,
      kind: row.candidate.entity.kind,
      rank: index + 1,
      matchingScore: row.matching.score,
      rankingScore: row.ranking.score,
      overallScore: round6(row.ranking.score),
      explanation: {
        entityId: row.entityId,
        kind: row.candidate.entity.kind,
        codes: mergeCodes(
          row.candidate.codes,
          row.matching.explanation.codes,
          row.ranking.explanation.codes,
          trustCodes,
          ["selection.included"],
        ),
        matching: row.matching.explanation,
        ranking: row.ranking.explanation,
        policies: policyTraces.get(row.entityId) ?? [],
        missingCapabilities: row.candidate.missing,
      },
    };
    const withProvider =
      row.candidate.entity.providerId === undefined
        ? base
        : { ...base, providerId: row.candidate.entity.providerId };
    return row.trust === undefined ? withProvider : { ...withProvider, trust: row.trust };
  });

  const body = {
    requestId: context.requestId,
    generatedAt: at,
    configurationId: configuration.id,
    configurationVersion: configuration.version,
    results,
    discarded,
    trace,
    diagnostics,
    trustApplied: trustProvider !== undefined,
  } satisfies Omit<RecommendationPlan, "planId">;

  const plan: RecommendationPlan = {
    planId: planFingerprint({ ...body, generatedAt: at }),
    ...body,
  };
  auditor.record({
    requestId: context.requestId,
    configurationId: configuration.id,
    stage: "plan",
    at,
    inputCount: sourceEntities.length,
    outputCount: results.length,
    detail: { contextDigest: fingerprintOfContext(context) },
  });
  auditor.complete?.(plan);
  return plan;
}

function fingerprintOfContext(context: RecommendationContext): string {
  return stableStringify(contextDigestInput(context));
}