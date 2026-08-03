# PACKAGING_RELEASE_READINESS_V1.md — Certificación de empaquetado y publicación de ConfÍA Core v1

> **Rango normativo:** Diagnóstico / verificación · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27 (auditoría) · addendums 2026-07-28
- **Sprint:** Packaging & Release Readiness v1 (sin cambios funcionales)
- **Origen:** documento emitido en el proyecto `ConfÍA Core Distribution` e incorporado
  literalmente a este repositorio al aplicarse el patch (§15). Su diagnóstico original
  **no se reescribe**.

---

## 1. Auditoría inicial

Corpus releído: ADR-007 (Fase 0: nadie publica, `0.0.0`, `"private": true`),
`ARCHITECTURE_BASELINE_V1.md` (18 paquetes), `IMPORT_RULES.md` §1 (superficie pública),
`B04_BOUNDARY_RESOLUTION.md`, `DOCUMENT_REGISTRY.md` y
`CONFIA_CORE_V1_CERTIFICATION_REPORT.md`.

**Conflicto normativo detectado:** `IMPORT_RULES.md` §1 fijaba `src/index.ts` como
**único** valor de `exports`; incompatible con un `exports` hacia `dist/`. Bloqueante **B-1**.

## 2-8. Hallazgos (resumen del diagnóstico original)

| Hallazgo | Veredicto |
| --- | --- |
| `exports`/`main`/`types` → `./src/index.ts` | Confirmado en 18/18 (**P-1**) |
| `files: ["src","README.md"]` deja `dist` fuera | Confirmado en 18/18 (**P-2**) |
| 47 aristas internas reales, 0 declaradas | Confirmado (**P-3**) |
| `"private": true` ausente en 18/18 | Incumplimiento literal de ADR-007 Fase 0 (**P-4**) |
| Changesets sin `fixed` (lockstep no instrumentado) | Confirmado (**P-5**) |
| `sideEffects` ausente | Confirmado (**P-6**) |
| `vitest` invocado sin estar instalado | Confirmado (**P-7**) |
| `changeset publish` sin `@changesets/cli` | Confirmado (**P-8**) |
| `LICENSE` ausente pese a `license: UNLICENSED` | Confirmado (**P-9**) |
| `build` con `tsc -p` por paquete | Confirmado (**P-10**) |
| Tests emitidos a `dist` | Derivado de P-2 (**P-11**) |
| Dependencias externas de runtime | **0** — descartado |

Validación de publicación en el estado original: **0/18 aptos**. Reproducido:
`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` y `TS2307` en un consumidor limpio.

## 9-12. Bloqueantes y certificación original

| ID | Bloqueante |
| --- | --- |
| B-1 | Enmienda de `IMPORT_RULES.md` §1 (normativa) |
| B-2 | Rango de versión de las dependencias internas (secuencia) |
| B-3 | Consumidor externo nominado por escrito (gobernanza) |
| B-4 | Registro privado no decidido |
| B-5 | Sin acceso de escritura al repositorio del Core (operativo) |

> **NO RELEASE READY** (certificación de 2026-07-27).

## 13. Addendum (2026-07-28) — Sprint 1 del Distribution Hub

Patch set ejecutable `docs/patches/apply-packaging-fixes.mjs` verificado en banco:
`tsc -b` exit 0, `npm pack` 18/18, consumidor limpio con 0 TS2307. Correcciones
aplicadas al Core: **0 de 11** por B-5. Veredicto: **Packaging Still Blocked**.

## 14. Addendum (2026-07-28) — Sprint de aplicación del patch (Distribution Hub)

Único cambio del patch: las 47 aristas internas pasan de `workspace:*` a **versión exacta
en lockstep** (`0.0.0` en Fase 0), porque `npm pack`/`npm install` fallan con
`EUNSUPPORTEDPROTOCOL` ante `workspace:`. B-2 **cerrado**. Veredicto: **Packaging Still
Blocked** por B-5.

## 15. Addendum (2026-07-28) — Aplicación real en `ConfÍA Core Platform`

Ejecutado **en este repositorio**, con acceso de escritura. Ver `PACKAGING_APPLY_REPORT.md`.

| Elemento | Estado |
| --- | --- |
| Correcciones aplicadas al Core | **11 de 11** (P-1…P-11) |
| B-1 | **CERRADO.** `IMPORT_RULES.md` §1 enmendado (superficie pública de código vs. punto de entrada publicado). Ninguna regla R-1…R-10 alterada; ninguna ADR tocada |
| B-2 | **CERRADO.** Versión exacta en lockstep (`0.0.0`), `fixed: [["@pelayo2010/*"]]` |
| B-5 | **CERRADO.** Patch aplicado sobre el repositorio real |
| B-3 | **Abierto.** Consumidor externo no nominado por escrito. No bloquea el empaquetado; bloquea la publicación |
| B-4 | **Abierto.** Registro privado diferido por ADR-007. No bloquea el empaquetado |
| `tsc -b --force` | exit 0 |
| `eslint packages` | exit 0, 0 errores |
| `npm pack` | **18/18**, sin `src/`, sin tests, sin `tsconfig` |
| Consumidor limpio | **0 TS2307**, 0 errores TS, `RUNTIME_OK` |
| Veredicto de empaquetado | **PACKAGING READY** |

«NO RELEASE READY» se mantiene **sólo por B-3 y B-4**: el empaquetado está resuelto, la
publicación sigue prohibida por ADR-007 Fase 0. Nada se ha publicado, versionado ni etiquetado.

## 16. Addendum (2026-07-28) — Cierre documental de B-3 y B-4

Sprint «cierre de ADR-007 Fase 0», sin cambios de código, de API, de runtime ni de versiones.
Ver `ADR_007_PHASE_0_CLOSURE.md`.

| Bloqueo | Estado |
| --- | --- |
| B-3 | **CERRADO documentalmente.** Consumidor externo de referencia nominado por escrito: `confia-core-consumer-bank` (`EXTERNAL_CONSUMER_REFERENCE.md`), con contrato de verificación y evidencia. No es el disparador de la Fase 1 |
| B-4 | **CERRADO documentalmente.** Estrategia de registro privado escrita y justificada (`PRIVATE_REGISTRY_STRATEGY.md`): criterios C-1…C-6, orden de preferencia y procedimiento de activación no ejecutado |

**No queda ningún bloqueo abierto.** El veredicto de empaquetado sigue siendo **PACKAGING
READY**. La publicación continúa prohibida por decisión vigente de ADR-007 (Fase 0 sin
disparador activado), no por bloqueo pendiente. Versiones intactas en `0.0.0`, 18/18 con
`"private": true`; nada publicado, versionado ni etiquetado.
