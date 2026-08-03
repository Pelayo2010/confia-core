# Lectura autorizada ADR-006 — Candidato N-2 «Nokai AI Engine»

> **Rango normativo:** Evidencia de origen (no normativo) · **Estado:** Vigente — candidato descartado · **Registro:** `DOCUMENT_REGISTRY.md`

Modalidad: lectura de solo lectura (Alternativa A de ADR-006).
Alcance: repositorio `Nokai AI Engine` (ID `3b08790e-5e54-454f-9282-7b9be61d13b1`, stack `vite_react_shadcn_ts_2026-01-16`).
Estado del repositorio ConfÍA: sin cambios en código, ADRs, índices ni baseline. Este documento es el único entregable.

---

## 1. Informe de lectura

### 1.1 Estructura física observada (raíz)

`.lovable/`, `docs/`, `public/`, `scripts/`, `src/`, `supabase/`, `.env`, `README.md`, `bun.lock`, `bun.lockb`, `components.json`, `eslint.config.js`, `index.html`, `package.json`, `package-lock.json`, `playwright-fixture.ts`, `playwright.config.ts`, `postcss.config.js`, `tailwind.config.ts`, `tsconfig*.json`, `vite.config.ts`, `vitest.config.ts`.

Evidencia clave: **no existe `packages/`, `core/`, `domain/`, `application/`, `infrastructure/`, `contracts/`, `ports/` ni ningún workspace de paquetes.** El repositorio es una aplicación única (single-package).

### 1.2 `package.json`

- `"name": "vite_react_shadcn_ts"`, `"version": "0.0.0"`, `"private": true`.
- Sin campo `workspaces`, sin `exports`, sin subpaquetes publicables.
- Dependencias: React 18, react-router-dom, Radix UI (28 paquetes), `@supabase/supabase-js`, `@tanstack/react-query`, framer-motion, leaflet, recharts, `zod ^3.25.76`.
- Conclusión trazable: **no hay separación entre dominio y framework**; todo el árbol de dependencias es de presentación e infraestructura.

### 1.3 `src/`

`assets/`, `components/`, `hooks/`, `integrations/`, `lib/`, `pages/`, `test/`, `App.tsx`, `main.tsx`, `index.css`, `App.css`, `vite-env.d.ts`.

- `src/pages/` — 40 páginas React (`AIDashboard.tsx`, `GymDashboard.tsx`, `WorldLeague.tsx`, `Seasons.tsx`, `Seo*Page.tsx`, …) más `admin/`.
- `src/components/` — 16 componentes + `landing/` + `ui/` (shadcn).
- `src/hooks/` — 12 hooks, todos React (`useEventStream.ts`, `useGrowthLoop.ts`, `useContentPipeline.ts`, `useSimulation.ts`, `useAuth.tsx`, …).
- `src/lib/` — únicamente `guides.ts`, `roleRedirect.ts`, `utils.ts`.
- `src/integrations/supabase/` — `client.ts`, `types.ts` (tipos generados de la base de datos).

No existe ningún directorio de modelo de dominio en `src/`.

### 1.4 Evidencia puntual leída

**`src/hooks/useEventStream.ts`** — es el punto más cercano a «eventos de dominio» del repositorio, y demuestra lo contrario:

- L5: `export type AiEvent = Tables<"ai_events"> & { ai_reaction_logs?: Tables<"ai_reaction_logs">[] }` → el «evento» es un **row de tabla Supabase**, no un contrato de dominio.
- L16-23: el catálogo de tipos de evento (`gym_joined`, `fighter_registered`, `fight_recorded`, `competition_created`, `competition_finished`, `ranking_updated`) es un `Record<string,string>` de **etiquetas de UI en inglés**, local a un hook de React; no un tipo unión ni un contrato versionado.
- L48-52, L86-102: acceso directo a `supabase.from("ai_events")` y a `postgres_changes` desde el hook → acoplamiento directo UI↔infraestructura, sin puerto intermedio.

**`src/lib/roleRedirect.ts`** — única regla que podría considerarse «de dominio» (roles `admin`, `gym_owner`, `gym_admin`, `ai_manager`, `social_manager`, viewer), pero está expresada como `string[]` y devuelve **rutas de la aplicación** (`/admin`, `/gym-dashboard`, …). Es lógica de navegación, no un modelo de autorización.

### 1.5 `supabase/`

- `migrations/` — 32 migraciones SQL (todas del 2026-03-10). El esquema relacional es el **único lugar donde reside estructura de datos estable**.
- `functions/` — 16 edge functions: `ai-events`, `auto-scheduler`, `content-manager`, `content-multiply`, `content-publish-worker`, `create-video-job`, `crm-analytics`, `fight-highlight`, `generate-blog-article`, `generate-content`, `mcp`, `sitemap`, `tiktok-metrics`, `tiktok-publish`, `video-render-worker`, `viral-detector`.
- `config.toml`.

### 1.6 `docs/`

Tres archivos, todos sobre MCP: `mcp-phase1-validation.md`, `mcp-phase2-plan.md`, `mcp-security-audit.md`. **No hay documentación de dominio, glosario, ni definición de bounded contexts.**

---

## 2. Inventario verificable

Estados: `existente` / `parcial` / `vacío` (= no encontrado en el repositorio).

| Categoría | Estado | Archivo / ubicación | Evidencia | Confianza |
|---|---|---|---|---|
| Bounded contexts | **vacío** | — | No existe ningún directorio, manifiesto ni documento que delimite contextos. `src/` se organiza por tipo técnico (pages/components/hooks). | Alta |
| Dominios (explícitos) | **vacío** | — | Sin `domain/`, sin módulos por dominio. | Alta |
| Dominios (implícitos, no formalizados) | **parcial** | `src/pages/*`, `supabase/functions/*` | Se infieren áreas temáticas: gimnasios, luchadores, combates, rankings/temporadas, contenido/social, IA. Son agrupaciones de páginas y funciones, no dominios modelados. | Media |
| Entidades | **vacío** | — | No hay clases ni tipos de entidad con identidad. Lo más próximo son filas: `Tables<"ai_events">`, `Tables<"ai_reaction_logs">` (`src/integrations/supabase/types.ts`, generado). | Alta |
| Value objects | **vacío** | — | Ninguna encapsulación de valor; se usan `string`, `Record<string, unknown>` (p.ej. `useEventStream.ts` L28). | Alta |
| Agregados | **vacío** | — | Sin raíces de agregado ni invariantes agrupadas. | Alta |
| Servicios de dominio | **vacío** | — | `src/lib/` contiene solo `guides.ts`, `roleRedirect.ts`, `utils.ts`. Ninguno es servicio de dominio. | Alta |
| Puertos (interfaces de frontera) | **vacío** | — | Los hooks llaman a `supabase` directamente (`useEventStream.ts` L48, L86). No hay interfaz intermedia. | Alta |
| Adapters | **parcial** | `src/integrations/supabase/client.ts`, `supabase/functions/*` | Existe infraestructura real, pero no implementa ningún puerto: es acceso directo, no adaptador de una abstracción. | Alta |
| DTOs | **parcial** | `src/hooks/useEventStream.ts` L9-14 (`EventStreamLog`) | Estructura de transferencia local a un hook de UI, no compartida ni versionada. | Alta |
| Eventos | **parcial** | tabla `ai_events`; `useEventStream.ts` L16-23; `supabase/functions/ai-events/` | Existe un stream de eventos persistido, pero su tipo es `string` libre y su catálogo son etiquetas de UI. Sin esquema de evento ni versión. | Alta |
| Contratos | **vacío** | — | No hay `contracts/`, ni esquemas compartidos, ni OpenAPI/JSON-Schema. `zod` está en dependencias pero no se observó uso de contrato compartido en los archivos leídos. | Media-Alta |
| Paquetes | **vacío** | `package.json` | Un único paquete privado `vite_react_shadcn_ts@0.0.0`, sin `workspaces` ni `exports`. | Alta |
| Módulos | **existente (técnicos)** | `src/pages` (40), `src/components` (16 + `landing/` + `ui/`), `src/hooks` (12), `src/lib` (3), `supabase/functions` (16) | Modularidad por rol técnico, no por dominio. | Alta |
| Relaciones entre elementos | **existente (acoplamiento directo)** | `useEventStream.ts` L2-3, L48-52 | Cadena observada: página → hook → cliente Supabase → tabla. Sin capa intermedia en ningún punto. | Alta |

**Resumen cuantitativo:** de las 14 categorías de dominio solicitadas, **0 existentes**, **5 parciales** (dominios implícitos, adapters, DTOs, eventos, módulos técnicos), **9 vacías**.

---

## 3. Matriz de correspondencia con `SOURCE_INVENTORY_IDENTITY.md`

`SOURCE_INVENTORY_IDENTITY.md` documenta: 18 paquetes de ConfÍA Core físicamente creados con puntos de entrada vacíos (`export {};`), sin dependencias entre sí, y una app anfitriona cuyos únicos tipos están acoplados a React/Radix.

| Eje | ConfÍA Core (`SOURCE_INVENTORY_IDENTITY.md`) | N-2 Nokai AI Engine | Correspondencia |
|---|---|---|---|
| Unidad de organización | 18 paquetes (`core/packages/*`) | 1 paquete único, sin workspaces | **Incompatibilidad estructural** |
| Contenido de dominio | Vacío (`export {};`) | Vacío (no existe capa de dominio) | **Coincidente: ambos vacíos** — N-2 no aporta el contenido faltante |
| Puertos | Paquete `ports` existe, vacío | No existe el concepto | **Ausente en origen** |
| Adapters | Paquete `adapters` existe, vacío | Infraestructura Supabase directa, sin puertos | **Conflicto de identidad**: «adapter» significa cosas distintas |
| Contratos / DTOs | `contracts` reservado y no creado (ADR-001) | DTOs locales de UI; sin contratos | **Ausente en origen** |
| Errores | `CoreError` serializable + `Result<T,E>` (ADR-004) | Manejo por `console.error` y `error` de Supabase (`useEventStream.ts` L54-57) | **Incompatible** con la política aceptada |
| Validación runtime | Obligatoria en frontera, cero deps en niveles 1-2 (ADR-002) | `zod` como dependencia de app; sin frontera formalizada | **Ausente en origen** |
| Tipos compartidos | `types` como hoja pura, 0 dependencias | Tipos generados de la base de datos, acoplados a Supabase | **Conflicto de identidad** |
| Acoplamiento prohibido | React / Supabase prohibidos en Core | React y Supabase presentes en cada capa leída | **Incompatibilidad estructural** |

**Elementos nuevos aportados por N-2:** un esquema relacional real (32 migraciones), un stream de eventos persistido y un catálogo informal de 6 tipos de evento. Son señales útiles de vocabulario, **no** modelos de dominio migrables.

**Elementos ausentes (los que ADR-003 necesita):** lista nominal de modelos de dominio, matriz de consumo por dominio y grafo de referencias cruzadas. Ninguno es construible a partir de N-2 sin diseñarlo de nuevo — lo que las restricciones prohíben expresamente.

---

## 4. Dictamen

> **B. N-2 queda descartado como origen canónico.**

### Justificación objetiva (trazable)

1. **No existe capa de dominio.** El árbol `src/` se organiza por rol técnico (`pages`, `components`, `hooks`, `lib`, `integrations`); no hay `domain/`, `application/`, `ports/` ni equivalente.
2. **No existe organización en paquetes.** `package.json` L2-4: paquete único `vite_react_shadcn_ts@0.0.0`, sin `workspaces` ni `exports`. Un origen canónico de Core debe poder ceder unidades identificables; aquí no las hay.
3. **El modelo real vive en la base de datos, no en el código.** Los «tipos de dominio» son `Tables<...>` generados (`src/integrations/supabase/types.ts`), es decir, esquema de infraestructura. Migrarlos violaría la regla de acoplamiento cero de `@pelayo2010/types`.
4. **Los eventos no son contratos.** `useEventStream.ts` L16-23: el catálogo de eventos es un mapa de etiquetas de UI dentro de un hook de React, con `event_type: string` libre. No hay esquema, ni versión, ni productor/consumidor declarados — precisamente el disparador que ADR-001 exige.
5. **No hay frontera formalizada.** `useEventStream.ts` L48 y L86: la UI consulta y se suscribe a Supabase directamente. Sin puertos, ADR-003 no tiene nada que clasificar.
6. **Documentación de dominio inexistente.** `docs/` contiene únicamente tres documentos sobre MCP.

Aceptar N-2 como origen canónico obligaría a **diseñar** el modelo de dominio en lugar de **leerlo**, lo que contradice tanto ADR-006 (lectura de un origen existente) como la restricción «no interpretar comportamientos no demostrables».

### Trabajo detenido

Conforme al punto 6 de la metodología, la inspección se detiene aquí. **No se ha inspeccionado ningún otro proyecto.**

### Siguiente candidato recomendado (sin iniciar su lectura)

**N-1 — `Nokai-shop`**, cuya descripción de sistema es literalmente `nokai-app-core`. Es el único candidato del inventario previo cuyo metadato apunta a un *core* de aplicación y no a una vertical de producto; además el plan de migración original de ConfÍA Core nombra a Nokai (el producto principal) como origen del Core validado, no al motor de IA.

Candidato de reserva: **N-3 — `Confía CMD Apos`**, por proximidad nominal con ConfÍA, únicamente si N-1 también se descarta.

No se emite evaluación de desbloqueo de ADR-003: el punto 7 de la metodología solo aplica en caso de confirmación. **ADR-003 permanece bloqueado** por ausencia de origen canónico designado y verificado.

---

## 5. Archivos y rutas inspeccionados

Listados de directorio (N-2):
1. raíz del proyecto
2. `src/`
3. `src/lib/`
4. `src/pages/`
5. `src/components/`
6. `src/hooks/`
7. `src/integrations/`
8. `src/integrations/supabase/`
9. `docs/`
10. `supabase/`
11. `supabase/functions/`
12. `supabase/migrations/`

Archivos leídos íntegramente (N-2):
13. `package.json`
14. `src/hooks/useEventStream.ts`
15. `src/lib/roleRedirect.ts`

Metadatos consultados (N-2): nombre, ID, descripción, URL publicada, stack, visibilidad.

Documentos de ConfÍA consultados como referencia (sin modificar):
16. `core/docs/SOURCE_INVENTORY_IDENTITY.md`
17. `core/docs/ADR_003_SOURCE_INVENTORY_CHECK.md`

---

## 6. Verificación de restricciones

| Restricción | Cumplimiento |
|---|---|
| Solo lectura sobre N-2 | Cumplida — únicamente listados y lecturas |
| No modificar código | Cumplida |
| No actualizar ADRs | Cumplida — ADR-003 sigue Bloqueado, sin edición |
| No modificar índices | Cumplida |
| No modificar baseline | Cumplida |
| No crear arquitectura nueva | Cumplida |
| No interpretar lo no demostrable | Cumplida — inferencias marcadas con confianza Media |
| Sin cambios en el repositorio ConfÍA | Cumplida salvo la creación de este informe, que es el entregable solicitado |