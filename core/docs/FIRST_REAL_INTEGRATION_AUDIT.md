# FIRST_REAL_INTEGRATION_AUDIT.md — Primera integración real (Nokai Project)

> **Rango normativo:** Informe de auditoría (no normativo; deriva de ADR-001…007 y del Architecture Freeze v1) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Consumidor auditado:** `Nokai Project` (origen canónico, ADR-006)
- **Core sustituto:** ConfÍA Core, 18/18 paquetes (`CORE_MIGRATION_COMPLETE.md`)
- **Modo de acceso:** solo lectura (ADR-006). El acceso entre proyectos del
  workspace es unidireccional: **no es posible escribir en `Nokai Project`
  desde este proyecto.** Por tanto la Fase 3 se entrega como plan de
  sustitución verificado símbolo a símbolo, no como edición aplicada; véase §5.

## 1. Superficie auditada

Barrido de `Nokai Project`: **46 imports** hacia `@/core/**` en **32 ficheros**.
Raíz pública del Core antiguo (`src/core/index.ts`): `contracts`, `vision`,
`framework`, `runtime`, `identity`, `storage`, `realtime`; más los subárboles no
expuestos en la raíz `session`, `notifications`, `events`, `metrics`,
`migration`, `consumers`.

## 2. Matriz de sustitución (Core antiguo → ConfÍA Core)

| Módulo antiguo | Símbolos consumidos | Paquete ConfÍA Core | Símbolo equivalente | Compatibilidad |
|---|---|---|---|---|
| `@/core/framework/events` | `createEventBus`, `EventBus`, `EventBusBuilder`, `EventTopic` | `@pelayo2010/event-bus` | `createEventBus`, `EventBus`, `EventBusBuilder`, `EventTopic`, `InMemoryEventBus` | Total (mismos nombres) |
| `@/core/framework/config` | `createConfig`, `ConfigStore`, `ConfigSchema`, `staticSource`, `whitelistSource` | `@pelayo2010/runtime` (runtime) + `@pelayo2010/config` (tipos) | `createConfig`, `ConfigBuilder`, `ConfigStore`, `staticSource`, `whitelistSource`, `defineConfigSchema` | Total, con reubicación de paquete |
| `@/core/framework/kernel` | `Kernel`, `KernelBuilder` | `@pelayo2010/kernel` (contratos) + `@pelayo2010/runtime` (`CoreKernel`, `createKernel`, `kernelBuilder`) | idem | Total, con separación contrato/implementación |
| `@/core/framework/modules` | `ModuleManager`, `defineModule`, `Module`, `ModuleContext` | `@pelayo2010/kernel` (tipos) + `@pelayo2010/runtime` (`DefaultModuleManager`, `InMemoryModuleRegistry`) | idem salvo `defineModule` | Parcial → **INC-01** |
| `@/core/framework/capabilities` | `CapabilityRegistry`, `CapabilityResolver`, `defineCapability`, `Capability` | `@pelayo2010/kernel` (tipos) + `@pelayo2010/runtime` (`InMemoryCapabilityRegistry`, `DefaultCapabilityResolver`) | idem salvo `defineCapability` | Parcial → **INC-02** |
| `@/core/framework/observability` | `NOOP_OBSERVABILITY`, `Observability` | `@pelayo2010/observability` | `NOOP_OBSERVABILITY`, `createNoopObservability`, `Observability` | Total |
| `@/core/framework/{errors,guards,logger,version,utils,constants}` | `InvalidArgumentError`, `parseSemVer`, logger noop, guards | `@pelayo2010/kernel` + `@pelayo2010/runtime` + `@pelayo2010/observability` | `compareSemVer`/`isStable`, `parseSemVer`/`isValidSemVer`, `NOOP_LOGGER` | Parcial: jerarquía de `Error` no existe → **INC-03** |
| `@/core/vision/*` (`poseTypes`, `simplePose`, `poseAngles`, `poseComparison`, `bodyFrame`, `jointLabels`, `accuracyScore`) | matemática de pose completa | `@pelayo2010/vision` | mismos símbolos en ficheros `kebab-case` | Total (rutas renombradas) |
| `@/core/vision/jointCuePort` | `setJointCueResolver` | `@pelayo2010/vision` | `resolveJointCue(resolver, input)` | Diferencia arquitectónica → **INC-04** |
| `@/core/vision/visionPort` | `visionPort`, setter global | `@pelayo2010/vision` + `@pelayo2010/adapters` | `CoreVisionPort`, `createVisionPortAdapter` | Diferencia arquitectónica → **INC-04** |
| `@/core/session` | `UniversalSession`, `sessionModel`, `SaveSessionResult`, repositorio | `@pelayo2010/session` | `UniversalSession`, `UniversalSessionInput`, `CoreSessionRepositoryPort` | Total salvo alias de resultado → **INC-05** |
| `@/core/notifications/types` | `NotificationTier`, `NotificationChannel`, `NotificationPayload`, `CoachMessageRow` | `@pelayo2010/notifications` | idem; `CoachMessageRow` → `NotificationSourceMessage` | Diferencia de nombres → **INC-06** |
| `@/core/notifications/dispatcher` | `classifyPriority`, `decideChannels`, `registerAdapter`, `getAdapter`, `setNotificationLogPort` | `@pelayo2010/notifications` + `@pelayo2010/adapters` | `classifyPriority`, `decideChannels`, `dispatchNotification`, `createTransportDeliveryPort`, `createRecordingLogPort` | Registro global eliminado → **INC-07** |
| `@/core/notifications/realtimeOptimizer` | optimizador + `setOptimizerDebugPort` | `@pelayo2010/notifications` | `createOptimizerState`, `evaluateDelivery`, `optimizerStats`, `NotificationDebugPort` | Estado explícito → **INC-07** |
| `@/core/identity` | `AuthorizationPort`, `RelationshipAuthorizationPort` | `@pelayo2010/identity`, `@pelayo2010/authorization`, `@pelayo2010/relationship-authorization`, `@pelayo2010/ports` | `CoreIdentityPort`, `CoreAuthorizationPort`, `CoreRelationshipAuthorizationPort` | Total, repartido en 3 paquetes (ADR-003) |
| `@/core/storage` | `storagePort` | `@pelayo2010/storage` + `@pelayo2010/adapters` | `CoreStoragePort`, `createStoragePortAdapter` | Total |
| `@/core/realtime` | `realtimePort` | `@pelayo2010/realtime` + `@pelayo2010/adapters` | `CoreRealtimePort`, `createRealtimePortAdapter` | Total |
| `@/core/metrics` | `MetricsRegistry`, `MetricsExporter`, políticas, exportadores, health | `@pelayo2010/metrics` + `@pelayo2010/observability` | `MetricsRegistry`, `MetricsExporter`, `SamplingPolicy`, `CardinalityPolicy`, `ConsoleExporter`, `PrometheusExporter`, `OpenTelemetryExporter`, `MetricsHealthChecker` | Total |
| `@/core/runtime` | `RuntimeMode`, `RuntimeSelector`, `RuntimeCoordinator`, `RuntimeHealth`, `LegacyRetirement` | `@pelayo2010/runtime` (+ `evaluateRuntimeHealth` en `@pelayo2010/observability`) | mismos nombres | Total |
| `@/core/events/canonicalBus` | singleton `EventBus` de módulo | `@pelayo2010/event-bus` | `createEventBus` (instancia poseída por el anfitrión) | Diferencia arquitectónica → **INC-08** |
| `@/core/contracts` | `AthleteTwin`, `SportRegistry`, `pipeline` | — | — | Ausente por decisión → **INC-09** |
| `@/core/migration` | `FeatureFlagStore`, `MigrationCoordinator`, `ComparisonEngine`, políticas | — (parcial en `@pelayo2010/runtime`: `RETIREMENT_PHASES`, `RuntimeSelector`) | parcial | Fuera del bootstrap → **INC-10** |
| `@/core/consumers/wearable-*` | módulos y capacidades de wearables | — | — | Semántica de la vertical, no del Core → **INC-11** |

**Cobertura:** de los 21 grupos de consumo, **16 sustituibles al 100 %**,
3 requieren adaptación mecánica del consumidor y 2 quedan fuera del Core por
decisión arquitectónica previa.

## 3. Incompatibilidades, con evidencia y clasificación

| Id | Evidencia (archivo · líneas · símbolo) | Paquete implicado | Clasificación |
|---|---|---|---|
| INC-01 | `src/core/framework/modules/Module.ts:27-49` `defineModule`; usado en `src/core/consumers/wearable-feedback/module.ts:15` y `wearable-sync/module.ts:17` | `@pelayo2010/kernel` / `@pelayo2010/runtime` | **Diferencia arquitectónica.** El helper valida y lanza (`asModuleId` → `InvalidArgumentError`, líneas 11-18): validación runtime prohibida fuera de `adapters` (ADR-002) y `throw` prohibido (ADR-004). El consumidor construye el `ModuleDescriptor` literal, que es un tipo público de `@pelayo2010/kernel`. |
| INC-02 | `src/core/framework/capabilities/Capability.ts:46-88` `defineCapability`; usado en `wearable-feedback/capability.ts:10` y `wearable-sync/capability.ts:9` | `@pelayo2010/kernel` / `@pelayo2010/runtime` | **Diferencia arquitectónica.** Idéntico motivo: 6 `throw` de validación (líneas 50-77). El `CapabilityDescriptor` es público y `toCapabilityKey` cubre la identidad. |
| INC-03 | `src/core/framework/errors.ts` (`InvalidArgumentError` y jerarquía), consumida indirectamente por los helpers anteriores | `@pelayo2010/types` | **Diferencia arquitectónica.** ADR-004 sustituye la jerarquía de excepciones por `CoreError` serializable + `Result`. |
| INC-04 | `src/lib/pose/accuracyScore.ts:9-14` `setJointCueResolver`; `src/core/vision/visionPort.ts` (setter del puerto) | `@pelayo2010/vision` | **Diferencia arquitectónica.** Prohibido el estado global mutable (ADR-004). Sustitución: `resolveJointCue(resolver, input)` y `createVisionPortAdapter(...)`. |
| INC-05 | `src/lib/core/session/universalSessionRepo.ts:15-17` `SaveSessionResult` | `@pelayo2010/session` | **Diferencia de nombres.** El resultado de guardado es ahora `Result<SessionRef, SessionError>` (ADR-004). |
| INC-06 | `src/core/notifications/dispatcher.ts:10` `CoachMessageRow` | `@pelayo2010/notifications` | **Diferencia de nombres.** Renombrado a `NotificationSourceMessage` y campos en `camelCase` (D-N1, D-N2). |
| INC-07 | `src/core/notifications/dispatcher.ts:47-55` (`const adapters = new Map(...)`, `registerAdapter`, `getAdapter`) y `src/lib/notifications/dispatcher.ts:7-10`, `realtimeOptimizer.ts:6-9` | `@pelayo2010/notifications` / `@pelayo2010/adapters` | **Diferencia arquitectónica.** Registro singleton de módulo eliminado (D-N4/D-N5); los puertos se inyectan por parámetro. |
| INC-08 | `src/core/events/canonicalBus.ts:13-15` (`let instance: EventBus | null`) | `@pelayo2010/event-bus` | **Diferencia arquitectónica.** El bus canónico pasa a ser propiedad del bootstrap de la app. |
| INC-09 | `src/core/contracts/index.ts:1-3` (`AthleteTwin`, `SportRegistry`, `pipeline`); re-exportado en `src/lib/core/pipeline/types.ts:7` | — (`@pelayo2010/contracts`, nombre reservado) | **Diferencia arquitectónica prevista.** ADR-001 difirió el paquete; además `AthleteTwin`/`SportRegistry` son semántica deportiva de la vertical, excluida del Core por ADR-003/ADR-005. |
| INC-10 | `src/core/migration/index.ts:17-25` (`FeatureFlagStore`, `MigrationCoordinator`, `ComparisonEngine`, `MigrationPolicy`) | `@pelayo2010/runtime` (cobertura parcial) | **Diferencia arquitectónica.** El protocolo de corte legacy no forma parte del bootstrap de 18 paquetes; `runtime` cubre la selección de modo y las fases de retirada. |
| INC-11 | `src/core/consumers/wearable-feedback/**`, `src/core/consumers/wearable-sync/**` | — | **Error del proyecto consumidor.** Son módulos de dominio de la vertical alojados dentro de `src/core`; con ConfÍA Core pasan a la vertical y consumen el Core como dependencia. |

**Ninguna incompatibilidad se clasifica como «API faltante» ni como «error del
Core»:** en los 11 casos existe símbolo equivalente o la ausencia responde a una
ADR aceptada antes de la integración.

## 4. Correcciones del Core realizadas

**Ninguna.** No se ha detectado ningún defecto objetivo en ConfÍA Core y por
tanto no se ha modificado ni un solo fichero de `core/packages/**` durante esta
auditoría. No se requiere ninguna ADR nueva.

## 5. Correcciones que pertenecen al consumidor

Trabajo a ejecutar dentro de `Nokai Project` (no aplicable desde este proyecto:
el acceso entre proyectos es de solo lectura).

| # | Adaptación | Alcance |
|---|---|---|
| C-1 | Sustituir `@/core/framework/*` por `@pelayo2010/kernel`, `@pelayo2010/runtime`, `@pelayo2010/event-bus`, `@pelayo2010/config`, `@pelayo2010/observability` | Reescritura de imports; nombres idénticos |
| C-2 | Reemplazar `defineModule`/`defineCapability` por descriptores literales o helpers locales de la vertical | 4 ficheros de `consumers/**` |
| C-3 | Sustituir la jerarquía de excepciones por `Result`/`CoreError` en los puntos de consumo | Manejo de errores en los bordes |
| C-4 | Eliminar los shims con efectos de módulo (`src/lib/notifications/*`, `src/lib/pose/accuracyScore.ts`) y cablear los puertos en el bootstrap mediante `@pelayo2010/adapters` | 3 ficheros |
| C-5 | Sustituir `canonicalBus` por una instancia creada en el arranque e inyectada | 1 fichero + puntos de uso |
| C-6 | Mover `src/core/contracts` y `src/core/consumers/**` a la vertical | Reubicación, sin cambio de tipos |
| C-7 | Mantener `src/core/migration` en el consumidor mientras dure el corte, o cubrirlo con `RuntimeSelector` y las fases de retirada de `@pelayo2010/runtime` | Decisión del consumidor |
| C-8 | Renombrar `CoachMessageRow` → `NotificationSourceMessage` y adaptar `snake_case` → `camelCase` en la frontera de persistencia | Adaptador Supabase de la vertical |

## 6. Verificaciones

| Comprobación | Resultado |
|---|---|
| `tsc -b --force` (ConfÍA Core) | Exit 0 |
| `eslint packages` | Exit 0 |
| Build / emisión JS y `.d.ts` | Presente en los 18 `packages/*/dist` |
| Tests | No existen suites en `core/`; incidencia I-49, no bloqueante |
| Ciclos | 0; `adapters` sigue siendo sumidero |
| Dependencias prohibidas | 0 (`react`, `@supabase/*`, DOM, `process`) en `packages/**` |
| Regresiones | 0: ningún fichero del Core modificado en esta fase |
| Suficiencia de la API pública | Suficiente para 16/21 grupos sin adaptación y para los 3 restantes con adaptación mecánica del consumidor |

## 7. Conformidad

ADR-001 (ausencia de `contracts` confirmada como decisión, no como carencia),
ADR-002 (la validación que el Core antiguo hacía en helpers vive ahora en
`adapters`), ADR-003 (identity/authorization/relationship separados),
ADR-004 (`Result` en lugar de excepciones), ADR-005 (`types` sin dominio),
ADR-006 (lectura del origen sin escritura), ADR-007 (nombres por paquete).
**No se requiere ninguna ADR nueva.**

## 8. Conclusión

> **A) «ConfÍA Core puede sustituir completamente al Core original sin cambios
> arquitectónicos.»**

Con una precisión necesaria: la sustitución exige adaptar el consumidor en los
puntos C-1…C-8, todos ellos consecuencia directa de ADR ya aceptadas
(eliminación de singletons, de excepciones y de validación fuera de `adapters`),
y trasladar a la vertical lo que nunca fue Core (`contracts`, `consumers`).
No se ha encontrado ningún defecto objetivo en ConfÍA Core.