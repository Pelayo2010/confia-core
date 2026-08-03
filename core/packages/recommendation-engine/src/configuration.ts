// RecommendationConfiguration — todo lo que un dominio registra.
//
// Añadir un dominio nuevo consiste exclusivamente en escribir una de estas
// configuraciones. El motor no se toca jamás.

import type { CoreError, Result } from "@pelayo2010/types";
import type { RecommendationCapability } from "./capability.js";
import { coreError, err, ok } from "./core-result.js";
import type { MatchingConfig } from "./matching.js";
import type { RecommendationPolicy } from "./policy.js";
import type { RankingConfig } from "./ranking.js";
import type { SignalDefinition } from "./signals.js";
import type { TrustProvider } from "./trust.js";
import type { EntityKind } from "./types.js";

/** Configuración de la integración opcional de confianza. */
export interface TrustConfig {
  /** Ausente = la capa de confianza no está instalada. */
  readonly provider?: TrustProvider;
  /** Si `true`, exigir confianza y no tenerla descarta la entidad. */
  readonly required?: boolean;
}

/** Configuración completa de un dominio. */
export interface RecommendationConfiguration {
  readonly id: string;
  readonly version: string;
  readonly entityKinds: readonly EntityKind[];
  readonly capabilities?: readonly RecommendationCapability[];
  readonly signals?: readonly SignalDefinition[];
  readonly policies?: readonly RecommendationPolicy[];
  readonly matching: MatchingConfig;
  readonly ranking: RankingConfig;
  readonly trust?: TrustConfig;
  /** Límite por defecto cuando el contexto no lo fija. */
  readonly defaultLimit?: number;
}

function duplicates(ids: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) dupes.add(id);
    seen.add(id);
  }
  return [...dupes].sort();
}

/** Valida una configuración. Nunca lanza: devuelve `Result` (ADR-004). */
export function validateConfiguration(
  configuration: RecommendationConfiguration,
): Result<RecommendationConfiguration, CoreError> {
  const problems: string[] = [];

  if (configuration.id.trim() === "") problems.push("configuration.id vacío");
  if (configuration.version.trim() === "") problems.push("configuration.version vacío");
  if (configuration.entityKinds.length === 0) problems.push("entityKinds vacío");

  const signalIds = (configuration.signals ?? []).map((s) => s.id);
  const ruleIds = configuration.matching.rules.map((r) => r.id);
  const factorIds = configuration.ranking.factors.map((f) => f.id);
  const policyIds = (configuration.policies ?? []).map((p) => p.id);

  for (const [label, ids] of [
    ["signals", signalIds],
    ["matching.rules", ruleIds],
    ["ranking.factors", factorIds],
    ["policies", policyIds],
  ] as const) {
    const dupes = duplicates(ids);
    if (dupes.length > 0) problems.push(`${label}: identificadores duplicados (${dupes.join(", ")})`);
  }

  const knownSignals = new Set(signalIds);
  for (const factor of configuration.ranking.factors) {
    if (factor.source.type === "signal" && !knownSignals.has(factor.source.signalId)) {
      problems.push(`ranking.factors: ${factor.id} referencia una señal inexistente (${factor.source.signalId})`);
    }
    if (!Number.isFinite(factor.weight)) problems.push(`ranking.factors: ${factor.id} tiene peso no finito`);
  }
  for (const rule of configuration.matching.rules) {
    if (!Number.isFinite(rule.weight)) problems.push(`matching.rules: ${rule.id} tiene peso no finito`);
  }
  if (configuration.ranking.factors.length === 0) problems.push("ranking.factors vacío");

  if (problems.length > 0) {
    return err(
      coreError("RECOMMENDATION_CONFIGURATION_INVALID", problems.join(" | "), {
        problems: [...problems],
      }),
    );
  }
  return ok(configuration);
}

/** `true` si la configuración declara una capa de confianza utilizable. */
export function hasTrust(configuration: RecommendationConfiguration): boolean {
  return configuration.trust?.provider !== undefined;
}