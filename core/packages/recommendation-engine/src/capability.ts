// RecommendationCapability — capacidades declarativas.
//
// Una capacidad es una etiqueta opaca que una entidad declara y un contexto
// puede exigir. El motor sólo compara conjuntos.

import type { CapabilityId, Entity } from "./types.js";

/** Declaración de capacidad registrada en la configuración. */
export interface RecommendationCapability {
  readonly id: CapabilityId;
  /** Si `true`, exigirla sin que exista la declaración produce diagnóstico. */
  readonly strict?: boolean;
}

/** Capacidades declaradas por una entidad, como conjunto. */
export function capabilitiesOf(entity: Entity): ReadonlySet<CapabilityId> {
  return new Set(entity.capabilities ?? []);
}

/** Capacidades exigidas que la entidad no declara, en orden estable. */
export function missingCapabilities(
  entity: Entity,
  required: readonly CapabilityId[],
): readonly CapabilityId[] {
  const declared = capabilitiesOf(entity);
  return [...required].sort().filter((id) => !declared.has(id));
}