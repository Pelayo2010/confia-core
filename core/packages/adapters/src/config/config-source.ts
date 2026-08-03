// Origen: Nokai Project — `src/core/framework/config/sources.ts`
// (`staticSource`, `whitelistSource`), no migrado a `@pelayo2010/config` por
// contener runtime (divergencia D-3 de `IMPLEMENTATION_CONFIG_V1.md`).
// Aquí se implementan como fuentes de frontera, sin leer entorno ni ficheros:
// el registro crudo lo entrega el consumidor (ADR-002).

import type { ConfigSource, ConfigSourceName, RawConfigInput } from "@pelayo2010/config";

/** Fuente sobre un registro ya cargado por el consumidor. */
export function createRecordConfigSource(
  name: ConfigSourceName,
  data: RawConfigInput,
): ConfigSource {
  const frozen: RawConfigInput = { ...data };
  return { name, load: () => frozen };
}

/** Fuente que sólo expone las claves permitidas. */
export function createWhitelistConfigSource(
  name: ConfigSourceName,
  data: RawConfigInput,
  allowed: readonly string[],
): ConfigSource {
  const picked: Record<string, unknown> = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(data, key)) picked[key] = data[key];
  }
  return { name, load: () => picked };
}

/**
 * Fuente sobre variables de entorno **ya leídas por el consumidor**: el Core
 * nunca accede a `process` (IMPORT_RULES R-5). Aplica prefijo y traduce
 * `MI_APP__A_B` a `a.b`.
 */
export function createEnvConfigSource(
  name: ConfigSourceName,
  env: Readonly<Record<string, string | undefined>>,
  prefix: string,
): ConfigSource {
  const mapped: Record<string, unknown> = {};
  for (const rawKey of Object.keys(env)) {
    if (!rawKey.startsWith(prefix)) continue;
    const value = env[rawKey];
    if (value === undefined) continue;
    const key = rawKey.slice(prefix.length).toLowerCase().replace(/__/g, ".").replace(/_/g, "-");
    if (key.length === 0) continue;
    mapped[key] = value;
  }
  return { name, load: () => mapped };
}