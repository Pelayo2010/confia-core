// Integración OPCIONAL con la capa de confianza.
//
// Este módulo NO importa `@pelayo2010/hub-trust`: define un puerto estructural que
// cualquier implementación (incluida `hub-trust`) satisface. Si no se registra
// proveedor, el motor produce exactamente el mismo resultado que sin él.

import type { Entity } from "./types.js";

/** Confianza expuesta al motor: un valor en [0,1] y metadatos opacos. */
export interface TrustAssessment {
  readonly score: number;
  readonly level?: string;
  readonly explanationCodes?: readonly string[];
}

/**
 * Puerto de confianza. Estructural a propósito: `hub-trust` puede adaptarse a
 * él sin que el motor dependa de ese paquete.
 */
export interface TrustProvider {
  readonly id: string;
  /** `undefined` cuando no hay confianza evaluable para la entidad. */
  assess(entity: Entity): TrustAssessment | undefined;
}

/** Adapta cualquier función `entidad → score 0..100 | 0..1` al puerto. */
export function createTrustProvider(
  id: string,
  assess: (entity: Entity) => TrustAssessment | undefined,
): TrustProvider {
  return { id, assess };
}

/** Normaliza un score 0..100 a [0,1]. Útil para adaptar `hub-trust`. */
export function fromPercentScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.min(1, Math.max(0, score / 100));
}