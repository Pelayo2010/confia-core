# IMPLEMENTATION_NOTIFICATIONS_V1.md — Migración de `@pelayo2010/notifications`

> **Rango normativo:** Informe de implementación (no normativo; deriva de ADR-001…007, `ARCHITECTURE_BASELINE_V1.md` y `B04_BOUNDARY_RESOLUTION.md`) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Paquete:** `@pelayo2010/notifications` (nivel 7 del bootstrap)
- **Origen leído (ADR-006, solo lectura):** `Nokai Project`, directorio
  `src/core/notifications/**` (`types.ts`, `dispatcher.ts`, `realtimeOptimizer.ts`).
- **Dependencia declarada:** `@pelayo2010/types` (única; solo `import type`).

## 1. Decisión de existencia del paquete

`MIGRATION_CHECKPOINT_V2.md` §1 marcaba `notifications` como P3 con el bloqueo
«no hay `NotificationsPort` en `ports`». La lectura del origen resuelve el
bloqueo con evidencia objetiva:

| Evidencia | Consecuencia |
|---|---|
| `src/core/notifications/` existe en el origen canónico con lógica propia | Hay dominio real, no una carpeta vacía |
| `types.ts` declara vocabulario propio (tier, canal, tipo de mensaje) y los puertos de adaptador y de registro | Existe modelo y contrato propios (ADR-003: dueño único) |
| `dispatcher.ts` y `realtimeOptimizer.ts` contienen decisión pura (clasificación, fan-out, dedup, throttle, merge) | El paquete no es sólo infraestructura |
| El transporte (push, vibración, in-app) vive fuera, tras un puerto | La frontera cae en `adapters` (ADR-002) |

**Conclusión:** `notifications` **sí** es un paquete del Core. El bloqueo del
checkpoint se disuelve porque los puertos son propiedad semántica del dominio
(ADR-003) y viven en el paquete, no en `@pelayo2010/ports`, cuyo nivel 3 aloja sólo
puertos estructurales transversales y está cerrado.

## 2. Matriz de migración

| Elemento del origen | Destino | Estado |
|---|---|---|
| `NotificationTier`, canal, tipo de mensaje, payload | `src/types.ts` | Migrado |
| Puertos de adaptador y de registro | `src/ports.ts` | Migrado |
| Clasificación de prioridad y fan-out a canales | `src/routing.ts` | Migrado |
| Deduplicación, throttle y merge (`realtimeOptimizer.ts`) | `src/optimizer.ts` | Migrado |
| Fan-out y dedup por mensaje (`dispatcher.ts`) | `src/dispatch.ts` | Migrado |
| Errores del dominio (normalizados) | `src/errors.ts` | Migrado |
| Registro de adaptadores como singleton de módulo | — | Excluido (ADR-004; inyección en `adapters`) |
| Cola temporal del tier `medium` (`setTimeout`) | `@pelayo2010/runtime` | Excluido (B-04: planificación = ejecución) |
| Transporte concreto (push, in-app, vibración, FCM/APNs/WebPush/SMTP) | `@pelayo2010/adapters` | Excluido (ADR-002) |
| `console.warn` de diagnóstico | `@pelayo2010/observability` / `adapters` | Excluido (C-4) |

**Cobertura:** 10/10 grupos del origen tratados; 6 migrados, 4 excluidos con
justificación. **8 ficheros** en `src/`.

## 3. Divergencias

| Id | Elemento | Decisión | Motivo | ADR | Impacto |
|---|---|---|---|---|---|
| D-N1 | Campos del payload | `snake_case` → `camelCase` | Coherencia con el Core ya migrado | ADR-003 | Renombrado de campos |
| D-N2 | `CoachMessageRow` | Modelo de dominio sin vínculo con tabla | El Core no conoce persistencia | ADR-003 | Desacople de la base de datos |
| D-N3 | Puertos del dominio | Declarados en `notifications`, no en `ports` | Propiedad semántica | ADR-003 | `ports` permanece cerrado |
| D-N4 | Registro de adaptadores y `Set` de dedup | Estado explícito pasado por parámetro | Prohibido el estado global mutable | ADR-004 | El llamante posee el estado |
| D-N5 | Optimizador | Servicio puro con `OptimizerState` explícito | Sin singletons | ADR-004 | Determinista y testeable |
| D-N6 | `deliver`/`record` | `AsyncResult` en lugar de `boolean`/`void` con `console.warn` | Fallos explícitos | ADR-004 | Cambio de firma |
| D-N7 | Retardo del tier `medium` | Sólo se expone la decisión (`shouldDeferMedium`) | La planificación temporal es de `runtime` | B-04 | El llamante decide cuándo entregar |

## 4. Incidencias no bloqueantes

| Id | Descripción | Motivo | Se resuelve en | Impacto |
|---|---|---|---|---|
| I-38 | No existe `NotificationsPort` en `@pelayo2010/ports` | Nivel 3 cerrado; los puertos son del dominio (D-N3) | Ninguno: resuelto por diseño | Ninguno |
| I-39 | La cola temporal del tier `medium` no tiene implementación | Excluida por D-N7 | `@pelayo2010/runtime` o la vertical | El llamante programa el retardo |
| I-40 | `src/result.ts` duplica helpers ya presentes en otros paquetes | `@pelayo2010/types` no emite runtime | Pendiente de gobernanza (igual que I-30) | Duplicación controlada |
| I-41 | Ningún transporte implementa los puertos de entrega | Frontera diferida | `@pelayo2010/adapters` (resuelto: ver `IMPLEMENTATION_ADAPTERS_V1.md`) | Ninguno tras el nivel 8 |

## 5. Verificaciones

| Comprobación | Resultado |
|---|---|
| `tsc -b --force` | Exit 0 |
| `eslint packages` | Exit 0 |
| Grafo interno acíclico | Verificado: 0 ciclos |
| Imports permitidos | Solo `@pelayo2010/types` (`import type`) y relativos |
| Cero `throw`, cero `console`, cero externos | Verificado |
| Estado mutable | Explícito y propiedad del llamante; sin estado de módulo |
| Exportaciones mínimas | `src/result.ts` no se exporta |

## 6. Conformidad con los ADR

ADR-001 (sin `contracts`), ADR-002 (cero transporte y cero validación runtime),
ADR-003 (dueño único del dominio), ADR-004 (`Result`, sin `throw`), ADR-005
(`types` sólo como vocabulario), ADR-006 (origen leído en modo lectura),
ADR-007 (nombre `@pelayo2010/notifications`, sin prefijos heredados).