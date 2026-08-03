// Origen: Nokai Project — `src/core/framework/config/ConfigSchema.ts`
// L17-25 (`KEY_PATTERN`, `assertKeyName`), L112-135 (`ConfigSchemaBuilder`,
// `defineConfigSchema`).
// Clasificación: builder con estado + helper.
//
// B04 A-1: la **construcción** del esquema es de `runtime`; la **validación de
// valores** (`coerceAndValidate`, `validateValue`, origen L47-109) es de
// `adapters` (ADR-002) y NO se migra.
//
// Divergencia D-R19: `assertKeyName` y `ConfigDuplicateKeyError` lanzaban;
// aquí se acumulan y `build()` devuelve `Result` (ADR-004).

import type { Result } from "@pelayo2010/types";
import type {
  ConfigError,
  ConfigKey,
  ConfigKeyDefinition,
  ConfigSchema,
} from "@pelayo2010/config";
import { coreError, err, ok } from "./result.js";

/** Patrón canónico de clave de configuración en notación punteada. */
export const KEY_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/;

/** Predicado puro: ¿la cadena es una clave de configuración válida? */
export function isConfigKey(key: string): key is ConfigKey {
  return KEY_PATTERN.test(key);
}

/** Builder acumulativo del esquema. Estado mutable encapsulado, uso único. */
export class ConfigSchemaBuilder {
  private readonly keys = new Map<ConfigKey, ConfigKeyDefinition>();
  private readonly errors: string[] = [];

  defineKey(definition: ConfigKeyDefinition): this {
    if (!isConfigKey(definition.key)) {
      this.errors.push(`clave de config inválida: "${definition.key}"`);
      return this;
    }
    if (
      definition.type === "enum" &&
      (!definition.enumValues || definition.enumValues.length === 0)
    ) {
      this.errors.push(
        `clave "${definition.key}" declarada como enum requiere enumValues no vacío`,
      );
      return this;
    }
    if (this.keys.has(definition.key)) {
      this.errors.push(`clave duplicada en schema: "${definition.key}"`);
      return this;
    }
    this.keys.set(definition.key, definition);
    return this;
  }

  build(): Result<ConfigSchema, ConfigError> {
    if (this.errors.length > 0) {
      return err(
        coreError("CONFIG_VALIDATION", this.errors.join(" | "), {
          errors: [...this.errors],
        }),
      );
    }
    return ok({ keys: new Map(this.keys) });
  }
}

/** Construye un esquema a partir de una lista de definiciones. */
export function defineConfigSchema(
  definitions: readonly ConfigKeyDefinition[],
): Result<ConfigSchema, ConfigError> {
  const builder = new ConfigSchemaBuilder();
  for (const definition of definitions) builder.defineKey(definition);
  return builder.build();
}