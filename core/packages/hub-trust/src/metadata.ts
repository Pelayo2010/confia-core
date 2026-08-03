// Adjunción de metadatos de confianza a un resultado de recomendación.
//
// INVARIANTE: nunca se tocan `overallScore`, `rankingScore`, `matchingScore`
// ni ningún otro campo del resultado. La confianza sólo AÑADE la clave `trust`.

import type { HubTrustProfile } from "./profile.js";
import type { TrustExplanation } from "./explanation.js";
import type { TrustLevel } from "./profile.js";
import type { TrustScoreResult } from "./score.js";
import { buildTrustScore, type TrustScoreConfig } from "./score.js";
import { trustProfileFingerprint } from "./serialization.js";

/** Metadatos de confianza expuestos junto al resultado. Sólo informativos. */
export interface TrustMetadata {
  readonly trustProfile: HubTrustProfile;
  readonly trustScore: number;
  readonly trustLevel: TrustLevel;
  readonly trustExplanation: TrustExplanation;
  readonly trustProfileFingerprint: string;
}

/** Campos de puntuación que la Trust Layer tiene PROHIBIDO tocar. */
export const PROTECTED_SCORE_KEYS: readonly string[] = [
  "overallScore",
  "rankingScore",
  "matchingScore",
  "matchScore",
  "score",
];

export function toTrustMetadata(profile: HubTrustProfile, score: TrustScoreResult): TrustMetadata {
  return {
    trustProfile: profile,
    trustScore: score.score,
    trustLevel: score.level,
    trustExplanation: score.explanation,
    trustProfileFingerprint: trustProfileFingerprint(profile),
  };
}

/** Devuelve una copia del resultado con `trust` añadido. No muta la entrada. */
export function withTrustMetadata<T extends object>(
  result: T,
  profile: HubTrustProfile,
  config?: TrustScoreConfig,
): T & { readonly trust: TrustMetadata } {
  const score = buildTrustScore(profile, config);
  return Object.freeze({ ...result, trust: toTrustMetadata(profile, score) });
}

/**
 * Enriquece una lista de resultados conservando su ORDEN exacto.
 * `profileFor` puede devolver `undefined`: el resultado se deja intacto.
 */
export function withTrustMetadataList<T extends object>(
  results: readonly T[],
  profileFor: (result: T) => HubTrustProfile | undefined,
  config?: TrustScoreConfig,
): readonly (T | (T & { readonly trust: TrustMetadata }))[] {
  return results.map((result) => {
    const profile = profileFor(result);
    return profile === undefined ? result : withTrustMetadata(result, profile, config);
  });
}