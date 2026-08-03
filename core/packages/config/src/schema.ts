// Origen: Nokai Project — `src/core/framework/config/types.ts` L40-43 (`ConfigSchema`).
// Clasificación: tipo estructural (mapa clave → definición).
//
// El constructor acumulativo del origen (`ConfigSchemaBuilder`, `defineConfigSchema`)
// NO se migra: es runtime con estado mutable interno (ver informe, D-2).

import type { ConfigKey, ConfigKeyDefinition } from "./key.js";

/** Esquema de configuración resuelto: mapa inmutable clave → definición. */
export interface ConfigSchema {
  readonly keys: ReadonlyMap<ConfigKey, ConfigKeyDefinition>;
}
