# IMPLEMENTATION_METRICS_V1.md — Migración de `@pelayo2010/metrics`

> **Rango normativo:** Informe de implementación (no normativo; deriva de ADR-001…007, `ARCHITECTURE_BASELINE_V1.md` y `B04_BOUNDARY_RESOLUTION.md`) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Paquete:** `@pelayo2010/metrics` (nivel 5 del bootstrap)
- **Origen leído (ADR-006, solo lectura):** `Nokai Project`
  (`104f5401-3b9d-4246-b975-921807c54eac`), directorio `src/core/metrics/**`.
- **Dependencias declaradas:** `@pelayo2010/types` (única; solo `import type`).

## 0. Por qué era el siguiente paquete

`ARCHITECTURE_BASELINE_V1.md` fija en el nivel 5 la secuencia
`event-bus → metrics → observability`. `IMPLEMENTATION_EVENT_BUS_V1.md` cerró
`event-bus`; `metrics` es por tanto el siguiente pendiente. No se altera el
orden ni se adelanta trabajo de `observability`.

## 1. Alcance migrado

Coincide exactamente con la fila de `@pelayo2010/metrics` de
`B04_BOUNDARY_RESOLUTION.md` §3.5 (backend de métricas, no contratos).

| Elemento del origen | Fichero origen | Fichero destino |
|---|---|---|
| `MetricKind`, `MetricEvent` | `metrics/MetricsExporter.ts` L15-24 | `src/metric-event.ts` |
| `MetricsExporter` | `metrics/MetricsExporter.ts` L26-35 | `src/exporter.ts` |
| `MetricsRegistry`, `MetricsRegistryOptions`, `MetricsRegistryStats` | `metrics/MetricsRegistry.ts` L31-238 | `src/registry.ts` |
| `SamplingPolicy` + `alwaysSampler`, `neverSampler`, `everyNSampler`, `probabilisticSampler`, `perKindSampler` | `metrics/policies/SamplingPolicy.ts` L14-90 | `src/sampling-policy.ts` |
| `CardinalityPolicy`, `CardinalityDecision`, `lruCardinalityPolicy`, `unlimitedCardinalityPolicy` | `metrics/policies/CardinalityPolicy.ts` L20-70 | `src/cardinality-policy.ts` |
| `MetricSampler`, `SampleDecision`, `SampleDecisionReason`, `MetricSamplerStats` | `metrics/internal/MetricSampler.ts` L16-103 | `src/sampler.ts` |
| `SeriesRegistry`, `seriesKey` | `metrics/internal/SeriesRegistry.ts` L15-88 | `src/series-registry.ts` |
| `ConsoleExporter` | `metrics/exporters/ConsoleExporter.ts` L7-40 | `src/exporters/console-exporter.ts` |
| `PrometheusExporter` | `metrics/exporters/PrometheusExporter.ts` L16-148 | `src/exporters/prometheus-exporter.ts` |
| `OpenTelemetryExporter` + tipos `OTel*` | `metrics/exporters/OpenTelemetryExporter.ts` L12-82 | `src/exporters/opentelemetry-exporter.ts` |
| Errores del dominio (normalizados) | `MetricsRegistry.ts` L87-91, `SeriesRegistry.ts` L22-24, `SamplingPolicy.ts` L34-36/L57-59, `OpenTelemetryExporter.ts` L42 | `src/errors.ts` |

Ficheros de apoyo no exportados: `src/result.ts` (helpers `Result`, mismo patrón
que `event-bus`) y `src/sink.ts` (forma estructural de `MetricsSink`).

**Cobertura:** 10/10 grupos asignados a `metrics` en B04 §3.5 tratados; 9
migrados y 1 excluido con justificación (§3, `MockExporter`). **14 ficheros**
creados en `src/`.

## 2. Divergencias respecto al legacy

| Id | Elemento | Motivo | Justificación | Impacto técnico |
|---|---|---|---|---|
| D-M1 | `MetricTags` declarado en `src/metric-event.ts` | El origen lo importa de `framework/observability` | B04 §3.4 (propiedad de `observability`) + orden del baseline (`metrics` antes) | Declaración estructural local; se reconciliará al migrar `observability` (I-28) |
| D-M2 | `MetricsSink` no se importa: `src/sink.ts` declara `MetricsSinkShape` interna, no exportada | Evitar invertir la propiedad semántica y no adelantar `observability` | ADR-003, B04 §3.4 | `MetricsRegistry` sigue siendo estructuralmente compatible con el sink (I-28) |
| D-M3 | `SeriesRegistry`: construcción vía `createSeriesRegistry` → `Result` | El constructor lanzaba `TypeError` | ADR-004 | El consumidor comprueba el `Result`; el constructor público satura a `>= 1` |
| D-M4 | `everyNSampler` / `probabilisticSampler` devuelven `Result` | Lanzaban `TypeError` | ADR-004 | Cambio de firma respecto al legacy |
| D-M5 | `lruCardinalityPolicy(maxSeries)` devuelve `Result` y recibe un número en lugar de `LruCardinalityOptions` | Propagaba el `throw` de `SeriesRegistry`; el objeto de opciones tenía un solo campo | ADR-004, exportaciones mínimas | Firma simplificada |
| D-M6 | `MetricsRegistry.register()` devuelve `Result<void, MetricsError>` en vez de `this` | Lanzaba en exporter inválido o duplicado | ADR-004 | Se pierde el encadenamiento fluido; los fallos son explícitos |
| D-M7 | Se eliminan las opciones `logger`, `health`, `healthWindowSize` y los campos de salud de `MetricsRegistryStats` | Logging y diagnóstico de salud son de `observability` | B04 §3.4, ADR-003 | `stats()` expone `exportersActive`, `sampler`, `exportErrors` y `avgExportLatencyMs`; los fallos se consultan con `failures()` |
| D-M8 | Helpers `ok/err/isOk/coreError/messageOf` locales en `src/result.ts` | `@pelayo2010/types` no puede emitir runtime | ADR-005; precedente D-EB6 de `IMPLEMENTATION_EVENT_BUS_V1.md` | Duplicación controlada, no exportada |
| D-M9 | `ConsoleExporter.sink` pasa a ser obligatorio | El origen escribía por defecto en `console.debug` | ADR-002 (I/O en la frontera), C-4 | El Core no realiza I/O implícita |
| D-M10 | `OpenTelemetryExporter` sin `throw` por `meter` ausente | El constructor lanzaba `TypeError` | ADR-004 | El requisito queda expresado en el tipo `OpenTelemetryExporterOptions` |
| D-M11 | `MetricsRegistry.dispose()` devuelve `Promise<Result<void, MetricsError>>` | Coherencia con el resto del Core | ADR-004 | Idempotente; los fallos de `flush`/`shutdown` quedan en `failures()` |
| D-M12 | Fichero `internal/` del origen aplanado a `src/*.ts` con nombres en kebab-case | Convención ya aplicada en `types`, `config`, `kernel`, `runtime`, `event-bus` | Coherencia de la API pública del Core | Solo ubicación y nombre |

## 3. Elementos excluidos del paquete

| Elemento | Paquete responsable | Justificación |
|---|---|---|
| `MetricsSink`, `MetricKind` como contrato, `MetricTags` canónico, `Tracer`, `KernelLogger`, `HealthCheck`, `Observability`, `NOOP_OBSERVABILITY` | `@pelayo2010/observability` | B04 §3.4 |
| `ExporterHealth`, `MetricsHealthChecker` (`metrics/health/**`) | `@pelayo2010/observability` | Criterio C-4 (diagnóstico) y B04 §3.5, que **no** los asigna a `metrics` pese a su ubicación física; ADR-003 (propiedad semántica sobre ubicación) |
| `MockExporter` (`metrics/exporters/MockExporter.ts`) | `@pelayo2010/adapters` / utillaje de pruebas | Es un doble de prueba cuyo cometido es **lanzar** fallos simulados (L30-44); ADR-004 prohíbe `throw` dentro del Core |
| `MigrationHealthAggregator`, `metrics/__integration__/**` | Fuera del Core | B04 §3.5 (dominio de la vertical) y ADR-006 (solo lectura del origen) |
| Validación de esquemas o de entrada de métricas | `@pelayo2010/adapters` | ADR-002 (validación runtime únicamente en la frontera) |
| Publicación HTTP del scrape de Prometheus | `@pelayo2010/adapters` | ADR-002; `scrape()` devuelve texto, no abre servidor |
| Prefijo heredado `NOKAI_CORE_*` | No migrable | ADR-007 |

## 4. Incidencias no bloqueantes

| Id | Descripción | Motivo | Se resuelve en |
|---|---|---|---|
| I-28 | `MetricTags` y la forma de `MetricsSink` están declaradas localmente (D-M1, D-M2) | El baseline migra `metrics` antes que `observability` | `@pelayo2010/observability`: al publicar los contratos, `metrics` los importará y eliminará `src/sink.ts` |
| I-29 | El seguimiento de salud por exportador (`ExporterHealth`, `MetricsHealthChecker`) no existe todavía; `MetricsRegistry` solo expone `failures()` y contadores | La salud es de `observability` (C-4) | `@pelayo2010/observability` |
| I-30 | `src/result.ts` duplica los helpers ya presentes en `event-bus` | `@pelayo2010/types` no emite runtime (ADR-005) y no existe paquete de utilidades puras | Pendiente de decisión de gobernanza; no se toma aquí (sin ADR aplicable) |
| I-31 | `MockExporter` queda sin equivalente en el Core, por lo que las pruebas de aislamiento de fallos necesitarán un doble propio | Exclusión por ADR-004 (§3) | `@pelayo2010/adapters` o utillaje de pruebas del monorepo |
| I-32 | Ningún paquete consume aún `MetricsRegistry`: el cableado con `kernel`/`runtime` se hará cuando exista el contrato de sink | Orden del baseline | `@pelayo2010/observability` y posterior cableado en `runtime` |

## 5. Verificaciones

| Comprobación | Resultado |
|---|---|
| `tsc -b --force` | Exit 0 (monorepo completo) |
| `eslint packages` | Exit 0, sin advertencias |
| Grafo interno acíclico | Verificado sobre los 14 ficheros de `src/`: 0 ciclos |
| Imports permitidos | Solo `@pelayo2010/types` (`import type`) y rutas relativas internas |
| Cero `throw` en el paquete | Verificado por búsqueda: 0 ocurrencias |
| Estado mutable encapsulado | `MetricsRegistry`, `MetricSampler` y `SeriesRegistry`: campos `private`; sin estado de módulo ni singletons |
| API pública consistente | Errores como `CoreErrorOf`, fallos como `Result`, factorías `createX`, igual que `event-bus` y `runtime` |
| Exportaciones mínimas | `src/result.ts` y `src/sink.ts` no se exportan |
| Código legacy residual | Ninguno: sin `TODO`, sin implementaciones parciales, sin prefijos heredados |
| Cobertura respecto al baseline | 10/10 grupos de B04 §3.5 tratados (9 migrados, 1 excluido y justificado) |

## 6. Conformidad con los ADR

| ADR | Conformidad |
|---|---|
| ADR-001 | No se crea ni se usa `@pelayo2010/contracts` |
| ADR-002 | Cero validación runtime de frontera y cero dependencias runtime externas; el `Meter` de OTel se inyecta |
| ADR-003 | Propiedad semántica respetada: los contratos de telemetría quedan para `observability` (D-M1, D-M2) |
| ADR-004 | Cero `throw`; errores como `CoreErrorOf<'METRICS_*'>` y resultados como `Result` |
| ADR-005 | `@pelayo2010/types` se usa solo como vocabulario estructural, mediante `import type` |
| ADR-006 | Lectura del origen canónico N-1 en modo solo lectura; el origen no se ha modificado |
| ADR-007 | Nombre `@pelayo2010/metrics`, versionado por paquete; sin `NOKAI_*` |
| B04_BOUNDARY_RESOLUTION.md | Alcance idéntico a §3.5; ningún elemento de §3.4 migrado aquí |
