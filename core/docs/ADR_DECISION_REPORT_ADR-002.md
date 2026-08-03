# Informe de decisión — ADR-002 (validación runtime)

> **Rango normativo:** Evidencia de decisión (no normativo por sí mismo; la norma es la ADR) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **ADR resuelta:** [ADR-002](adr/ADR-002-validacion-runtime.md)
- **Estado resultante:** **Aceptada** — alternativa **E** (validación obligatoria en frontera, mecanismo diferido)
- **Fecha:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Procedimiento aplicado:** anexo A de `ADR_DECISION_REPORT_ADR-006.md`
- **Naturaleza:** exclusivamente documental. No se ha tocado código, paquetes, dependencias, Nokai ni PetMindAI.

---

## 1. Selección del ADR

Estado de partida verificado en `ADR_INDEX.md` §1: ADR-001, ADR-004 y ADR-006
`Aceptadas`; ADR-002, ADR-003, ADR-005 y ADR-007 `Propuestas`.

| ADR | ¿Elegible hoy? | Motivo |
| --- | --- | --- |
| **ADR-002** | **Sí** | Siguiente en el orden (`ADR_INDEX.md` §4, posición 3). Sus dos dependencias de entrada —ADR-006 y ADR-001— están aceptadas. Es una decisión de **política** (si se valida, dónde y con qué garantías), no de contenido: no requiere inventario de origen. |
| ADR-003 | No | Bloqueada: no existe inventario de origen (`ADR_003_SOURCE_INVENTORY_CHECK.md`). No se reanaliza. |
| ADR-005 | No | Sumidero: exige ADR-003 cerrada. |
| ADR-007 | No | Exige ADR-003 cerrada y una publicación real prevista. |

Se resuelve **exactamente una**: ADR-002.

## 2. Verificación de dependencias de entrada

| Dependencia declarada | Fuente | Estado | ¿Satisfecha? |
| --- | --- | --- | --- |
| ADR-006 (acceso al origen) | `ADR_INDEX.md` §2 | Aceptada (alt. A) | Sí, para el **debate**. Sus efectos (inventario) siguen pendientes. |
| ADR-001 (hogar del validador) | ADR-002 §Dependencias | Aceptada (alt. E, diferimiento con reserva) | Sí: al no existir `contracts`, el único hogar posible hoy es `adapters`. La dependencia queda resuelta, no eliminada. |
| ADR-004 (forma del error) | arista ADR-002 → ADR-004 | Aceptada (alt. E) | Sí en sentido inverso: ADR-004 ya fija el `CoreError` serializable que ADR-002 reutiliza. |
| Inventario de origen (Nokai) | ADR-002 §Criterios | **No disponible** | No. Afecta sólo a la **elección de librería**, que esta decisión difiere expresamente. |

Conclusión: las dependencias de decisión están satisfechas; la única no
satisfecha se aísla mediante recorte de alcance, tal como se hizo en ADR-004.

## 3. Evidencias utilizadas

- `core/docs/ADR_RESOLUTION_PLAN.md` §2.3, §3 (ficha ADR-002), §4.
- `core/docs/ADR_INDEX.md` §1, §2, §4, §6.
- `core/docs/adr/ADR-002-validacion-runtime.md` (alternativas A–D originales).
- `core/docs/adr/ADR-001-paquete-contracts.md` y su informe (alternativa E aceptada).
- `core/docs/adr/ADR-004-errores-del-core.md` y su informe (`CoreError` serializable).
- `core/docs/ARCHITECTURE_BASELINE_V1.md` §6, §7.
- `core/docs/ADR_003_SOURCE_INVENTORY_CHECK.md` (bloqueo de ADR-003, no reabierto).
- Estado real del repositorio: `core/packages/*/src/index.ts` vacíos; ninguna
  dependencia de runtime declarada en los `package.json` del Core.

## 4. Decisión y justificación

**Alternativa E.** Cuatro puntos decididos hoy:

1. Cero dependencias externas de runtime en niveles 1–2 (`types`, `ports`, futuro `contracts`).
2. Validación **obligatoria** de todo dato externo en la frontera; ningún paquete interno confía por defecto.
3. Frontera = `adapters` hoy (y `contracts` cuando ADR-001 dispare su creación). Nunca `types`.
4. Fallo de validación = `CoreError` serializable de ADR-004; no se filtra la forma de error de ninguna librería.

Y un punto **diferido con disparador objetivo**: la elección de librería, ligada
a la primera frontera de datos real documentada (mismo disparador que ADR-001) y
condicionada a medición en el runtime objetivo (Worker/edge).

Motivos del descarte de A–D: recogidos en la sección "Decisión" del propio ADR.
En síntesis, A ata el Core a una dependencia sin caso de uso verificable, B
convierte en norma una táctica de alto mantenimiento, C deja la validación como
discrecional y auditable a posteriori, y D añade indirección sin implementación.

## 5. Archivos modificados

| Archivo | Cambio |
| --- | --- |
| `core/docs/adr/ADR-002-validacion-runtime.md` | Estado → **Aceptado**; añadida alternativa E; secciones Decisión, alcance recortado, disparador de revisión y consecuencias. |
| `core/docs/ADR_INDEX.md` | §1 estado, §2 grafo, §3 prioridad, §4 orden, §6 registro de decisiones. |
| `core/docs/ARCHITECTURE_BASELINE_V1.md` | §6.1/§6.2 reclasificación de ADR-002 como no dependiente de Nokai + resumen de lo aceptado; §7 nota de impacto sobre criterios F-xx. |
| `core/docs/ADR_DECISION_REPORT_ADR-002.md` | Nuevo (este documento). |

No se ha modificado ningún archivo de código ni de configuración.

## 6. Riesgos y bloqueos restantes

Riesgos asumidos:

- **Decisión parcial:** al diferir el mecanismo, existe el riesgo de que la
  primera frontera real se implemente con guards ad hoc. Mitigado por la
  prohibición explícita del punto 6 de la alternativa E.
- **Revisión futura obligada:** ADR-002 deberá sustituirse (no editarse) cuando
  se dispare la elección de librería.

Bloqueos restantes tras esta decisión:

| ADR | Estado | Bloqueo |
| --- | --- | --- |
| ADR-003 | Propuesto | Sin inventario de origen. Ruta crítica. |
| ADR-005 | Propuesto | Sumidero; sólo pendiente de ADR-003. |
| ADR-007 | Propuesto | Pendiente de ADR-003 y de una publicación real prevista. |

**Ruta crítica única:** producir `core/docs/SOURCE_INVENTORY_IDENTITY.md` con los
criterios mínimos definidos en `ADR_003_SOURCE_INVENTORY_CHECK.md`. Es el
siguiente entregable necesario; sin él, los tres ADR restantes permanecen
bloqueados y el Architecture Freeze v1 no puede declararse.
