// Origen: Nokai Project — `src/core/framework/config/ConfigStore.ts` L23-132
// y `config/sources.ts` L13-49 (`staticSource`, `whitelistSource`).
// Clasificación: runtime state (store con `_frozen`) + factory (fuentes).
//
// Divergencias:
// - D-R20: `coerceAndValidate` es de `adapters` (ADR-002, B04 A-1). El store
//   recibe la función de validación inyectada (`ConfigValueValidator`) en lugar
//   de importarla; el Core no valida por sí mismo.
// - D-R21: `ConfigValidationError`, `ConfigNotFoundError` y `ConfigFrozenError`
//   se devuelven como `ConfigError` dentro de `Result` (ADR-004), coherente con
//   `ReadableConfig.get` de `@pelayo2010/config`.

import type { Result } from "@pelayo2010/types";
import type {
  ConfigError,
  ConfigKey,
  ConfigKeyDefinition,
  ConfigSchema,
  ConfigSnapshot,
  ConfigSource,
  ConfigSourceName,
  ConfigValue,
  RawConfigInput,
  ReadableConfig,
} from "@pelayo2010/config";
import { coreError, err, ok } from "./result.js";

/**
 * Validador de valores de configuración. Lo aporta `adapters` (ADR-002):
 * el runtime compone y resuelve, pero no interpreta datos externos.
 */
export type ConfigValueValidator = (
  definition: ConfigKeyDefinition,
  raw: unknown,
) => Result<ConfigValue, ConfigError>;

/** Store de configuración resuelto. Único estado mutable: `frozen`. */
export class ConfigStore implements ReadableConfig {
  private isFrozen = false;

  private constructor(
    private readonly values: Map<ConfigKey, ConfigValue>,
    private readonly sourceNames: readonly ConfigSourceName[],
  ) {}

  /** Resuelve el esquema contra las fuentes (later-wins) y aplica defaults. */
  static build(
    schema: ConfigSchema,
    sources: readonly ConfigSource[],
    validate: ConfigValueValidator,
  ): Result<ConfigStore, ConfigError> {
    const raw: Record<string, unknown> = {};
    for (const source of sources) {
      const loaded: RawConfigInput = source.load();
      for (const key of Object.keys(loaded)) raw[key] = loaded[key];
    }

    const resolved = new Map<ConfigKey, ConfigValue>();
    const errors: string[] = [];

    for (const [key, definition] of schema.keys) {
      if (Object.prototype.hasOwnProperty.call(raw, key)) {
        const validated = validate(definition, raw[key]);
        if (validated.ok) resolved.set(key, validated.value);
        else errors.push(validated.error.message);
        continue;
      }
      if (definition.default !== undefined) {
        resolved.set(key, definition.default);
        continue;
      }
      if (definition.required === true) {
        errors.push(`clave requerida ausente: "${key}"`);
      }
    }

    if (errors.length > 0) {
      return err(
        coreError("CONFIG_VALIDATION", errors.join(" | "), { errors: [...errors] }),
      );
    }
    return ok(new ConfigStore(resolved, sources.map((source) => source.name)));
  }

  get frozen(): boolean {
    return this.isFrozen;
  }

  /** Congela el store: impide derivar nuevos stores con overrides. */
  freeze(): void {
    this.isFrozen = true;
  }

  has = (key: ConfigKey): boolean => this.values.has(key);

  get = <T extends ConfigValue = ConfigValue>(key: ConfigKey): Result<T, ConfigError> => {
    const value = this.values.get(key);
    return value === undefined
      ? err(
          coreError("CONFIG_NOT_FOUND", `clave de configuración no encontrada: "${key}"`, {
            key,
          }),
        )
      : ok(value as T);
  };

  getOptional = <T extends ConfigValue = ConfigValue>(key: ConfigKey): T | undefined =>
    this.values.get(key) as T | undefined;

  snapshot = (): ConfigSnapshot => {
    const out: Record<string, ConfigValue> = {};
    for (const [key, value] of this.values) out[key] = value;
    return {
      values: out as Readonly<Record<ConfigKey, ConfigValue>>,
      frozen: this.isFrozen,
      sources: [...this.sourceNames],
    };
  };

  /** Deriva un nuevo store con overrides. Falla si está congelado. */
  withOverrides(
    schema: ConfigSchema,
    overrides: RawConfigInput,
    validate: ConfigValueValidator,
  ): Result<ConfigStore, ConfigError> {
    if (this.isFrozen) {
      return err(
        coreError("CONFIG_FROZEN", "la configuración está congelada: overrides rechazados"),
      );
    }
    const next = new Map(this.values);
    const errors: string[] = [];
    for (const [key, value] of Object.entries(overrides)) {
      const definition = schema.keys.get(key as ConfigKey);
      if (!definition) {
        errors.push(`clave no declarada en schema: "${key}"`);
        continue;
      }
      const validated = validate(definition, value);
      if (validated.ok) next.set(key as ConfigKey, validated.value);
      else errors.push(validated.error.message);
    }
    if (errors.length > 0) {
      return err(
        coreError("CONFIG_VALIDATION", errors.join(" | "), { errors: [...errors] }),
      );
    }
    return ok(new ConfigStore(next, [...this.sourceNames, "overrides"]));
  }
}

/** Fuente que devuelve un objeto literal ya cargado por el consumidor. */
export function staticSource(
  name: ConfigSourceName,
  values: RawConfigInput,
): ConfigSource {
  const frozen: RawConfigInput = { ...values };
  return { name, load: () => frozen };
}

/** Fuente que proyecta sólo las claves de la whitelist, con renombrado. */
export function whitelistSource(
  name: ConfigSourceName,
  raw: RawConfigInput,
  mapping: readonly { readonly from: string; readonly to: string }[],
): ConfigSource {
  const out: Record<string, unknown> = {};
  for (const { from, to } of mapping) {
    if (Object.prototype.hasOwnProperty.call(raw, from)) out[to] = raw[from];
  }
  return { name, load: () => out };
}