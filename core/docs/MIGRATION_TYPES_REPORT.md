# MIGRATION_TYPES_REPORT.md — @pelayo2010/types

> **Rango normativo:** Evidencia histórica de migración (no normativo) · **Estado:** Vigente, resultado «sin migración» · **Registro:** `DOCUMENT_REGISTRY.md`

Primera migración real de ConfÍA Core. Estrategia de riesgo mínimo: extraer
únicamente tipos compartidos puros, sin mover lógica ni cambiar comportamiento.

## 1. Resultado

El paquete `@pelayo2010/types` queda **creado y operativo** dentro del monorepo
(workspace `core/packages/*`, referenciado en `core/tsconfig.json`), pero
**sin tipos migrados**: en el repositorio actual no existe ningún tipo que
cumpla los criterios de extracción.

Motivo: este repositorio contiene el contenedor de ConfÍA Core más una
aplicación TanStack Start mínima. El Core ya extraído y validado vive en
**Nokai**, y las restricciones del sprint prohíben modificar Nokai, Bipolar
Tracking, PetMindAI y cualquier otra vertical. Por tanto no hay origen
disponible desde el que trasladar tipos sin salir del alcance permitido.

## 2. Tipos migrados

Ninguno.

`core/packages/types/src/index.ts` expone `export {}` y las reglas del paquete
quedan fijadas en su README.

## 3. Tipos descartados y motivo

Inventario completo de declaraciones de tipo encontradas en `src/`
(`routeTree.gen.ts` excluido por ser generado):

| Tipo | Archivo | Motivo del descarte |
| --- | --- | --- |
| `ServerEntry` | `src/server.ts` | Acoplado al entry SSR de TanStack Start; no reutilizable |
| `SitemapEntry` | `src/routes/sitemap[.]xml.ts` | Local a una ruta; no compartido |
| `LovableErrorOptions`, `LovableEvents`, `Window` (augment) | `src/lib/lovable-error-reporting.ts` | Depende de globals del navegador y de la plataforma de preview |
| `PaginationLinkProps` | `src/components/ui/pagination.tsx` | Depende de React y de props de UI |
| `FormFieldContextValue`, `FormItemContextValue` | `src/components/ui/form.tsx` | Depende de React y de `react-hook-form` |
| `ToasterProps` | `src/components/ui/sonner.tsx` | Depende de React y de `sonner` |
| `ChartConfig`, `ChartContextProps` | `src/components/ui/chart.tsx` | Depende de React y de `recharts` |
| `SheetContentProps` | `src/components/ui/sheet.tsx` | Depende de Radix UI |
| `CarouselApi`, `CarouselOptions`, `CarouselPlugin`, `CarouselProps`, `CarouselContextProps` | `src/components/ui/carousel.tsx` | Depende de `embla-carousel-react` y React |
| `ButtonProps` | `src/components/ui/button.tsx` | Depende de React y `class-variance-authority` |
| `BadgeProps` | `src/components/ui/badge.tsx` | Depende de React y `class-variance-authority` |
| `SidebarContextProps` | `src/components/ui/sidebar.tsx` | Depende de React |

No se encontró ningún tipo de dominio (modelos de negocio, identificadores,
contratos de datos) candidato a extracción.

## 4. Dependencias detectadas

- Todas las declaraciones existentes dependen de al menos uno de: React, Radix
  UI, librerías de componentes, o el runtime del framework.
- `@pelayo2010/types` no declara ninguna dependencia (ni runtime ni de tipos), tal
  y como exige su rol de paquete hoja.
- Dirección de dependencia prevista: `@pelayo2010/types` no depende de ningún otro
  paquete del Core; el resto podrá depender de él.

## 5. Imports actualizados

Ninguno. Al no migrarse tipos, no hay ningún import que reapuntar.

## 6. Archivos afectados

- `core/packages/types/package.json` (nuevo)
- `core/packages/types/tsconfig.json` (nuevo)
- `core/packages/types/src/index.ts` (nuevo)
- `core/packages/types/README.md` (nuevo)
- `core/packages/types/tests/` (nuevo, vacío)
- `core/tsconfig.json` (añadida la referencia a `packages/types`)
- `core/docs/MIGRATION_TYPES_REPORT.md` (este informe)

No se ha eliminado ni modificado código existente de la aplicación.

## 7. Incidencias encontradas

1. **Origen ausente.** El código fuente del Core validado está en Nokai, fuera
   de este repositorio y fuera del alcance modificable. La migración literal no
   puede ejecutarse desde aquí sin acceso a ese origen.
2. **Duda arquitectónica (migración detenida, sin decisión tomada).** El plan de
   arranque (`CORE_BOOTSTRAP_PLAN.md`) no contempla `types` entre los 17
   paquetes: los contratos se ubicaban en `@pelayo2010/ports`. Definir si
   `@pelayo2010/types` sustituye, complementa o queda por debajo de `ports` es una
   decisión de diseño; se documenta en lugar de resolverse.
3. Sin dependencias circulares detectadas.

## 8. Riesgos

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Solapamiento `@pelayo2010/types` / `@pelayo2010/ports` | Dos fuentes de verdad para contratos | Resolver la incidencia 2 antes de trasladar tipos |
| Inventar tipos para "llenar" el paquete | Divergencia con lo validado en Nokai | Paquete vacío hasta que exista origen real |
| Arrastrar tipos con dependencias ocultas (React, Supabase) | Contamina un paquete que debe ser hoja | Regla de cero dependencias fijada en el README |
| Renombrados durante el traslado | Breaking change silencioso | Traslado literal de nombres y API pública |

## 9. Posibles siguientes candidatos

1. Resolver la ubicación canónica de los tipos (`types` vs `ports`).
2. Habilitar el acceso al origen (Nokai) en modo sólo lectura para el traslado.
3. `@pelayo2010/errors` — jerarquía de errores compartida, sin dependencias.
4. `@pelayo2010/utils` — utilidades puras, tras `errors`.

## 10. Validaciones ejecutadas

- `typecheck` del monorepo Core (`tsc -b`)
- `lint`
- `tests`
- `build` de la aplicación

Sin errores nuevos.