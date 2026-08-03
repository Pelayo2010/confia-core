// RecommendationAdaptersBase — utilidades para que un dominio construya su
// catálogo sin que el motor conozca sus tipos.
//
// Todo es genérico sobre `TSource`: el motor sólo recibe `Entity`.

import type { JsonObject } from "@pelayo2010/types";
import type {
  AttributeBag,
  AttributeValue,
  CapabilityId,
  Catalog,
  Entity,
  EntityKind,
  Provider,
  ProviderId,
} from "./types.js";
import { buildCatalog } from "./types.js";

/** Definición de un adaptador de dominio hacia `Entity`. */
export interface EntityAdapterDefinition<TSource> {
  readonly kind: EntityKind;
  readonly providerId?: ProviderId;
  idOf(source: TSource): string;
  attributesOf(source: TSource): AttributeBag;
  capabilitiesOf?(source: TSource): readonly CapabilityId[];
  tagsOf?(source: TSource): readonly string[];
  enabledOf?(source: TSource): boolean;
  extensionsOf?(source: TSource): JsonObject;
}

/** Adaptador de dominio: convierte objetos propios en entidades del motor. */
export interface EntityAdapter<TSource> {
  readonly kind: EntityKind;
  toEntity(source: TSource): Entity;
  toEntities(sources: readonly TSource[]): readonly Entity[];
}

/** Crea un adaptador a partir de su definición. Función pura. */
export function defineEntityAdapter<TSource>(
  definition: EntityAdapterDefinition<TSource>,
): EntityAdapter<TSource> {
  const toEntity = (source: TSource): Entity => {
    const entity: Entity = {
      id: definition.idOf(source),
      kind: definition.kind,
      attributes: definition.attributesOf(source),
    };
    const capabilities = definition.capabilitiesOf?.(source);
    const tags = definition.tagsOf?.(source);
    const extensions = definition.extensionsOf?.(source);
    const enabled = definition.enabledOf?.(source);
    return {
      ...entity,
      ...(definition.providerId === undefined ? {} : { providerId: definition.providerId }),
      ...(capabilities === undefined ? {} : { capabilities }),
      ...(tags === undefined ? {} : { tags }),
      ...(enabled === undefined ? {} : { enabled }),
      ...(extensions === undefined ? {} : { extensions }),
    };
  };
  return {
    kind: definition.kind,
    toEntity,
    toEntities: (sources) => sources.map(toEntity),
  };
}

/** Une varias colecciones adaptadas en un único catálogo normalizado. */
export function composeCatalog(
  groups: readonly (readonly Entity[])[],
  providers?: readonly Provider[],
): Catalog {
  return buildCatalog(groups.flat(), providers);
}

/** Construye una bolsa de atributos descartando valores no soportados. */
export function toAttributeBag(source: Readonly<Record<string, unknown>>): AttributeBag {
  const out: Record<string, AttributeValue> = {};
  for (const key of Object.keys(source).sort()) {
    const value = source[key];
    if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      out[key] = value as AttributeValue;
      continue;
    }
    if (Array.isArray(value)) {
      if (value.every((item) => typeof item === "string")) out[key] = value as readonly string[];
      else if (value.every((item) => typeof item === "number")) out[key] = value as readonly number[];
    }
  }
  return out;
}