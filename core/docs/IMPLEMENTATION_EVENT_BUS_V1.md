# IMPLEMENTATION_EVENT_BUS_V1.md — Migración de `@pelayo2010/event-bus`

> **Rango normativo:** Informe de implementación (rango 6, no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Paquete:** `@pelayo2010/event-bus` (nivel 5, primer paquete del nivel según
  `ARCHITECTURE_BASELINE_V1.md` §1: `event-bus → metrics → observability`).
- **Origen (ADR-006, solo lectura):** `Nokai Project` (`104f5401-…`),
  `src/core/framework/events/**` y `src/core/events/canonicalBus.ts`.
- **Marco:** Architecture Freeze v1, ADR-001…007, `B04_BOUNDARY_RESOLUTION.md` §3.5.
- **No hace:** no modifica paquetes ya cerrados, no crea ADR, no altera la
  secuencia de migración.

---

## 1. Elementos migrados

| Elemento del origen | Fichero destino | Clasificación |
|---|---|---|
| `EventTopic`, `EventId` (`events/types.ts` L17-18) | `src/topic.ts` | contrato |
| `isValidEventTopic`, `asEventTopic` (`EventTopic.ts` L14-32) | `src/topic.ts` (`parseEventTopic`) | helper puro |
| `EventEnvelope`, `EventHandler`, `Subscription` (`events/types.ts` L20-36) | `src/envelope.ts` | contrato |
| `EventBusOptions` (`events/types.ts` L38-46) | `src/event-bus.ts` | contrato |
| Interfaz `EventBus` (`EventBus.ts` L36-54) | `src/event-bus.ts` | contrato |
| `InMemoryEventBus`, `defaultIdFactory`, `createEventBus` (`EventBus.ts` L56-261) | `src/in-memory-event-bus.ts` | implementación con estado |
| `EventBusError` y subclases (`EventBusError.ts` L14-53) | `src/errors.ts` | contrato (códigos) |
| `EventBusBuilder` (`EventBusBuilder.ts` L15-43) | `src/builder.ts` | builder |

Añadido no procedente del origen: `src/result.ts` (helpers internos `ok`/`err`/
`coreError`/`messageOf`), necesario por ADR-004 y **no exportado**.

## 2. Cobertura del baseline

`B04_BOUNDARY_RESOLUTION.md` §3.5 asigna a `@pelayo2010/event-bus` exactamente
«`EventBus` y bus canónico» (`framework/events/`, `core/events/canonicalBus.ts`).

| Unidad del baseline | Estado |
|---|---|
| `framework/events/types.ts` | migrado íntegro (salvo D-EB2) |
| `framework/events/EventTopic.ts` | migrado íntegro (D-EB3) |
| `framework/events/EventBusError.ts` | migrado como códigos (D-EB1) |
| `framework/events/EventBus.ts` | migrado íntegro (D-EB3, D-EB4) |
| `framework/events/EventBusBuilder.ts` | migrado (D-EB2) |
| `core/events/canonicalBus.ts` | **excluido** (D-EB5) |

**Cobertura: 5/6 unidades migradas; la sexta excluida con justificación.**
No queda código legacy del área sin clasificar, no hay implementaciones
parciales y no hay TODOs.

## 3. Elementos excluidos del paquete

| Elemento | Paquete destino | Justificación |
|---|---|---|
| `EventBusOptions.logger`, `EventBusOptions.metrics`, `EventBusBuilder.withLogger`, todas las llamadas `metrics.counter/histogram` | `@pelayo2010/observability` | B04 §3.4 (criterio C-4): logging y métricas son propiedad de `observability`; además `observability` es posterior en el nivel 5 y no puede ser dependencia aquí |
| `FrameworkError` / `FrameworkErrorOptions` (base de `EventBusError`) | ninguno | ADR-004 sustituyó la jerarquía de clases por `CoreError` |
| `assertNonEmptyString` (`framework/guards.ts`) | `@pelayo2010/runtime` | B04 §3.3; su equivalente local devuelve `Result`, sin importar `runtime` |
| `InvalidArgumentError` (`framework/errors.ts`) | ninguno | ADR-004 |
| `core/events/wearableEvents.ts` | fuera del Core | payload de dominio de la vertical (`CORE_PACKAGE_ARCHITECTURE.md` L107) |
| Prefijo `NOKAI_CORE_*` en los códigos | — | ADR-007 (renuncia al nombre heredado) |

## 4. Divergencias respecto al legacy

| Id | Elemento afectado | Divergencia | Motivo / documento | Impacto técnico |
|---|---|---|---|---|
| D-EB1 | `EventBusError` y subclases | Clases → `EventBusErrorCode` + `EventBusError = CoreErrorOf<…>` | ADR-004 | El consumidor discrimina por `code`; `isEventBusError` desaparece (sin `instanceof`) |
| D-EB2 | `EventBusOptions.logger` / `.metrics`, `EventBusBuilder.withLogger` | No migrados | B04 §3.4, C-4 | El bus no emite telemetría; la instrumentación se hará por composición desde `observability`/`adapters` |
| D-EB3 | `asEventTopic`, `subscribe`, `publish`, `handlerCount`, `clear` | `throw` → `Result<T, EventBusError>` | ADR-004 | Firma distinta a la del origen; obliga a comprobar el resultado |
| D-EB4 | `publishStrict` | Eliminado; `publish` devuelve `PublishReport` con `delivered` y `failures` | ADR-004 (el Core no lanza) | Un único camino de publicación; el modo «estricto» se resuelve inspeccionando `failures` |
| D-EB5 | `getCanonicalEventBus`, `_resetCanonicalEventBusForTests` | No migrados | ADR-003 y `IMPORT_RULES.md`: el Core no expone estado global de proceso; además el helper de test es infraestructura de la vertical | El consumidor decide el ciclo de vida de su instancia |
| D-EB6 | Helpers `ok`/`err`/`coreError`/`messageOf` | Duplicados internamente en `src/result.ts` en lugar de importarlos de `@pelayo2010/runtime` | ADR-005 (`types` sin runtime) y ausencia de decisión que autorice `event-bus → runtime` | Ligera duplicación privada; evita crear una arista de dependencia no decidida (ver I-20) |
| D-EB7 | `defaultIdFactory` con contador de módulo (`EventBus.ts` L61-66) | Contador encapsulado por instancia (`createDefaultIdFactory`) | B04 C-3 / criterio de estado encapsulado | Elimina estado global mutable de módulo; los ids siguen siendo únicos por bus |
| D-EB8 | Validación de `meta.source` vía `assertNonEmptyString` | Comprobación local que devuelve `Result` | ADR-002 (la validación de frontera es de `adapters`; ésta es invariante de dominio) y ADR-004 | Sin dependencia a `runtime`; sin `throw` |
| D-EB9 | `Brand<string, …>` del origen | `Branded<string, …>` de `@pelayo2010/types` | ADR-005 | Vocabulario estructural único en el Core |

## 5. Incidencias (no bloqueantes)

| Id | Descripción | Motivo | Paquete donde se resuelve |
|---|---|---|---|
| I-20 | Duplicación de las factorías de `Result` (`ok`, `err`, `coreError`, `messageOf`) entre `runtime` y `event-bus` | No existe decisión aceptada que autorice la arista `event-bus → runtime` ni un paquete de helpers puros; no se inventa aquí (ver §7) | Requiere ADR futura; entretanto, cada paquete mantiene su copia privada |
| I-21 | El bus no emite métricas ni logs (contadores `eventbus.*` y el histograma `eventbus.dispatch.duration_ms` del origen) | Telemetría excluida por D-EB2 | `@pelayo2010/observability` (contratos) + `@pelayo2010/metrics` (backend), por composición |
| I-22 | No existe instancia canónica compartida del bus | D-EB5 | `@pelayo2010/adapters` o la vertical consumidora |
| I-23 | El paquete no incluye tests | Los paquetes ya cerrados del Core tampoco los incluyen; la política de tests del Core sigue pendiente | Definición global de testing del Core |

## 6. Verificaciones

| Verificación | Resultado | Evidencia |
|---|---|---|
| `tsc -b --force` | **exit 0**, sin errores | build del monorepo completo |
| `eslint packages` | **exit 0**, sin errores ni avisos | lint raíz |
| Dependencias del paquete | sólo `@pelayo2010/types` (`import type`) y rutas relativas | `tsconfig.json` con una única referencia (`../types`) |
| Imports prohibidos | ninguno: cero `adapters`, cero `observability`, cero `metrics`, cero `runtime`, cero librerías externas, cero React/DOM | revisión de los 7 ficheros |
| Grafo interno | acíclico: `errors → (nada)`, `result → types`, `topic → errors,result`, `envelope → topic`, `event-bus → envelope,errors,topic`, `in-memory → event-bus,…`, `builder → in-memory`, `index → todos` | — |
| `throw` en el paquete | **cero** | ningún `throw` en `src/**` |
| Estado mutable | encapsulado en campos privados de instancia (`handlers`, `disposed`, `HandlerEntry.active`, contador del `idFactory`) | `in-memory-event-bus.ts` |
| API pública | mínima y coherente con `kernel`/`runtime`: tipos + factorías + un builder; nada interno (`result.ts` no se exporta) | `src/index.ts` |

## 7. Conformidad con las ADR

| ADR | Conformidad |
|---|---|
| ADR-001 (`contracts` diferido) | No se crea ni se importa `@pelayo2010/contracts` |
| ADR-002 (validación runtime) | Sin librería de validación; sólo invariantes de dominio (formato de topic, tipo de handler). La validación de frontera queda en `adapters` |
| ADR-003 (propiedad semántica) | `EventTopic`, `EventEnvelope` y `EventBus` tienen un único propietario: este paquete. No se importan modelos de dominio |
| ADR-004 (errores) | Cero clases de error, cero `throw`; `Result<T, EventBusError>` en toda operación falible |
| ADR-005 (alcance de `types`) | No se añade nada a `types`; se consumen `Branded`, `Result`, `Ok`, `Err`, `CoreError` |
| ADR-006 (acceso al origen) | Lectura de `Nokai Project` únicamente; sin escritura ni modificación del origen |
| ADR-007 (versionado) | Paquete `@pelayo2010/event-bus@0.0.0` en lockstep; prefijo `NOKAI_CORE` descartado |
| `B04_BOUNDARY_RESOLUTION.md` | §3.5 respetado: el bus se migra aquí; telemetría a `observability`/`metrics`; ejecución del kernel intacta en `runtime` |

## 8. Dictamen

> **`@pelayo2010/event-bus` queda implementado y cerrado el 2026-07-27.**
> Siguiente paquete del baseline: `@pelayo2010/metrics` (nivel 5).
