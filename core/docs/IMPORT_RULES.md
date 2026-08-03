# IMPORT_RULES.md — Reglas de importación verificables de ConfÍA Core

> **Rango normativo:** Normativo (redacción verificable de `CORE_PACKAGE_ARCHITECTURE.md` §3-§4) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Criterio Freeze cubierto:** F-11 · **Hallazgo que cierra:** M-05
- **Alcance:** reformular en términos comprobables las reglas ya vigentes. **No
  crea, no amplía ni deroga ninguna regla**; no modifica código ni configuración.
  Ante cualquier duda de fondo prevalecen las ADR aceptadas y
  `CORE_PACKAGE_ARCHITECTURE.md` §3.

---

## 1. Definiciones operativas

| Término | Definición verificable |
| --- | --- |
| Paquete del Core | Directorio bajo `core/packages/<nombre>` con `package.json` cuyo `name` es `@pelayo2010/<nombre>` |
| Superficie pública **de código** | El fichero `core/packages/<nombre>/src/index.ts`: único fichero del paquete que puede exportar símbolos. Rigen R-6 (sin deep imports) y R-9 |
| Punto de entrada **publicado** | Los artefactos `dist/index.js` y `dist/index.d.ts`, emitidos exclusivamente desde la superficie pública de código. Son el **único valor de `exports`** en `package.json` |
| App anfitriona | Todo el código bajo `src/` en la raíz del repositorio |
| Import interno | Especificador que empieza por `.` o `..` |
| Import de paquete Core | Especificador que empieza por `@pelayo2010/` |

> **Nota (enmienda B-1, 2026-07-28).** La distinción no relaja ninguna regla: la
> superficie pública sigue siendo un único `src/index.ts` por paquete, y `exports` sigue
> teniendo un único punto de entrada. Sólo separa *qué código es público* de *qué
> artefacto se publica*, requisito de la distribución como librería (ADR-007). Publicar
> `src/index.ts` produce `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` en el consumidor.
> Ninguna regla R-1…R-10 cambia; ninguna ADR se altera.

## 2. Reglas

Cada regla se enuncia como condición comprobable sobre un especificador de import.

| ID | Regla | Comprobación mecánica |
| --- | --- | --- |
| R-1 | Un fichero de `packages/<A>/**` sólo puede importar `@pelayo2010/<B>` si la celda (A→B) de la matriz de `CORE_PACKAGE_ARCHITECTURE.md` §3 es ✓ | lista de pares permitidos + regla de lint P-1 |
| R-2 | Ningún fichero de `packages/**` puede importar `@pelayo2010/adapters` | prohibición literal del especificador |
| R-3 | `packages/types/**` no puede contener **ningún** import: ni `@pelayo2010/*`, ni paquete externo, ni relativo fuera de su propio `src/` | cero especificadores no relativos; relativos limitados a `packages/types/src/` |
| R-4 | `packages/ports/**` no puede importar paquetes externos (`dependencies` de `ports` debe estar vacío) | `package.json` de `ports` sin `dependencies` |
| R-5 | Ningún fichero de `packages/**` puede importar `react`, `react-dom`, `@radix-ui/*`, `@tanstack/*`, `@supabase/*`, ni usar `window`/`document`/`process` | lista negra de especificadores + globales |
| R-6 | Prohibido el deep import: `@pelayo2010/<x>/…` con cualquier sufijo tras el nombre del paquete | patrón `@pelayo2010/[^/]+/` |
| R-7a | Ningún fichero de `core/packages/**` puede importar desde la app anfitriona: prohibidos los especificadores que resuelvan fuera de `core/` (`../../src/…`, alias `@/…`) | patrón `@/` y relativos que escapen de `core/` |
| R-7b | La app anfitriona (`src/**`) sólo puede importar el Core mediante el especificador de paquete `@pelayo2010/<nombre>`; prohibido cualquier import relativo hacia `core/` (`../core/…`) y cualquier ruta interna (`core/packages/…`) | patrón `core/packages` y relativos hacia `core/` |
| R-8 | Ningún paquete re-exporta un paquete de terceros (`export * from '<externo>'`) | inspección de `export *` con especificador externo |
| R-9 | Ningún paquete re-exporta la superficie de otro paquete `@pelayo2010/*` | inspección de `export * from '@pelayo2010/…'` |
| R-10 | Los imports que sólo necesitan tipos usan `import type` | regla de lint `@typescript-eslint/consistent-type-imports` |

Notas de conformidad con las ADR aceptadas:

- R-1 incorpora la restricción de ADR-003: entre paquetes de dominio, la única
  dirección permitida es la descendente `identity → authentication → authorization
  → relationship-authorization → session`.
- R-3 y R-4 materializan ADR-005 (`types` hoja estructural sin runtime) y ADR-002
  (cero dependencias de runtime en niveles base; la validación vive en `adapters`).
- R-2 y R-7 materializan la frontera tecnológica de `adapters` y la separación
  entre el Core y la app anfitriona.

## 3. Estado de verificación actual

Estado a 2026-07-27, con los 18 paquetes vacíos (`src/index.ts` con `export {}`):

| Regla | Estado |
| --- | --- |
| R-1 … R-10 | **Sin violaciones**: no existe ningún import en `core/packages/**` |
| R-7b | **Sin violaciones**: la app anfitriona no importa `@pelayo2010/*` ni rutas de `core/` |

Verificado por ausencia de aristas (`DEPENDENCY_GRAPH_VERIFICATION.md` V-4, V-5) y
por `npx tsc -b` con salida 0.

## 4. Reglas de lint previstas (no implementadas)

Se declaran aquí como plan; **no se ha modificado `eslint.config.js`**. La
implementación se ejecutará en el primer cambio de configuración autorizado, y en
todo caso antes de la primera migración de código real (nivel 1).

| ID | Regla ESLint | Cubre |
| --- | --- | --- |
| P-1 | `no-restricted-imports` con `patterns` por paquete, generado desde la matriz §3 | R-1, R-2 |
| P-2 | `no-restricted-imports` en `files: ["packages/types/**"]` con `patterns: ["*"]` | R-3 |
| P-3 | `no-restricted-imports` global del Core: `react`, `react-dom`, `@radix-ui/*`, `@tanstack/*`, `@supabase/*` | R-5 |
| P-4 | `no-restricted-imports` con patrón `@pelayo2010/*/*` | R-6 |
| P-5 | `no-restricted-imports` con patrones `@/*`, `**/core/packages/**` y relativos que escapan de `core/` | R-7a, R-7b |
| P-6 | `no-restricted-syntax` sobre `ExportAllDeclaration` | R-8, R-9 |
| P-7 | `@typescript-eslint/consistent-type-imports` | R-10 |

Criterio de aceptación de la implementación: las siete reglas activas y
`npm run lint` en verde sin excepciones (`eslint-disable`) en `core/packages/**`.

## 5. Lo que este documento no hace

- No crea reglas nuevas ni relaja las existentes.
- No modifica `eslint.config.js` ni ningún fichero de código o configuración.
- No autoriza ninguna migración.