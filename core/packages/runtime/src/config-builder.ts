// Origen: Nokai Project — `src/core/framework/config/ConfigBuilder.ts` L10-44.
// Clasificación: builder con estado + factory (`createConfig`).
//
// Divergencia D-R22: el origen lanzaba `InvalidArgumentError` (fuente inválida)
// e `InvalidStateError` (uso múltiple). Aquí los errores se acumulan y `build()`
// devuelve `Result<ConfigStore, ConfigError>` (ADR-004). La validación de
// valores llega inyectada desde `adapters` (ADR-002).

import type { Result } from "@pelayo2010/types";
import type { ConfigError, ConfigKeyDefinition, ConfigSource } from "@pelayo2010/config";
import { ConfigSchemaBuilder } from "./config-schema-builder.js";
import { ConfigStore, type ConfigValueValidator } from "./config-store.js";
import { coreError, err } from "./result.js";

/** API fluida de construcción de un `ConfigStore`. Uso único. */
export class ConfigBuilder {
  private readonly schemaBuilder = new ConfigSchemaBuilder();
  private readonly sources: ConfigSource[] = [];
  private readonly errors: string[] = [];
  private built = false;

  constructor(private readonly validate: ConfigValueValidator) {}

  defineKey(definition: ConfigKeyDefinition): this {
    if (this.built) {
      this.errors.push("ConfigBuilder ya fue construido (uso único)");
      return this;
    }
    this.schemaBuilder.defineKey(definition);
    return this;
  }

  addSource(source: ConfigSource): this {
    if (this.built) {
      this.errors.push("ConfigBuilder ya fue construido (uso único)");
      return this;
    }
    if (typeof source.load !== "function" || !source.name) {
      this.errors.push("addSource requiere un ConfigSource válido");
      return this;
    }
    this.sources.push(source);
    return this;
  }

  build(): Result<ConfigStore, ConfigError> {
    if (this.built) {
      return err(
        coreError("CONFIG_VALIDATION", "ConfigBuilder ya fue construido (uso único)"),
      );
    }
    this.built = true;
    if (this.errors.length > 0) {
      return err(
        coreError("CONFIG_VALIDATION", this.errors.join(" | "), {
          errors: [...this.errors],
        }),
      );
    }
    const schema = this.schemaBuilder.build();
    if (!schema.ok) return schema;
    return ConfigStore.build(schema.value, this.sources, this.validate);
  }
}

/** Factoría del builder de configuración. */
export function createConfig(validate: ConfigValueValidator): ConfigBuilder {
  return new ConfigBuilder(validate);
}