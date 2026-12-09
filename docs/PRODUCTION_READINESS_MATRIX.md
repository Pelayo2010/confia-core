# ConfÍA Core — Matriz Production Ready

Fecha de evaluación: 2026-12-09 · Versión: 1.0.0 · Entorno de ejecución local: Node v24.23.0, Linux.

Estados: **PASS** (comprobado con evidencia reproducible), **PARTIAL** (evidencia incompleta),
**PENDING** (sin evidencia; hay forma conocida de obtenerla), **NOT VERIFIED** (no comprobable desde este repositorio).
Un CI verde no equivale a Production Ready: el grupo B no lo cubre el CI.

## A. Comprobaciones automatizadas (CI: `.github/workflows/core-ci.yml`)

| Criterio | Qué se comprueba | Comando | Resultado local | Evidencia | Limitaciones |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Instalación reproducible | Lockfile congelado | `npm ci` | PASS | exit 0 | CI en Node 20 y 22; local en 24 |
| Integridad de manifiestos | Versión lockstep, sin deps de terceros | `npm run check:manifests` | PASS | 21 paquetes, 1.0.0 | — |
| Duplicidades | Helpers `Result` idénticos a la canónica | `npm run check:duplication` | PASS | 30 implementaciones idénticas | Solo cubre helpers `Result` |
| Paridad de serialización | Hash estable de la serialización canónica | `npm run check:serialization` | PASS | 2 implementaciones, 6 cuerpos | Solo hub-trust y recommendation-engine |
| Lint | ESLint sobre `packages` | `npm run lint` | PASS | exit 0 | No cubre `scripts/` ni `tests/` raíz |
| Typecheck | `tsc -b` estricto | `npm run typecheck` | PASS | exit 0 | — |
| Tests unitarios | Suites Vitest | `npm test` | PASS | 46 archivos, 603 tests | Unitarios, no E2E |
| Cobertura dinámica V8 | Umbrales en `vitest.config.ts` | `npm run test:coverage` | PASS | Statements 95.52 %, Branches 89.33 %, Functions 98.13 %, Lines 95.52 % | Mide código ejecutado, no corrección |
| API pública congelada | Exports = snapshot | `npm run api:check` | PASS | 21 paquetes | — |
| Inventario de evidencias | Informe estático regenerado y totales coherentes | `npm run api:coverage:check` | PASS | 226 runtime: 217 asserted, 5 invoked, 3 imported, 1 textual, 0 none | Estático; informativo, no bloquea por falta de referencia |
| Empaquetado + smoke tests | Tarballs, instalación externa, ESM, strict, tree-shaking | `npm run verify:tarballs` | PASS | 21 tarballs, 253.7 KiB | Entorno efímero, no aplicación real |
| Publicación bloqueada sin OIDC | `publish-lockstep.mjs` falla fuera de Actions | job `packaging` | NOT VERIFIED localmente | Paso del workflow | Solo se ejecuta en CI |

## B. Validaciones operativas adicionales

| Criterio | Qué debe demostrarse | Evidencia aceptable | Evidencia actual | Cómo validarlo | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Integración con consumidores reales | Las apps usan Core en flujos reales | Tests de integración de cada app en verde contra 1.0.0 | Inventario estático (dependencias e imports) de PetMindAI, Bipolar Tracking, NutorAI, Aurun, VoltQAI y CompañIA en `docs/confia-core-reuse-certification.md`; sus tests no se ejecutaron | Ejecutar el CI de cada app y registrar resultado | PARTIAL |
| Compatibilidad entre versiones | Consumidores de 0.x/1.x no se rompen | Matriz de instalación por versión | Snapshot de API congelado | Test de consumo por versión publicada | PENDING |
| Carga y concurrencia | Rendimiento bajo carga | Benchmark con componente, escenario, hardware, concurrencia, duración, p50/p95/p99 | Ninguna | Suite de benchmarks (sin umbrales hasta tener línea base) | PENDING |
| Latencia | Coste por operación (ReBAC, guardrails, ranking) | Percentiles medidos | Ninguna | Igual que el anterior | PENDING |
| Degradación ante fallos | Comportamiento correcto cuando falla un adaptador | Tests de inyección de fallos | `Result<T, CoreError>` existe; no demuestra recuperación | Tests de fallo en consumidores | PENDING |
| Recuperación y rollback | Volver a una versión anterior | Procedimiento ensayado | Procedimiento descrito en `docs/confia-core-release-plan.md`; no ensayado | Simulacro de rollback | PARTIAL |
| Seguridad operativa | Sin vulnerabilidades conocidas | Escaneo de dependencias y revisión | Cero deps runtime; la atestación no prueba ausencia de vulnerabilidades | Auditoría de seguridad | PENDING |
| Gestión de permisos de publicación | Solo CI puede publicar | Reglas del repo y token restringido | ADR-014, CODEOWNERS; reglas en GitHub no visibles desde aquí | Revisar rulesets en GitHub | NOT VERIFIED |
| Observabilidad | Telemetría útil en producción | Trazas/métricas en una app real | Contratos y exportadores con tests unitarios | Verificar en un consumidor desplegado | NOT VERIFIED |
| Publicación y procedencia | Artefactos trazables al tag | Atestaciones en npm | `docs/1.0.0_PUBLICATION_REPORT.md`; auditoría diaria `core-provenance-audit.yml` | `npm run verify:provenance` | PASS (según informe de publicación; no re-ejecutado hoy) |
