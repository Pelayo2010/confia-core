// Explicabilidad estructurada de la confianza. Sin texto libre: sólo códigos
// estables, serializables y traducibles en la capa de presentación.

import type { JsonValue } from "@pelayo2010/types";

/** Catálogo cerrado de códigos de explicación de confianza. */
export type TrustExplanationCode =
  | "profile.verified"
  | "profile.official_partner"
  | "profile.verification_pending"
  | "profile.unverified"
  | "license.validated"
  | "license.missing"
  | "certification.valid"
  | "certification.expired"
  | "specialty.available"
  | "hours.updated"
  | "hours.missing"
  | "contact.complete"
  | "data.complete"
  | "data.incomplete"
  | "data.inconsistent"
  | "verification.recent"
  | "verification.stale";

/** Polaridad de la aportación de un ítem al score. */
export type TrustContribution = "positive" | "neutral" | "negative";

/** Ítem de explicación. `weight` es la aportación normalizada 0..1 al score. */
export interface TrustExplanationItem {
  readonly code: TrustExplanationCode;
  readonly contribution: TrustContribution;
  readonly weight: number;
  readonly value?: JsonValue;
}

/** Explicación completa: lista ordenada y estable de ítems. */
export interface TrustExplanation {
  readonly items: readonly TrustExplanationItem[];
}

export function explanationItem(
  code: TrustExplanationCode,
  contribution: TrustContribution,
  weight: number,
  value?: JsonValue,
): TrustExplanationItem {
  return value === undefined
    ? { code, contribution, weight: round4(weight) }
    : { code, contribution, weight: round4(weight), value };
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}