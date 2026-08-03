# PACKAGING_APPLY_REPORT.md — Aplicación del patch de empaquetado en ConfÍA Core

> **Rango normativo:** Diagnóstico / verificación · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-28
- **Sprint:** aplicación del patch validado en `ConfÍA Distribution Hub`
- **Entradas:** `PACKAGING_FIX_REPORT.md`, `PACKAGING_VALIDATION.md`,
  `PACKAGING_RELEASE_READINESS_V1.md`, `docs/patches/apply-packaging-fixes.mjs`
- **Alcance:** aplicar exactamente el patch ya validado. **No** se ha rehecho ninguna
  auditoría, **no** se ha rediseñado ninguna solución, **no** se ha modificado la
  arquitectura ni ninguna ADR, **no** se ha tocado `packages/*/src/**`, **no** se ha
  publicado, versionado ni etiquetado nada.

---

## 1. Qué se ha aplicado

Patch ejecutado desde `core/` con `node ../docs/patches/apply-packaging-fixes.mjs --all`
(modo completo: grupo A + P-1 + P-3). 56 cambios, sobre 18/18 paquetes.

| ID | Corrección | Aplicada |
| --- | --- | --- |
| P-1 | `exports: {".":{"types":"./dist/index.d.ts","import":"./dist/index.js"}}`, `main`/`module` → `./dist/index.js`, `types` → `./dist/index.d.ts` | ✔ 18/18 |
| P-2 | `files: ["dist","README.md","LICENSE"]` | ✔ 18/18 |
| P-3 | 47 aristas internas declaradas con **versión exacta lockstep** (`0.0.0`, Fase 0). No `workspace:*` | ✔ 47/47 |
| P-4 | `"private": true` (ADR-007 Fase 0) | ✔ 18/18 |
| P-5 | `.changeset/config.json` → `"fixed": [["@pelayo2010/*"]]` | ✔ |
| P-6 | `"sideEffects": false` | ✔ 18/18 |
| P-7 | `vitest` como devDependency de la raíz | ✔ |
| P-8 | `@changesets/cli` como devDependency de la raíz | ✔ |
| P-9 | Fichero `LICENSE` por paquete, incluido en `files` | ✔ 18/18 |
| P-10 | `build: "tsc -b"` en la raíz | ✔ |
| P-11 | `exclude: ["src/**/*.test.ts","src/**/*.spec.ts"]` en cada `tsconfig.json` | ✔ 18/18 |

Versiones intactas: los 18 siguen en `0.0.0`. Ninguna tag, ninguna release, ningún registro.

## 2. Enmienda B-1 — `IMPORT_RULES.md` §1

Aplicada literalmente la enmienda ya redactada (`docs/patches/IMPORT_RULES-amendment-B1.md`):
la fila «Superficie pública» se desdobla en **superficie pública de código**
(`src/index.ts`, único fichero que exporta símbolos) y **punto de entrada publicado**
(`dist/index.js` + `dist/index.d.ts`, único valor de `exports`), con la nota de
justificación al pie de §1.

Ninguna regla R-1…R-10 cambia; ninguna ADR se altera; el grafo y la superficie pública
son los mismos. `IMPORT_RULES.md` sigue en rango 3.

## 3. Verificación ejecutada en el repositorio real

| Comando | Resultado |
| --- | --- |
| `npx tsc -b --force` (tras `rm -rf packages/*/dist`) | **exit 0** — 18 proyectos, orden por `references`; `dist/index.js`, `index.d.ts`, `index.d.ts.map` emitidos en los 18 |
| `npx eslint packages` | **exit 0**, 0 errores, 0 warnings |
| `npm pack` por paquete | **18/18 tarballs** generados |

Contenido de los tarballs (verificado en los 18): `package.json`, `README.md`, `LICENSE`,
`dist/**` (`.js`, `.d.ts`, mapas). **Cero** ficheros `package/src/`, **cero** tests
(`*.test.*`, `*.spec.*`), **cero** `tsconfig*`. Ejemplo `@pelayo2010/adapters`:

```text
package/LICENSE
package/README.md
package/package.json
package/dist/index.js
package/dist/index.d.ts
package/dist/index.d.ts.map
…
```

Precondición confirmada antes de compilar: **0** imports relativos sin sufijo `.js` en
`packages/*/src/**` (ESM correcto para el consumidor).

## 4. Consumidor limpio

Consumidor creado desde cero fuera del monorepo: sin `workspaces`, sin `paths`, sin
acceso a `core/`, `module`/`moduleResolution: NodeNext`, `skipLibCheck: false`. Los 18
paquetes instalados **desde los tarballs generados** (extracción en
`node_modules/@pelayo2010/<n>`; no se usó ningún registro, conforme a la prohibición de publicar).

`src/main.ts` importa los **18** paquetes (valores y tipos).

| Comprobación | Resultado |
| --- | --- |
| Errores `TS2307` | **0** |
| Errores TypeScript totales | **0** (`tsc --noEmit`, `skipLibCheck: false`) |
| Resolución de tipos (`exports.types` → `dist/index.d.ts`) | ✔ 18/18 |
| Resolución de runtime (`exports.import` → `dist/index.js`) | ✔ |
| Ejecución en Node (ESM) | `RUNTIME_OK` — todos los módulos cargados |
| `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` | **no reproducido** |

Salida de runtime (exports en tiempo de ejecución por paquete):

```text
RUNTIME_OK types:0 ports:0 identity:0 authentication:0 authorization:0 relAuthz:6
session:0 kernel:6 runtime:47 config:0 eventBus:7 metrics:16 observability:12
storage:0 realtime:0 vision:17 notifications:16 adapters:24
```

Los paquetes con `0` exports en runtime son los **sólo-tipos** (`types`, `ports`,
`identity`, `authentication`, `authorization`, `session`, `config`, `storage`,
`realtime`): su `dist/index.js` no emite valores por diseño, y sus tipos resuelven
correctamente (0 TS2307 con `skipLibCheck: false`). No es una regresión.

## 5. Regresiones

**Ninguna.** `tsc -b --force` y `eslint packages` en verde sobre el mismo código fuente,
que no se ha tocado. La arquitectura, el grafo (47 aristas, acíclico), las 7 ADR y el
Freeze v1 permanecen intactos. Conformidad con ADR-007 **reforzada**: `0.0.0` mantenido,
`"private": true` añadido (bloqueo duro de `npm publish`), lockstep instrumentado.

## 6. Bloqueantes tras la aplicación

| ID | Estado |
| --- | --- |
| **B-1** | **CERRADO** — enmienda aplicada a `IMPORT_RULES.md` §1 |
| **B-2** | **CERRADO** — versión exacta en lockstep; `workspace:*` descartado |
| **B-5** | **CERRADO** — patch aplicado sobre el repositorio real |
| **B-3** | **Abierto** — consumidor externo no nominado por escrito (gobernanza, ADR-007 Fase 0). **No bloquea el empaquetado**; bloquea la publicación |
| **B-4** | **Abierto** — registro privado sin decidir (ADR-007 lo difiere). **No bloquea el empaquetado**; bloquea la publicación |

## 7. Veredicto

> **PACKAGING READY.**

Los 18 paquetes se compilan, se empaquetan y se resuelven —tipos y runtime— en un
consumidor limpio ajeno al monorepo, con 0 TS2307 y 0 regresiones. Los únicos bloqueos
que permanecen, **B-3** y **B-4**, son de gobernanza y de decisión de registro: no
afectan al empaquetado y mantienen vigente el «NO RELEASE READY» de la publicación
mientras dure la Fase 0 de ADR-007.
