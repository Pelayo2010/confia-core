# MIGRATION_CHECKPOINT_V2.md — Segundo checkpoint global del Core

> **Rango normativo:** Informe de verificación (rango 6, evidencia). No crea norma, no modifica ADR, no implementa código.
> **Fecha:** 2026-07-27 · **Ámbito:** estado del bootstrap tras completar el Nivel 5 (infraestructura transversal).

## 0. Alcance y método

Revisados: `CORE_BOOTSTRAP_PLAN.md`, `CORE_PACKAGE_ARCHITECTURE.md`,
`ARCHITECTURE_BASELINE_V1.md`, `B04_BOUNDARY_RESOLUTION.md`,
`MIGRATION_CHECKPOINT_V1.md` y los 13 `IMPLEMENTATION_*_V1.md`.

Evidencia ejecutada sobre el repositorio (sin modificar código):

| Comprobación | Resultado |
| --- | --- |
| `tsc -b --force` sobre `core/` | exit 0 |
| ESLint sobre `packages/**` | exit 0, sin hallazgos |
| Inventario físico `core/packages/*` | 18 directorios |
| Aristas reales (`grep` de `from "@pelayo2010/*"` en `src/`) | ver §2 |
| `throw` / `console.*` / `process.*` en `packages/*/src` | 0 ocurrencias |

---

## 1. Estado de los 18 paquetes oficiales

Nivel = nivel del baseline §1. "Deps entrada" = aristas reales observadas en el código.

| # | Paquete | Nivel | Estado | Deps de entrada (reales) | Deps satisfechas | Bloqueos | Prioridad |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `types` | 1 | ✅ Implementado (6 ficheros) | — | n/a | — | cerrado |
| 2 | `ports` | 3 | ✅ Implementado (8) | `types` | sí | — | cerrado |
| 3 | `config` | 4 | ✅ Implementado (7) | `types` | sí | — | cerrado |
| 4 | `kernel` | 4 | ✅ Implementado (8) | `types` | sí | — | cerrado |
| 5 | `runtime` | 4 | ✅ Implementado (21) | `types`, `config`, `kernel` | sí | — | cerrado |
| 6 | `event-bus` | 5 | ✅ Implementado (8) | `types` | sí | — | cerrado |
| 7 | `metrics` | 5 | ✅ Implementado (12) | `types` | sí | — | cerrado |
| 8 | `observability` | 5 | ✅ Implementado (13) | `types`, `runtime` (sólo tipos) | sí | — | cerrado |
| 9 | `identity` | 6 | ✅ Implementado (6) | `types`, `ports` | sí | — | cerrado |
| 10 | `authentication` | 6 | ✅ Implementado (5) | `types`, `ports`, `identity` | sí | — | cerrado |
| 11 | `authorization` | 6 | ✅ Implementado (5) | `types`, `ports`, `identity` | sí | — | cerrado |
| 12 | `relationship-authorization` | 6 | ✅ Implementado (7) | `types`, `ports` | sí | — | cerrado |
| 13 | `session` | 6 | ✅ Implementado (6) | `types`, `ports` | sí | — | cerrado |
| 14 | `storage` | 7 | ⬜ Pendiente (`index.ts` vacío) | `types`, `ports` (`StoragePort` ya existe) | **sí** | ninguno | **P1** |
| 15 | `notifications` | 7 | ⬜ Pendiente (vacío) | `types`, `ports` | parcial: **no hay `NotificationsPort` en `ports`** | falta contrato de puerto | P3 |
| 16 | `realtime` | 7 | ⬜ Pendiente (vacío) | `types`, `ports` (`RealtimePort` existe) | **sí** | ninguno | **P1** |
| 17 | `vision` | 7 | ⬜ Pendiente (vacío) | `types`, `ports` (`VisionPort` existe) | sí (técnicamente) | **A-04 / D-05**: alcance abierto (¿Core o vertical?) | P2 |
| 18 | `adapters` | 8 | ⬜ Pendiente (vacío) | todo el Core | sí | debe ir el último; concentra ADR-002 (validación runtime) | P4 (último) |

Paquete **no creado y no autorizado**: `contracts` (ADR-001 → diferimiento con
reserva de nombre). Nivel 2 del baseline queda formalmente omitido.

Resumen: **13 implementados / 5 pendientes**. Niveles 1–6 completos; pendiente
el nivel 7 (4 paquetes de capacidades) y el nivel 8 (`adapters`).

---

## 2. Grafo actualizado del Core (aristas reales)

```text
types  ──────────────────────────────────────────────► (hoja, 0 deps)
  ├── ports
  │     ├── identity ── authentication
  │     │            └─ authorization
  │     ├── relationship-authorization
  │     └── session
  ├── config ─┐
  ├── kernel ─┴──► runtime ──► observability (sólo tipos)
  ├── event-bus
  └── metrics
```

Verificaciones:

- **Ciclos:** ninguno. Orden topológico válido:
  `types → ports → {config, kernel, event-bus, metrics} → runtime → observability`
  y `ports → identity → {authentication, authorization} `,
  `ports → {relationship-authorization, session}`.
- **Dependencias fuera del baseline:** ninguna. No hay imports a paquetes
  inexistentes, a `contracts` ni a `adapters`.
- **Inversiones del grafo:** ninguna. `adapters` no es importado por nadie;
  ningún paquete de nivel inferior importa uno superior.
- **ADR-003 (propiedad semántica jerárquica):** cumplido. Las únicas aristas
  dominio→dominio son `authentication → identity` y `authorization → identity`,
  ambas descendentes desde la raíz `identity`. `session` no importa
  `authentication` (separación `CoreSession` / `UniversalSession` verificada).
- **Observación no bloqueante:** `observability → runtime` es una arista de
  nivel 5 → nivel 4, correcta según el baseline (los niveles superiores pueden
  depender de los inferiores) y limitada a tipos (`RuntimeHealthInput`, D-O6).

---

## 3. Estado de las incidencias (I-01 … I-37)

### Resueltas
| Ref. | Cierre |
| --- | --- |
| I-01 (identity) | Cerrada en `IMPLEMENTATION_AUTHENTICATION_V1.md` §2 — `CoreSession` pertenece a `authentication`. |

### No bloqueantes (deuda registrada)
| Ref. | Asunto | Responsable previsto |
| --- | --- | --- |
| I-01/I-02 (ports) | Resolución de especificadores por *project references* | otro (tooling) |
| I-02/I-03 (`vitest`) , I-23 | Runner de tests no instalado / sin tests | otro (política global de testing) |
| I-04, I-05 | Divergencias de firma y métodos ausentes en `AuthenticationPort` | contracts / consolidación de `ports` |
| I-06 | Ámbito `scope` del rol | authorization (cerrado con evidencia) |
| I-07, I-12, I-14 | `ports` no cubre `hasRole`, `grant/revoke/listGrants`, proyección resumida de sesión | contracts / `ports` |
| I-08, I-13, I-17 | Aristas dominio→dominio permitidas pero no usadas | — (informativo) |
| I-09 | Registro singleton no migrable | adapters |
| I-10 | Type guard `isPermissionGrant` | adapters (ADR-002) |
| I-11, I-26 | Constantes de versión de paquete | otro (ADR-007 Fase 2, tooling de publicación) |
| I-15 | `engine`/`model` dependían de `contracts/pipeline` | contracts (si ADR-001 se reabre) |
| I-16 | Lectura parcial de `sessionModel.ts` | otro (verificación de origen) |
| I-18, I-19 | Contrato vs implementación y `ConfigSource.load()` | config (documentado) |
| I-20 (kernel), I-34 | `kernel`/`runtime` no consumen aún `Observability` | runtime + observability |
| I-20 (event-bus), I-30, I-36 | Triple duplicación de helpers `Result` | otro (falta paquete de utilidades puras; requiere ADR si se crea) |
| I-21 (kernel) | `parseSemVer` vive en `adapters` | adapters |
| I-21 (event-bus) | El bus no emite telemetría | observability / adapters |
| I-22 (event-bus) | Sin instancia canónica del bus | adapters o vertical |
| I-22 (kernel) | Códigos de error nuevos para capacidades/módulos | kernel (documentado) |
| I-23 (runtime) | `RuntimeSelector` desacoplado de dependencias fuera del Core | adapters |
| I-24, I-35 | `RuntimeCoordinator` no produce `RuntimeHealthInput` | runtime |
| I-25 | Falta `ConfigValueValidator` | adapters (ADR-002) |
| I-27 | Eventos `module.*` no publicados | runtime + event-bus |
| I-28, I-33 | `metrics` mantiene `MetricTags`/`MetricsSinkShape` locales | metrics (alineación con observability) |
| I-29, I-32, I-37 | Salud y cableado de `MetricsRegistry` sin productor ni consumidor | runtime / adapters |
| I-31 | `MockExporter` sin equivalente | otro (testing) |

### Bloqueantes
**Ninguna.** Ninguna incidencia abierta impide iniciar el nivel 7. Las que
condicionan trabajo futuro (I-10, I-25, I-09, I-21-kernel) se resuelven todas en
`adapters`, que es el último paquete de la secuencia.

---

## 4. Riesgos detectados

| Ref. | Riesgo | Severidad | Evidencia |
| --- | --- | --- | --- |
| R-1 | Triple duplicación de los helpers `Result` (`event-bus`, `metrics`, `observability`) más el juego de `runtime`. Crece con cada paquete nuevo. | Media | I-20, I-30, I-36 |
| R-2 | `adapters` acumula toda la deuda diferida (validación runtime, singletons, `parseSemVer`, sinks, instancias canónicas). Riesgo de sprint desproporcionado. | Alta | I-09, I-10, I-21, I-22, I-23, I-25, I-31, I-32 |
| R-3 | `notifications` carece de puerto en `@pelayo2010/ports`; su migración exigirá ampliar el nivel 3 ya cerrado. | Media | inventario de `packages/ports/src` |
| R-4 | Alcance de `vision` sin decidir (Core vs vertical), sin ADR asignada. | Media | A-04 / D-05 del baseline §5 |
| R-5 | Cero tests ejecutables en todo el Core; la validación se apoya sólo en `tsc` y ESLint. | Media | I-01, I-23 |
| R-6 | La consolidación de `ports` (I-05, I-07, I-12, I-14) sigue sin sprint asignado. | Baja | informes niveles 4-7 |

---

## 5. Conformidad de los 13 paquetes implementados con ADR-001…ADR-007

| ADR | Regla verificada | Evidencia | Resultado |
| --- | --- | --- | --- |
| ADR-001 | `contracts` no creado; nombre reservado | `packages/` no contiene `contracts`; 0 imports a `@pelayo2010/contracts` | ✅ sin regresión |
| ADR-002 | Cero validación runtime fuera de `adapters`; sin dependencias runtime en `types`/`ports` | 0 `throw`, 0 `console.*`, 0 `process.*` en `packages/*/src`; type guards diferidos (I-10, I-25) | ✅ sin regresión |
| ADR-003 | Propiedad semántica única y jerarquía descendente sin ciclos | grafo §2; sólo `authentication→identity` y `authorization→identity` | ✅ sin regresión |
| ADR-004 | Errores como `Result<T, CoreError>` serializable, sin excepciones | 0 `throw` en el Core; `metrics`, `event-bus`, `observability`, `config`, `runtime` devuelven `Result` | ✅ sin regresión |
| ADR-005 | `types` como hoja estructural estricta, sin modelos ni runtime | `types` con 0 dependencias; 6 ficheros (branded, primitives, utility, error, result) | ✅ sin regresión |
| ADR-006 | Lectura de origen sólo de lectura sobre N-1 | ningún fichero de Nokai modificado; trazas de origen en cada `IMPLEMENTATION_*` | ✅ sin regresión |
| ADR-007 | Lockstep en dos fases; sin uso del nombre `@pelayo2010/core` | 18 nombres por paquete; ninguna publicación automatizada activa (I-11, I-26 abiertas y coherentes con Fase 0/2) | ✅ sin regresión |

**Confirmación expresa:** ninguno de los 13 paquetes implementados introduce
regresión respecto de ADR-001…ADR-007. `tsc -b --force` y ESLint terminan en 0.

---

## 6. Paquetes restantes — análisis individual

| Paquete | Por qué no está implementado | Deps satisfechas | ¿Inmediato? | ¿Paralelizable? | Riesgos |
| --- | --- | --- | --- | --- | --- |
| `storage` | El nivel 7 no se había iniciado; el nivel 5 se cerró justo ahora | Sí (`types`, `ports.StoragePort`) | **Sí** | Sí, con `realtime` y `vision` | Bajo. Posible ampliación de `StoragePort` si el origen exige más operaciones (patrón I-07/I-12) |
| `realtime` | Ídem | Sí (`types`, `ports.RealtimePort`) | **Sí** | Sí | Medio: el origen probablemente acopla suscripciones a `event-bus`; requiere decidir frontera antes de codificar |
| `vision` | Ídem, más alcance abierto | Sí técnicamente (`ports.VisionPort`) | Sí en lo técnico, **no en lo normativo** | Sí | A-04/D-05: puede pertenecer a una vertical, no al Core. Requiere decisión de alcance previa |
| `notifications` | Ídem, y **no existe `NotificationsPort`** en el nivel 3 | **No** completamente | No sin ampliar `ports` | Sí, tras resolver el puerto | Toca un paquete ya cerrado (nivel 3); exige informe de ampliación |
| `adapters` | Es el último por diseño (baseline §1 regla 4) y depende de todo lo anterior | Sí para lo ya migrado; incompleto mientras falte el nivel 7 | No | No | R-2: concentra toda la deuda diferida. Debe planificarse en varios sprints |

---

## 7. Orden recomendado para finalizar la migración

Basado exclusivamente en el baseline §1 (nivel 7 → nivel 8), en el grafo real y
en las dependencias efectivamente satisfechas:

```text
1. storage        (deps completas, riesgo mínimo, valida el patrón de nivel 7)
2. realtime       (deps completas; frontera con event-bus a documentar)
3. vision         (previa decisión de alcance A-04/D-05)
4. notifications  (previa ampliación de @pelayo2010/ports con NotificationsPort)
5. adapters       (último; planificar por bloques: validación runtime → singletons → sinks/telemetría → utilidades de construcción)
```

Justificación del orden dentro del nivel 7: el baseline enumera
`storage → notifications → realtime → vision`, pero `notifications` **no tiene
puerto de entrada**, lo que lo hace no ejecutable hoy sin tocar un nivel cerrado.
El reordenamiento propuesto conserva el nivel y sólo pospone el paquete
bloqueado; no altera la secuencia entre niveles ni requiere ADR.

---

## 8. Paralelización

**Sí, con límites.** `storage`, `realtime` y `vision` son mutuamente
independientes: no comparten aristas entre sí y sólo dependen de `types` y
`ports`, ambos cerrados. Pueden implementarse en paralelo sin romper el
bootstrap, siempre que:

1. Ninguno introduzca aristas horizontales entre paquetes de nivel 7 (ADR-003:
   no hay jerarquía definida entre capacidades).
2. Ninguno modifique `@pelayo2010/ports` sin informe explícito de ampliación.
3. `vision` no comience antes de la decisión de alcance A-04/D-05.

**No paralelizables:** `notifications` (bloqueado por el puerto ausente) y
`adapters` (debe cerrar después de todo el nivel 7 por la regla 4 del baseline).

---

## 9. Conclusión

El bootstrap está en **13/18 paquetes**, con niveles 1–6 cerrados, grafo acíclico,
cero regresiones frente a ADR-001…ADR-007 y **ninguna incidencia bloqueante**.
El siguiente paquete ejecutable sin ninguna decisión previa es **`@pelayo2010/storage`**.
