// RecommendationTypes — vocabulario estructural del motor.
//
// Ni un solo concepto de producto: sólo `Entity`, `EntityKind`, `Provider`,
// `Catalog` y valores de atributo opacos. El dominio se expresa como datos.

import type { JsonObject } from "@pelayo2010/types";

/** Clase de entidad recomendable. Cadena opaca definida por el consumidor. */
export type EntityKind = string;

/** Identificador estable de entidad dentro de su catálogo. */
export type EntityId = string;

/** Identificador de proveedor de entidades. */
export type ProviderId = string;

/** Identificador de capacidad declarada/requerida. */
export type CapabilityId = string;

/** Valor de atributo transportable y comparable. Sin semántica para el motor. */
export type AttributeValue =
  | string
  | number
  | boolean
  | null
  | readonly string[]
  | readonly number[];

/** Bolsa de atributos de una entidad o de un contexto. */
export type AttributeBag = Readonly<Record<string, AttributeValue>>;

/** Entidad candidata. El motor sólo interpreta su forma, nunca su significado. */
export interface Entity {
  readonly id: EntityId;
  readonly kind: EntityKind;
  readonly providerId?: ProviderId;
  readonly attributes: AttributeBag;
  readonly capabilities?: readonly CapabilityId[];
  readonly tags?: readonly string[];
  /** `false` retira la entidad del catálogo sin borrarla. */
  readonly enabled?: boolean;
  readonly extensions?: JsonObject;
}

/** Origen de entidades. El motor no lo invoca: recibe el catálogo ya resuelto. */
export interface Provider {
  readonly id: ProviderId;
  readonly kinds: readonly EntityKind[];
  readonly enabled?: boolean;
  readonly extensions?: JsonObject;
}

/** Conjunto inmutable de entidades y proveedores sobre el que opera el motor. */
export interface Catalog {
  readonly entities: readonly Entity[];
  readonly providers?: readonly Provider[];
}

/** Lectura de un atributo. `undefined` si no existe. */
export function readAttribute(bag: AttributeBag | undefined, key: string): AttributeValue | undefined {
  if (bag === undefined) return undefined;
  return Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : undefined;
}

/** Construye un catálogo normalizado (entidades deshabilitadas excluidas). */
export function buildCatalog(entities: readonly Entity[], providers?: readonly Provider[]): Catalog {
  const activeProviders = (providers ?? []).filter((p) => p.enabled !== false);
  const activeProviderIds = new Set(activeProviders.map((p) => p.id));
  const usable = entities.filter((e) => {
    if (e.enabled === false) return false;
    if (e.providerId === undefined) return true;
    if (providers === undefined) return true;
    return activeProviderIds.has(e.providerId);
  });
  return providers === undefined
    ? { entities: usable }
    : { entities: usable, providers: activeProviders };
}