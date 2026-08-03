// Origen: Nokai Project — `src/core/framework/config/types.ts` L54-68
// (`ConfigSnapshot`, `ReadableConfig`).
// Clasificación: tipo estructural (snapshot) + interfaz de lectura.
//
// Divergencia respecto al origen: `get` devolvía el valor y lanzaba
// `ConfigNotFoundError`. Por ADR-004 el Core no lanza: devuelve
// `Result<ConfigValue, ConfigError>` (ver informe, D-4).

import type { Result } from "@pelayo2010/types";
import type { ConfigKey } from "./key.js";
import type { ConfigValue } from "./values.js";
import type { ConfigSourceName } from "./source.js";
import type { ConfigError } from "./errors.js";

/** Instantánea inmutable de la configuración resuelta. */
export interface ConfigSnapshot {
  readonly values: Readonly<Record<ConfigKey, ConfigValue>>;
  readonly frozen: boolean;
  readonly sources: ReadonlyArray<ConfigSourceName>;
}

/** Contrato de lectura de la configuración resuelta. */
export interface ReadableConfig {
  readonly frozen: boolean;
  readonly has: (key: ConfigKey) => boolean;
  readonly get: <T extends ConfigValue = ConfigValue>(
    key: ConfigKey,
  ) => Result<T, ConfigError>;
  readonly getOptional: <T extends ConfigValue = ConfigValue>(
    key: ConfigKey,
  ) => T | undefined;
  readonly snapshot: () => ConfigSnapshot;
}
