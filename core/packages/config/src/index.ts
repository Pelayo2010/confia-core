// @pelayo2010/config — superficie pública del paquete (Nivel 4 del bootstrap).
//
// Configuración estructural del Core: contratos declarativos e inmutables.
// Dependencia permitida: `@pelayo2010/types` exclusivamente.
// Cero runtime, cero estado, cero lectura de entorno, cero validación (ADR-002).

export type { ConfigPrimitive, ConfigValue, ConfigObject } from "./values.js";
export type { ConfigKey, ConfigKeyType, ConfigKeyDefinition } from "./key.js";
export type { ConfigSchema } from "./schema.js";
export type {
  ConfigSource,
  ConfigSourceName,
  RawConfigInput,
  ConfigKeyMapping,
} from "./source.js";
export type { ConfigSnapshot, ReadableConfig } from "./snapshot.js";
export type { ConfigError, ConfigErrorCode } from "./errors.js";
