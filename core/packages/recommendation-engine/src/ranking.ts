// RankingEngine — combinación ponderada de factores y orden determinista.
//
// El único orden posible es: score descendente, después `entityId` ascendente.
// No hay aleatoriedad, ni reloj, ni estado.

import { clamp01, round6 } from "./core-result.js";
import type { RankingExplanation, RankingFactorExplanation } from "./explanation.js";
import type { SignalSet } from "./signals.js";
import { signalValue } from "./signals.js";
import type { TrustAssessment } from "./trust.js";
import type { Entity } from "./types.js";
import { readAttribute } from "./types.js";

/** Origen del valor de un factor de ranking. */
export type RankingFactorSource =
  | { readonly type: "matching" }
  | { readonly type: "signal"; readonly signalId: string }
  | {
      readonly type: "attribute";
      readonly attribute: string;
      readonly normalize?: { readonly min: number; readonly max: number; readonly invert?: boolean };
    }
  | { readonly type: "trust" }
  | { readonly type: "constant"; readonly value: number };

/** Factor ponderado del ranking. */
export interface RankingFactor {
  readonly id: string;
  readonly weight: number;
  readonly source: RankingFactorSource;
}

/** Configuración del ranking. */
export interface RankingConfig {
  readonly factors: readonly RankingFactor[];
  /** Score cuando no queda ningún factor aplicable. Por defecto 0. */
  readonly neutralScore?: number;
}

/** Entrada de puntuación de una entidad. */
export interface RankingInput {
  readonly entity: Entity;
  readonly matchingScore: number;
  readonly signals: SignalSet;
  readonly trust?: TrustAssessment;
}

/** Salida del ranking para una entidad. */
export interface RankingResult {
  readonly entityId: string;
  readonly score: number;
  readonly explanation: RankingExplanation;
}

function attributeValue(
  entity: Entity,
  attribute: string,
  normalize?: { min: number; max: number; invert?: boolean },
): number | undefined {
  const raw = readAttribute(entity.attributes, attribute);
  const num = typeof raw === "number" && Number.isFinite(raw) ? raw : typeof raw === "boolean" ? (raw ? 1 : 0) : undefined;
  if (num === undefined) return undefined;
  if (normalize === undefined) return clamp01(num);
  const span = normalize.max - normalize.min;
  if (span === 0) return 0;
  const scaled = clamp01((num - normalize.min) / span);
  return normalize.invert === true ? clamp01(1 - scaled) : scaled;
}

/**
 * Puntúa una entidad. Los factores sin valor disponible (por ejemplo `trust`
 * cuando no hay proveedor) se omiten y su peso NO se cuenta: el resultado es
 * idéntico al de una configuración que nunca los declaró.
 */
export function rankEntity(config: RankingConfig, input: RankingInput): RankingResult {
  const details: RankingFactorExplanation[] = [];
  let totalWeight = 0;
  let weighted = 0;

  for (const factor of config.factors) {
    if (factor.weight <= 0) {
      details.push({
        factorId: factor.id,
        code: "ranking.factorSkipped",
        weight: factor.weight,
        value: 0,
        contribution: 0,
      });
      continue;
    }
    let value: number | undefined;
    const source = factor.source;
    if (source.type === "matching") value = clamp01(input.matchingScore);
    else if (source.type === "signal") value = clamp01(signalValue(input.signals, source.signalId));
    else if (source.type === "attribute") value = attributeValue(input.entity, source.attribute, source.normalize);
    else if (source.type === "constant") value = clamp01(source.value);
    else value = input.trust === undefined ? undefined : clamp01(input.trust.score);

    if (value === undefined) {
      details.push({
        factorId: factor.id,
        code: "ranking.factorSkipped",
        weight: factor.weight,
        value: 0,
        contribution: 0,
      });
      continue;
    }
    totalWeight += factor.weight;
    weighted += factor.weight * value;
    details.push({
      factorId: factor.id,
      code: "ranking.factorApplied",
      weight: factor.weight,
      value: round6(value),
      contribution: round6(factor.weight * value),
    });
  }

  const score = totalWeight === 0 ? clamp01(config.neutralScore ?? 0) : weighted / totalWeight;
  return {
    entityId: input.entity.id,
    score: round6(clamp01(score)),
    explanation: {
      entityId: input.entity.id,
      score: round6(clamp01(score)),
      factors: details,
      codes: [...new Set(details.map((d) => d.code))],
    },
  };
}

/** Orden canónico: score descendente, `entityId` ascendente como desempate. */
export function compareRanked(
  a: { readonly score: number; readonly entityId: string },
  b: { readonly score: number; readonly entityId: string },
): number {
  if (b.score !== a.score) return b.score - a.score;
  return a.entityId < b.entityId ? -1 : a.entityId > b.entityId ? 1 : 0;
}

/** Motor de ranking: forma inyectable y sin estado. */
export interface RankingEngine {
  rank(input: RankingInput): RankingResult;
  sort<T extends { readonly score: number; readonly entityId: string }>(items: readonly T[]): readonly T[];
}

/** Crea un `RankingEngine` a partir de su configuración. */
export function createRankingEngine(config: RankingConfig): RankingEngine {
  return {
    rank: (input) => rankEntity(config, input),
    sort: (items) => [...items].sort(compareRanked),
  };
}