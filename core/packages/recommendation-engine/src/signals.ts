// RecommendationSignals — derivación determinista de señales numéricas.
//
// Una señal es un valor en [0,1] derivado del contexto por configuración.
// No hay acceso a red, reloj ni estado global.

import type { RecommendationContext } from "./context.js";
import { clamp01, round6 } from "./core-result.js";
import { readAttribute } from "./types.js";

/** Identificador de señal. */
export type SignalId = string;

/** Normalización lineal de un valor numérico a [0,1]. */
export interface SignalNormalization {
  readonly min: number;
  readonly max: number;
  /** Invierte la escala (menor es mejor). */
  readonly invert?: boolean;
}

/** Origen del valor de una señal. */
export type SignalSource =
  | { readonly type: "constant"; readonly value: number }
  | {
      readonly type: "contextAttribute";
      readonly attribute: string;
      readonly normalize?: SignalNormalization;
    }
  | {
      readonly type: "parameter";
      readonly parameter: string;
      readonly normalize?: SignalNormalization;
    }
  | { readonly type: "capabilityRequested"; readonly capability: string };

/** Definición declarativa de una señal. */
export interface SignalDefinition {
  readonly id: SignalId;
  readonly source: SignalSource;
  /** Valor cuando el origen no aporta dato utilizable. Por defecto 0. */
  readonly fallback?: number;
}

/** Señal calculada. */
export interface Signal {
  readonly id: SignalId;
  readonly value: number;
  readonly resolved: boolean;
}

/** Mapa inmutable de señales calculadas. */
export type SignalSet = Readonly<Record<SignalId, Signal>>;

function normalize(raw: number, spec: SignalNormalization | undefined): number {
  if (spec === undefined) return clamp01(raw);
  const span = spec.max - spec.min;
  if (span === 0) return 0;
  const scaled = clamp01((raw - spec.min) / span);
  return spec.invert === true ? clamp01(1 - scaled) : scaled;
}

function numeric(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  return undefined;
}

/** Calcula todas las señales del contexto. Función pura. */
export function computeSignals(
  definitions: readonly SignalDefinition[],
  context: RecommendationContext,
): SignalSet {
  const out: Record<SignalId, Signal> = {};
  for (const def of definitions) {
    const fallback = clamp01(def.fallback ?? 0);
    let value = fallback;
    let resolved = false;
    const source = def.source;
    if (source.type === "constant") {
      value = clamp01(source.value);
      resolved = true;
    } else if (source.type === "contextAttribute") {
      const raw = numeric(readAttribute(context.subjectAttributes, source.attribute));
      if (raw !== undefined) {
        value = normalize(raw, source.normalize);
        resolved = true;
      }
    } else if (source.type === "parameter") {
      const raw = numeric(readAttribute(context.parameters, source.parameter));
      if (raw !== undefined) {
        value = normalize(raw, source.normalize);
        resolved = true;
      }
    } else {
      const requested = context.requiredCapabilities ?? [];
      value = requested.includes(source.capability) ? 1 : 0;
      resolved = true;
    }
    out[def.id] = { id: def.id, value: round6(value), resolved };
  }
  return out;
}

/** Valor de una señal, o `fallback` si no existe. */
export function signalValue(signals: SignalSet, id: SignalId, fallback = 0): number {
  const signal = Object.prototype.hasOwnProperty.call(signals, id) ? signals[id] : undefined;
  return signal === undefined ? fallback : signal.value;
}