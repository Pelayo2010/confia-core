// Definición y composición de conjuntos de patrones. Datos, no reglas de
// producto: el consumidor aporta su propio catálogo.

import type { GuardrailPolicy } from "./policy.js";

/** Vista del texto sobre la que se evalúa un patrón. */
export type PatternTarget = "normalized" | "raw";

/** Patrón individual. `matcher` es una expresión regular o una función pura. */
export interface Pattern {
  readonly id: string;
  readonly policy: GuardrailPolicy;
  readonly matcher: RegExp | ((text: string) => boolean);
  readonly target?: PatternTarget;
  /** Peso agregado al `score` cuando el patrón dispara. Por defecto 1. */
  readonly weight?: number;
  readonly description?: string;
  readonly tags?: readonly string[];
}

/** Conjunto inmutable de patrones identificable y versionable. */
export interface PatternSet {
  readonly id: string;
  readonly version?: string;
  readonly patterns: readonly Pattern[];
}

/** Escapa un literal para incrustarlo en una expresión regular. */
export function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Declara un patrón aplicando los valores por defecto. */
export function definePattern(pattern: Pattern): Pattern {
  return {
    ...pattern,
    target: pattern.target ?? "normalized",
    weight: pattern.weight ?? 1,
  };
}

/** Patrón a partir de un literal exacto (subcadena). */
export function literalPattern(
  id: string,
  literal: string,
  policy: GuardrailPolicy,
  extra: Omit<Partial<Pattern>, "id" | "matcher" | "policy"> = {},
): Pattern {
  return definePattern({ id, policy, matcher: new RegExp(escapeRegExp(literal), "u"), ...extra });
}

/** Patrón a partir de una palabra clave, delimitada por frontera de palabra. */
export function keywordPattern(
  id: string,
  keyword: string,
  policy: GuardrailPolicy,
  extra: Omit<Partial<Pattern>, "id" | "matcher" | "policy"> = {},
): Pattern {
  const source = `(?<![\\p{L}\\p{N}])${escapeRegExp(keyword)}(?![\\p{L}\\p{N}])`;
  return definePattern({ id, policy, matcher: new RegExp(source, "u"), ...extra });
}

/** Construye un conjunto de patrones. Rechaza identificadores duplicados. */
export function createPatternSet(
  id: string,
  patterns: readonly Pattern[],
  version?: string,
): PatternSet {
  const seen = new Set<string>();
  const normalized = patterns.map((pattern) => {
    if (seen.has(pattern.id)) {
      throw new Error(`[guardrails] patrón duplicado "${pattern.id}" en el conjunto "${id}"`);
    }
    seen.add(pattern.id);
    return definePattern(pattern);
  });
  return version === undefined
    ? { id, patterns: normalized }
    : { id, version, patterns: normalized };
}

/** Une varios conjuntos. El último gana ante identificadores repetidos. */
export function mergePatternSets(id: string, sets: readonly PatternSet[], version?: string): PatternSet {
  const byId = new Map<string, Pattern>();
  for (const set of sets) for (const pattern of set.patterns) byId.set(pattern.id, definePattern(pattern));
  return createPatternSet(id, [...byId.values()], version);
}

/** Subconjunto por etiqueta. */
export function filterPatternSet(
  set: PatternSet,
  predicate: (pattern: Pattern) => boolean,
): PatternSet {
  return createPatternSet(set.id, set.patterns.filter(predicate), set.version);
}

/** Conjunto vacío: detecta nada y siempre resuelve `allow`. */
export const EMPTY_PATTERN_SET: PatternSet = { id: "empty", patterns: [] };