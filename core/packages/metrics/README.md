# @pelayo2010/metrics

Backend de métricas del Core de ConfÍA (nivel 5 del bootstrap).

Contiene la agregación y exportación de métricas asignadas a este paquete por
`B04_BOUNDARY_RESOLUTION.md` §3.5:

- `MetricsRegistry` — fan-out determinista con aislamiento de fallos.
- `MetricsExporter` — puerto de exportación.
- Exportadores: `ConsoleExporter`, `PrometheusExporter`, `OpenTelemetryExporter`.
- Políticas: `SamplingPolicy`, `CardinalityPolicy`, `MetricSampler`, `SeriesRegistry`.

Los **contratos** de telemetría (`MetricsSink`, `Tracer`, `KernelLogger`,
`HealthCheck`) pertenecen a `@pelayo2010/observability` (§3.4).

- Dependencia permitida: `@pelayo2010/types`.
- Exports públicos: `src/index.ts`
- Detalle de migración: `core/docs/IMPLEMENTATION_METRICS_V1.md`
