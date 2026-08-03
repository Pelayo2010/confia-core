// Origen: Nokai Project — `src/core/framework/config/types.ts` L26-38
// (`ConfigKeyType`, `ConfigKeyDefinition`) y `ConfigSchema.ts` L17 (patrón de clave).
// Clasificación: tipo estructural (`ConfigKey`) + interfaz declarativa.
//
// El patrón de clave del origen es una expresión regular aplicada en runtime
// (`assertKeyName`). Por ADR-002 la comprobación pertenece a `adapters`; aquí
// sólo se conserva el marcado nominal de la clave ya validada.

import type { Branded } from "@pelayo2010/types";
import type { ConfigValue } from "./values.js";

/** Clave de configuración en notación punteada, ya normalizada. */
export type ConfigKey = Branded<string, "ConfigKey">;

/** Tipos declarables en el esquema de configuración. */
export type ConfigKeyType =
  | "string"
  | "number"
  | "boolean"
  | "enum"
  | "string[]"
  | "number[]";

/** Declaración estructural de una clave del esquema. */
export interface ConfigKeyDefinition<T extends ConfigValue = ConfigValue> {
  readonly key: ConfigKey;
  readonly type: ConfigKeyType;
  readonly required?: boolean;
  readonly default?: T;
  /** Sólo aplicable cuando `type === "enum"`. */
  readonly enumValues?: ReadonlyArray<string>;
  readonly description?: string;
}
