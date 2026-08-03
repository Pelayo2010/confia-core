# ADR_INDEX.md — Registro de decisiones arquitectónicas de ConfÍA Core

> **Rango normativo:** Normativo (registro oficial de decisiones) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

Registro oficial de Architecture Decision Records. Ninguna migración de código
debe iniciarse sobre un área cubierta por una ADR en estado **Propuesto**.

Ubicación de los ADRs: `core/docs/adr/`.
Estados posibles: `Propuesto` → `Aceptado` | `Rechazado` | `Sustituido`.

## 1. Listado completo

| ADR | Título | Estado | Origen |
| --- | --- | --- | --- |
| [ADR-001](adr/ADR-001-paquete-contracts.md) | ¿Se crea `@pelayo2010/contracts` como paquete real? | **Aceptado** (2026-07-27, alternativa E: diferimiento con reserva normativa) | D-01 |
| [ADR-002](adr/ADR-002-validacion-runtime.md) | ¿Se adopta validación runtime (Zod u otra)? | **Aceptado** (2026-07-27, alternativa E: validación en frontera, mecanismo diferido) | D-02 |
| [ADR-003](adr/ADR-003-modelos-dominio-compartidos.md) | ¿Dónde viven los modelos de dominio compartidos? | **Aceptado** (2026-07-27, alternativa E: propiedad semántica jerárquica, `identity` raíz, sin paquete nuevo) | D-03 |
| [ADR-004](adr/ADR-004-errores-del-core.md) | ¿Los errores son paquete propio o viven en `types`? | **Aceptado** (2026-07-27, alternativa E, alcance recortado) | D-04 |
| [ADR-005](adr/ADR-005-alcance-de-types.md) | Alcance definitivo de `@pelayo2010/types` | **Aceptado** (2026-07-27, alternativa A ratificada con carta de alcance cerrada) | §7 + D-01/03/04 |
| [ADR-006](adr/ADR-006-acceso-al-origen-nokai.md) | Acceso al origen real (Nokai) | **Aceptado** (2026-07-27, alternativa A) | D-06 |
| [ADR-007](adr/ADR-007-estrategia-de-versionado.md) | Versionado independiente vs lockstep | **Aceptado** (2026-07-27, alternativa E: lockstep en dos fases, publicación diferida) | D-07 |
| [ADR-014](adr/ADR-014-cadena-de-liberacion-verificable.md) | Cadena de liberación verificable (publicación sólo por CI con provenance) | **Aceptado** (2026-07-28, alternativa C) | Auditoría 1.0.0, hallazgos A-1/A-2 |

Nota: ADR-008 a ADR-013 están reservadas al roadmap de extracción de
dispositivo (`DEVICE_CORE_EXTRACTION_ROADMAP.md` §5) y siguen sin abrir.

Nota: la decisión D-05 (`vision` como capacidad del Core o vertical de producto)
se documenta como pendiente pero **no** se convierte en ADR en este registro,
porque es una decisión de alcance de producto y no de arquitectura de paquetes.
Queda anotada en `CORE_PACKAGE_ARCHITECTURE.md` §8 a la espera de dueño.

## 2. Dependencias entre ADRs

```text
ADR-006 (acceso a Nokai) [ACEPTADA] ── desbloquea ──► ADR-001, ADR-002, ADR-003, ADR-005, ADR-007
        │
        └── es la única ADR sin dependencias de entrada

ADR-001 [ACEPTADA] ──► ADR-002 [ACEPTADA] (dónde vive el validador: en `adapters` mientras `contracts` no exista)
ADR-001 ──► ADR-004 (códigos de error de frontera; fuera del alcance aceptado)
ADR-001 [ACEPTADA] ──► ADR-007 [ACEPTADA] (cadencia de contratos; sin paquete, sin cadencia propia)
ADR-002 [ACEPTADA] ──► ADR-004 (errores de validación: forma = CoreError de ADR-004; catálogo aún fuera de alcance)
ADR-003 [ACEPTADA] ──► ADR-005 (¿modelos compartidos en types? → NO: types sin semántica de negocio)
ADR-003 [ACEPTADA] ──► ADR-007 [ACEPTADA] (acoplamiento descendente identity→…→session ⇒ lockstep de facto)
ADR-004 [ACEPTADA] ──► ADR-005 [ACEPTADA] (¿errores en types? → sí, forma serializable sin runtime)
ADR-001 ──► ADR-005 (la fusión types+contracts queda descartada: contracts no existe hoy)
```

`ADR-005` era la ADR sumidero: no podía cerrarse antes que 001, 003 y 004. Con las
tres aceptadas, **ADR-005 queda cerrada el 2026-07-27**. **ADR-007 queda cerrada
el mismo día.**

**Las siete ADR del registro están en estado `Aceptado`. No queda ninguna decisión
arquitectónica abierta.** Toda ADR futura entra como decisión nueva o como
sustitución explícita de una existente (regla de gobernanza 3).

Las aristas `ADR-001 ──► ADR-004` y `ADR-002 ──► ADR-004` quedan **satisfechas por
recorte**: el alcance aceptado de ADR-004 excluye los códigos de frontera y el
error de validación, que siguen perteneciendo a ADR-001 y ADR-002. El grafo sigue
siendo acíclico y ningún otro estado cambia.

## 3. Prioridad

| ADR | Prioridad | Justificación |
| --- | --- | --- |
| ADR-006 | Resuelta (2026-07-27) | Aceptada con alternativa A; deja de ser bloqueante de debate. |
| ADR-001 | Resuelta (2026-07-27) | Aceptada con alternativa E; deja de bloquear a 002, 005 y 007. |
| ADR-003 | Resuelta (2026-07-27) | Aceptada con alternativa E; desbloquea ADR-005 y ADR-007. |
| ADR-002 | Resuelta (2026-07-27) | Aceptada con alternativa E; política de frontera fijada, mecanismo diferido. |
| ADR-004 | Resuelta (2026-07-27) | Aceptada con alternativa E; deja de condicionar el cierre de ADR-005. |
| ADR-005 | Resuelta (2026-07-27) | Aceptada con la alternativa A ratificada; ADR-007 queda como única ADR abierta. |
| ADR-007 | Resuelta (2026-07-27) | Aceptada con alternativa E; cumple F-12 y resuelve la colisión `@pelayo2010/core` por abstención. |

## 4. Orden recomendado de resolución

```text
1. ADR-006  Acceso al origen (Nokai)            ← ACEPTADA 2026-07-27
2. ADR-001  ¿Existe @pelayo2010/contracts?          ← ACEPTADA 2026-07-27 (diferida con reserva)
3. ADR-002  Validación runtime                   ← ACEPTADA 2026-07-27 (frontera obligatoria, mecanismo diferido)
4. ADR-003  Modelos de dominio compartidos     ← ACEPTADA 2026-07-27 (propiedad semántica, identity raíz)
5. ADR-004  Taxonomía de errores                 ← ACEPTADA 2026-07-27 (adelantada)
6. ADR-005  Alcance definitivo de @pelayo2010/types  ← ACEPTADA 2026-07-27 (ratifica §7 con alcance cerrado)
7. ADR-007  Estrategia de versionado             ← ACEPTADA 2026-07-27 (lockstep en dos fases)
```

## 5. Reglas de gobernanza

1. Toda decisión arquitectónica nueva entra primero como ADR en estado `Propuesto`.
2. Una ADR no se implementa hasta pasar a `Aceptado`, con fecha y responsable.
3. Una ADR aceptada no se edita: se `Sustituye` por otra que la referencie.
4. Cada migración de código debe citar las ADRs aceptadas en las que se apoya.
5. `CORE_PACKAGE_ARCHITECTURE.md` §8 y este índice deben mantenerse sincronizados.
6. La aceptación la firma el **Propietario de la arquitectura de ConfÍA Core**, con
   fecha, alternativa elegida e informe `ADR_DECISION_REPORT_<ID>.md` asociado.

## 5.1 Criterio objetivo de creación de ADR (disparadores)

Una decisión **exige ADR** si cumple **al menos uno** de estos disparadores. Si no
cumple ninguno, se documenta en el documento afectado sin abrir ADR.

| # | Disparador | Ejemplo |
| --- | --- | --- |
| T-1 | Crea, elimina, renombra o fusiona un paquete del Core | crear `@pelayo2010/contracts` |
| T-2 | Añade, elimina o invierte una arista del grafo de dependencias | permitir `dominio → dominio` |
| T-3 | Introduce o elimina una dependencia externa de runtime en cualquier paquete del Core | adoptar Zod |
| T-4 | Cambia la superficie pública de un paquete de forma incompatible | renombrar un export |
| T-5 | Cambia la estrategia de versionado, publicación o nombres de registro | lockstep vs independiente |
| T-6 | Cambia el reparto de propiedad semántica de un modelo entre paquetes | mover `Session` de dueño |
| T-7 | Establece o levanta un bloqueo que impide migrar un nivel completo | acceso al origen |
| T-8 | Contradice, matiza o deroga una ADR ya aceptada | sustitución explícita |

No exigen ADR (y por tanto no pueden bloquear el Freeze): decisiones de alcance de
producto (p. ej. D-05, `vision`), redacción documental, formato, orden de trabajo y
configuración de herramientas que no altere T-1…T-8.

Plantilla obligatoria para toda ADR nueva: [`adr/TEMPLATE.md`](adr/TEMPLATE.md).

## 6. Decisiones registradas

| ADR | Fecha | Alternativa | Informe |
| --- | --- | --- | --- |
| ADR-006 | 2026-07-27 | A — acceso directo de sólo lectura (fallback B) | [ADR_DECISION_REPORT_ADR-006.md](ADR_DECISION_REPORT_ADR-006.md) |
| ADR-004 | 2026-07-27 | E — error serializable en `types` + `Result<T, CoreError>`, adaptación en bordes | [ADR_DECISION_REPORT_ADR-004.md](ADR_DECISION_REPORT_ADR-004.md) |
| ADR-001 | 2026-07-27 | E — diferimiento con reserva normativa y disparador objetivo de creación | [ADR_DECISION_REPORT_ADR-001.md](ADR_DECISION_REPORT_ADR-001.md) |
| ADR-002 | 2026-07-27 | E — validación obligatoria en frontera (`adapters`), cero dependencias, mecanismo diferido | [ADR_DECISION_REPORT_ADR-002.md](ADR_DECISION_REPORT_ADR-002.md) |
| ADR-003 | 2026-07-27 | E — propiedad semántica jerárquica con `identity` como raíz; sin `@pelayo2010/domain`; transversales reservados a `contracts` | [ADR_DECISION_REPORT_ADR-003.md](ADR_DECISION_REPORT_ADR-003.md) |
| ADR-005 | 2026-07-27 | A ratificada — `types` = vocabulario estructural + `CoreError`/`Result` de ADR-004; lista de admisión y de prohibición cerradas | [ADR_DECISION_REPORT_ADR-005.md](ADR_DECISION_REPORT_ADR-005.md) |
| ADR-007 | 2026-07-27 | E — Fase 0 sin publicación (`0.0.0`, workspace interno) → Fase 1 lockstep en `0.1.0` por disparador; `@pelayo2010/core` no se publica desde este repositorio | [ADR_DECISION_REPORT_ADR-007.md](ADR_DECISION_REPORT_ADR-007.md) |
