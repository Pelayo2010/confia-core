# @pelayo2010/observability

Contratos de observabilidad del Core de ConfÍA (nivel 5 del bootstrap).

Alcance fijado por `B04_BOUNDARY_RESOLUTION.md` §3.4:

- Logging: `KernelLogger`, `createKernelLogger`, `NOOP_LOGGER`.
- Métricas: `MetricsSink`, `MetricKind`, `MetricTags` (contrato; el backend es `@pelayo2010/metrics`).
- Tracing: `Tracer`, `TraceSpan`.
- Diagnóstico: `HealthCheck`, `HealthReport`, `ExporterHealth`, `MetricsHealthChecker`, `evaluateRuntimeHealth`.
- Contenedor: `Observability`, `NOOP_OBSERVABILITY`.

Sin I/O, sin consola, sin HTTP, sin Prometheus ni OpenTelemetry: esas
integraciones son de `@pelayo2010/adapters` (ADR-002).

- Dependencias: `@pelayo2010/types`, `@pelayo2010/runtime` (solo tipos).
- Detalle de migración: `core/docs/IMPLEMENTATION_OBSERVABILITY_V1.md`
