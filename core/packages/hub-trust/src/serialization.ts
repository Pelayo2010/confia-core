// Serialización canónica y estable del perfil y del score de confianza.
// Objetivo: dos ejecuciones equivalentes producen exactamente el mismo string
// y la misma huella, independientemente del orden de las claves.

import type { CoreError, JsonValue, Result } from "@pelayo2010/types";
import type { HubTrustProfile } from "./profile.js";
import type { TrustScoreResult } from "./score.js";
import { sanitizeTrustExtensions } from "./sanitize.js";
import { coreError, err, ok } from "./result.js";

/** Ordena recursivamente las claves de un valor JSON. */
export function canonicalize(value: unknown): JsonValue {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.map(canonicalize);
  if (typeof value === "object") {
    const src = value as Record<string, unknown>;
    const out: Record<string, JsonValue> = {};
    for (const key of Object.keys(src).sort()) {
      if (src[key] === undefined) continue;
      out[key] = canonicalize(src[key]);
    }
    return out;
  }
  if (typeof value === "number" && !Number.isFinite(value)) return null;
  return value as JsonValue;
}

/** Serializa de forma estable (claves ordenadas, sin espacios). */
export function stableStringify(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

/** Huella FNV-1a de 32 bits en hexadecimal. Determinista y estable. */
export function fingerprint(value: unknown): string {
  const input = stableStringify(value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** Forma serializable del perfil, con `extensions` ya saneado. */
export function serializeTrustProfile(profile: HubTrustProfile): string {
  return stableStringify({ ...profile, extensions: sanitizeTrustExtensions(profile.extensions) });
}

/** Huella del perfil: cambia si cambia cualquier dato de confianza. */
export function trustProfileFingerprint(profile: HubTrustProfile): string {
  return fingerprint(serializeTrustProfile(profile));
}

export function serializeTrustScore(score: TrustScoreResult): string {
  return stableStringify(score);
}

/** Relectura defensiva. Nunca lanza: devuelve `Result` (ADR-004). */
export function parseTrustProfile(raw: string): Result<HubTrustProfile, CoreError> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return err(coreError("TRUST_PARSE", "JSON inválido para HubTrustProfile"));
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return err(coreError("TRUST_PARSE", "HubTrustProfile debe ser un objeto"));
  }
  const candidate = parsed as Partial<HubTrustProfile>;
  if (typeof candidate.entityId !== "string" || typeof candidate.entityKind !== "string") {
    return err(coreError("TRUST_PARSE", "Faltan entityId o entityKind"));
  }
  return ok(candidate as HubTrustProfile);
}