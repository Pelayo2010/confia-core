# ConfÍA Core

Núcleo técnico compartido del ecosistema ConfÍA: tipos, contratos (puertos) y motores
puros reutilizables por las aplicaciones del grupo. Versión de referencia: **1.0.0**.

> Este README describe lo que el repositorio contiene y lo que su CI comprueba. Que un
> paquete exista o tenga tests no implica que esté validado en producción: ver
> [`../docs/PRODUCTION_READINESS_MATRIX.md`](../docs/PRODUCTION_READINESS_MATRIX.md).

## Arquitectura y responsabilidades

- `types`: vocabulario estructural (`Result<T, CoreError>`, UUID, Timestamp). Sin runtime.
- `ports`: interfaces de comportamiento. Sin runtime.
- `adapters`: frontera tecnológica; la validación runtime vive aquí (ADR-002).
- El resto de paquetes son dominios o motores puros sin E/S propia.
- Las aplicaciones consumidoras implementan persistencia, red y semántica de producto.

Arquitectura v1 congelada: cambios de contrato requieren ADR y nueva versión mayor.
Línea base: [`docs/ARCHITECTURE_BASELINE_V1.md`](./docs/ARCHITECTURE_BASELINE_V1.md).

## Catálogo de paquetes (21, scope `@pelayo2010/*`)

| Paquete | Contenido (según su `package.json`) |
| :--- | :--- |
| `types` | Tipos compartidos puros |
| `ports` | Contratos de comportamiento (solo tipos) |
| `kernel` | Composición del Core: contratos y helpers puros |
| `runtime` | Estado, registries y factorías de ejecución |
| `config` | Configuración estructural (solo tipos) |
| `identity` | Dominio Identity (solo tipos) |
| `authentication` | Dominio Authentication (solo tipos) |
| `authorization` | Authorization v1 por roles (solo tipos) |
| `relationship-authorization` | Authorization v2: concesiones por relación |
| `session` | Agregado `UniversalSession` |
| `guardrails` | Normalización, detección por patrones y encapsulado de contenido no confiable |
| `event-bus` | Publicación/suscripción in-memory |
| `notifications` | Clasificación, enrutado y optimización puros |
| `realtime` | Suscripciones a cambios remotos |
| `storage` | Referencias, metadatos y contrato de objetos |
| `observability` | Contratos de logging, métricas, tracing y diagnóstico |
| `metrics` | Registry, políticas y exportadores |
| `hub-trust` | Perfil de confianza, score y explicabilidad |
| `recommendation-engine` | Matching, ranking, políticas, explicabilidad y auditoría |
| `vision` | Matemática de pose pura y contrato de detección |
| `adapters` | Validación runtime y adaptadores de puertos |

Todos se versionan y publican en lockstep (ADR-007).

## Contratos y dependencias

- Sin dependencias runtime de terceros ni `peerDependencies`; solo dependencias internas `@pelayo2010/*`
  (comprobado por `npm run check:manifests`).
- ESM. API pública congelada en [`api/public-api.json`](./api/public-api.json).

## Requisitos

- Node.js >= 20 (CI en Node 20 y 22).
- npm (el lockfile del workspace es `package-lock.json`).

## Instalación

```bash
cd core
npm ci
```

Consumo desde una aplicación:

```bash
npm install @pelayo2010/types@1.0.0
```

## Comandos de validación

```bash
npm run check:manifests
npm run check:duplication
npm run check:serialization
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run api:check
npm run api:coverage:check
npm run verify:tarballs
```

`npm run ci` ejecuta la secuencia completa.

## Tests y cobertura

- Tests en `packages/*/tests/**/*.test.ts` y `tests/**/*.test.ts` (Vitest).
- Cobertura dinámica V8 con umbrales en `vitest.config.ts` (statements 85, branches 85, functions 90, lines 85).
- `api/public-api-coverage.json` es un inventario de **evidencia estática** (AST): indica si cada
  símbolo runtime se menciona, importa, invoca o tiene assertion vinculada en los tests. No mide
  ejecución. Los campos `runtimeTested`, `runtimeCoveragePct`, `tested` y `untested` se conservan como
  alias obsoletos (ver `deprecatedFields` en el propio JSON).

## API pública y versionado

- `npm run api:snapshot` regenera el snapshot; `npm run api:check` falla ante cambios no registrados.
- Cambios mediante Changesets; versión única para los 21 paquetes.

## ADR y gobernanza

- ADRs en [`docs/adr/`](./docs/adr/) (índice: [`docs/ADR_INDEX.md`](./docs/ADR_INDEX.md)).
- Publicación solo desde CI al empujar un tag `core-v*`, con npm provenance (ADR-014, [`RELEASE.md`](./RELEASE.md)).
  La publicación manual está bloqueada.

## Integración con aplicaciones consumidoras

Hay aplicaciones del grupo que declaran e importan paquetes `@pelayo2010/*` 1.0.0 (inventario estático en
`docs/confia-core-reuse-certification.md` del repositorio raíz). Esto no está verificado por el CI de este
repositorio; el estado funcional se documenta en la matriz Production Ready.

## Publicación y distribución

- Los 21 paquetes 1.0.0 están publicados en npmjs con atestaciones de procedencia, desde el tag `core-v1.0.0`
  (evidencia: [`docs/1.0.0_PUBLICATION_REPORT.md`](./docs/1.0.0_PUBLICATION_REPORT.md); comprobación diaria:
  workflow `core-provenance-audit.yml`).
- Licencia Apache-2.0.

## Limitaciones conocidas

- Sin pruebas de carga, latencia ni E2E con consumidores reales.
- Varios paquetes son solo tipos: no tienen comportamiento ejecutable propio.
- El inventario de evidencia es estático y no detecta uso indirecto.
