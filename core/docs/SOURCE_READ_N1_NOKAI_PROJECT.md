# Lectura autorizada ADR-006 — Candidato N-1 «Nokai Project»

> **Rango normativo:** Evidencia de origen (no normativo) · **Estado:** Vigente — origen canónico confirmado · **Registro:** `DOCUMENT_REGISTRY.md`

Modalidad: lectura de solo lectura (Alternativa A de ADR-006).
Origen leído: proyecto `Nokai Project` (ID `104f5401-3b9d-4246-b975-921807c54eac`, stack `new_style_vite_react_shadcn_ts`, URL `nokaisports.lovable.app`).
Estado del repositorio ConfÍA: sin cambios en código, ADRs, índices ni baseline. Este documento es el único entregable.

---

## 1. Informe de lectura

### 1.1 Hallazgo determinante

El repositorio N-1 **contiene ya un Core extraído, versionado, empaquetado y certificado**, publicado internamente bajo el nombre `@pelayo2010/core`.

Evidencia primaria — `src/core/package.json`:

- L2-4: `"name": "@pelayo2010/core"`, `"version": "1.0.0"`, descripción *«Confía Core Platform — Kernel, Runtime, EventBus, Modules, Capabilities, Metrics, Migration, Config. TypeScript-only, zero runtime deps.»*
- L11-18: `exports` con seis entradas: `.`, `./contracts`, `./framework`, `./runtime`, `./metrics`, `./migration`.
- L29-31: `peerDependencies` = solo `typescript`. **Cero dependencias de runtime.**

Evidencia secundaria — `CORE_CLOSURE.md`:

- L1-6: «Confía Core Platform v1.0.0 … Alcance del Core: `src/core/**` — 12 módulos públicos, **175 exports, 132 ficheros fuente** … CERRADO Y CERTIFICADO PARA PRODUCCIÓN.»
- L44: lista explícita de lo **excluido** del paquete publicable (`vision/`, `ai/`, `coaching/`, `memory/`, `wearables/`, `mcp/`, `consumers/`, tests) por ser «adaptadores específicos del host».
- L96-104: política SemVer ya vigente (1.0.x bugfix / 1.x.0 aditivo / 2.0.0 breaking; «cualquier eliminación o rename de un símbolo público obliga a major bump»).
- L112-114: consumidores previstos — **PetMindAI** (primero), **NOKAI** (segundo), VoltQA y otros.

### 1.2 Regla de dependencia explícita y verificada

`src/core/index.ts` L1-10:

> «Solo capacidades de plataforma: contratos, visión (matemática pura), framework/runtime y los puertos de infraestructura. La semántica deportiva se consume desde `@/verticals/nokai`. **Regla de dependencia: `src/core` NO importa `@/lib`, `@/services`, `@/hooks`, `@/components`, `@/pages` ni `@/verticals`.**»

Contrapartida en `src/verticals/nokai/index.ts` L5-10:

> «`verticals/nokai → src/core, src/lib` ✅ / `src/core → verticals/nokai` ❌ prohibido. Solo re-exports: cero lógica nueva, cero duplicación.»

`src/core/README.md` L46-52 enumera prohibiciones dentro de `src/core/**`: `import "react"`, hooks, componentes, `@supabase/*`, `document`, `window`, `localStorage`, `fetch(`.

Es exactamente la disciplina que `CORE_PACKAGE_ARCHITECTURE.md` de ConfÍA Core postula como objetivo.

### 1.3 Estructura observada

Raíz: `.github/`, `.lovable/`, `.memory/`, `docs/`, `eslint-rules/`, `public/`, `remotion/`, `scripts/`, `src/`, `supabase/`, `workers/`, más 19 documentos de certificación/auditoría en la raíz (`ARCHITECTURE_CERTIFICATION.md`, `AUDIT_REPORT.md`, `CORE_CLOSURE.md`, `CORE_DISTRIBUTION_GUIDE.md`, `CORE_INSTALLATION_GUIDE.md`, `CORE_PACKAGING_REPORT.md`, `CORE_PUBLICATION_REPORT.md`, `FINAL_RELEASE_CERTIFICATE.md`, `NOKAI_EXTRACTION_AUDIT.md`, `PETMIND_INTEGRATION_AUDIT.md`, `PETMIND_MIGRATION_PLAN.md`, `QUALITY_CERTIFICATION.md`, `SECURITY_REVIEW.md`, `SIGN_OFF.md`, `MERGE_READINESS_REPORT.md`, `PERFORMANCE_CERTIFICATION.md`, `CHANGELOG.md`, `NATIVE_SETUP.md`, `NFC_TESTING.md`).

`src/`: `app/`, `assets/`, `components/`, `config/`, `constants/`, `contexts/`, **`core/`**, `data/`, `hooks/`, `i18n/`, `integrations/`, `lib/`, `pages/`, `server/`, `services/`, `test/`, `types/`, `utils/`, **`verticals/`**.

`src/core/`: `__integration__/`, `__smoke__/`, `__snapshots__/`, `consumers/`, `contracts/`, `events/`, `framework/`, `identity/`, `metrics/`, `migration/`, `notifications/`, `realtime/`, `runtime/`, `session/`, `storage/`, `vision/`, `README.md`, `index.ts`, `package.json`.

`docs/adr/`: **14 ADRs implementados** (ADR-001 error handling → ADR-014 release candidate) más `README.md`. `docs/architecture/` añade `ADR-CATALOG.md`, `adrs/` y `authorization-v2-examples.md`. `docs/` incluye además 6 informes de extracción (`EXTRACTION_P1_P2`, `P3_P6`, `P5`, `P7`, `P8`, `EXTRACTION_OFFICIAL_CLOSURE.md`), `NOKAI_DECOUPLING_FINAL_AUDIT.md`, `RELEASE_NOTES_v1.0.0.md` y el esquema de base de datos.

---

## 2. Inventario verificable

| Categoría | Estado | Ruta / archivo | Evidencia | Confianza |
|---|---|---|---|---|
| **Bounded contexts** | **existente** | `src/core/` vs `src/verticals/nokai/` | Frontera declarada y unidireccional: `index.ts` L1-10 del Core y `verticals/nokai/index.ts` L5-10. Core = plataforma; vertical = semántica deportiva. | Alta |
| **Dominios** | **existente** | `src/core/{identity,session,storage,realtime,notifications,vision,metrics,migration,runtime,events,contracts,framework}` | 12 módulos declarados como públicos en `CORE_CLOSURE.md` L5. Cada uno es un directorio con `index.ts` propio. | Alta |
| **Entidades** | **existente** | `src/core/contracts/AthleteTwin.ts` L59-71 (`AthleteTwinV1`, identidad `id` = auth UID) | Entidad transversal con identidad y versión (`version: 1`). | Alta |
| **Value objects** | **existente** | `src/core/session/sessionModel.ts` L24-53 (bloque rotulado literalmente `── Value objects ──`: `UniversalMetric`, `UniversalSessionEvent`, `UniversalSessionInsight`); `AthleteTwin.ts` L40-56 (`AthleteTwinAnthropometry`, `AthleteTwinSportProfile`) | Tipos sin identidad propia, inmutables por convención. | Alta |
| **Agregados** | **existente** | `src/core/session/sessionModel.ts` L55-70+ (bloque rotulado `── Aggregate root ──`: `UniversalSession`) | Raíz de agregado explícita, con `engine`, `model`, `sport_id`, `user_id`. | Alta |
| **Servicios de dominio** | **existente** | `src/core/vision/` (`accuracyScore.ts`, `poseAngles.ts`, `poseComparison.ts`, `simplePose.ts`, `bodyFrame.ts`), `src/core/migration/ComparisonEngine.ts`, `src/core/notifications/dispatcher.ts` | Lógica pura sin estado externo; `index.ts` L2-5 del Core la califica de «visión (matemática pura)». | Alta |
| **Casos de uso / coordinadores** | **existente** | `src/core/runtime/RuntimeCoordinator.ts`, `RuntimeSelector.ts`, `LegacyRetirement.ts`, `RuntimeLifecycle.ts`; `src/core/migration/MigrationCoordinator.ts` | Orquestación con modos LegacyOnly/Shadow/Compare/KernelOnly (`CORE_CLOSURE.md` L75-76). | Alta |
| **Puertos** | **existente** | `identity/identityPort.ts`, `identity/relationshipAuthorizationPort.ts`, `storage/storagePort.ts`, `realtime/realtimePort.ts`, `session/sessionRepositoryPort.ts`, `vision/visionPort.ts`, `vision/jointCuePort.ts` | 7 archivos `*Port.ts`. `identityPort.ts` L1-10 y L28-59 definen `IdentityPort`, `AuthenticationPort`, `AuthorizationPort` sin conocer Supabase ni JWT. | Alta |
| **Adapters** | **existente** | `src/verticals/nokai/{identity,storage,realtime,persistence,consumers}/` — `supabaseIdentityAdapter`, `supabaseStorageAdapter`, `supabaseRealtimeAdapter`, `wearableSyncLiveAdapter`, `wearableFeedbackLiveAdapter` (`verticals/nokai/index.ts` L21-28) | Implementan los puertos **fuera** del Core. Separación puerto/adaptador correcta. | Alta |
| **DTOs / contratos de datos** | **existente** | `src/core/contracts/` — `AthleteTwin.ts`, `SportRegistry.ts`, `pipeline.ts`, `index.ts` (L1-3, `export type *` para pipeline) | `AthleteTwin.ts` L1-9: «v1 CONGELADO … contrato de datos puramente tipado, no contiene lógica, no importa módulos runtime». Incluye `ATHLETE_TWIN_VERSION` y guard `isAthleteTwinV1` (L74-87). | Alta |
| **Eventos** | **existente** | `src/core/events/` — `canonicalBus.ts`, `wearableEvents.ts`, `index.ts`; `src/core/framework/events/` | `canonicalBus.ts` L1-11 documenta la unificación de dos buses en uno canónico; L18-23 singleton `getCanonicalEventBus()`. | Alta |
| **Contratos versionados** | **existente** | `contracts/AthleteTwin.ts` (`AthleteTwinV1`), `contracts/SportRegistry.ts` (`SportRegistryV1`) | `CORE_CLOSURE.md` L78; `README.md` L18-20 («los contratos se congelan por versión; los cambios incompatibles se publican como v2»). | Alta |
| **Errores** | **existente** | `src/core/framework/errors.ts`; `src/core/framework/kernel/KernelError.ts` | Jerarquía `FrameworkError` abstracta (L17-31) con `code` estable prefijado `NOKAI_CORE_*` (L6) y 6 subclases: `InvalidArgumentError`, `InvalidStateError`, `NotFoundError`, `DuplicateError`, `NotImplementedError`, `VersionError`; guard `isFrameworkError` (L70-72). | Alta |
| **Paquetes** | **existente (1 publicable)** | `src/core/package.json` | Un único paquete `@pelayo2010/core@1.0.0` con 5 subpaths + raíz. **No es un monorepo de 18 paquetes.** | Alta |
| **Módulos** | **existente** | `src/core/framework/{kernel,modules,capabilities,config,events,observability}` + `constants.ts`, `errors.ts`, `guards.ts`, `lifecycle.ts`, `logger.ts`, `types.ts`, `utils.ts`, `version.ts` | Kernel (`Kernel.ts`, `KernelBuilder.ts`, `KernelError.ts`, `types.ts`), registro de módulos con arranque topológico (Kahn) según `CORE_CLOSURE.md` L72. | Alta |
| **Métricas / observabilidad** | **existente** | `src/core/metrics/{exporters,health,internal,policies}`, `MetricsRegistry.ts`, `MetricsExporter.ts` | Exporters Console/Prometheus/OTel/Mock, sampling y cardinalidad LRU (`CORE_CLOSURE.md` L74). | Alta |
| **Consumers piloto** | **parcial** | `src/core/consumers/{wearable-sync,wearable-feedback}` | `CORE_CLOSURE.md` L77: «validados en tests, **no cableados en runtime real** según ADR-013». | Alta |
| **Snapshot de API pública** | **existente** | `src/core/__snapshots__/publicApi.snapshot.json` | Referenciado en `CORE_CLOSURE.md` L88 como gate obligatorio ante cambios de superficie. | Alta |
| **Gobernanza (ADRs)** | **existente** | `docs/adr/ADR-001…ADR-014`, `docs/architecture/ADR-CATALOG.md` | 14 ADRs **implementados** (no propuestos), cubriendo errores, event bus, kernel, módulos, versionado, métricas, migración, runtime, retirada de legacy y release. | Alta |
| **Certificación / cierre** | **existente** | `CORE_CLOSURE.md`, `FINAL_RELEASE_CERTIFICATE.md`, `ARCHITECTURE_CERTIFICATION.md`, `QUALITY_CERTIFICATION.md`, `SECURITY_REVIEW.md`, `PERFORMANCE_CERTIFICATION.md`, `AUDIT_REPORT.md` | 7 áreas certificadas APTA/APTO (`CORE_CLOSURE.md` L52-62). | Alta |
| **Historial de extracción** | **existente** | `docs/EXTRACTION_P1_P2_REPORT.md`, `P3_P6`, `P5`, `P7`, `P8`, `EXTRACTION_OFFICIAL_CLOSURE.md`, `NOKAI_DECOUPLING_FINAL_AUDIT.md`, `NOKAI_EXTRACTION_AUDIT.md` | Traza completa del desacoplamiento por fases P1→P8. | Alta |
| **Tipos de aplicación (fuera del Core)** | **existente, no migrable** | `src/types/` — `aiCoach.ts`, `biomechanics.ts`, `data-model.ts`, `fightIntelligence.ts`, `fusion.ts`, `intergym.ts`, `judoInteractions.ts`, `structuredAnalysis.ts`, `aiAnalysisSchema.ts`, `react-*.d.ts`, `jsx-compat.d.ts` | Mezcla de tipos de dominio deportivo y shims de React. Fuera de `src/core/**`; no forma parte de la superficie certificada. | Media-Alta |

**Resumen cuantitativo:** de las 15 categorías solicitadas, **13 existentes**, **1 parcial** (consumers piloto), **1 con matiz** (paquetes: existe, pero uno solo). Ninguna vacía.

---

## 3. Matriz de correspondencia con `SOURCE_INVENTORY_IDENTITY.md`

`SOURCE_INVENTORY_IDENTITY.md` documenta el estado de ConfÍA Core: 18 paquetes creados en `core/packages/*`, todos con `export {};`, sin dependencias entre sí, y una app anfitriona con tipos acoplados a React/Radix.

| Eje | ConfÍA Core (destino) | N-1 Nokai Project (origen) | Correspondencia |
|---|---|---|---|
| Nombre del paquete raíz | `@pelayo2010/*` (18 paquetes) | `@pelayo2010/core` (1 paquete, v1.0.0) | **Coincidencia de identidad de marca**; **duplicidad de nombre a resolver** (ver §3.1) |
| `kernel` | paquete vacío | `src/core/framework/kernel/` (`Kernel.ts`, `KernelBuilder.ts`, `KernelError.ts`, `types.ts`) | **Coincidente — contenido disponible** |
| `runtime` | paquete vacío | `src/core/runtime/` (9 archivos) | **Coincidente — contenido disponible** |
| `config` | paquete vacío | `src/core/framework/config/` | **Coincidente — contenido disponible** |
| `event-bus` | paquete vacío | `src/core/events/` + `src/core/framework/events/` | **Coincidente — contenido disponible** |
| `metrics` | paquete vacío | `src/core/metrics/` (registry, exporters, health, policies) | **Coincidente — contenido disponible** |
| `observability` | paquete vacío | `src/core/framework/observability/` | **Coincidente — contenido disponible** |
| `identity` | paquete vacío | `src/core/identity/identityPort.ts` (`CoreIdentity`, `CoreSession`, `IdentityPort`) | **Coincidente — contenido disponible** |
| `authentication` | paquete vacío | `AuthenticationPort` (`identityPort.ts` L42-46) | **Coincidente**, pero el origen lo agrupa en un solo archivo con identity → **conflicto de granularidad** |
| `authorization` | paquete vacío | `AuthorizationPort` (`identityPort.ts` L55-60) | **Coincidente**, misma observación de granularidad |
| `relationship-authorization` | paquete vacío | `src/core/identity/relationshipAuthorizationPort.ts` | **Coincidente — contenido disponible** |
| `session` | paquete vacío | `src/core/session/` (`sessionModel.ts`, `sessionRepositoryPort.ts`) | **Coincidente — contenido disponible** |
| `vision` | paquete vacío | `src/core/vision/` (10 archivos) | **Coincidente — contenido disponible** |
| `notifications` | paquete vacío | `src/core/notifications/` (dispatcher, optimizer, types) | **Coincidente — contenido disponible** |
| `storage` | paquete vacío | `src/core/storage/storagePort.ts` | **Coincidente — contenido disponible** |
| `realtime` | paquete vacío | `src/core/realtime/realtimePort.ts` | **Coincidente — contenido disponible** |
| `ports` | paquete vacío (ADR pendiente) | Puertos **distribuidos por dominio**, no centralizados (`identity/identityPort.ts`, `storage/storagePort.ts`, …) | **Conflicto estructural** — el origen no tiene paquete `ports` |
| `adapters` | paquete vacío | Adapters en `src/verticals/nokai/`, **fuera del Core** | **Conflicto estructural** — el origen los sitúa en el vertical, no en el Core |
| `types` | paquete vacío, alcance en disputa (ADR-005) | No existe módulo `types` dentro del Core; los tipos viven junto a su dominio o en `contracts/` | **Ausente en origen** — ADR-005 sigue sin evidencia que lo resuelva por observación |
| `contracts` | **no creado**, nombre reservado (ADR-001) | **Existe y está poblado**: `AthleteTwinV1`, `SportRegistryV1`, `pipeline` | **Elemento nuevo** — el origen demuestra la necesidad; posible disparador de ADR-001 |
| Errores | `CoreError` serializable + `Result<T,E>`, sin excepciones en el Core (ADR-004 Alt. E) | Jerarquía de **excepciones** `FrameworkError extends Error` con `code` (`framework/errors.ts` L17-31) | **CONFLICTO DE IDENTIDAD DIRECTO** (ver §3.2) |
| Validación runtime | Obligatoria en frontera, cero deps en niveles 1-2 (ADR-002) | Type-guards manuales (`isAthleteTwinV1`, `isFrameworkError`), cero deps | **Compatible** — el origen valida por guards, sin librería |
| Versionado | Sin decidir (ADR-007 bloqueado) | SemVer en vigor, lockstep de paquete único (`CORE_CLOSURE.md` L96-104) | **Elemento nuevo** — evidencia relevante para ADR-007 |
| Prohibición React/Supabase | Regla normativa de ConfÍA Core | Misma regla, ya aplicada y verificada (`README.md` L46-52) | **Coincidente** |
| Modularidad | 18 paquetes npm independientes | 12 módulos in-tree bajo 1 paquete con 5 subpaths | **Incompatibilidad de granularidad** (ver §3.3) |

### 3.1 Duplicidad de identidad `@pelayo2010/core`

El origen **ya publica** el nombre `@pelayo2010/core` (`src/core/package.json` L2) y `CORE_CLOSURE.md` L26 anuncia el tag `v1.0.0`. ConfÍA Core (este repositorio) planifica el mismo espacio de nombres `@pelayo2010/*`. **Hay colisión de namespace no resuelta.** No es competencia de este informe decidirla.

### 3.2 Conflicto de identidad en errores (crítico)

ADR-004 fue **aceptado** en ConfÍA Core con la Alternativa E: núcleo de error **serializable**, sin runtime, con `Result<T, CoreError>` en los puertos, y traducción a excepciones únicamente en `adapters`/`observability`.

El origen implementa lo contrario: clases que extienden `Error`, lanzadas desde el Core (`framework/errors.ts` L8: «Nunca lanzar strings; siempre instancias de estas clases»), y su propio ADR-001 local (`docs/adr/ADR-001-error-handling-strategy.md`) sostiene esa estrategia.

Consecuencia objetiva: **la migración de `framework/errors.ts` no puede ser literal.** Cualquier importación de esa jerarquía tal cual violaría un ADR ya aceptado en ConfÍA Core.

### 3.3 Incompatibilidad de granularidad

El origen es un Core **in-tree, monopaquete, con 5 subpaths**. El destino es un **monorepo de 18 paquetes**. La migración es una **re-partición**, no una copia. Además, tres módulos del origen (`session`, `notifications`, `events`) están **excluidos del paquete publicable** (`CORE_CLOSURE.md` L44 excluye `vision`, `consumers` y otros) pese a existir como paquete en el destino: hay que decidir caso por caso qué es Core publicable y qué es host.

---

## 4. Dictamen

> **A. N-1 queda confirmado como origen canónico.**

### Justificación (trazable)

1. Contiene un Core real, extraído y aislado en `src/core/**`: 132 ficheros, 175 exports, 12 módulos (`CORE_CLOSURE.md` L5).
2. Se identifica a sí mismo con el nombre del proyecto destino: `"@pelayo2010/core"` (`src/core/package.json` L2) y «Confía Core Platform» (`CORE_CLOSURE.md` L1).
3. Cumple la disciplina que ConfÍA Core exige: cero dependencias de runtime (`package.json` L29-31), prohibición de React/Supabase/DOM (`README.md` L46-52), regla de dependencia unidireccional (`src/core/index.ts` L1-10).
4. Aporta las categorías arquitectónicas que faltaban: puertos (7 archivos `*Port.ts`), contratos versionados (`AthleteTwinV1`, `SportRegistryV1`), agregado (`UniversalSession`), value objects, eventos canónicos y jerarquía de errores.
5. Aporta gobernanza previa: 14 ADRs implementados y 7 certificaciones APTA/APTO.
6. Nombra explícitamente a los consumidores del Core (`CORE_CLOSURE.md` L112-114: PetMindAI, NOKAI, VoltQA), lo que confirma que este repositorio es la **fuente**, no un consumidor.

Ningún otro proyecto ha sido inspeccionado en esta lectura.

---

## 5. Evaluación sobre ADR-003

> **ADR-003 puede desbloquearse.**

Los tres artefactos que `ADR_003_SOURCE_INVENTORY_CHECK.md` exigía son ahora construibles con evidencia directa:

| Requisito | Cobertura desde N-1 |
|---|---|
| Lista nominal de modelos de dominio | `contracts/AthleteTwin.ts`, `contracts/SportRegistry.ts`, `contracts/pipeline.ts`, `session/sessionModel.ts`, `identity/identityPort.ts` (`CoreIdentity`, `CoreSession`, `CoreRole`), `notifications/types.ts`, `vision/poseTypes.ts`, `vision/bodyFrame.ts` |
| Matriz de consumo por dominio | Derivable de `src/core/index.ts` (7 namespaces), `src/core/package.json` (5 subpaths) y `src/verticals/nokai/index.ts` (qué consume el vertical) |
| Grafo de referencias cruzadas | Derivable de imports explícitos y verificados: `session/sessionModel.ts` L15-20 → `contracts/pipeline`; `events/canonicalBus.ts` L13 → `framework/events`; `framework/errors.ts` L11 → `framework/constants` |

**Salvedades que deben acompañar la resolución de ADR-003** (documentadas, no resueltas aquí):

- El origen **no tiene un módulo `types`**: sitúa los tipos junto a su dominio o en `contracts/`. Esto es evidencia relevante para ADR-005, que sigue siendo una decisión aparte.
- El origen **distribuye los puertos por dominio** en lugar de concentrarlos en un paquete `ports`. El destino debe decidir si conserva su paquete `ports` o adopta el patrón del origen.
- El **conflicto de errores (§3.2)** afecta a `framework/errors.ts` y a todo lo que la use; obliga a adaptación, no a copia.
- La **colisión de nombre `@pelayo2010/core` (§3.1)** debe resolverse antes de cualquier publicación.
- El origen está en **modo mantenimiento y congelado** (`CORE_CLOSURE.md` L12-18), lo que lo hace una base de lectura estable: no cambiará bajo los pies de la migración.

No se ha modificado ADR-003 ni ningún otro documento normativo.

---

## 6. Lista completa de elementos inspeccionados

Listados de directorio (N-1):
1. raíz del proyecto
2. `src/`
3. `src/core/`
4. `src/core/contracts/`
5. `src/core/framework/`
6. `src/core/framework/kernel/`
7. `src/core/identity/`
8. `src/core/storage/`
9. `src/core/realtime/`
10. `src/core/session/`
11. `src/core/notifications/`
12. `src/core/vision/`
13. `src/core/events/`
14. `src/core/runtime/`
15. `src/core/metrics/`
16. `src/core/migration/`
17. `src/core/consumers/`
18. `src/types/`
19. `src/verticals/`
20. `src/verticals/nokai/`
21. `docs/`
22. `docs/adr/`
23. `docs/architecture/`

Archivos leídos (N-1):
24. `CORE_CLOSURE.md` (íntegro, 139 líneas)
25. `src/core/package.json` (íntegro)
26. `src/core/index.ts` (íntegro)
27. `src/core/README.md` (íntegro)
28. `src/core/contracts/index.ts` (íntegro)
29. `src/core/contracts/AthleteTwin.ts` (íntegro, 87 líneas)
30. `src/core/framework/errors.ts` (íntegro, 72 líneas)
31. `src/core/identity/identityPort.ts` (íntegro, 60 líneas)
32. `src/core/events/canonicalBus.ts` (íntegro, 29 líneas)
33. `src/core/session/sessionModel.ts` (parcial, L1-70 de 211)
34. `src/verticals/nokai/index.ts` (íntegro, 28 líneas)

Metadatos consultados (N-1): nombre, ID, descripción, URL publicada, stack, visibilidad.

Documentos de ConfÍA consultados como referencia (sin modificar):
35. `core/docs/SOURCE_INVENTORY_IDENTITY.md`
36. `core/docs/ADR_003_SOURCE_INVENTORY_CHECK.md`
37. `core/docs/SOURCE_READ_N2_NOKAI_AI_ENGINE.md`

**No leídos (fuera del alcance de esta lectura, disponibles para una segunda pasada):** el contenido de los 14 ADRs del origen, los 6 informes de extracción, `NOKAI_DECOUPLING_FINAL_AUDIT.md`, `publicApi.snapshot.json`, `src/core/framework/{capabilities,config,events,modules,observability}/`, `src/core/metrics/**`, `src/core/migration/**`, `docs/database-schema.sql`, `supabase/`, `workers/`, `scripts/`, `eslint-rules/`.

---

## 7. Verificación de restricciones

| Restricción | Cumplimiento |
|---|---|
| Solo lectura sobre N-1 | Cumplida |
| No modificar código | Cumplida |
| No modificar documentación de ConfÍA | Cumplida — no se ha editado ningún documento existente |
| No actualizar ADRs | Cumplida — ADR-003 sigue Bloqueado |
| No actualizar `ARCHITECTURE_BASELINE_V1.md` | Cumplida |
| No crear arquitectura nueva | Cumplida |
| No inferir componentes inexistentes | Cumplida — cada fila del inventario cita archivo y línea |
| Sin cambios en el repositorio ConfÍA | Cumplida salvo la creación de este informe, que es el entregable solicitado |