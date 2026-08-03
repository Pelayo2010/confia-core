// Lectura del snapshot resuelto. `@pelayo2010/config` declara `ReadableConfig`
// como contrato sin implementación (cero runtime); la implementación es de
// frontera. `get` devuelve `Result` (ADR-004): nunca lanza.

import type {
  ConfigError,
  ConfigKey,
  ConfigSnapshot,
  ConfigValue,
  ReadableConfig,
} from "@pelayo2010/config";
import { coreError, err, ok } from "../result.js";

/** Vista de sólo lectura sobre un `ConfigSnapshot` ya validado. */
export function createReadableConfig(snapshot: ConfigSnapshot): ReadableConfig {
  const has = (key: ConfigKey): boolean =>
    Object.prototype.hasOwnProperty.call(snapshot.values, key);

  return {
    frozen: snapshot.frozen,
    has,
    get: <T extends ConfigValue = ConfigValue>(key: ConfigKey) => {
      if (!has(key)) {
        return err<ConfigError>(
          coreError("CONFIG_NOT_FOUND", `config key "${key}" not found`, { key }),
        );
      }
      return ok(snapshot.values[key] as T);
    },
    getOptional: <T extends ConfigValue = ConfigValue>(key: ConfigKey) =>
      has(key) ? (snapshot.values[key] as T) : undefined,
    snapshot: () => snapshot,
  };
}