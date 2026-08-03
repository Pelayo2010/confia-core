# B04_BOUNDARY_RESOLUTION.md — Frontera `config` / `kernel` / `runtime` / `observability`

> **Rango normativo:** Resolución de frontera (no normativo; deriva de ADR-001…007 y del Architecture Freeze v1) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Alcance:** cerrar B-04 (`CORE_CLOSURE.md` §5, `ARCHITECTURE_BASELINE_V1.md` §5 y §2 nota 1)
  asignando un propietario único a cada elemento del origen relacionado con
  configuración, bootstrap, ciclo de vida, ejecución y telemetría.
- **No hace:** no implementa código, no crea ni modifica ADR, no altera la
  secuencia de migración, no introduce responsabilidades nuevas, no toca Nokai.
- **Origen leído (ADR-006, solo lectura):** `Nokai Project`
  (`104f5401-3b9d-4246-b975-921807c54eac`).

---

## 1. Documentos revisados

| Documento | Aportación a esta resolución |
|---|---|
| `CORE_PACKAGE_ARCHITECTURE.md` L104-108, L148-153, L188-189 | Definición previa de responsabilidades y matriz de importación del núcleo |
| `CORE_BOOTSTRAP_PLAN.md` L54-55, L117-122 | Agrupación «núcleo» vs «infra transversal» y orden inicial |
| `ARCHITECTURE_BASELINE_V1.md` L31-32, L61-66, L82-84, L181 | Secuencia oficial por niveles y enunciado literal de B-04 |
| `MIGRATION_CHECKPOINT_V1.md` L22-26, L107-108, L134-140 | B-04 exigible **antes** de `kernel`; `config` no afectado |
| `IMPLEMENTATION_CONFIG_V1.md` §1 (D-3, D-6) e I-18 | Elementos de `config` deliberadamente **no migrados** y remitidos a `kernel`/`runtime` |
| `SOURCE_READ_N1_NOKAI_PROJECT.md` §2 filas «Módulos», «Casos de uso», «Métricas» | Confirmación del origen canónico y de la existencia real de las cuatro áreas |

## 2. Criterio objetivo de asignación

Cuatro reglas excluyentes, aplicadas en este orden a cada elemento del origen:

- **C-1 (config).** Describe *qué* valores existen y con qué forma, sin ejecutarlos:
  tipos, claves, esquemas, instantáneas y contratos de lectura. Cero estado, cero I/O.
- **C-2 (kernel).** *Compone* el Core: contratos y grafo de composición
  (componentes, capacidades, módulos, contexto, ciclo de vida como contrato) y su
  orquestación determinista. No conoce ninguna tecnología concreta
  (`CORE_PACKAGE_ARCHITECTURE.md` L104).
- **C-3 (runtime).** *Ejecuta*: estado mutable, arranque real, selección de modo,
  proveedores, stores, builders con estado y adaptadores internos
  (`CORE_PACKAGE_ARCHITECTURE.md` L105).
- **C-4 (observability).** *Observa*: logging, métricas, tracing y diagnóstico de
  salud. Nunca decide ni ejecuta (`CORE_PACKAGE_ARCHITECTURE.md` L108).

Regla de desempate cuando un elemento del origen mezcla contrato e implementación
(caso frecuente, p. ej. `lifecycle.ts`): **el contrato va al paquete que lo define
semánticamente y la implementación con estado o `throw` va a `runtime`**, conforme a
ADR-004 (el Core no lanza excepciones) y a la divergencia D-3 ya aplicada en `config`.

## 3. Matriz completa de responsabilidades

Un único propietario por elemento. Sin elementos compartidos.

### 3.1 `@pelayo2010/config`

| Elemento del origen | Fichero (evidencia) | Motivo técnico |
|---|---|---|
| `ConfigPrimitive`, `ConfigValue`, `ConfigObject`, `ConfigKeyType`, `ConfigKeyDefinition`, `ConfigSchema`, `ConfigSource`, `ConfigSnapshot`, `ReadableConfig` | `framework/config/types.ts` L12-68 | C-1: vocabulario declarativo. **Ya migrado** (`IMPLEMENTATION_CONFIG_V1.md` §1) |
| Códigos de error de configuración | `framework/config/ConfigError.ts` L8-44 | C-1 + ADR-004: normalizados a `ConfigErrorCode` sin clases |

`config` **no recibe nada nuevo** por esta resolución: conserva únicamente modelos
estructurales (verificación §5.1).

### 3.2 `@pelayo2010/kernel`

| Elemento del origen | Fichero (evidencia) | Motivo técnico |
|---|---|---|
| `KernelId`, `ComponentId`, `KernelState`, `KernelComponentDescriptor`, `KernelComponent`, `KernelContext`, `KernelOptions` | `framework/kernel/types.ts` L17-58 | C-2: contratos de composición del Core |
| `Kernel` (registro de componentes, `context()`, `init/start/stop/dispose`) | `framework/kernel/Kernel.ts` L47-217 | C-2: orquestación determinista del grafo de componentes; es el único punto que ordena hooks (L186-216) |
| `KernelError` y subclases (`KernelValidationError`, `KernelStateError`, `KernelDuplicateComponentError`, `KernelComponentError`) | `framework/kernel/KernelError.ts`; usadas en `Kernel.ts` L90-107, L165-168, L179-183 | C-2, con normalización obligatoria a `CoreErrorOf<'KERNEL_*'>` por ADR-004 (ver §6, A-3) |
| `Lifecycle`, `LifecycleState`, `LIFECYCLE_HOOKS`, `LifecycleHook`, `canTransition` (grafo de transiciones) | `framework/lifecycle.ts` L12-17, L20-31, L45-54 | C-2: el ciclo de vida es **contrato de composición**, reutilizado por Kernel y Modules (`lifecycle.ts` L4-6). `LIFECYCLE_STATES` de `constants.ts` L14-20 es su duplicado literal y **no se migra** |
| `Capability`, `CapabilityDescriptor`, `CapabilityProvider`, `CapabilityId`, `CapabilityKey`, `RegisterOptions`, `toCapabilityKey` | `framework/capabilities/types.ts` L10-39 | C-2: unidad de composición registrada en el `KernelContext` (`kernel/types.ts` L45-46) |
| `CapabilityRegistry`, `CapabilityResolver` | `framework/capabilities/` (instanciados en `Kernel.ts` L66-67) | C-2: registro de componentes del propio Kernel, no ejecución de negocio |
| `Module`, `ModuleDescriptor`, `ModuleContext`, `ModuleId`, `ModuleState`, `ModuleRecord` | `framework/modules/types.ts` L22-54 | C-2: composición de mayor nivel que `KernelComponent` (L7-9) |
| `ModuleRegistry`, `ModuleManager` (orden topológico) | `framework/modules/ModuleManager.ts`, `ModuleRegistry.ts`; `modules/types.ts` L9-10 | C-2: ordenación topológica del grafo = composición, no ejecución |
| `SemVer`, `parseSemVer`, `compareSemVer`, `isStable`, `isValidSemVer` | `framework/version.ts` L11-94 | C-2: la versión identifica capacidades y módulos (`capabilities/types.ts` L11, `modules/types.ts` L26). Único consumidor transversal: el grafo de composición |
| `KernelBuilder`, `createKernel` | `framework/kernel/KernelBuilder.ts` L12-54 | C-2 **y no C-3**: el propio origen documenta «sin side effects: sólo construye + registra» (L4-5). No arranca nada |

### 3.3 `@pelayo2010/runtime`

| Elemento del origen | Fichero (evidencia) | Motivo técnico |
|---|---|---|
| `RuntimeState`, `canTransition`, `assertTransition` del runtime | `runtime/RuntimeLifecycle.ts` L16-36 | C-3: máquina de estados **de ejecución**, distinta de la del Kernel (L3: «alineada con la del Kernel», no idéntica) |
| `RuntimeMode`, `runtimeContractOf` | `runtime/RuntimeMode.ts` (uso en `RuntimeCoordinator.ts` L25, L206) | C-3: modo de ejecución |
| `RuntimeDecision`, `RuntimeSelector` | `runtime/RuntimeDecision.ts`, `RuntimeSelector.ts` | C-3: decisión en caliente con kill switch (`RuntimeCoordinator.ts` L165-177) |
| `RuntimeProvider` | `runtime/RuntimeProvider.ts` | C-3: adaptador interno de arranque (`start()` devuelve `stop`) |
| `RuntimeCoordinator` | `runtime/RuntimeCoordinator.ts` L60-326 | C-3: estado mutable (`activeMode`, `running`, `disposed`, `slots`), side-effects e idempotencia (L8-18) |
| `LegacyRetirement` | `runtime/LegacyRetirement.ts` | C-3: política de ejecución sobre providers |
| `assertTransition` del ciclo de vida del framework | `framework/lifecycle.ts` L33-39 | C-3: es la **implementación** que `throw InvalidStateError`; ADR-004 la excluye del contrato. El contrato (`canTransition`, estados) queda en `kernel` |
| `ConfigStore` (`freeze`, `withOverrides`) | `framework/config/ConfigStore.ts` L23-132 | C-3: estado mutable `_frozen` y `throw`. Ya remitido aquí por `IMPLEMENTATION_CONFIG_V1.md` D-3 / I-18 |
| `ConfigBuilder`, `createConfig` | `framework/config/ConfigBuilder.ts` L10-45 | C-3: builder con estado de uso único (D-3) |
| `staticSource`, `whitelistSource` | `framework/config/sources.ts` L13-49 | C-3: fábricas con `throw` y `Object.freeze` (D-3) |
| `ConfigSchemaBuilder`, `defineConfigSchema`, `coerceAndValidate`, `validateValue`, `KEY_PATTERN`, `assertKeyName` | `framework/config/ConfigSchema.ts` L17-135 | C-3 en cuanto a construcción; la **validación** es de `adapters` por ADR-002 (ver §6, A-1) |
| `FRAMEWORK_NAME`, `FRAMEWORK_VERSION` | `framework/constants.ts` L7-8 | C-3: identidad del proceso en ejecución. `IMPLEMENTATION_CONFIG_V1.md` D-6 ya los excluyó de `config`; ADR-007 fija el versionado del paquete, no esta constante |
| `assertNonEmptyString` y demás guards de arranque | `framework/guards.ts` (uso en `Kernel.ts` L13, L62, L93) | C-3: emiten `throw`; ADR-002 y ADR-004 los excluyen del contrato del Core |

### 3.4 `@pelayo2010/observability`

| Elemento del origen | Fichero (evidencia) | Motivo técnico |
|---|---|---|
| `LogLevel`, `LogFields`, `KernelLogger`, `KernelLoggerOptions` | `framework/logger.ts` L9-27 | C-4: contrato de logging, consumido por `KernelContext` (`kernel/types.ts` L44) y `ModuleContext` (`modules/types.ts` L34) |
| `createKernelLogger`, `NOOP_LOGGER` | `framework/logger.ts` L33-58 | C-4: implementación noop sin I/O; pertenece al mismo dueño que su contrato |
| `MetricKind`, `MetricTags`, `MetricsSink` | `framework/observability/types.ts` L19-33 | C-4: contrato de métricas |
| `HealthStatus`, `HealthReport`, `HealthCheck` | `framework/observability/types.ts` L36-47 | C-4: diagnóstico |
| `TraceSpan`, `Tracer` | `framework/observability/types.ts` L53-61 | C-4: tracing |
| `Observability`, `NOOP_OBSERVABILITY` | `framework/observability/types.ts` L67-75, `observability/noop.ts` | C-4: contenedor de los tres sinks; `Kernel.ts` L68 lo usa como default |
| `RuntimeHealth`, `RuntimeHealthSnapshot`, `RuntimeProviderHealthSnapshot` | `runtime/RuntimeHealth.ts` (uso en `RuntimeCoordinator.ts` L26, L93-100) | C-4: **diagnóstico**, aunque el origen lo aloje bajo `runtime/`. Regla C-4 prevalece sobre la ubicación física del origen (ver §6, A-2) |

### 3.5 Elementos del origen que **no** pertenecen a ninguno de los cuatro

Se listan para que la matriz sea exhaustiva y no queden zonas grises antes de `kernel`.

| Elemento | Fichero | Propietario |
|---|---|---|
| `MetricsRegistry`, `MetricsExporter`, `ConsoleExporter`, `PrometheusExporter`, `OpenTelemetryExporter`, `MockExporter`, `SamplingPolicy`, `CardinalityPolicy`, `MetricSampler`, `SeriesRegistry` | `src/core/metrics/**` (`index.ts` L15-29) | `@pelayo2010/metrics` (nivel 5). Son *backend* de métricas, no contrato: `metrics/index.ts` L5 los define como «implementación de `MetricsSink`» |
| `EventBus` y bus canónico | `framework/events/`, `core/events/canonicalBus.ts` | `@pelayo2010/event-bus` (nivel 5) |
| `FrameworkError` y subclases genéricas | `framework/errors.ts` | Sin dueño en estos cuatro: ADR-004 ya sustituyó la jerarquía por `CoreError` en `@pelayo2010/types` |
| `ERROR_CODE_PREFIX = 'NOKAI_CORE'` | `framework/constants.ts` L11 | No migrable: ADR-007 renunció al nombre heredado |
| `MigrationHealthAggregator` | `core/migration/health/` | Fuera del Core de ConfÍA (dominio de migración de la vertical) |

**Frontera derivada `metrics` / `observability`** (segunda mitad del enunciado de B-04,
`ARCHITECTURE_BASELINE_V1.md` L82-84): `observability` posee **los contratos**
(`MetricsSink`, `Tracer`, `KernelLogger`, `HealthCheck`) y la implementación noop;
`metrics` posee **las implementaciones que agregan y exportan** (`MetricsRegistry`
y exporters). Evidencia: `metrics/index.ts` L5-13 declara `MetricsRegistry` como
implementación de `MetricsSink`, definido en `framework/observability/types.ts` L29.
Dirección de dependencia: `metrics → observability`, coherente con el nivel 5 del
baseline (§1 L31-32) que sitúa `metrics` antes que `observability` en orden de
migración pero no invierte la dependencia; esta resolución **no altera** la secuencia.

## 4. Recuento

| Paquete | Elementos asignados |
|---|---|
| `config` | 10 (todos ya migrados) |
| `kernel` | 11 grupos |
| `runtime` | 13 grupos |
| `observability` | 7 grupos |
| Fuera de los cuatro | 5 grupos (§3.5) |

Cero elementos con más de un propietario. Cero elementos sin propietario.

## 5. Verificación de los cuatro enunciados exigidos

| Enunciado | Resultado | Evidencia |
|---|---|---|
| 5.1 `config` conserva únicamente modelos estructurales | **Verificado** | 14 símbolos, todos `export type`; emisión JS nula en 7/7 ficheros (`IMPLEMENTATION_CONFIG_V1.md` §4). Esta resolución no le añade nada |
| 5.2 `kernel` contiene exclusivamente composición y orquestación | **Verificado** | Todo lo asignado en §3.2 es contrato de composición u orquestación de hooks; `KernelBuilder` es constructor sin side-effects (`KernelBuilder.ts` L4-5). Ningún elemento de ejecución, estado global, telemetría ni tecnología concreta |
| 5.3 `runtime` contiene únicamente ejecución, estado, inicialización y adaptadores internos | **Verificado** | Todo lo asignado en §3.3 posee estado mutable, `throw` o side-effects (`RuntimeCoordinator.ts` L67-70; `ConfigStore.ts` L23-132; `guards.ts`) |
| 5.4 `observability` contiene únicamente métricas, logging, tracing y diagnóstico | **Verificado** | §3.4 cubre exactamente esas cuatro categorías; `RuntimeHealth` entra por diagnóstico y `MetricsRegistry` queda excluido por ser backend (§3.5) |

## 6. Elementos ambiguos y su resolución

| Ref. | Elemento | Por qué es ambiguo | Asignación propuesta y base |
|---|---|---|---|
| A-1 | `ConfigSchemaBuilder` / `coerceAndValidate` | Construye esquema (config) **y** valida en runtime (adapters) | Se **parte por naturaleza**: la construcción del esquema es `runtime`; la validación de valores es `adapters` (ADR-002, validación en frontera). Ningún fragmento vuelve a `config` |
| A-2 | `RuntimeHealth` | Vive físicamente bajo `runtime/` en el origen pero es diagnóstico | `observability`. Criterio C-4 y ADR-003 (propiedad semántica, no ubicación física). `runtime` lo consume por composición, no lo posee |
| A-3 | `KernelError` y subclases | Son clases con `throw`, prohibidas por ADR-004 | `kernel` como **códigos** `CoreErrorOf<'KERNEL_*'>`; la traducción a excepción, si procede, es de `adapters`. Mismo tratamiento que D-5 en `config` |
| A-4 | `framework/lifecycle.ts` | Un único fichero con contrato puro (L12-31, L45-54) e implementación que lanza (L33-39) | `kernel` el contrato, `runtime` el `assertTransition`. Regla de desempate §2 |
| A-5 | `framework/version.ts` (`SemVer`) | Lo usan `kernel`, `capabilities`, `modules` y ADR-007 habla de versionado | `kernel`. Es identidad de composición, no política de publicación; ADR-007 regula versiones **de paquete**, no este tipo |
| A-6 | `FRAMEWORK_NAME` / `FRAMEWORK_VERSION` | Parecen configuración estática | `runtime`. Son identidad del proceso en ejecución; `IMPLEMENTATION_CONFIG_V1.md` D-6 ya los excluyó de `config` |
| A-7 | `KernelBuilder` | Un «builder» sugiere `runtime` por analogía con `ConfigBuilder` | `kernel`. Diferencia objetiva: `ConfigBuilder` es de uso único y produce estado congelado; `KernelBuilder` no ejecuta nada (`KernelBuilder.ts` L4-5, L40-49) |

Las siete quedan resueltas por evidencia del origen y por ADR ya aceptadas. Ninguna
exige ADR nueva ni cambia arquitectura.

## 7. Dictamen sobre B-04

> **B-04 queda CERRADO** el 2026-07-27.

Justificación objetiva:

1. Existe matriz completa con propietario único para las cuatro áreas (§3), con
   fichero y línea del origen en cada fila.
2. La segunda mitad del enunciado (`metrics` vs `observability`) queda igualmente
   resuelta (§3.5), que era el otro requisito literal de `ARCHITECTURE_BASELINE_V1.md` L82-84.
3. Los cuatro enunciados de verificación exigidos están comprobados (§5).
4. Los siete puntos ambiguos están documentados y asignados (§6); ninguno afecta a
   `kernel` de forma bloqueante: A-3, A-4, A-5 y A-7 tienen asignación firme.
5. No se ha modificado código, ADR, secuencia de migración ni el Core de Nokai.

## 8. Recomendación

> **Puede comenzar la implementación de `@pelayo2010/kernel`.**

Alcance autorizado por esta resolución para ese trabajo: exclusivamente las once
filas de §3.2, con las adaptaciones A-3 (errores como códigos serializables),
A-4 (solo el contrato de ciclo de vida) y A-5 (`SemVer` como tipo de composición).
