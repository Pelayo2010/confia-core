// Origen: Nokai Project — `src/core/framework/config/ConfigError.ts` L8-44
// (`ConfigValidationError`, `ConfigNotFoundError`, `ConfigFrozenError`,
// `ConfigDuplicateKeyError`) y `constants.ts` L11 (`ERROR_CODE_PREFIX`).
// Clasificación: tipo estructural.
//
// El origen usa clases que heredan de `FrameworkError`. Por ADR-004 el Core
// expresa los errores como `CoreError` serializable discriminado por `code`;
// no hay clases, no hay `throw`, no hay type guards (ADR-002).
// El prefijo `NOKAI_CORE_*` se sustituye por `CONFIG_*`: el Core de ConfÍA no
// hereda el espacio de nombres de la vertical (ADR-007, renuncia al nombre).

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error del dominio Config. */
export type ConfigErrorCode =
  | "CONFIG_VALIDATION"
  | "CONFIG_NOT_FOUND"
  | "CONFIG_FROZEN"
  | "CONFIG_DUPLICATE_KEY";

/** Error del dominio Config, normalizado a `CoreError` (ADR-004). */
export type ConfigError = CoreErrorOf<ConfigErrorCode>;
