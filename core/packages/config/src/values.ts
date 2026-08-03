// Origen: Nokai Project — `src/core/framework/config/types.ts` L12-24.
// Clasificación: tipos estructurales (vocabulario de valores de configuración).
// Sólo tipos: sin runtime, sin validación (ADR-002).

/** Valor primitivo admitido por la configuración del Core. */
export type ConfigPrimitive = string | number | boolean;

/** Objeto de configuración anidado. */
export interface ConfigObject {
  readonly [key: string]: ConfigValue;
}

/** Valor de configuración: primitivo, lista homogénea de primitivos u objeto. */
export type ConfigValue =
  | ConfigPrimitive
  | ReadonlyArray<ConfigPrimitive>
  | ConfigObject;
