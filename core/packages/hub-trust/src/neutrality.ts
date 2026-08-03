// Auditoría de neutralidad de la Trust Layer.
//
// Extiende (no modifica) al auditor de recomendaciones: recibe la lista ANTES y
// DESPUÉS de adjuntar confianza y verifica que el motor no se ha visto afectado.

import type { JsonObject } from "@pelayo2010/types";
import type { HubTrustProfile } from "./profile.js";
import type { TrustScoreConfig } from "./score.js";
import { buildTrustScore } from "./score.js";
import { PROTECTED_SCORE_KEYS } from "./metadata.js";
import { fingerprint, stableStringify } from "./serialization.js";

export type TrustInvariantCode =
  | "ranking.order_changed"
  | "ranking.length_changed"
  | "ranking.score_changed"
  | "trust.commercial_influence"
  | "trust.nondeterministic";

export interface TrustNeutralityFinding {
  readonly code: TrustInvariantCode;
  readonly message: string;
  readonly entityId?: string;
}

export interface TrustNeutralityReport {
  readonly passed: boolean;
  readonly checked: number;
  readonly findings: readonly TrustNeutralityFinding[];
}

export interface TrustNeutralityInput<T extends object> {
  /** Resultados producidos por el motor, antes de la Trust Layer. */
  readonly before: readonly T[];
  /** Los mismos resultados tras adjuntar metadatos de confianza. */
  readonly after: readonly object[];
  /** Clave estable de identidad del resultado. */
  readonly idOf: (result: T) => string;
  /**
   * Variantes comerciales del mismo perfil: idéntica confianza, distinto
   * proveedor/monetización. El score debe ser idéntico en todas.
   */
  readonly commercialVariants?: readonly {
    readonly profile: HubTrustProfile;
    readonly commercial: JsonObject;
  }[];
  readonly scoreConfig?: TrustScoreConfig;
}

/** Ejecuta todas las invariantes. Puro y sin efectos. */
export function auditTrustNeutrality<T extends object>(
  input: TrustNeutralityInput<T>,
): TrustNeutralityReport {
  const findings: TrustNeutralityFinding[] = [];
  const { before, after, idOf } = input;

  if (before.length !== after.length) {
    findings.push({
      code: "ranking.length_changed",
      message: `La Trust Layer alteró el número de resultados: ${before.length} → ${after.length}`,
    });
  }

  const n = Math.min(before.length, after.length);
  for (let i = 0; i < n; i += 1) {
    const original = before[i] as T & Record<string, unknown>;
    const enriched = after[i] as Record<string, unknown>;
    const id = idOf(original);
    if (idOf(enriched as unknown as T) !== id) {
      findings.push({ code: "ranking.order_changed", message: `Posición ${i} cambió de entidad`, entityId: id });
      continue;
    }
    for (const key of PROTECTED_SCORE_KEYS) {
      if (key in original && stableStringify(original[key]) !== stableStringify(enriched[key])) {
        findings.push({
          code: "ranking.score_changed",
          message: `El campo protegido "${key}" cambió tras aplicar la Trust Layer`,
          entityId: id,
        });
      }
    }
    // Ningún campo original puede desaparecer ni mutar (sólo se añade `trust`).
    for (const key of Object.keys(original)) {
      if (key === "trust") continue;
      if (stableStringify(original[key]) !== stableStringify(enriched[key])) {
        findings.push({
          code: "ranking.score_changed",
          message: `El campo "${key}" fue modificado por la Trust Layer`,
          entityId: id,
        });
      }
    }
  }

  for (const variant of input.commercialVariants ?? []) {
    const base = buildTrustScore(variant.profile, input.scoreConfig);
    const contaminated = buildTrustScore(
      { ...variant.profile, extensions: { ...(variant.profile.extensions ?? {}), ...variant.commercial } },
      input.scoreConfig,
    );
    if (fingerprint(base) !== fingerprint(contaminated)) {
      findings.push({
        code: "trust.commercial_influence",
        message: "El modelo comercial alteró el TrustScore",
        entityId: variant.profile.entityId,
      });
    }
    const repeat = buildTrustScore(variant.profile, input.scoreConfig);
    if (fingerprint(base) !== fingerprint(repeat)) {
      findings.push({
        code: "trust.nondeterministic",
        message: "El TrustScore no es determinista",
        entityId: variant.profile.entityId,
      });
    }
  }

  return { passed: findings.length === 0, checked: n, findings };
}