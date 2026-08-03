# DECISION_TRACEABILITY.md — Trazabilidad D-xx ↔ ADR-xxx

> **Rango normativo:** Normativo de gobernanza (trazabilidad) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Criterio Freeze cubierto:** F-06
- **Hallazgo que cierra:** A-04 (falsa correspondencia D-05 ↔ ADR-005) y su reflejo
  en `CORE_ARCHITECTURE_AUDIT.md` §4.
- **Alcance:** corregir la trazabilidad y asignar dueño a D-05. **No resuelve D-05**
  ni crea ADR alguna.

---

## 1. Tabla de trazabilidad íntegra

Origen de las decisiones: `CORE_PACKAGE_ARCHITECTURE.md` §8.

| Decisión | Enunciado | ADR asignada | Estado de la ADR | Dueño |
| --- | --- | --- | --- | --- |
| D-01 | ¿Se crea `@pelayo2010/contracts` como paquete real? | ADR-001 | Aceptado | Propietario de la arquitectura |
| D-02 | ¿Se adopta validación runtime en el Core? | ADR-002 | Aceptado | Propietario de la arquitectura |
| D-03 | ¿Dónde viven los modelos de dominio compartidos? | ADR-003 | Aceptado | Propietario de la arquitectura |
| D-04 | ¿Los errores son paquete propio o viven en `types`? | ADR-004 | Aceptado | Propietario de la arquitectura |
| D-05 | ¿`vision` es capacidad del Core o vertical de producto? | **Ninguna** (no aplica ningún disparador T-1…T-8) | — | **Propietario de producto de ConfÍA Platform** |
| D-06 | Acceso al origen real (Nokai) | ADR-006 | Aceptado | Propietario de la arquitectura |
| D-07 | ¿Versionado independiente o lockstep? | ADR-007 | Aceptado | Propietario de la arquitectura |

**ADR-005 no procede de D-05.** Su origen es `CORE_PACKAGE_ARCHITECTURE.md` §7
(recomendación sobre `@pelayo2010/types`), refinado por D-01, D-03 y D-04. Así consta
ya en `ADR_INDEX.md` §1, columna «Origen». La coincidencia numérica es accidental
y queda advertida aquí de forma permanente.

## 2. ADR sin decisión D-xx de origen

| ADR | Origen real |
| --- | --- |
| ADR-005 | `CORE_PACKAGE_ARCHITECTURE.md` §7 + D-01 / D-03 / D-04 |

No existen otras ADR huérfanas: 001, 002, 003, 004, 006 y 007 mapean 1:1 con
D-01, D-02, D-03, D-04, D-06 y D-07.

## 3. D-05 — asignación de dueño (sin resolver)

- **Dueño asignado:** Propietario de producto de ConfÍA Platform.
- **Motivo de no convertirla en ADR:** aplicando el criterio objetivo de
  `ADR_INDEX.md` §5.1, D-05 no activa ningún disparador T-1…T-8 en su estado actual:
  `vision` ya existe en el inventario de 18 paquetes cerrado por ADR-003, está vacío,
  y decidir que es vertical de producto no altera hoy el grafo ni la superficie
  pública.
- **Efecto sobre el Freeze:** ninguno. El inventario de paquetes está cerrado por
  ADR-003 e incluye `vision`.
- **Condición de escalado a ADR:** si la respuesta implicara **eliminar o extraer**
  el paquete `vision` del Core, se activaría T-1 y exigiría ADR nueva antes de
  ejecutarse.
- **Plazo:** antes de iniciar el nivel 7 de la secuencia de migración
  (`storage → notifications → realtime → vision`).

## 4. Verificación de F-06

| Requisito | Resultado |
| --- | --- |
| Toda D-xx tiene ADR asignada o justificación de no-ADR | Cumple (§1) |
| Ninguna correspondencia falsa | Cumple: A-04 corregida explícitamente (§1, §2) |
| D-05 con dueño asignado | Cumple (§3) |
| Toda ADR tiene origen identificado | Cumple (§2) |