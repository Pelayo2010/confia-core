# IMPLEMENTATION_OBSERVABILITY_V1.md — Migración de `@pelayo2010/observability`

> **Rango normativo:** Informe de implementación (no normativo; deriva de ADR-001…007, `ARCHITECTURE_BASELINE_V1.md` y `B04_BOUNDARY_RESOLUTION.md`) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Paquete:** `@pelayo2010/observability` (nivel 5, último del nivel)
- **Origen leído (ADR-006, solo lectura):** `Nokai Project`
  (`104f5401-3b9d-4246-b975-921807c54eac`)
- **Dependencias declaradas:** `@pelayo2010/types` y `@pelayo2010/runtime`, ambas
  exclusivamente mediante `import type`. `@pelayo2010/kernel` y `@pelayo2010/metrics`
  estaban permitidas pero **no se usan** (§7, I-34).

## 1. Inventario migrado y trazabilidad al origen

| # | Elemento | Fichero de origen | Líneas | Propietario semántico | Clasificación | Destino |
|---|---|---|---|---|---|---|
| 1 | `LogLevel`, `LogFields`, `KernelLogger`, `KernelLoggerOptions` | `framework/logger.ts` | L9-27 | observability (C-4) | contrato / interfaz / tipo | `src/log.ts` |
| 2 | `LogSink` (extraído del campo `sink`) | `framework/logger.ts` | L24 | observability | tipo | `src/log.ts` |
| 3 | `createKernelLogger`, `NOOP_SINK` | `framework/logger.ts` | L29-55 | observability | helper puro | `src/logger.ts` |
| 4 | `NOOP_LOGGER` | `framework/logger.ts` | L58 | observability | noop | `src/logger.ts` |
| 5 | `MetricKind`, `MetricTags` | `framework/observability/types.ts` | L19-22 | observability | tipo | `src/metrics-sink.ts` |
| 6 | `MetricsSink` | `framework/observability/types.ts` | L24-33 | observability | contrato / interfaz | `src/metrics-sink.ts` |
| 7 | `HealthStatus`, `HealthReport`, `HealthCheck` | `framework/observability/types.ts` | L35-47 | observability | contrato / tipo | `src/health.ts` |
| 8 | `HealthRegistry` (extraído de `Observability.health`) | `framework/observability/types.ts` | L71-74 | observability | contrato / interfaz | `src/health.ts` |
| 9 | `TraceSpan`, `Tracer` | `framework/observability/types.ts` | L49-61 | observability | contrato / interfaz | `src/tracing.ts` |
| 10 | `Observability` | `framework/observability/types.ts` | L63-75 | observability | contrato / interfaz | `src/observability.ts` |
| 11 | `NOOP_METRICS`, `NOOP_SPAN`, `NOOP_TRACER` | `framework/observability/noop.ts` | L20-36 | observability | noop | `src/noop.ts` |
| 12 | `InMemoryHealthRegistry` | `framework/observability/noop.ts` | L38-68 | observability | helper con estado encapsulado | `src/noop.ts` |
| 13 | `createNoopObservability`, `NOOP_OBSERVABILITY` | `framework/observability/noop.ts` | L70-86 | observability | noop | `src/noop.ts` |
| 14 | `ExporterHealth`, `ExporterHealthOptions`, `ExporterHealthSnapshot`, estado `healthy/degraded/down`, `clamp01` | `metrics/health/ExporterHealth.ts` | L16-138 | observability (C-4, A-2) | helper con estado encapsulado + tipo | `src/exporter-health.ts` |
| 15 | `MetricsHealthChecker`, `MetricsHealthSnapshot`, `MetricsHealthCheckerOptions` | `metrics/health/MetricsHealthChecker.ts` | L19-84 | observability (C-4) | helper con estado encapsulado + tipo | `src/metrics-health.ts` |
| 16 | `RuntimeHealthStatus`, `RuntimeProviderHealthSnapshot`, `RuntimeHealthSnapshot`, regla de agregación | `runtime/RuntimeHealth.ts` | L22-93 | observability (C-4, A-2) | contrato / tipo + helper puro | `src/runtime-health.ts` |
| 17 | Errores del dominio (normalizados) | `metrics/health/ExporterHealth.ts` L62-71, `MetricsHealthChecker.ts` L39-43 | — | observability | contrato / tipo | `src/errors.ts` |

Fichero de apoyo no exportado: `src/result.ts` (helpers `Result`; clasificación:
helper puro; mismo patrón que `event-bus` y `metrics`).

**Total: 13 ficheros** en `src/` (12 de migración + `result.ts`).

## 2. Correspondencia con B-04 §3.4

Las **7 filas** de §3.4 quedan cubiertas al 100 %:

| Fila de B-04 §3.4 | Estado | Ubicación |
|---|---|---|
| `LogLevel`, `LogFields`, `KernelLogger`, `KernelLoggerOptions` | Migrada | `src/log.ts` |
| `createKernelLogger`, `NOOP_LOGGER` | Migrada | `src/logger.ts` |
| `MetricKind`, `MetricTags`, `MetricsSink` | Migrada | `src/metrics-sink.ts` |
| `HealthStatus`, `HealthReport`, `HealthCheck` | Migrada | `src/health.ts` |
| `TraceSpan`, `Tracer` | Migrada | `src/tracing.ts` |
| `Observability`, `NOOP_OBSERVABILITY` | Migrada | `src/observability.ts`, `src/noop.ts` |
| `RuntimeHealth`, `RuntimeHealthSnapshot`, `RuntimeProviderHealthSnapshot` | Migrada (como helper puro, D-O6) | `src/runtime-health.ts` |

Adicionalmente, `ExporterHealth` y `MetricsHealthChecker` — explícitamente
diferidos aquí por `IMPLEMENTATION_METRICS_V1.md` §3 e I-29 en aplicación del
criterio C-4 — quedan migrados en este paquete.

## 3. Verificación de no pertenencia a otros paquetes

| Paquete | Comprobación | Resultado |
|---|---|---|
| `metrics` | Ningún elemento agrega ni exporta métricas: no hay `MetricsRegistry`, exportadores, políticas de muestreo ni cardinalidad (B-04 §3.5) | Correcto |
| `runtime` | Ningún elemento ejecuta, arranca ni decide: `evaluateRuntimeHealth` solo lee una entrada ya materializada; no hay `RuntimeSelector`, `RuntimeCoordinator` ni providers | Correcto |
| `kernel` | Ningún contrato de composición: no hay componentes, capacidades, módulos ni ciclo de vida | Correcto |
| `adapters` | Cero I/O, cero red, cero consola, cero validación de frontera: los sinks se inyectan | Correcto |
| `event-bus` | Ninguna publicación ni suscripción de eventos | Correcto |

## 4. Elementos del origen excluidos

| Elemento excluido | Fichero de origen | Paquete responsable | Justificación |
|---|---|---|---|
| Cualquier sink de consola o escritura real de logs | No existe en el origen (`logger.ts` L4: «sin `console`, sin I/O»); los adaptadores estaban previstos «en fases posteriores» | `@pelayo2010/adapters` | ADR-002 (I/O en la frontera) |
| `ConsoleExporter`, `PrometheusExporter`, `OpenTelemetryExporter`, `MockExporter` | `metrics/exporters/**` | `@pelayo2010/metrics` (los tres primeros, ya migrados) y utillaje de pruebas (`MockExporter`) | B-04 §3.5 |
| `MetricsRegistry`, `SamplingPolicy`, `CardinalityPolicy`, `MetricSampler`, `SeriesRegistry` | `metrics/**` | `@pelayo2010/metrics` | B-04 §3.5 (backend, no contrato) |
| `MigrationHealthAggregator` y el campo `migration` de `RuntimeHealthSnapshot` | `core/migration/health/`, `runtime/RuntimeHealth.ts` L17, L37, L63 | Fuera del Core (dominio de migración de la vertical) | B-04 §3.5 |
| `RuntimeSelector`, `RuntimeMode`, `RuntimeState` como definiciones | `runtime/RuntimeSelector.ts`, `RuntimeMode.ts`, `RuntimeLifecycle.ts` | `@pelayo2010/runtime` (ya migrados) | B-04 §3.3; aquí solo se importan sus **tipos** |
| Publicación HTTP de estado de salud | No presente (`MetricsHealthChecker.ts` L10: «no abre servidor HTTP») | `@pelayo2010/adapters` | ADR-002 |
| Acceso a procesos, entorno o temporizadores | No presente en el origen migrado | `@pelayo2010/adapters` | ADR-002 |
| `FrameworkError` y jerarquía de clases | `framework/errors.ts` | Ninguno | ADR-004 sustituyó la jerarquía por `CoreError` |
| Prefijo `NOKAI_CORE_*` | `framework/constants.ts` L11 | No migrable | ADR-007 |

## 5. Divergencias respecto al origen

| Id | Elemento | Motivo | Justificación | Impacto técnico |
|---|---|---|---|---|
| D-O1 | Helpers `ok/err/isOk/coreError/messageOf` locales en `src/result.ts`, no exportados | `@pelayo2010/types` no emite runtime | ADR-005; precedentes D-EB6 y D-M8 | Duplicación controlada, fuera de la API pública |
| D-O2 | `ExporterHealth` se construye con `createExporterHealth` → `Result`; el constructor satura valores en lugar de lanzar | El origen lanzaba `TypeError` y `RangeError` (L62-71) | ADR-004 | Cambio de firma respecto al legacy |
| D-O3 | `MetricsHealthChecker.register()` devuelve `Result<void, ObservabilityError>` | El origen lanzaba `Error` en duplicado (L39-43) | ADR-004 | El duplicado es un fallo explícito, no una excepción |
| D-O4 | `HealthStatus` (`ok/degraded/down`) y `ExporterHealthStatus` (`healthy/degraded/down`) son tipos distintos | El origen tenía dos `HealthStatus` homónimos e incompatibles (`observability/types.ts` L36 vs `ExporterHealth.ts` L16) | Coherencia de la API pública; ADR-003 (un símbolo, un significado) | Se elimina la colisión de nombres sin alterar semántica |
| D-O5 | `HealthRegistry` se extrae como interfaz propia | En el origen era un tipo inline dentro de `Observability` (L71-74) | Exportaciones mínimas y reutilización por `InMemoryHealthRegistry` | `Observability.health` conserva forma idéntica |
| D-O6 | `RuntimeHealth` pasa de clase con dependencias (`RuntimeSelector`, `MigrationHealthAggregator`, reloj) a función pura `evaluateRuntimeHealth(input)` | La clase consultaba el selector y el agregador de migración: eso es ejecución (C-3) y dominio de la vertical | B-04 §3.3, §3.5 y C-4 («nunca decide ni ejecuta») | `runtime` compone: materializa la entrada y llama al evaluador. Sin dependencia runtime hacia `observability` |
| D-O7 | Se elimina el campo `migration` de `RuntimeHealthSnapshot` y su rama de agregación | `MigrationHealthAggregator` está fuera del Core | B-04 §3.5 | La regla conserva las ramas de kill switch, providers `failed`, `initFailures` y divergencia de modo |
| D-O8 | `InMemoryHealthRegistry` se exporta y acepta `clock` inyectable; añade `size()` y `clear()` | En el origen era una clase privada con `Date.now()` fijo (L43-68) | Determinismo verificable | Los informes de fallo son reproducibles en pruebas |
| D-O9 | Los noop declaran métodos sin parámetros (`counter(): void`) | Los parámetros nombrados no se usan | Regla de lint del monorepo; asignabilidad estructural intacta | Ninguno sobre los consumidores |
| D-O10 | `NOOP_METRICS`, `NOOP_SPAN` y `NOOP_TRACER` pasan a ser exportados | En el origen eran constantes de módulo privadas | Reutilización por consumidores que solo silencian un canal | Superficie pública algo mayor, todas congeladas con `Object.freeze` |
| D-O11 | Ficheros aplanados a `src/*.ts` en kebab-case | Convención ya aplicada en el resto del Core | Coherencia | Solo ubicación y nombre |
| D-O12 | `LogSink` se nombra como tipo propio | Era un tipo inline (L24) | Legibilidad y reutilización en `createKernelLogger` | Ninguno |

## 6. Símbolos exportados (`src/index.ts`)

**Tipos (24):** `ObservabilityErrorCode`, `ObservabilityError`, `LogLevel`,
`LogFields`, `LogSink`, `KernelLogger`, `KernelLoggerOptions`, `MetricKind`,
`MetricTags`, `MetricsSink`, `TraceSpan`, `Tracer`, `HealthStatus`,
`HealthReport`, `HealthCheck`, `HealthRegistry`, `Observability`,
`InMemoryHealthRegistryOptions`, `ExporterHealthStatus`,
`ExporterHealthOptions`, `ExporterHealthSnapshot`, `MetricsHealthSnapshot`,
`MetricsHealthCheckerOptions`, `RuntimeHealthStatus`,
`RuntimeProviderHealthSnapshot`, `RuntimeHealthInput`, `RuntimeHealthSnapshot`.

**Valores (10):** `createKernelLogger`, `NOOP_LOGGER`, `InMemoryHealthRegistry`,
`NOOP_METRICS`, `NOOP_SPAN`, `NOOP_TRACER`, `NOOP_OBSERVABILITY`,
`createNoopObservability`, `ExporterHealth`, `createExporterHealth`,
`MetricsHealthChecker`, `evaluateRuntimeHealth`.

No se exportan: `src/result.ts`, `clamp01`, `normalizeLatency`, `NOOP_SINK`,
`Sample`.

## 7. Verificaciones

| Comprobación | Resultado |
|---|---|
| `tsc -b --force` | Exit 0 (monorepo completo) |
| `eslint packages/observability` (y `packages`) | Exit 0, sin advertencias |
| Dependencias permitidas | Solo `@pelayo2010/types` y `@pelayo2010/runtime`; ambas con `import type` |
| Imports externos | Ninguno: 0 dependencias de terceros, 0 React, 0 Supabase, 0 HTTP, 0 OpenTelemetry, 0 Prometheus |
| Dependencias circulares | 0 sobre los 13 ficheros de `src/`; sin ciclo entre paquetes (`runtime` no importa `observability`) |
| Side-effects | Ninguno: solo `Object.freeze` sobre constantes locales; sin timers, sin globals, sin acceso a procesos |
| Noop deterministas | `NOOP_METRICS`, `NOOP_SPAN`, `NOOP_TRACER` no producen efecto alguno; `NOOP_LOGGER` descarta todo registro; `InMemoryHealthRegistry` usa reloj inyectable |
| Escritura de logs | Ninguna: no aparece `console` en el paquete |
| Publicación de métricas | Ninguna: solo el contrato `MetricsSink` |
| Acceso a infraestructura | Ninguno: no aparece `process`, `fetch`, `fs` ni red |
| `throw` en el paquete | 0 ocurrencias |
| Emisión JS — módulos solo de tipos | `errors.js`, `log.js`, `health.js`, `metrics-sink.js`, `tracing.js`, `observability.js`: exactamente `export {};` |
| Emisión JS — resto | `logger.js`, `noop.js`, `exporter-health.js`, `metrics-health.js`, `runtime-health.js`, `result.js`, `index.js`: justificada por helpers puros, implementaciones noop y estado encapsulado (filas 3, 4, 11-16 del inventario) |
| Estado mutable encapsulado | `InMemoryHealthRegistry`, `ExporterHealth`, `MetricsHealthChecker`: campos `private`; sin estado de módulo mutable |
| Código legacy residual | Ninguno: sin `TODO`, sin implementaciones parciales, sin prefijos heredados |

## 8. Incidencias no bloqueantes

| Id | Descripción | Motivo | Se resuelve en |
|---|---|---|---|
| I-33 | `@pelayo2010/metrics` mantiene sus declaraciones locales `MetricTags` (D-M1) y `MetricsSinkShape` (D-M2) en lugar de importar los contratos ya publicados aquí | El sprint no autoriza modificar paquetes ya cerrados | `@pelayo2010/metrics`, en un sprint de reconciliación; cierra I-28 |
| I-34 | `@pelayo2010/kernel` y `@pelayo2010/runtime` no consumen todavía `Observability` ni `KernelLogger`, pese a que el origen los inyecta en `KernelContext` y `ModuleContext` | El cableado exige tocar paquetes cerrados | Sprint de integración posterior |
| I-35 | `RuntimeCoordinator` no produce aún `RuntimeHealthInput`, por lo que `evaluateRuntimeHealth` carece de productor | Consecuencia directa de D-O6 | `@pelayo2010/runtime`, en el mismo sprint de integración |
| I-36 | `src/result.ts` duplica por tercera vez los helpers de `Result` (`event-bus`, `metrics`, `observability`) | ADR-005 impide runtime en `types` y no existe paquete de utilidades puras | Pendiente de gobernanza; se acumula a I-30 |
| I-37 | Ningún consumidor registra chequeos en `MetricsHealthChecker`: `MetricsRegistry` perdió su acoplamiento a salud (D-M7) | Orden del baseline | Sprint de integración `metrics` ↔ `observability` |

## 9. Conformidad

| ADR / documento | Conformidad |
|---|---|
| ADR-001 | No se crea ni se usa `@pelayo2010/contracts` |
| ADR-002 | Cero validación de frontera y cero I/O: sinks, tracer y relojes se inyectan |
| ADR-003 | Propiedad semántica respetada: `ExporterHealth`, `MetricsHealthChecker` y `RuntimeHealth` se ubican por criterio C-4, no por su carpeta de origen (A-2) |
| ADR-004 | Cero `throw`; errores como `CoreErrorOf<'OBSERVABILITY_*'>` y fallos como `Result` |
| ADR-005 | `@pelayo2010/types` se usa solo como vocabulario estructural con `import type` |
| ADR-006 | Lectura del origen canónico N-1 en modo solo lectura; el origen no se ha modificado |
| ADR-007 | Nombre `@pelayo2010/observability`, versionado por paquete; sin `NOKAI_*` |
| `B04_BOUNDARY_RESOLUTION.md` | Alcance idéntico a §3.4 (7/7 filas) más los dos elementos de diagnóstico que C-4 asigna aquí; ningún elemento de §3.2, §3.3 o §3.5 migrado |
| Architecture Freeze v1 | No se ha alterado arquitectura, ADR, secuencia ni paquetes ya implementados |
