// TrustScoreBuilder: puro, determinista, sin estado global y sin reloj propio.
//
// Entradas admitidas (y sólo estas):
//   verificación · completitud · calidad de datos · certificaciones/licencias ·
//   consistencia (frescura de la verificación).
// Entradas PROHIBIDAS: monetización, ingresos, proveedor, campañas,
// patrocinio, afiliación. Ver `sanitize.ts`.

import type { HubTrustProfile, TrustLevel } from "./profile.js";
import { explanationItem, type TrustExplanation, type TrustExplanationItem } from "./explanation.js";

/** Pesos configurables por aplicación. Deben sumar 1 (se normalizan si no). */
export interface TrustScoreWeights {
  readonly verification: number;
  readonly completeness: number;
  readonly consistency: number;
  readonly credentials: number;
  readonly freshness: number;
}

export const DEFAULT_TRUST_WEIGHTS: TrustScoreWeights = {
  verification: 0.3,
  completeness: 0.2,
  consistency: 0.15,
  credentials: 0.25,
  freshness: 0.1,
};

export interface TrustScoreConfig {
  readonly weights?: Partial<TrustScoreWeights>;
  /** Días a partir de los cuales la verificación se considera obsoleta. */
  readonly stalenessDays?: number;
  /** Umbrales de nivel sobre el score 0..100, en orden descendente. */
  readonly thresholds?: { readonly high: number; readonly standard: number; readonly basic: number };
}

/** Resultado del builder. `level` es siempre calculado. */
export interface TrustScoreResult {
  readonly entityId: string;
  readonly score: number;
  readonly level: TrustLevel;
  readonly explanation: TrustExplanation;
}

const DEFAULT_STALENESS_DAYS = 365;
const DEFAULT_THRESHOLDS = { high: 75, standard: 50, basic: 25 } as const;

const VERIFICATION_FACTOR: Record<HubTrustProfile["verificationStatus"], number> = {
  unverified: 0,
  pending: 0.35,
  verified: 0.85,
  officialPartner: 1,
};

/** Construye el score de confianza. Función pura: mismos datos ⇒ mismo score. */
export function buildTrustScore(
  profile: HubTrustProfile,
  config: TrustScoreConfig = {},
): TrustScoreResult {
  const weights = normalizeWeights({ ...DEFAULT_TRUST_WEIGHTS, ...config.weights });
  const stalenessDays = config.stalenessDays ?? DEFAULT_STALENESS_DAYS;
  const thresholds = config.thresholds ?? DEFAULT_THRESHOLDS;
  const items: TrustExplanationItem[] = [];

  // 1. Verificación
  const verification = VERIFICATION_FACTOR[profile.verificationStatus];
  items.push(verificationItem(profile, weights.verification * verification));

  // 2. Completitud declarada + señales de completitud observables
  const completeness = clamp01(profile.dataQuality.completeness);
  items.push(
    completeness >= 0.8
      ? explanationItem("data.complete", "positive", weights.completeness * completeness, completeness)
      : explanationItem("data.incomplete", "negative", weights.completeness * completeness, completeness),
  );

  // 3. Consistencia
  const consistency = clamp01(profile.dataQuality.consistency);
  if (consistency < 0.5) {
    items.push(explanationItem("data.inconsistent", "negative", weights.consistency * consistency, consistency));
  }

  // 4. Credenciales: certificaciones y licencias verificadas
  const credentials = credentialFactor(profile);
  items.push(...credentialItems(profile, weights.credentials * credentials));

  // 5. Frescura de la verificación
  const freshness = freshnessFactor(profile, stalenessDays);
  items.push(
    freshness >= 0.5
      ? explanationItem("verification.recent", "positive", weights.freshness * freshness, freshness)
      : explanationItem("verification.stale", "negative", weights.freshness * freshness, freshness),
  );

  // Señales cualitativas (peso 0): informan, no puntúan.
  if (profile.serviceScope.specialties.length > 0) {
    items.push(explanationItem("specialty.available", "neutral", 0, profile.serviceScope.specialties.length));
  }
  items.push(
    profile.availability.openingHours.length > 0
      ? explanationItem("hours.updated", "neutral", 0, profile.availability.openingHours.length)
      : explanationItem("hours.missing", "neutral", 0, 0),
  );
  if (isContactComplete(profile)) items.push(explanationItem("contact.complete", "neutral", 0));

  const raw =
    weights.verification * verification +
    weights.completeness * completeness +
    weights.consistency * consistency +
    weights.credentials * credentials +
    weights.freshness * freshness;

  const score = Math.round(clamp01(raw) * 100);

  return {
    entityId: profile.entityId,
    score,
    level: levelOf(score, profile.verificationStatus, thresholds),
    explanation: { items },
  };
}

function verificationItem(profile: HubTrustProfile, weight: number): TrustExplanationItem {
  switch (profile.verificationStatus) {
    case "officialPartner":
      return explanationItem("profile.official_partner", "positive", weight);
    case "verified":
      return explanationItem("profile.verified", "positive", weight);
    case "pending":
      return explanationItem("profile.verification_pending", "neutral", weight);
    default:
      return explanationItem("profile.unverified", "negative", weight);
  }
}

function credentialItems(profile: HubTrustProfile, weight: number): TrustExplanationItem[] {
  const out: TrustExplanationItem[] = [];
  const validLicenses = profile.licenses.filter((l) => l.verified).length;
  out.push(
    validLicenses > 0
      ? explanationItem("license.validated", "positive", weight / 2, validLicenses)
      : explanationItem("license.missing", "negative", 0, 0),
  );
  const validCerts = profile.certifications.filter((c) => c.verified).length;
  const expiredCerts = profile.certifications.length - validCerts;
  if (validCerts > 0) out.push(explanationItem("certification.valid", "positive", weight / 2, validCerts));
  if (expiredCerts > 0) out.push(explanationItem("certification.expired", "negative", 0, expiredCerts));
  return out;
}

function credentialFactor(profile: HubTrustProfile): number {
  const licenses = profile.licenses.filter((l) => l.verified).length;
  const certs = profile.certifications.filter((c) => c.verified).length;
  const sources = profile.verificationSources.length;
  // Saturación suave: 2 credenciales verificadas ya alcanzan el máximo.
  return clamp01((licenses + certs + Math.min(sources, 2) * 0.5) / 3);
}

function freshnessFactor(profile: HubTrustProfile, stalenessDays: number): number {
  const days = profile.dataQuality.freshnessDays;
  if (days === undefined) return profile.lastVerifiedAt === undefined ? 0 : 0.5;
  if (days <= 0) return 1;
  return clamp01(1 - days / stalenessDays);
}

function isContactComplete(profile: HubTrustProfile): boolean {
  const { website, phone, email, address } = profile.contact;
  return [website, phone, email, address].filter((v) => typeof v === "string" && v.length > 0).length >= 3;
}

function levelOf(
  score: number,
  status: HubTrustProfile["verificationStatus"],
  thresholds: { readonly high: number; readonly standard: number; readonly basic: number },
): TrustLevel {
  if (status === "officialPartner" && score >= thresholds.high) return "official";
  if (score >= thresholds.high) return "high";
  if (score >= thresholds.standard) return "standard";
  if (score >= thresholds.basic) return "basic";
  return "none";
}

function normalizeWeights(w: TrustScoreWeights): TrustScoreWeights {
  const total = w.verification + w.completeness + w.consistency + w.credentials + w.freshness;
  if (total <= 0) return DEFAULT_TRUST_WEIGHTS;
  return {
    verification: w.verification / total,
    completeness: w.completeness / total,
    consistency: w.consistency / total,
    credentials: w.credentials / total,
    freshness: w.freshness / total,
  };
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return n < 0 ? 0 : n > 1 ? 1 : n;
}