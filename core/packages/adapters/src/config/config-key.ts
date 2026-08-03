// Origen: Nokai Project — `src/core/framework/config/ConfigSchema.ts` L17
// (`assertKeyName`, patrón de clave aplicado en runtime).
// `@pelayo2010/config` conserva sólo el marcado nominal; la comprobación es de
// frontera y vive aquí (ADR-002). Sin `throw`: devuelve `Result` (ADR-004).

import type { ConfigKey, ConfigError } from "@pelayo2010/config";
import type { Result } from "@pelayo2010/types";
import { coreError, err, ok } from "../result.js";

const KEY_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/i;

/** Comprueba el patrón de clave punteada y la marca como `ConfigKey`. */
export function parseConfigKey(raw: string): Result<ConfigKey, ConfigError> {
  if (!KEY_PATTERN.test(raw)) {
    return err(
      coreError("CONFIG_VALIDATION", `invalid config key "${raw}"`, { key: raw }),
    );
  }
  return ok(raw as ConfigKey);
}