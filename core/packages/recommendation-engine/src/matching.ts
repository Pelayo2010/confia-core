// MatchingEngine — compatibilidad entidad/contexto por reglas declarativas.
//
// Sin conocimiento de dominio: compara atributos opacos con operadores
// genéricos. El resultado es un score en [0,1] y su explicación.

import type { RecommendationContext } from "./context.js";
import { clamp01, round6 } from "./core-result.js";
import type { MatchingExplanation, MatchingRuleExplanation } from "./explanation.js";
import type { AttributeValue, Entity, EntityKind } from "./types.js";
import { readAttribute } from "./types.js";

/** Operadores de comparación soportados. Genéricos y cerrados. */
export type MatchOperator =
  | "equals"
  | "notEquals"
  | "exists"
  | "includesAny"
  | "includesAll"
  | "gte"
  | "lte"
  | "between";

/** Regla de matching entre un atributo de la entidad y un valor de referencia. */
export interface MatchingRule {
  readonly id: string;
  /** Atributo de la entidad evaluado. */
  readonly attribute: string;
  readonly operator: MatchOperator;
  /** Valor literal de referencia. Ignorado si se usa `contextAttribute`. */
  readonly value?: AttributeValue;
  /** Toma el valor de referencia del contexto (atributo del sujeto). */
  readonly contextAttribute?: string;
  /** Rango para el operador `between`. */
  readonly range?: { readonly min: number; readonly max: number };
  readonly weight: number;
  /** Si no casa, la entidad queda descartada. */
  readonly required?: boolean;
  readonly appliesToKinds?: readonly EntityKind[];
}

/** Configuración del motor de matching. */
export interface MatchingConfig {
  readonly rules: readonly MatchingRule[];
  /** Score cuando ninguna regla aplica. Por defecto 1 (neutral). */
  readonly neutralScore?: number;
}

/** Salida del matching para una entidad. */
export interface MatchingResult {
  readonly entityId: string;
  readonly score: number;
  readonly eliminated: boolean;
  readonly explanation: MatchingExplanation;
}

function toArray(value: AttributeValue | undefined): readonly (string | number)[] {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value as readonly (string | number)[];
  if (typeof value === "string" || typeof value === "number") return [value];
  return [];
}

function toNumber(value: AttributeValue | undefined): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  return undefined;
}

function sameScalar(a: AttributeValue | undefined, b: AttributeValue | undefined): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    const left = toArray(a);
    const right = toArray(b);
    if (left.length !== right.length) return false;
    return left.every((item, i) => item === right[i]);
  }
  return a === b;
}

function evaluateRule(
  rule: MatchingRule,
  entity: Entity,
  context: RecommendationContext,
): boolean {
  const actual = readAttribute(entity.attributes, rule.attribute);
  const expected =
    rule.contextAttribute !== undefined
      ? readAttribute(context.subjectAttributes, rule.contextAttribute)
      : rule.value;

  switch (rule.operator) {
    case "exists":
      return actual !== undefined && actual !== null;
    case "equals":
      return sameScalar(actual, expected);
    case "notEquals":
      return !sameScalar(actual, expected);
    case "includesAny": {
      const haystack = new Set(toArray(actual));
      const needles = toArray(expected);
      return needles.length === 0 ? false : needles.some((n) => haystack.has(n));
    }
    case "includesAll": {
      const haystack = new Set(toArray(actual));
      const needles = toArray(expected);
      return needles.length === 0 ? false : needles.every((n) => haystack.has(n));
    }
    case "gte": {
      const a = toNumber(actual);
      const b = toNumber(expected);
      return a !== undefined && b !== undefined && a >= b;
    }
    case "lte": {
      const a = toNumber(actual);
      const b = toNumber(expected);
      return a !== undefined && b !== undefined && a <= b;
    }
    case "between": {
      const a = toNumber(actual);
      if (a === undefined || rule.range === undefined) return false;
      return a >= rule.range.min && a <= rule.range.max;
    }
    default:
      return false;
  }
}

function applicableRules(config: MatchingConfig, entity: Entity): readonly MatchingRule[] {
  return config.rules.filter((rule) => {
    if (rule.weight <= 0) return false;
    const kinds = rule.appliesToKinds;
    if (kinds === undefined || kinds.length === 0) return true;
    return kinds.includes(entity.kind);
  });
}

/** Evalúa el matching de una entidad. Función pura y determinista. */
export function matchEntity(
  config: MatchingConfig,
  entity: Entity,
  context: RecommendationContext,
): MatchingResult {
  const rules = applicableRules(config, entity);
  const neutral = clamp01(config.neutralScore ?? 1);

  if (rules.length === 0) {
    return {
      entityId: entity.id,
      score: round6(neutral),
      eliminated: false,
      explanation: {
        entityId: entity.id,
        score: round6(neutral),
        appliedRules: 0,
        rules: [],
        codes: ["matching.noRulesApplied"],
      },
    };
  }

  const details: MatchingRuleExplanation[] = [];
  let totalWeight = 0;
  let matchedWeight = 0;
  let eliminated = false;

  for (const rule of rules) {
    const matched = evaluateRule(rule, entity, context);
    const required = rule.required === true;
    totalWeight += rule.weight;
    if (matched) matchedWeight += rule.weight;
    if (!matched && required) eliminated = true;
    details.push({
      ruleId: rule.id,
      code: matched
        ? "matching.ruleMatched"
        : required
          ? "matching.requiredRuleUnmatched"
          : "matching.ruleUnmatched",
      matched,
      required,
      weight: rule.weight,
      contribution: round6(matched ? rule.weight : 0),
    });
  }

  const score = totalWeight === 0 ? neutral : matchedWeight / totalWeight;
  const codes = details.map((d) => d.code);

  return {
    entityId: entity.id,
    score: round6(clamp01(score)),
    eliminated,
    explanation: {
      entityId: entity.id,
      score: round6(clamp01(score)),
      appliedRules: rules.length,
      rules: details,
      codes: [...new Set(codes)],
    },
  };
}

/** Motor de matching: forma inyectable y sin estado. */
export interface MatchingEngine {
  match(entity: Entity, context: RecommendationContext): MatchingResult;
}

/** Crea un `MatchingEngine` a partir de su configuración. */
export function createMatchingEngine(config: MatchingConfig): MatchingEngine {
  return {
    match: (entity, context) => matchEntity(config, entity, context),
  };
}