# IMPLEMENTATION_RUNTIME_V1.md — Migración de `@pelayo2010/runtime`

> **Rango normativo:** Registro de implementación (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Alcance:** implementar `core/packages/runtime` según `B04_BOUNDARY_RESOLUTION.md` §3.3.
- **Origen (ADR-006, solo lectura):** `Nokai Project` (`104f5401-3b9d-4246-b975-921807c54eac`).
- **No hace:** no toca otros paquetes, ni ADR, ni documentación normativa, ni el Core de Nokai.

## 1. Inventario de elementos migrados

| # | Símbolo(s) | Origen (fichero · líneas) | Destino | Clasificación |
|---|---|---|---|---|
| 1 | `RuntimeErrorCode`, `RuntimeError` | `framework/errors.ts` (`InvalidArgumentError`, `InvalidStateError`) | `src/errors.ts` | Otro (vocabulario de error) |
| 2 | `ok`, `err`, `isOk`, `isErr`, `coreError`, `messageOf` | Sin origen literal; exigidos por ADR-004 al ejecutar | `src/result.ts` | Helper |
| 3 | `RUNTIME_NAME`, `RUNTIME_VERSION` | `framework/constants.ts` L7-8 | `src/constants.ts` | Otro (identidad del proceso) |
| 4 | `isNonEmptyString`, `isFiniteNumber`, `isPlainObject`, `requireNonEmptyString`, `requireFiniteNumber`, `createBrand` | `framework/guards.ts` L10-59 | `src/guards.ts` | Helper |
| 5 | `isValidSemVer`, `parseSemVer` | `framework/version.ts` L21-44 | `src/version.ts` | Factory |
| 6 | `checkTransition` | `framework/lifecycle.ts` L33-39 (`assertTransition`) | `src/lifecycle.ts` | Lifecycle runtime |
| 7 | `RuntimeState`, `RUNTIME_TRANSITIONS`, `canRuntimeTransition`, `checkRuntimeTransition` | `runtime/RuntimeLifecycle.ts` L16-36 | `src/runtime-lifecycle.ts` | Lifecycle runtime |
| 8 | `RuntimeMode`, `RUNTIME_MODES`, `isRuntimeMode`, `RuntimeModeContract`, `runtimeContractOf` | `runtime/RuntimeMode.ts` L15-26, L58-75 | `src/runtime-mode.ts` | Otro + helper puro |
| 9 | `RuntimeDecision`, `RuntimeDecisionSource` | `runtime/RuntimeDecision.ts` L7-21 | `src/runtime-decision.ts` | Otro (resultado estructural) |
| 10 | `RuntimeSelector`, `RuntimeSelectorOptions`, `KillSwitchDetails`, `RUNTIME_SELECTOR_KEY` | `runtime/RuntimeSelector.ts` L18-128 | `src/runtime-selector.ts` | Runtime state (kill switch) |
| 11 | `RuntimeProvider`, `RuntimeProviderKind`, `RuntimeStop` | `runtime/RuntimeProvider.ts` L16-25 | `src/runtime-provider.ts` | Otro (adaptador interno de arranque) |
| 12 | `RuntimeCoordinator`, `RuntimeCoordinatorOptions`, `RuntimeApplyReport`, `RuntimeProviderState` | `runtime/RuntimeCoordinator.ts` L31-326 | `src/runtime-coordinator.ts` | Runtime state + lifecycle runtime |
| 13 | `RetirementPhase`, `RETIREMENT_PHASES`, `isRetirementPhase`, `defaultModeForPhase`, `RetirementContract`, `retirementContractOf` | `runtime/LegacyRetirement.ts` L22-71 | `src/legacy-retirement.ts` | Helper puro |
| 14 | `InMemoryCapabilityRegistry`, `DefaultCapabilityResolver` | `capabilities/CapabilityRegistry.ts` L20-80, `CapabilityResolver.ts` L15-66 | `src/capability-registry.ts` | Registry |
| 15 | `InMemoryModuleRegistry` | `modules/ModuleRegistry.ts` L11-49 | `src/module-registry.ts` | Registry |
| 16 | `DefaultModuleManager`, `ModuleManagerOptions`, `ModuleFailure` | `modules/ModuleManager.ts` L51-315 | `src/module-manager.ts` | Lifecycle runtime + estado |
| 17 | `CoreKernel` | `kernel/Kernel.ts` L41-217 | `src/kernel-runtime.ts` | Runtime state + lifecycle runtime |
| 18 | `CoreKernelBuilder`, `kernelBuilder`, `createKernel` | `kernel/KernelBuilder.ts` L12-54 | `src/kernel-runtime.ts` | Builder con estado + factory |
| 19 | `KEY_PATTERN`, `isConfigKey`, `ConfigSchemaBuilder`, `defineConfigSchema` | `config/ConfigSchema.ts` L17-25, L112-135 | `src/config-schema-builder.ts` | Builder con estado + helper |
| 20 | `ConfigStore`, `ConfigValueValidator` | `config/ConfigStore.ts` L23-132 | `src/config-store.ts` | Runtime state |
| 21 | `staticSource`, `whitelistSource` | `config/sources.ts` L13-49 | `src/config-store.ts` | Factory |
| 22 | `ConfigBuilder`, `createConfig` | `config/ConfigBuilder.ts` L10-44 | `src/config-builder.ts` | Builder con estado + factory |

## 2. Correspondencia con B-04 §3.3

| Fila de `B04_BOUNDARY_RESOLUTION.md` §3.3 | Implementación | Estado |
|---|---|---|
| `RuntimeState`, `canTransition`, `assertTransition` del runtime | `src/runtime-lifecycle.ts` | Migrado (`assertTransition` → `checkRuntimeTransition`) |
| `RuntimeMode`, `runtimeContractOf` | `src/runtime-mode.ts` | Migrado parcialmente (ver D-R1) |
| `RuntimeDecision`, `RuntimeSelector` | `src/runtime-decision.ts`, `src/runtime-selector.ts` | Migrado (ver D-R3) |
| `RuntimeProvider` | `src/runtime-provider.ts` | Migrado |
| `RuntimeCoordinator` | `src/runtime-coordinator.ts` | Migrado (ver D-R15…D-R18) |
| `LegacyRetirement` | `src/legacy-retirement.ts` | Migrado parcialmente (D-R4, D-R5) |
| `assertTransition` del ciclo de vida del framework | `src/lifecycle.ts` | Migrado como `checkTransition` |
| `ConfigStore` (`freeze`, `withOverrides`) | `src/config-store.ts` | Migrado (D-R20, D-R21) |
| `ConfigBuilder`, `createConfig` | `src/config-builder.ts` | Migrado (D-R22) |
| `staticSource`, `whitelistSource` | `src/config-store.ts` | Migrado |
| `ConfigSchemaBuilder`, `defineConfigSchema`, `KEY_PATTERN`, `assertKeyName` | `src/config-schema-builder.ts` | Migrado; `coerceAndValidate` y `validateValue` → `adapters` (B04 A-1) |
| `FRAMEWORK_NAME`, `FRAMEWORK_VERSION` | `src/constants.ts` | Migrado con renombrado (ADR-007) |
| `assertNonEmptyString` y demás guards de arranque | `src/guards.ts` | Migrado como `require*` con `Result` |

Añadidos por dependencia directa del cierre de `@pelayo2010/kernel` (implementaciones
de contratos que `kernel` declara y que B04 §2 remite a `runtime`): registries de
capacidades y módulos, `ModuleManager`, `CoreKernel`, `CoreKernelBuilder`,
`createKernel` y `parseSemVer`/`isValidSemVer`.

## 3. Elementos NO migrados (con evidencia)

| Elemento | Origen | Motivo | Propietario |
|---|---|---|---|
| `runtimeModeToFlag`, `flagToRuntimeMode`, `runtimeModeToExecutionMode` | `RuntimeMode.ts` L28-56 | Dependen de `migration/FeatureFlag` y `migration/ExecutionMode` | Vertical de migración (B04 §3.5) |
| `FeatureFlagStore`, `MigrationHealthAggregator` | `RuntimeSelector.ts` L13-14 | Fuera del Core | Vertical de migración |
| `RuntimeHealth`, `RuntimeHealthSnapshot`, `RuntimeProviderHealthSnapshot` | `RuntimeCoordinator.ts` L26, L93-100 | Diagnóstico | `observability` (B04 A-2) |
| `MetricsSink` y llamadas `count`/`hist` | `RuntimeCoordinator.ts` L20, L320-325; `ModuleManager.ts` L22; `Kernel.ts` L24 | Métricas | `observability` |
| `KernelLogger`, `NOOP_LOGGER` | `Kernel.ts` L14; `ModuleManager.ts` L20 | Logging | `observability` |
| `EventBus` y topics `module.*` | `ModuleManager.ts` L37-44, L295-314 | Bus de eventos | `event-bus` |
| `reportRetirementTransition` | `LegacyRetirement.ts` L77-93 | Emite métricas | `observability` |
| `LEGACY_INVENTORY`, `verifyNoLegacyReferences` | `LegacyRetirement.ts` L100-138 | Inventario del legacy de la vertical Nokai | Fuera del Core |
| `coerceAndValidate`, `validateValue` | `ConfigSchema.ts` L47-109 | Validación de datos externos | `adapters` (ADR-002, B04 A-1) |
| `asCapabilityId` | `capabilities/Capability.ts` | Validación de entrada | `adapters` |
| `ERROR_CODE_PREFIX`, `LIFECYCLE_STATES` | `constants.ts` L11, L14-20 | No migrables (ADR-007 / duplicado) | — |

## 4. Divergencias respecto al origen

| Ref. | Divergencia | Justificación |
|---|---|---|
| D-R1 | Sin conversiones `RuntimeMode ↔ MigrationFlag/ExecutionMode` | B04 §3.5: fuera del Core |
| D-R2 | `runtimeContractOf` es total y no lanza | ADR-004; el tipo cerrado hace la búsqueda exhaustiva |
| D-R3 | `RuntimeSelector` recibe `readMode`/`writeMode`/`healthBlocked` como funciones en vez de `FeatureFlagStore` y `MigrationHealthAggregator` | Elimina la dependencia con la vertical sin alterar la lógica de decisión (orden de precedencia y razones conservados) |
| D-R4 | Sin `reportRetirementTransition` | B04 §3.4 (métricas) |
| D-R5 | Sin `LEGACY_INVENTORY` | Inventario propio de Nokai |
| D-R6 | Registro/resolución de capacidades devuelven `Result` | ADR-004 |
| D-R7 | Las firmas exigen `CapabilityId` ya construido | ADR-002 |
| D-R8 | `invoke(id, input, version?)` con firma explícita | El origen inspeccionaba el argumento en caliente (validación estructural) |
| D-R9 | `ModuleRegistry` devuelve `Result` y conserva el estado por módulo | ADR-004 + contrato `ModuleRecord` de `@pelayo2010/kernel` |
| D-R10 | `ModuleManager` sin logger, métricas ni `EventBus` | B04 §3.4, §3.5 |
| D-R11 | Errores de módulo como `KernelError` | ADR-004 |
| D-R12 | `CoreKernel` sin logger ni métricas | B04 §3.4 |
| D-R13 | Todas las operaciones del Kernel devuelven `Result` | ADR-004 |
| D-R14 | `KernelOptions.version` es `SemVer`; el defecto se parsea desde `RUNTIME_VERSION` | ADR-002: no se acepta `string` sin validar en el contrato |
| D-R15 | Coordinador sin `MetricsSink` | B04 §3.4 |
| D-R16 | Coordinador expone `providerStates()` en vez de `RuntimeHealth` | B04 A-2: la salud la deriva `observability` a partir del estado |
| D-R17 | Sin `MigrationHealthAggregator` | B04 §3.5 |
| D-R18 | Construcción del coordinador mediante `RuntimeCoordinator.create()` que devuelve `Result` | ADR-004: el constructor del origen lanzaba |
| D-R19 | `ConfigSchemaBuilder` acumula errores y `build()` devuelve `Result` | ADR-004 |
| D-R20 | `ConfigStore` recibe `ConfigValueValidator` inyectado | ADR-002 + B04 A-1: el Core no valida datos externos |
| D-R21 | Errores de configuración como `ConfigError` de `@pelayo2010/config` | ADR-004; sin duplicar vocabulario |
| D-R22 | `ConfigBuilder` acumula errores; `build()` devuelve `Result` | ADR-004 |

Ninguna divergencia contradice B-04 ni un ADR: todas derivan de aplicarlos.

## 5. Símbolos exportados

**Tipos e interfaces (18):** `RuntimeErrorCode`, `RuntimeError`, `RuntimeState`,
`RuntimeMode`, `RuntimeModeContract`, `RuntimeDecision`, `RuntimeDecisionSource`,
`RuntimeSelectorOptions`, `KillSwitchDetails`, `RuntimeProvider`,
`RuntimeProviderKind`, `RuntimeStop`, `RuntimeCoordinatorOptions`,
`RuntimeApplyReport`, `RuntimeProviderState`, `RetirementPhase`,
`RetirementContract`, `ModuleManagerOptions`, `ModuleFailure`,
`ConfigValueValidator`.

**Clases (9):** `RuntimeSelector`, `RuntimeCoordinator`,
`InMemoryCapabilityRegistry`, `DefaultCapabilityResolver`,
`InMemoryModuleRegistry`, `DefaultModuleManager`, `CoreKernel`,
`CoreKernelBuilder`, `ConfigSchemaBuilder`, `ConfigStore`, `ConfigBuilder`.

**Funciones y constantes (28):** `ok`, `err`, `isOk`, `isErr`, `coreError`,
`messageOf`, `RUNTIME_NAME`, `RUNTIME_VERSION`, `isNonEmptyString`,
`isFiniteNumber`, `isPlainObject`, `requireNonEmptyString`,
`requireFiniteNumber`, `createBrand`, `isValidSemVer`, `parseSemVer`,
`checkTransition`, `RUNTIME_TRANSITIONS`, `canRuntimeTransition`,
`checkRuntimeTransition`, `RUNTIME_MODES`, `isRuntimeMode`, `runtimeContractOf`,
`RUNTIME_SELECTOR_KEY`, `RETIREMENT_PHASES`, `isRetirementPhase`,
`defaultModeForPhase`, `retirementContractOf`, `createKernel`, `kernelBuilder`,
`KEY_PATTERN`, `isConfigKey`, `defineConfigSchema`, `staticSource`,
`whitelistSource`, `createConfig`.

## 6. Verificaciones

| Verificación | Comando / método | Resultado |
|---|---|---|
| Compilación | `npx tsc -b --force` (raíz `core/`) | **exit 0**, sin diagnósticos |
| Lint | `npx eslint packages/runtime` | **exit 0**, cero avisos (incluida la regla `no-explicit-any`) |
| Imports | Enumeración de todos los especificadores de los 21 ficheros de `src/` | Sólo `@pelayo2010/types`, `@pelayo2010/kernel`, `@pelayo2010/config` y rutas relativas `./*.js`. **Cero imports externos**; cero imports de `observability`, `metrics`, `event-bus`, `adapters`, React o Supabase |
| Dependencias circulares | Grafo interno: `result` y `errors` son hojas; `guards`, `version`, `lifecycle`, `runtime-lifecycle`, `runtime-mode` dependen sólo de ellas; `runtime-selector → runtime-{decision,mode}`; `runtime-coordinator → runtime-{selector,mode,lifecycle,provider}`; `capability-registry`, `module-registry` → `result`; `module-manager → module-registry + lifecycle`; `kernel-runtime → capability-registry + lifecycle + version + constants`; `config-builder → config-schema-builder + config-store` | **Acíclico**; ningún módulo importa a `index.ts` |
| Emisión JS | `packages/runtime/dist/*.js` | 3 módulos exclusivamente de tipos (`errors.js`, `runtime-decision.js`, `runtime-provider.js`) emiten sólo `export {};`. El resto emite ejecución, que es **la responsabilidad del paquete** (B04 C-3) |
| Transiciones con `Result` | `checkTransition`, `checkRuntimeTransition`, `RuntimeCoordinator.startSlot` | Verificado: ningún `throw` en el paquete |
| Encapsulación del estado | Revisión de `src/` | Todo el estado mutable vive en campos `private` de instancia (`RuntimeSelector`, `RuntimeCoordinator`, registries, `CoreKernel`, `ConfigStore`, builders). Cero variables mutables a nivel de módulo; cero singletons |
| No duplicación con `kernel` | Revisión de exports | `runtime` no reexporta ningún símbolo de `@pelayo2010/kernel`; sólo implementa sus interfaces (`Kernel`, `KernelBuilder`, `CapabilityRegistry`, `CapabilityResolver`, `ModuleRegistry`, `ModuleManager`) |
| No hay observabilidad | Búsqueda de `logger`, `metric`, `trace`, `health` en `src/` | Sin aparición fuera de comentarios de trazabilidad |

## 7. Incidencias

| Ref. | Incidencia | Severidad | Estado |
|---|---|---|---|
| I-23 | El `RuntimeSelector` del origen depende de `FeatureFlagStore` y `MigrationHealthAggregator`, ambos fuera del Core (B04 §3.5). Se ha desacoplado mediante funciones inyectadas. Cuando exista un puerto de feature flags en el Core habrá que decidir si el selector lo consume directamente. | Media | Abierta — no bloquea |
| I-24 | `RuntimeCoordinator` no puede exponer salud (`RuntimeHealth` es de `observability`). Al implementar `@pelayo2010/observability` habrá que construir `RuntimeHealth` sobre `providerStates()`, `currentMode()`, `failureCount()` y `selector.killSwitchDetails()`, ya expuestos con ese fin. | Media | Abierta — dependencia hacia `observability` |
| I-25 | `ConfigStore` y `ConfigBuilder` requieren un `ConfigValueValidator` que todavía no existe: lo aportará `@pelayo2010/adapters` (ADR-002). Hasta entonces el store es construible pero no utilizable de extremo a extremo. | Media | Abierta por diseño |
| I-26 | `RUNTIME_VERSION` es un literal del paquete (`0.0.0`). ADR-007 regula el versionado de paquete; si se automatiza la publicación, esta constante debe generarse, no editarse a mano. | Baja | Registrada |
| I-27 | El `ModuleManager` del origen publicaba eventos `module.*`. Al no existir `event-bus`, el consumidor debe derivarlos de `listFailures()` y del estado del registro. | Baja | Abierta hasta `@pelayo2010/event-bus` |

Cero incidencias bloqueantes. Cero contradicciones detectadas con B-04 o con ADR.

## 8. Conformidad

| Norma | Conformidad | Evidencia |
|---|---|---|
| ADR-001 | ✅ | No se crea `contracts`; no se exportan DTOs |
| ADR-002 | ✅ | La validación de datos externos se inyecta (`ConfigValueValidator`) o se remite a `adapters`; `coerceAndValidate` no se migra |
| ADR-003 | ✅ | Propietario único por elemento; ningún modelo de dominio entra aquí |
| ADR-004 | ✅ | Cero `throw` en el paquete; toda operación falible devuelve `Result<T, CoreError>` |
| ADR-005 | ✅ | `@pelayo2010/types` sigue sin runtime; `ok`/`err` viven aquí |
| ADR-006 | ✅ | Lectura del origen limitada a `Nokai Project`, sólo lectura |
| ADR-007 | ✅ | Nombre `@pelayo2010/runtime`; literales `nokai-*` descartados |
| `B04_BOUNDARY_RESOLUTION.md` §3.3 | ✅ | Las trece filas cubiertas (§2); nada de §3.2 duplicado, nada de §3.4 ni §3.5 implementado aquí |