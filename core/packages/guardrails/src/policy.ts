// Políticas del guardrail. Vocabulario cerrado, sin semántica de producto.

/** Decisión de un patrón o de una detección completa. */
export type GuardrailPolicy = "allow" | "flag" | "block";

/** Orden de severidad creciente. */
export const POLICY_ORDER: readonly GuardrailPolicy[] = ["allow", "flag", "block"];

const RANK: Readonly<Record<GuardrailPolicy, number>> = { allow: 0, flag: 1, block: 2 };

/** Severidad numérica (0 = allow, 2 = block). */
export function policyRank(policy: GuardrailPolicy): number {
  return RANK[policy];
}

/** Comparador estable por severidad. */
export function comparePolicy(a: GuardrailPolicy, b: GuardrailPolicy): number {
  return RANK[a] - RANK[b];
}

/** Devuelve la política más severa de las dos. */
export function escalatePolicy(a: GuardrailPolicy, b: GuardrailPolicy): GuardrailPolicy {
  return RANK[b] > RANK[a] ? b : a;
}

/** Reduce una lista de políticas a la más severa. `allow` si está vacía. */
export function resolvePolicy(policies: readonly GuardrailPolicy[]): GuardrailPolicy {
  return policies.reduce<GuardrailPolicy>(escalatePolicy, "allow");
}

/** `true` si `policy` es al menos tan severa como `minimum`. */
export function isAtLeast(policy: GuardrailPolicy, minimum: GuardrailPolicy): boolean {
  return RANK[policy] >= RANK[minimum];
}

/** Type guard sobre entrada externa. */
export function isGuardrailPolicy(value: unknown): value is GuardrailPolicy {
  return value === "allow" || value === "flag" || value === "block";
}