# SOURCE_INVENTORY_IDENTITY.md — Inventario de origen del bloque de identidad

> **Rango normativo:** Evidencia (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Estado del documento:** Informativo / evidencial. **No** es normativo y **no** resuelve ningún ADR.
- **Fecha del barrido:** 2026-07-27
- **Alcance del barrido:** repositorio de ConfÍA Core **únicamente** (raíz del proyecto actual).
- **Fuente de origen leída (Nokai):** **ninguna**. Ver §7.
- **Resultado:** inventario **vacío de contenido de dominio**. Se documenta el estado real, no un diseño.
- **Cambios:** ninguno fuera de este archivo. No se ha tocado código, ADRs ni la baseline.

> Regla aplicada en todo el documento: cada afirmación remite a un archivo concreto
> del repositorio. Todo dato no demostrable desde el repositorio se marca
> **No verificable**. No se ha rellenado ningún hueco por inferencia.

---

## 1. Método

| # | Comprobación ejecutada | Comando / evidencia | Resultado |
| --- | --- | --- | --- |
| M-1 | Listado de paquetes del Core | `ls core/packages` | 18 directorios |
| M-2 | Contenido de la superficie pública de cada paquete | `cat core/packages/*/src/index.ts` | 18 archivos, todos `export {};` con comentario de cabecera |
| M-3 | Dependencias declaradas por paquete | `core/packages/*/package.json` | 18/18 sin `dependencies` ni `devDependencies` |
| M-4 | Grafo de compilación | `core/tsconfig.json` | 18 `references`, ninguna referencia entre paquetes |
| M-5 | Tipos declarados en la app anfitriona | `rg "export (interface\|type) " src` | 8 declaraciones, todas de UI (`button`, `badge`, `chart`, `routeTree.gen.ts`) |
| M-6 | Búsqueda de artefactos de dominio | `ls src/lib src/hooks src/components` | sólo utilidades de UI/errores y 46 componentes `ui/` |
| M-7 | Informe previo de inventario de tipos | `core/docs/MIGRATION_TYPES_REPORT.md` | resultado "sin tipos migrables" |

Nada de lo anterior es interpretativo: es el volcado literal del repositorio.

---

## 2. Inventario por categoría solicitada

Estados usados: **existente** · **parcial** · **vacío** · **pendiente** · **No verificable**.

| # | Categoría solicitada | Elementos encontrados | Evidencia (archivo exacto) | Estado | Confianza |
| --- | --- | --- | --- | --- | --- |
| C-01 | Paquetes | 18 (`adapters`, `authentication`, `authorization`, `config`, `event-bus`, `identity`, `kernel`, `metrics`, `notifications`, `observability`, `ports`, `realtime`, `relationship-authorization`, `runtime`, `session`, `storage`, `types`, `vision`) | `core/packages/*/package.json`, `core/package.json` (`workspaces: ["packages/*"]`) | **existente** | Alta |
| C-02 | Módulos (superficie pública) | 18 `src/index.ts`, todos `export {};` | `core/packages/*/src/index.ts` | **vacío** | Alta |
| C-03 | Dominios (como contenedor físico) | 5 del bloque identidad: `identity`, `authentication`, `authorization`, `relationship-authorization`, `session` | directorios homónimos en `core/packages/` | **vacío** (existe el contenedor, no el contenido) | Alta |
| C-04 | Bounded contexts | 0 declarados en código | — | **No verificable** desde el repo | — |
| C-05 | Entidades | 0 | `core/packages/*/src/index.ts` (sin declaraciones) | **vacío** | Alta |
| C-06 | Value objects | 0 | ídem | **vacío** | Alta |
| C-07 | Agregados | 0 | ídem | **vacío** | Alta |
| C-08 | Servicios de dominio | 0 | ídem | **vacío** | Alta |
| C-09 | Contratos (DTOs versionados) | 0. El paquete `contracts` **no existe** | `ls core/packages` (sin `contracts`); `core/docs/adr/ADR-001-paquete-contracts.md` (creación diferida) | **pendiente** (por disparador de ADR-001) | Alta |
| C-10 | DTOs | 0 | ídem C-05 | **vacío** | Alta |
| C-11 | Puertos | 0 declarados; existe el contenedor `@pelayo2010/ports` | `core/packages/ports/src/index.ts` | **vacío** | Alta |
| C-12 | Adapters | 0 declarados; existe el contenedor `@pelayo2010/adapters` | `core/packages/adapters/src/index.ts` | **vacío** | Alta |
| C-13 | Eventos | 0 declarados; existe el contenedor `@pelayo2010/event-bus` | `core/packages/event-bus/src/index.ts` | **vacío** | Alta |
| C-14 | Relaciones entre paquetes | 0 dependencias declaradas; 0 referencias cruzadas de TypeScript | `core/packages/*/package.json` (sin `dependencies`); `core/tsconfig.json` (18 `references` desde la raíz, ninguna entre paquetes) | **vacío** | Alta |
| C-15 | Tipos en la app anfitriona | 8 declaraciones, todas de UI | `src/components/ui/button.tsx`, `badge.tsx`, `chart.tsx`, `src/routeTree.gen.ts` | **existente pero fuera de alcance** (acopladas a React/Radix) | Alta |
| C-16 | Errores del Core | 0 declarados. La forma está decidida, no implementada | `core/docs/adr/ADR-004-errores-del-core.md` (Aceptado) vs `core/packages/types/src/index.ts` (vacío) | **pendiente** | Alta |
| C-17 | Dependencias externas de runtime del Core | 0 | `core/packages/*/package.json`; `core/package.json` (sólo `typescript`, `eslint`, `prettier` como devDeps) | **existente (cero, verificado)** | Alta |

---

## 3. Matriz de trazabilidad afirmación → archivo

| Ref. | Afirmación | Archivo verificable | Cómo comprobarlo |
| --- | --- | --- | --- |
| T-01 | Existen exactamente 18 paquetes en el Core | `core/packages/` | `ls core/packages \| wc -l` → 18 |
| T-02 | Ningún paquete exporta nada | `core/packages/*/src/index.ts` | `grep -L "export {}" core/packages/*/src/index.ts` → sin resultados |
| T-03 | Ningún paquete depende de otro | `core/packages/*/package.json` | ausencia del campo `dependencies` en los 18 |
| T-04 | El grafo de compilación no tiene aristas entre paquetes | `core/tsconfig.json`, `core/packages/*/tsconfig.json` | los `tsconfig` de paquete sólo hacen `extends` de `tsconfig.base.json`; no declaran `references` |
| T-05 | Los cinco dominios de identidad son contenedores vacíos | `core/packages/{identity,authentication,authorization,relationship-authorization,session}/src/index.ts` | contenido idéntico: comentario + `export {};` |
| T-06 | Los READMEs de paquete declaran el estado "sin código" | `core/packages/identity/README.md` (y homólogos) | texto: "contenedor preparado, sin código" |
| T-07 | La app anfitriona no contiene tipos de dominio | `src/lib/`, `src/hooks/`, `src/components/ui/` | `src/lib` = 4 utilidades (errores, `utils.ts`); `src/hooks` = `use-mobile.tsx`; `ui/` = 46 componentes Radix |
| T-08 | Ya se auditó `src/` sin resultado migrable | `core/docs/MIGRATION_TYPES_REPORT.md` | conclusión "no se migraron tipos" |
| T-09 | El Core tiene cero dependencias externas de runtime | `core/package.json`, `core/packages/*/package.json` | sólo devDeps de tooling en la raíz |
| T-10 | No existe el paquete `contracts` | `ls core/packages` | ausente |
| T-11 | No existe ningún volcado, export o snapshot del origen Nokai | raíz del repositorio | no hay directorio de exportación ni archivos de origen |

---

## 4. Lo que NO existe (declaración explícita)

Elementos requeridos por `ADR_003_SOURCE_INVENTORY_CHECK.md` §4 y su estado real:

| Ref. | Dato requerido | Estado en este repositorio |
| --- | --- | --- |
| I-1 | Lista nominal de modelos de los cinco dominios de identidad | **No existe.** Cero declaraciones en `core/packages/*/src/index.ts` |
| I-2 | Matriz modelo × dominio consumidor | **No existe.** Sin modelos no hay matriz posible |
| I-3 | Grafo de referencias cruzadas entre dominios | **No existe.** Verificado: cero dependencias y cero referencias (T-03, T-04) |
| I-4 | Marcado de acoplamiento por modelo (React / Supabase / UI / API) | **No existe** para modelos de dominio. Sólo consta el acoplamiento de los tipos de UI de `src/` (C-15) |
| I-5 | Marcado de si el modelo cruza proceso / red / persistencia | **No existe** |
| I-6 | Dominio raíz del que dependen los demás | **No verificable.** El grafo observado está vacío, lo que no permite afirmar ni negar jerarquía en origen |

Advertencia de lectura: la ausencia de aristas en este repositorio **no** significa
que los dominios de origen estén desacoplados. Significa que aquí no hay código.
Confundir ambas cosas sería exactamente la inferencia prohibida por el encargo.

---

## 5. Cobertura conseguida

| Ámbito | Cobertura | Comentario |
| --- | --- | --- |
| Estructura física del Core | **100 %** | 18 paquetes, configuración, grafo de compilación y dependencias verificados uno a uno |
| App anfitriona (`src/`) | **100 %** | Barrido completo; sólo UI y utilidades |
| Corpus documental (`core/docs/`) | **100 %** | 13 documentos + 7 ADR revisados en pasos anteriores |
| Modelos de dominio de identidad | **0 %** | No hay ninguna fuente de origen en este repositorio |
| Contratos, DTOs, eventos, puertos y adapters reales | **0 %** | Contenedores vacíos |

Cobertura efectiva a efectos de ADR-003: **0 %**. El barrido es exhaustivo; el
conjunto inventariable es vacío.

---

## 6. Evaluación contra los criterios mínimos de `ADR_003_SOURCE_INVENTORY_CHECK.md` §5

| # | Criterio mínimo | ¿Cumplido? | Motivo |
| --- | --- | --- | --- |
| 1 | Trazabilidad de cada entrada a ruta y archivo exactos | **Sí** | Matriz §3; cada afirmación es reproducible con un comando |
| 2 | Cobertura completa de los cinco dominios con sus modelos | **No** | Los cinco directorios existen y están vacíos: hay cobertura del contenedor, no del contenido |
| 3 | Tabla por modelo (nombre, declarante, consumidores, acoplamiento, frontera, veredicto) | **No** | Cero modelos; la tabla sería vacía |
| 4 | Matriz de solapamiento dominio × dominio | **No** | Sin modelos no hay solapamiento medible |
| 5 | Grafo de referencias observado, con declaración de ciclos | **Parcial** | El grafo del repositorio está observado y verificado sin ciclos (T-03, T-04), pero **no es el grafo de origen**, que es el que ADR-003 necesita |
| 6 | Fecha y revisión/commit del origen leído | **No** | No se ha leído ningún origen; no hay revisión que citar |
| 7 | Declaración de exhaustividad (qué se revisó y qué quedó fuera) | **Sí** | §1 y §5 |

**Cumplidos: 2 de 7 (1 y 7), más el criterio 5 en su parte local.**
Los criterios 2, 3, 4 y 6 —los que discriminan entre las alternativas A, B, C y D
de ADR-003— siguen sin cumplirse.

---

## 7. Por qué el inventario está vacío: causa verificable

`ADR-006` fue **aceptada** (alternativa A: acceso de sólo lectura al origen) el
2026-07-27 — evidencia: `core/docs/adr/ADR-006-acceso-al-origen-nokai.md` y
`core/docs/ADR_DECISION_REPORT_ADR-006.md`. Lo aceptado fue la **modalidad de
acceso**, no una lectura consumada. Este repositorio no contiene ningún
artefacto procedente de Nokai: sólo menciones narrativas en
`core/README.md`, `core/CORE_BOOTSTRAP_PLAN.md`, los READMEs de paquete y
`src/routes/index.tsx`.

Hecho adicional verificado durante este barrido, registrado sin interpretarlo:
en el workspace del propietario existen proyectos legibles cuyo nombre contiene
"Nokai" (entre ellos `Nokai Project`, `Nokai AI Engine`, `Nokai-shop`). **No se
ha leído el contenido de ninguno de ellos en esta tarea**, porque el encargo
limita el barrido a este repositorio. Cuál de ellos es —si alguno— el origen
canónico del Core validado es **No verificable** desde aquí y debe designarlo el
Propietario de la arquitectura.

---

## 8. Conclusión

Este documento **no** satisface los criterios mínimos para desbloquear ADR-003.
Es un inventario **honesto y trazable del estado actual**, y ese estado es: el
Core es un armazón de 18 paquetes vacíos, sin modelos, sin puertos, sin
contratos, sin eventos y sin relaciones.

**ADR-003 debe permanecer bloqueado.** No se ha modificado ADR-003 ni ningún
otro documento normativo.

**Siguiente entregable necesario:** designación expresa del repositorio de origen
canónico de Nokai y ejecución de la lectura de sólo lectura aprobada en ADR-006,
para producir una revisión 2 de este mismo documento con los criterios 2, 3, 4 y
6 cubiertos.
