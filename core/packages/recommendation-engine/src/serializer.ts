// RecommendationSerializer — forma canónica estable, huella y parseo defensivo.

import type { CoreError, Result } from "@pelayo2010/types";
import { coreError, err, ok } from "./core-result.js";
import type { RecommendationPlan } from "./result.js";

/** Ordena claves recursivamente para obtener una forma canónica estable. */
export function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value === null || typeof value !== "object") return value;
  const source = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(source).sort()) {
    const item = source[key];
    if (item === undefined) continue;
    out[key] = canonicalize(item);
  }
  return out;
}

/** JSON canónico: independiente del orden de inserción de claves. */
export function stableStringify(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

/** Huella FNV-1a de 32 bits en hexadecimal. Determinista y sin dependencias. */
export function fingerprint(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** Serializa un plan en su forma canónica. */
export function serializePlan(plan: RecommendationPlan): string {
  return stableStringify(plan);
}

/** Huella del plan, apta para trazabilidad y comparación entre ejecuciones. */
export function planFingerprint(plan: Omit<RecommendationPlan, "planId">): string {
  return fingerprint(stableStringify(plan));
}

/** Parseo defensivo: nunca lanza (ADR-004). */
export function parsePlan(raw: string): Result<RecommendationPlan, CoreError> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return err(coreError("RECOMMENDATION_PLAN_UNPARSEABLE", "El plan no es JSON válido"));
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return err(coreError("RECOMMENDATION_PLAN_INVALID", "El plan no es un objeto"));
  }
  const candidate = parsed as Partial<RecommendationPlan>;
  if (typeof candidate.planId !== "string" || !Array.isArray(candidate.results)) {
    return err(coreError("RECOMMENDATION_PLAN_INVALID", "Faltan campos obligatorios del plan"));
  }
  return ok(candidate as RecommendationPlan);
}