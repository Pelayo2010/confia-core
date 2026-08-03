// Motor de detección. Puro, síncrono, determinista y sin estado de módulo.

import { normalizeForDetection, type NormalizeOptions } from "./normalize.js";
import type { Pattern, PatternSet } from "./patterns.js";
import { escalatePolicy, isAtLeast, type GuardrailPolicy } from "./policy.js";

/** Coincidencia individual de un patrón. */
export interface DetectionMatch {
  readonly patternId: string;
  readonly policy: GuardrailPolicy;
  readonly weight: number;
  readonly target: "normalized" | "raw";
  /** Posición en el texto evaluado; `-1` para matchers funcionales. */
  readonly index: number;
  /** Fragmento coincidente, vacío para matchers funcionales. */
  readonly excerpt: string;
  readonly tags?: readonly string[];
}

/** Resultado completo de una detección. */
export interface DetectionResult {
  readonly patternSetId: string;
  readonly input: string;
  readonly normalized: string;
  readonly matches: readonly DetectionMatch[];
  readonly policy: GuardrailPolicy;
  readonly score: number;
  readonly allowed: boolean;
  readonly flagged: boolean;
  readonly blocked: boolean;
}

/** Opciones de `detect`. */
export interface DetectOptions {
  readonly normalize?: NormalizeOptions | false;
  /** Detiene la evaluación en cuanto se alcanza esta severidad. */
  readonly stopAt?: GuardrailPolicy;
  /** Longitud máxima del fragmento devuelto en cada coincidencia. */
  readonly excerptLength?: number;
}

function evaluate(pattern: Pattern, text: string, excerptLength: number): DetectionMatch | undefined {
  const target = pattern.target ?? "normalized";
  const weight = pattern.weight ?? 1;
  const base = { patternId: pattern.id, policy: pattern.policy, weight, target } as const;
  const tags = pattern.tags === undefined ? {} : { tags: pattern.tags };

  if (typeof pattern.matcher === "function") {
    return pattern.matcher(text) ? { ...base, index: -1, excerpt: "", ...tags } : undefined;
  }
  // Se clona la RegExp para no arrastrar `lastIndex` entre llamadas.
  const regexp = new RegExp(pattern.matcher.source, pattern.matcher.flags.replace(/[gy]/g, ""));
  const found = regexp.exec(text);
  if (found === null) return undefined;
  return { ...base, index: found.index, excerpt: found[0].slice(0, excerptLength), ...tags };
}

/**
 * Evalúa `input` contra `set` y devuelve la política resultante: la más severa
 * de todas las coincidencias, o `allow` si no hay ninguna.
 */
export function detect(
  input: string,
  set: PatternSet,
  options: DetectOptions = {},
): DetectionResult {
  const { normalize = {}, stopAt, excerptLength = 120 } = options;
  const raw = typeof input === "string" ? input : String(input);
  const normalized = normalize === false ? raw : normalizeForDetection(raw, normalize);

  const matches: DetectionMatch[] = [];
  let policy: GuardrailPolicy = "allow";
  let score = 0;

  for (const pattern of set.patterns) {
    const text = (pattern.target ?? "normalized") === "raw" ? raw : normalized;
    const match = evaluate(pattern, text, excerptLength);
    if (match === undefined) continue;
    matches.push(match);
    score += match.weight;
    policy = escalatePolicy(policy, match.policy);
    if (stopAt !== undefined && isAtLeast(policy, stopAt)) break;
  }

  return {
    patternSetId: set.id,
    input: raw,
    normalized,
    matches,
    policy,
    score,
    allowed: policy === "allow",
    flagged: policy === "flag",
    blocked: policy === "block",
  };
}

/** Aplica `detect` a varios textos y agrega el resultado a la política más severa. */
export function detectAll(
  inputs: readonly string[],
  set: PatternSet,
  options: DetectOptions = {},
): { readonly results: readonly DetectionResult[]; readonly policy: GuardrailPolicy; readonly score: number } {
  const results = inputs.map((input) => detect(input, set, options));
  const policy = results.reduce<GuardrailPolicy>((acc, r) => escalatePolicy(acc, r.policy), "allow");
  const score = results.reduce((acc, r) => acc + r.score, 0);
  return { results, policy, score };
}