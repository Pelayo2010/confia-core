# ADR_007_PHASE_0_CLOSURE.md — Cierre documental de la Fase 0 de ADR-007 (B-3 y B-4)

> **Rango normativo:** Normativo de proceso (addendum de ADR-007) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-28
- **ADR afectada:** [ADR-007](adr/ADR-007-estrategia-de-versionado.md) — `Aceptado`, alternativa E
- **Bloqueos cubiertos:** **B-3** y **B-4** de `PACKAGING_RELEASE_READINESS_V1.md`
- **Alcance:** cierre **documental**. Cero cambios en `packages/*/src/**`, cero cambios de
  API pública, cero cambios de comportamiento en runtime, versiones intactas en `0.0.0`,
  sin publicación, sin tags, sin releases, sin tocar el empaquetado ya validado.

---

## 1. Por qué este documento y no una edición de ADR-007

La regla de gobernanza 3 de `ADR_INDEX.md` prohíbe editar una ADR en estado `Aceptado`.
ADR-007 se mantiene **literalmente intacta**. Este addendum, de rango 3, registra el
cierre de sus dos huecos operativos sin alterar ni una sola de sus decisiones: sigue
vigente el lockstep en dos fases, la publicación diferida por disparador y la abstención
sobre el nombre `@pelayo2010/core`.

## 2. Estado de la Fase 0 tras este sprint

| Elemento de la Fase 0 (ADR-007 §1) | Estado |
| --- | --- |
| Ningún paquete publicado en ningún registro | **Cumplido** |
| 18/18 en `0.0.0` y `"private": true` | **Cumplido** (evidencia: `PACKAGING_APPLY_REPORT.md` §1, P-4) |
| `.changeset` configurado y **no** ejecutado | **Cumplido** (`fixed: [["@pelayo2010/*"]]`, ninguna release) |
| Consumo sólo por referencias de workspace | **Cumplido** |
| Artefacto publicable verificado sin publicar | **Cumplido** (`PACKAGING_APPLY_REPORT.md`) |
| Consumidor externo de referencia nombrado por escrito | **Cerrado hoy** → `EXTERNAL_CONSUMER_REFERENCE.md` |
| Estrategia de registro privado escrita | **Cerrada hoy** → `PRIVATE_REGISTRY_STRATEGY.md` |

**La Fase 0 queda cerrada como fase de preparación.** No se convierte en Fase 1: el
disparador de ADR-007 (un consumidor **fuera del workspace que necesita** el Core como
paquete instalable, nominado por escrito) **no se ha activado**. La publicación sigue
prohibida.

## 3. B-3 — Consumidor externo de referencia

Nominado `confia-core-consumer-bank` en `EXTERNAL_CONSUMER_REFERENCE.md`, con contrato de
verificación de 5 puntos y evidencia de ejecución (0 TS2307, 0 errores TS con
`skipLibCheck: false`, `RUNTIME_OK`).

El documento separa explícitamente **consumidor de referencia** (valida la distribución;
cierra B-3) de **consumidor disparador** (necesita el paquete; abriría la Fase 1). Sólo se
nomina el primero. **B-3: cerrado documentalmente.**

## 4. B-4 — Estrategia de registro privado

Fijada en `PRIVATE_REGISTRY_STRATEGY.md`: seis criterios de aceptación (C-1…C-6), orden de
preferencia (1. registro privado del proveedor del repositorio · 2. npm privado bajo la
organización `@pelayo2010` · 3. autoalojado; registro público descartado) y procedimiento de
activación de 5 pasos, **ninguno ejecutado**.

No contradice el diferimiento de ADR-007: no instancia proveedor ni credenciales, fija
criterios y orden. **B-4: cerrado documentalmente.**

## 5. Verificación de no regresión

Ejecutada tras los cambios documentales, sobre el repositorio real:

| Comando | Resultado |
| --- | --- |
| `npx tsc -b --force` | **exit 0** — 18 proyectos |
| `npx eslint packages` | **exit 0** — 0 errores, 0 warnings |
| `npm pack` × 18 | **18/18 tarballs**, contenido idéntico al validado (`dist/**`, `README.md`, `LICENSE`, `package.json`; sin `src/`, sin tests, sin `tsconfig`) |
| Versiones | 18/18 en `0.0.0` |
| `"private": true` | 18/18 |

## 6. Informe final

| Bloqueo | Estado anterior | Estado ahora |
| --- | --- | --- |
| B-1 | Cerrado | Cerrado |
| B-2 | Cerrado | Cerrado |
| B-3 | **Abierto** | **Cerrado documentalmente** (`EXTERNAL_CONSUMER_REFERENCE.md`) |
| B-4 | **Abierto** | **Cerrado documentalmente** (`PRIVATE_REGISTRY_STRATEGY.md`) |
| B-5 | Cerrado | Cerrado |

**No queda ningún bloqueo abierto de `PACKAGING_RELEASE_READINESS_V1.md`.** El estado de
publicación no cambia por ello: sigue siendo **no publicable**, no por bloqueo, sino por
la decisión vigente de ADR-007 de mantener la Fase 0 hasta que exista un disparador. La
distinción es deliberada: *bloqueo resuelto* ≠ *permiso de publicación*.
