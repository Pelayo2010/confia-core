# CORE_CLOSURE.md — Cierre del Architecture Freeze v1 de ConfÍA Core

> **Rango normativo:** Verificación de cierre (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Alcance:** constatar el estado de los 12 criterios F-01…F-12. No modifica
  decisiones, no crea ADR, no autoriza migraciones.

---

## 1. Estado de los criterios

| # | Criterio | Estado | Evidencia |
| --- | --- | --- | --- |
| F-01 | Secuencia de migración única | Cumplido | `ARCHITECTURE_BASELINE_V1.md` §1 |
| F-02 | Inventario coincidente | Cumplido | `ls core/packages` = 18 = baseline §2 |
| F-03 | Jerarquía normativa + cabecera por documento | **Cumplido (2026-07-27)** | `DOCUMENT_REGISTRY.md` + cabeceras en los 21 documentos |
| F-04 | Rol y procedimiento de aceptación de ADR | Cumplido | Anexo A de `ADR_DECISION_REPORT_ADR-006.md` |
| F-05 | Disparadores de ADR + plantilla | **Cumplido (2026-07-27)** | `ADR_INDEX.md` §5.1 + `adr/TEMPLATE.md` |
| F-06 | Trazabilidad D-xx ↔ ADR-xxx, D-05 con dueño | **Cumplido (2026-07-27)** | `DECISION_TRACEABILITY.md` |
| F-07 | ADR-006 resuelta | Cumplido | ADR-006 `Aceptado` |
| F-08 | ADR-001, 003 y 005 resueltas | Cumplido | `ADR_INDEX.md` §1 |
| F-09 | Ninguna regla concede lo que un ADR abierto debate | Cumplido | M-02 cerrada por ADR-003 |
| F-10 | Grafo sin ciclos y references coherentes | **Cumplido (2026-07-27)** | `DEPENDENCY_GRAPH_VERIFICATION.md` (`tsc -b` exit 0) |
| F-11 | Reglas de importación verificables + lint previsto | **Cumplido (2026-07-27)** | `IMPORT_RULES.md` R-1…R-10, P-1…P-7 |
| F-12 | Versionado ratificado por ADR-007 | Cumplido | ADR-007 `Aceptado` |

## 2. Declaración

**ConfÍA Core declara el Architecture Freeze v1 el 2026-07-27.** Los 12 criterios
objetivos de `ARCHITECTURE_BASELINE_V1.md` §7 están cumplidos y son verificables por
lectura del repositorio. Las siete ADR del registro están en estado `Aceptado` y no
queda ninguna decisión arquitectónica abierta.

## 3. Qué congela el Freeze v1

1. El inventario de 18 paquetes (cerrado por ADR-003).
2. La secuencia oficial de migración por niveles.
3. El grafo de dependencias permitido y las reglas R-1…R-10.
4. El alcance de `@pelayo2010/types` (ADR-005) y la forma del error (ADR-004).
5. La política de validación en frontera (ADR-002) y la reserva de `contracts` (ADR-001).
6. La estrategia de versionado en dos fases y la renuncia al nombre `@pelayo2010/core` (ADR-007).

Modificar cualquiera de estos puntos exige una ADR nueva que sustituya
explícitamente a la vigente (regla de gobernanza 3 y disparador T-8).

## 4. Lo que el Freeze NO implica

- **No autoriza ninguna migración de código.** La primera migración real (nivel 1,
  `types`) requiere su propio informe `MIGRATION_*_REPORT.md`.
- No convierte en normativos los documentos de rango 5-7.
- No resuelve D-05 (`vision`), que no es decisión de arquitectura de paquetes.

## 5. Trabajo abierto tras el Freeze (no bloqueante)

| Ref. | Pendiente | Naturaleza |
| --- | --- | --- |
| ~~B-04~~ | ~~Frontera entre `metrics`/`observability` y `kernel`/`runtime`~~ | **Cerrado el 2026-07-27** por `B04_BOUNDARY_RESOLUTION.md` (matriz con propietario único; `metrics` = backend, `observability` = contratos) |
| P-1…P-7 | Implementación de las reglas de lint | Configuración; exigible antes del nivel 1 |
| Obs. Fase 0 | Falta `"private": true` en los 18 `package.json` | Configuración; ver `DEPENDENCY_GRAPH_VERIFICATION.md` §3 |
| D-05 | `vision`: capacidad o vertical | Producto; dueño asignado, plazo nivel 7 |
| A-05 | Verificación de la premisa de desacoplamiento del origen | Evidencia; se cierra con la primera migración real |

Ninguno de estos puntos es criterio de Freeze v1 ni requiere decisión arquitectónica.

## 6. Siguiente hito

Migración del nivel 1 (`@pelayo2010/types`) desde el origen canónico N-1, conforme a
ADR-005 (alcance), ADR-004 (error serializable) y `CORE_PACKAGE_ARCHITECTURE.md` §6.