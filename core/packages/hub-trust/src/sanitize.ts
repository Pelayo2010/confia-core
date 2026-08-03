// Aislamiento comercial: la Trust Layer no puede leer NUNCA señales de
// monetización, proveedor, campaña o afiliación. El tipo `HubTrustProfile` ya
// las excluye estructuralmente; este módulo protege además `extensions`, que
// es JSON abierto.

import type { JsonObject, JsonValue } from "@pelayo2010/types";

/** Claves prohibidas como entrada de confianza (comparación case-insensitive). */
export const FORBIDDEN_TRUST_INPUT_KEYS: readonly string[] = [
  "providerid",
  "provider",
  "monetizationmodel",
  "monetization",
  "revenue",
  "commission",
  "sponsorship",
  "sponsored",
  "affiliation",
  "affiliate",
  "campaign",
  "bid",
  "promoted",
  "price",
  "payout",
];

export function isForbiddenTrustKey(key: string): boolean {
  return FORBIDDEN_TRUST_INPUT_KEYS.includes(key.toLowerCase());
}

/** Elimina recursivamente toda clave comercial de un objeto JSON. */
export function sanitizeTrustExtensions(input: JsonObject | undefined): JsonObject {
  if (!input) return {};
  return sanitizeObject(input);
}

function sanitizeObject(input: JsonObject): JsonObject {
  const out: Record<string, JsonValue> = {};
  for (const key of Object.keys(input)) {
    if (isForbiddenTrustKey(key)) continue;
    const value = input[key];
    if (value !== undefined) out[key] = sanitizeValue(value);
  }
  return out;
}

function sanitizeValue(value: JsonValue): JsonValue {
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value !== null && typeof value === "object") return sanitizeObject(value as JsonObject);
  return value;
}