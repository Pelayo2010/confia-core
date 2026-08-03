# IMPLEMENTATION_CONFIG_V1.md — Implementación del Nivel 4 (1/3): `@pelayo2010/config`

> **Rango normativo:** Informe de implementación (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Alcance:** implementación de `core/packages/config` conforme al Architecture
  Freeze v1 y a la recomendación de `MIGRATION_CHECKPOINT_V1.md` §7. No modifica
  ADRs, ni otros paquetes, ni el Core de Nokai.
- **Origen leído (ADR-006, solo lectura):** `Nokai Project` —
  `src/core/framework/config/{types,ConfigError,ConfigSchema,ConfigStore,ConfigBuilder,sources,index}.ts`
  y `src/core/framework/constants.ts`.

---

## 1. Clasificación completa del origen

| Elemento del origen | Fichero exacto | Clasificación | Decisión | Motivo |
|---|---|---|---|---|
| `ConfigPrimitive`, `ConfigValue`, `ConfigObject` | `config/types.ts` L12-24 | Tipo estructural | **Migrado** → `values.ts` | Vocabulario de valores; sin runtime |
| `ConfigKeyType` | `config/types.ts` L26-27 | Tipo estructural | **Migrado** → `key.ts` | Declarativo |
| `ConfigKeyDefinition` | `config/types.ts` L29-38 | Interfaz | **Migrado** → `key.ts` | Declaración de clave, sin lógica |
| Patrón de clave `KEY_PATTERN` + `assertKeyName` | `ConfigSchema.ts` L17-25 | Validación runtime | **No migrado** (D-1) | ADR-002: validación en frontera. Se conserva sólo el marcado nominal `ConfigKey` |
| `ConfigSchema` | `config/types.ts` L40-43 | Tipo estructural | **Migrado** → `schema.ts` | Mapa inmutable declarativo |
| `ConfigSource` | `config/types.ts` L45-52 | Interfaz | **Migrado** → `source.ts` | Contrato sin I/O; el origen ya prohíbe leer entorno |
| `ConfigSnapshot` | `config/types.ts` L54-59 | Tipo estructural | **Migrado** → `snapshot.ts` | Instantánea inmutable |
| `ReadableConfig` | `config/types.ts` L61-68 | Interfaz | **Migrado** → `snapshot.ts` (con D-4) | Contrato de lectura |
| Mapping `{from,to}` de `whitelistSource` | `sources.ts` L35 | Tipo estructural | **Migrado** → `ConfigKeyMapping` | Forma declarativa del renombrado |
| `ConfigError`, `ConfigValidationError`, `ConfigNotFoundError`, `ConfigFrozenError`, `ConfigDuplicateKeyError`, `isConfigError` | `ConfigError.ts` L8-44 | Clases + type guard | **Normalizados** → `ConfigErrorCode` / `ConfigError` (D-5) | ADR-004: error serializable sin clases; ADR-002: sin guards |
| `coerceAndValidate`, `validateValue` | `ConfigSchema.ts` L46-109 | Helper con validación y `throw` | **No migrado** (D-2) | ADR-002 (validación en `adapters`) y ADR-004 (sin excepciones) |
| `ConfigSchemaBuilder`, `defineConfigSchema` | `ConfigSchema.ts` L111-135 | Clase con estado mutable | **No migrado** (D-2) | Runtime y estado; restricción expresa del paquete |
| `ConfigStore` (incl. `freeze`, `withOverrides`) | `ConfigStore.ts` L23-132 | Clase con estado mutable | **No migrado** (D-3) | Runtime, mutación (`_frozen`), `throw`. Su contrato queda expresado por `ReadableConfig` |
| `ConfigBuilder`, `createConfig` | `ConfigBuilder.ts` L10-45 | Clase + fábrica | **No migrado** (D-3) | Runtime, estado de uso único |
| `staticSource`, `whitelistSource` | `sources.ts` L13-49 | Fábricas con `throw` y `Object.freeze` | **No migrado** (D-3) | Runtime; el contrato `ConfigSource` es suficiente |
| `FRAMEWORK_NAME`, `FRAMEWORK_VERSION`, `LIFECYCLE_STATES` | `constants.ts` L7-20 | Constantes inmutables | **No migrado** (D-6) | Pertenecen a `kernel`/`runtime` (ADR-003) y a ADR-007 (versionado) |
| `ERROR_CODE_PREFIX = 'NOKAI_CORE'` | `constants.ts` L11 | Constante inmutable | **No migrado** (D-5) | Espacio de nombres de la vertical; ADR-007 renunció al nombre |

Ningún elemento migrado procede de `runtime`, `kernel`, `observability`,
`adapters`, aplicaciones, React, Supabase ni infraestructura.

## 2. Divergencias documentadas respecto al origen

| Ref. | Origen | En ConfÍA Core | Justificación |
|---|---|---|---|
| D-1 | Clave = `string` validada por regex en runtime | `ConfigKey = Branded<string, "ConfigKey">` | ADR-002 y ADR-005 (`Branded` es vocabulario estructural de `types`) |
| D-2 | Esquema construido por builder mutable con validación | `ConfigSchema` como mapa declarativo | Restricción del paquete: cero runtime, cero estado |
| D-3 | `ConfigStore`/`ConfigBuilder`/`sources` como clases y fábricas | Sólo el contrato `ReadableConfig` + `ConfigSource` | La implementación pertenece a `runtime`/`adapters` |
| D-4 | `get()` devuelve el valor y lanza `ConfigNotFoundError` | `get()` devuelve `Result<T, ConfigError>` | ADR-004: el Core no lanza excepciones |
| D-5 | Jerarquía de clases `ConfigError` con prefijo `NOKAI_CORE_*` | Unión de códigos `CONFIG_*` sobre `CoreErrorOf` | ADR-004 (error serializable) y ADR-007 (sin nombre heredado) |
| D-6 | `constants.ts` mezcla config, ciclo de vida y versión | Nada migrado | ADR-003: propiedad semántica de `kernel`/`runtime` |

## 3. Símbolos exportados (14, todos `export type`)

`ConfigPrimitive`, `ConfigValue`, `ConfigObject`, `ConfigKey`, `ConfigKeyType`,
`ConfigKeyDefinition`, `ConfigSchema`, `ConfigSource`, `ConfigSourceName`,
`RawConfigInput`, `ConfigKeyMapping`, `ConfigSnapshot`, `ReadableConfig`,
`ConfigError`, `ConfigErrorCode`.

## 4. Verificaciones ejecutadas

| Verificación | Comando / método | Resultado |
|---|---|---|
| Typecheck / build del monorepo | `npx tsc -b --force` | **Exit 0** |
| ESLint | `npx eslint packages/config` | **Exit 0**, cero avisos |
| Emisión JS | inspección de `packages/config/dist/*.js` | **7/7 ficheros contienen únicamente `export {};` y comentarios**; cero runtime |
| Imports | inspección de `packages/config/src/**` | 8 imports, **100 % `import type`**; externos: 0; hacia otros paquetes del Core distintos de `@pelayo2010/types`: 0 |
| Ciclos | `tsc -b` con project references | Sin ciclos; única arista nueva `config → types` |
| Prohibiciones | búsqueda en `src/**` | Cero `class`, `throw`, `process.env`, `import.meta`, `window`, `fetch`, `react`, `supabase`, `let`/estado global |

## 5. Incidencias

- **I-18 — El origen mezcla contrato e implementación.** `src/core/framework/config`
  contiene, en el mismo módulo, los tipos declarativos y el store/builder con
  estado. Se ha separado únicamente la parte estructural; la implementación
  (`ConfigStore`, `ConfigBuilder`, `sources`) queda pendiente de ubicación en
  `runtime` o `adapters`. **No bloqueante**; no se decide aquí (exigiría ADR).
- **I-19 — `ConfigSource.load()` es síncrono y no devuelve `Result`.** Se ha
  conservado la firma del origen porque la fuente, por contrato, no valida ni
  falla; la normalización de errores ocurre al resolver contra el esquema.
  **No bloqueante**; divergencia menor respecto al patrón ADR-004.
- **I-01/I-02 heredadas:** resolución de especificadores internos por *project
  references* + `paths` (Fase 0 de ADR-007) y ausencia de `vitest`. Sin cambios.

Ninguna incidencia constituye contradicción con un ADR aceptado.

## 6. Conformidad

- **ADR-001:** no se crea ni se adelanta `@pelayo2010/contracts`; sin DTOs de integración.
- **ADR-002:** cero validación runtime y cero dependencias externas; la validación
  del origen queda expresamente asignada a la frontera.
- **ADR-003:** `config` sólo define lo que le pertenece; constantes de ciclo de vida
  y versión se dejan a `kernel`/`runtime`.
- **ADR-004:** los errores son `CoreErrorOf<ConfigErrorCode>`; `get` devuelve `Result`.
- **ADR-005:** no se ha añadido ningún símbolo a `@pelayo2010/types`; sólo se consume
  `Branded`, `Result` y `CoreErrorOf`.
- **ADR-006:** toda la trazabilidad procede de lectura de solo lectura del origen
  canónico N-1; el origen no se ha modificado.
- **ADR-007:** versión `0.0.0`, Fase 0, sin publicación.
- **MIGRATION_CHECKPOINT_V1.md:** se implementa exactamente el paquete recomendado
  en §7 (`@pelayo2010/config`), sin adelantar `kernel`, `runtime` ni el nivel 5, y sin
  tocar los siete paquetes ya implementados.

No se introduce ninguna decisión arquitectónica nueva.
