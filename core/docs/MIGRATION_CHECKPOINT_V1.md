# MIGRATION_CHECKPOINT_V1.md — Checkpoint de migración tras los niveles 1-7

> **Rango normativo:** Diagnóstico / verificación (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Alcance:** constatar el estado real de los 18 paquetes y determinar por evidencia
  el siguiente paquete a implementar. No modifica código, ni ADRs, ni arquitectura,
  ni el origen Nokai. No inicia ninguna implementación.

---

## 1. Estado de los 18 paquetes

Nivelación según la secuencia oficial de `ARCHITECTURE_BASELINE_V1.md` §1
(nivel 2 `contracts` omitido por ADR-001).

| # | Paquete | Nivel oficial | Estado | Dependencias de entrada permitidas | Satisfechas | Bloqueos | Prioridad |
|---|---|---|---|---|---|---|---|
| 1 | `types` | 1 | **Implementado** (6 ficheros, 164 líneas) | — | n/a | — | — |
| 2 | `ports` | 3 | **Implementado** (8 ficheros, 251 líneas) | `types` | Sí | — | — |
| 3 | `config` | 4 | Pendiente (contenedor vacío) | `types` | **Sí** | Ninguno | **P1** |
| 4 | `kernel` | 4 | Pendiente | `types`, `config` | Parcial (`config` pendiente) | B-04 (frontera `kernel`/`runtime`) | P2 |
| 5 | `runtime` | 4 | Pendiente | `types`, `config`, `kernel` | No | B-04 | P3 |
| 6 | `event-bus` | 5 | Pendiente | `types`, núcleo (nivel 4) | No | Nivel 4 incompleto | P4 |
| 7 | `metrics` | 5 | Pendiente | `types`, núcleo | No | Nivel 4 incompleto; B-04 | P5 |
| 8 | `observability` | 5 | Pendiente | `types`, núcleo, `metrics` | No | Nivel 4 incompleto; B-04 | P6 |
| 9 | `identity` | 6 | **Implementado** (6 ficheros, 89 líneas) | `types`, `ports` | Sí | — | — |
| 10 | `authentication` | 6 | **Implementado** (5 ficheros, 137 líneas) | + `identity` | Sí | — | — |
| 11 | `authorization` | 6 | **Implementado** (5 ficheros, 109 líneas) | + `authentication` | Sí | — | — |
| 12 | `relationship-authorization` | 6 | **Implementado** (7 ficheros, 297 líneas) | + `authorization` | Sí | — | — |
| 13 | `session` | 6 | **Implementado** (6 ficheros, 216 líneas) | + `relationship-authorization` | Sí | — | — |
| 14 | `storage` | 7 | Pendiente | `types`, `ports`, núcleo, identidad | Parcial (falta núcleo) | Niveles 4-5 | P7 |
| 15 | `notifications` | 7 | Pendiente | ídem | Parcial | Niveles 4-5 | P8 |
| 16 | `realtime` | 7 | Pendiente | ídem | Parcial | Niveles 4-5 | P9 |
| 17 | `vision` | 7 | Pendiente | ídem | Parcial | Niveles 4-5; D-05 (alcance de producto, no bloqueante de arquitectura) | P10 |
| 18 | `adapters` | 8 | Pendiente | todo lo anterior | No | Último por definición | P11 |

**Hallazgo objetivo H-1.** La implementación ha ejecutado los niveles 1 y 3 y, a
continuación, el **nivel 6 completo**, saltando los niveles 4 (`config`, `kernel`,
`runtime`) y 5 (`event-bus`, `metrics`, `observability`). Esto **no ha violado el
grafo de dependencias** —la cadena de identidad no importa ningún paquete de los
niveles 4-5— pero sí ha alterado el orden de la secuencia oficial. El salto es
recuperable sin retrabajo: no existe ninguna arista pendiente desde los paquetes ya
implementados hacia los niveles 4-5 (verificado en los `tsconfig.json`: las únicas
referencias declaradas son `types`, `ports` y la propia cadena de identidad).

## 2. Grafo real de implementación (verificado en `tsconfig.json`)

```text
types                                   [implementado]
  └── ports                             [implementado]
        └── identity                    [implementado]
              └── authentication        [implementado]
                    └── authorization   [implementado]
                          └── relationship-authorization  [implementado]
                                └── session               [implementado]

config → kernel → runtime               [vacíos]
event-bus → metrics → observability     [vacíos]
storage, notifications, realtime, vision[vacíos]
adapters                                [vacío]
```

Sin ciclos. `tsc -b --force` exit 0 sobre el monorepo completo; `eslint packages`
exit 0.

## 3. Estado de las incidencias I-01…I-17

| Ref. | Origen | Clasificación | Justificación |
|---|---|---|---|
| I-01 (identity) | Nivel 3 | **Resuelta** | Cerrada en `IMPLEMENTATION_AUTHENTICATION_V1.md` §2: `CoreSession` pertenece a `authentication`. |
| I-01 (ports) / I-02 | Niveles 2-3 | **No bloqueante** | Resolución de especificadores internos por *project references* + `paths`. Coherente con ADR-007 Fase 0. Exigible sólo al activar la Fase 1 (publicación). |
| I-02/I-03 (`vitest`) | Nivel 1 | **No bloqueante** | La verificación se cubre por `tsc -b` e inspección de emisión. No condiciona ningún paquete pendiente. |
| I-04 | Nivel 4 | **No bloqueante** | Divergencia de firma origen ↔ `ports` derivada de ADR-004 (`Result`), decisión ya aceptada. |
| I-05, I-07, I-12, I-14 | Niveles 4-7 | **No bloqueante, con seguimiento** | Misma familia: `@pelayo2010/ports` (nivel 3) no cubre operaciones observadas en el origen (`signUp`, `hasRole`, `grant`/`revoke`/`listGrants`, proyección resumida). Los paquetes dueños las expresan como extensiones locales, sin arista ascendente. Ampliar `ports` es un cambio de nivel 3 que **debe consolidarse antes de `adapters`** (nivel 8), no antes del nivel 4. |
| I-06 | Nivel 5 | **Resuelta** | `ScopedRole` definido en `authorization`, sin modificar `CoreRole` en `identity`. |
| I-08, I-13, I-17 | Niveles 5-7 | **No bloqueante** | Aristas permitidas por el grafo pero no utilizadas. Reduce acoplamiento; no incumple ninguna regla. |
| I-09, I-10, I-11 | Nivel 6 | **Resueltas por decisión** | Registro singleton, type guard y constante de versión no migrados: corresponden a `runtime`/`adapters` (ADR-002) y a ADR-007. |
| I-15 | Nivel 7 | **No bloqueante** | `engine`/`model` como identificadores opacos ante la ausencia de `@pelayo2010/contracts` (ADR-001, diferimiento con reserva). |
| I-16 | Nivel 7 | **No bloqueante** | Lectura parcial de `sessionModel.ts`; no afecta a los niveles 4-5, que no tienen origen en ese fichero. |

**Bloqueantes: ninguna.** Ninguna incidencia impide iniciar el nivel 4.

## 4. Conformidad de los siete paquetes implementados con ADR-001…ADR-007

| ADR | Verificación | Resultado |
|---|---|---|
| ADR-001 | Ausencia de `@pelayo2010/contracts` y de DTOs de integración | Conforme (`packages/contracts` no existe; I-15 documenta el sustituto) |
| ADR-002 | Cero dependencias runtime externas y cero validación en Core | Conforme (`dependencies` vacío en los 7 paquetes) |
| ADR-003 | Un único paquete dueño por modelo; jerarquía sin ciclos | Conforme (`tsc -b` exit 0; sin aristas ascendentes) |
| ADR-004 | Errores como `Result<T, CoreError>`, sin excepciones | Conforme (ningún `throw` ni clase de error en `src`) |
| ADR-005 | `types` sin semántica de negocio | Conforme (26 símbolos estructurales, sin modelos de dominio) |
| ADR-006 | Trazabilidad exclusiva a la lectura autorizada de N-1 | Conforme (cabeceras de origen en cada fichero migrado) |
| ADR-007 | Versión `0.0.0`, sin publicación, Fase 0 | Conforme |

**Emisión JS verificada:** `types`, `ports`, `identity`, `authentication`,
`authorization` y `session` emiten exclusivamente `export {};` y comentarios.
La única emisión con runtime es `relationship-authorization/dist/policy.js`
(44 líneas), justificada como lógica pura de dominio en su informe de nivel.

## 5. Paralelización posible

- `config` (nivel 4) sólo depende de `types` → puede implementarse ya.
- `event-bus` (nivel 5) no depende funcionalmente de `kernel`/`runtime` según el
  grafo, pero la secuencia oficial lo sitúa tras el nivel 4 completo; **no se
  recomienda adelantarlo** sin ADR que modifique la secuencia (regla F-01).
- `kernel` y `runtime` **no** son paralelizables entre sí: B-04 (frontera de
  responsabilidad entre ambos) sigue abierto y es exigible antes del nivel 4.
- Conclusión: la única implementación segura y en solitario es `config`.

## 6. Riesgos detectados

| Ref. | Riesgo | Severidad | Mitigación |
|---|---|---|---|
| R-1 | Orden alterado: niveles 4-5 saltados (H-1) | Media | Retomar en `config` y completar niveles 4 y 5 antes del nivel 7 |
| R-2 | B-04 abierto: frontera `kernel`/`runtime` y `metrics`/`observability` sin documentar | Media | Documento de frontera exigible **antes de `kernel`**; `config` no está afectado |
| R-3 | `@pelayo2010/ports` incompleto respecto al origen (I-05/I-07/I-12/I-14) | Media | Consolidación de `ports` antes de `adapters` (nivel 8) |
| R-4 | I-01 (resolución de especificadores) al activar ADR-007 Fase 1 | Baja | Decisión de empaquetado, fuera del alcance actual |
| R-5 | `vitest` ausente: sin pruebas ejecutables en el Core | Baja | Instalación antes de que exista runtime significativo (nivel 4 en adelante) |

## 7. Recomendación

**El siguiente paquete a implementar es: `@pelayo2010/config`.**

- **Motivo técnico:** es el primer paquete pendiente de menor nivel en la secuencia
  oficial (`ARCHITECTURE_BASELINE_V1.md` §1, nivel 4: `config → kernel → runtime`).
  Los niveles 1 y 3 están completos y el nivel 6, aunque ejecutado por adelantado,
  no introduce ninguna dependencia hacia el nivel 4. Retomar en `config` cierra el
  salto H-1 por el punto más bajo del grafo, que es el único orden que no exige
  modificar la secuencia congelada.
- **Dependencias satisfechas:** `@pelayo2010/types` (nivel 1, implementado y verificado).
  No requiere `ports`, ni la cadena de identidad, ni el nivel 5.
- **Dependencias pendientes:** ninguna.
- **Bloqueos:** ninguno. B-04 afecta a `kernel`/`runtime` y a
  `metrics`/`observability`, no a `config`.
- **Paralelización:** ninguna. `kernel` y `runtime` quedan condicionados a `config`
  y a la resolución documental de B-04; el nivel 5 queda condicionado al nivel 4.

Prerrequisito documental exigible **antes de `kernel`**, no antes de `config`:
cerrar B-04 (`CORE_CLOSURE.md` §5).
