// Validación runtime del esquema de configuración (ADR-002). `@pelayo2010/config`
// es declarativo y no valida; la proyección de datos crudos sobre el esquema
// es una operación de frontera y vive aquí.
// Sin coerción implícita salvo la de cadenas de entorno, explícita en
// `coerceStrings`. Cero `throw` (ADR-004).

import type {
  ConfigError,
  ConfigKey,
  ConfigKeyDefinition,
  ConfigSchema,
  ConfigSnapshot,
  ConfigSource,
  ConfigValue,
} from "@pelayo2010/config";
import type { Result } from "@pelayo2010/types";
import { coreError, err, ok } from "../result.js";

/** Opciones de resolución del snapshot. */
export interface ResolveConfigOptions {
  /** Convierte cadenas a número/booleano/lista según el tipo declarado. */
  readonly coerceStrings?: boolean;
}

function coerce(raw: unknown, definition: ConfigKeyDefinition): unknown {
  if (typeof raw !== "string") return raw;
  switch (definition.type) {
    case "number":
      return Number(raw);
    case "boolean":
      return raw === "true" ? true : raw === "false" ? false : raw;
    case "string[]":
      return raw.split(",").map((part) => part.trim());
    case "number[]":
      return raw.split(",").map((part) => Number(part.trim()));
    default:
      return raw;
  }
}

function matches(value: unknown, definition: ConfigKeyDefinition): boolean {
  switch (definition.type) {
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "enum":
      return typeof value === "string" && (definition.enumValues ?? []).includes(value);
    case "string[]":
      return Array.isArray(value) && value.every((item) => typeof item === "string");
    case "number[]":
      return (
        Array.isArray(value) &&
        value.every((item) => typeof item === "number" && Number.isFinite(item))
      );
  }
}

/**
 * Proyecta las fuentes sobre el esquema, en orden: la última fuente gana.
 * Devuelve un `ConfigSnapshot` congelado o el primer fallo de validación.
 */
export function resolveConfigSnapshot(
  schema: ConfigSchema,
  sources: readonly ConfigSource[],
  options: ResolveConfigOptions = {},
): Result<ConfigSnapshot, ConfigError> {
  const merged: Record<string, unknown> = {};
  const names: string[] = [];
  for (const source of sources) {
    names.push(source.name);
    const loaded = source.load();
    for (const key of Object.keys(loaded)) merged[key] = loaded[key];
  }

  const values: Record<string, ConfigValue> = {};
  for (const [key, definition] of schema.keys) {
    const present = Object.prototype.hasOwnProperty.call(merged, key);
    const candidate = present
      ? options.coerceStrings === true
        ? coerce(merged[key], definition)
        : merged[key]
      : definition.default;

    if (candidate === undefined) {
      if (definition.required === true) {
        return err(
          coreError("CONFIG_NOT_FOUND", `missing required config key "${key}"`, { key }),
        );
      }
      continue;
    }
    if (!matches(candidate, definition)) {
      return err(
        coreError("CONFIG_VALIDATION", `config key "${key}" is not a valid ${definition.type}`, {
          key,
          type: definition.type,
        }),
      );
    }
    values[key] = candidate as ConfigValue;
  }

  return ok({
    values: Object.freeze(values) as Readonly<Record<ConfigKey, ConfigValue>>,
    frozen: true,
    sources: Object.freeze(names),
  });
}