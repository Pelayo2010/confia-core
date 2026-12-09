# Informe de implementación — cobertura de API y Production Ready

Fecha: 2026-12-09 · Entorno: Node v24.23.0, Linux (sandbox Lovable).

## Problema

`scripts/api-coverage.mjs` marcaba como `runtime-tested` cualquier símbolo cuyo nombre apareciera en un
test (regex sobre texto, sin recursión ni escape). Producía un `runtimeCoveragePct: 100` que no
demostraba ejecución ni assertions.

## Solución

- `core/scripts/lib/api-evidence.mjs`: análisis AST (compilador de TypeScript ya presente en devDependencies).
  Niveles acumulativos `none < textual-reference < imported < invoked < asserted`. Imports con alias y
  namespace; `import type` excluido; comentarios, cadenas y mocks quedan en `textual-reference`.
  Una assertion solo cuenta si está en el mismo test y contiene la invocación o un valor derivado de ella.
  Evidencia en `it.skip`/`todo`/`describe.skip`/`xit` se registra en `disabledEvidence` sin acreditar nivel.
- `core/scripts/api-coverage.mjs`: recorrido recursivo (`.ts .tsx .js .jsx .mts .mjs`), excluye
  `__fixtures__`, `fixtures`, `__mocks__`, `__snapshots__`. Solo acreditan los archivos que cumplen
  `test.include` de `vitest.config.ts`. Schema v2 con `referencedInTests`, `unreferenced`, `typeOnly`,
  `evidenceBreakdown`, `testFiles`, `symbols` (por símbolo), `methodology`, `generatedAt`, totales globales y por paquete.
- Alias v1 conservados y documentados en `deprecatedFields`; `runtimeCoveragePct` = referencia estática.
  Consumidores buscados en el repo: ninguno aparte del artefacto de CI y documentos históricos.
- `--check` ya no falla por falta de referencia directa. Falla si el JSON en disco no coincide con el
  regenerado o si los totales no cuadran con `api/public-api.json`.
- `core/tests/api-coverage.test.ts`: 16 tests (los 12 casos pedidos + import de tipo, módulo ajeno, totales y alias).

## Inventario resultante

21 paquetes · 663 símbolos · 226 runtime · 437 solo tipos · 44 archivos de test (44 ejecutables).
Runtime: asserted 217 · invoked 5 · imported 3 · textual-reference 1 · none 0.
Requieren revisión manual: adapters `createConsoleLogSink`, `createConsoleMetricLineSink`; hub-trust `emptyTrustProfile`;
metrics `SeriesRegistry`; observability `NOOP_LOGGER`, `NOOP_METRICS`, `NOOP_OBSERVABILITY`;
recommendation-engine `deny`, `fromPercentScore`.

## Workflows

| Workflow | Disparadores | Rutas |
| :--- | :--- | :--- |
| `app-ci.yml` | push a main, PR, manual | todo salvo `core/**`, `docs/**`, `.github/workflows/core-*.yml` |
| `core-ci.yml` | push a main, PR, manual | `core/**`, `.github/workflows/core-ci.yml` |
| `core-version.yml` | push a main | `core/**`, su propio archivo |
| `core-release.yml` | push de tag `core-v*` | — |
| `core-provenance-audit.yml` | cron diario, manual | — |

Cambio aplicado: `app-ci.yml` ignora `.github/workflows/core-*.yml` (antes un cambio solo en un workflow de Core
lanzaba el CI de la aplicación sin motivo). La aplicación no importa `@pelayo2010/*`, por lo que excluir `core/**`
no deja cambios relevantes fuera. Lockfiles: el de Core está en `core/` (cubierto por `core-ci`), el raíz por `app-ci`.
Riesgo conocido: un cambio en `core-release.yml` no ejecuta `core-ci`; se valida solo al publicar.

## Ejecuciones (Node v24.23.0)

| Comando | Exit | Resultado |
| :--- | :--- | :--- |
| `npm ci` | 0 | — |
| `npm run check:manifests` | 0 | 21 paquetes, lockstep 1.0.0 |
| `npm run check:duplication` | 0 | 30 implementaciones idénticas |
| `npm run check:serialization` | 0 | 6 cuerpos estables |
| `npm run lint` | 0 | — |
| `npm run typecheck` | 0 | — |
| `npm run test:coverage` | 1 → 0 | El primer intento falló por `node_modules` de Core incompleto en el sandbox (faltaba `@vitest/coverage-v8`); tras `npm ci`: 46 archivos, 603 tests PASS, 0 FAIL, 0 SKIP; cobertura 95.52/89.33/98.13/95.52 |
| `npm run api:check` | 0 | Coincide con el snapshot |
| `npm run api:coverage:check` | 0 | Inventario coincide con el regenerado |
| `npm run verify:tarballs` | 0 | 21 tarballs |

Sin publicación, sin cambio de versiones y sin tocar secretos.

## Limitaciones

Ver `methodology.limitations` en el JSON y el grupo B de `PRODUCTION_READINESS_MATRIX.md`.
