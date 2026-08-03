# IMPLEMENTATION_ADAPTERS_V1.md — Migración de `@pelayo2010/adapters`

> **Rango normativo:** Informe de implementación (no normativo; deriva de ADR-001…007, `ARCHITECTURE_BASELINE_V1.md`, `B04_BOUNDARY_RESOLUTION.md` e `IMPORT_RULES.md`) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Paquete:** `@pelayo2010/adapters` (nivel 8, último del bootstrap)
- **Dependencias declaradas:** `types`, `ports`, `config`, `event-bus`,
  `metrics`, `observability`, `storage`, `realtime`, `vision`, `notifications`.
  Cero dependencias npm externas.

## 1. Alcance

`adapters` es la única frontera tecnológica del Core (ADR-002). Recoge
exclusivamente lo que los informes anteriores difirieron aquí de forma expresa.

| Trabajo diferido | Origen de la exclusión | Fichero destino | Estado |
|---|---|---|---|
| Validación runtime de frontera | ADR-002; exclusiones de `config`, `metrics`, `vision`, `notifications` | `src/validation/validator.ts` | Migrado |
| Patrón de clave de configuración | `IMPLEMENTATION_CONFIG_V1.md` | `src/config/config-key.ts` | Migrado |
| Fuentes de configuración (registro, whitelist, entorno) | `IMPLEMENTATION_CONFIG_V1.md` | `src/config/config-source.ts` | Migrado |
| Proyección y validación del esquema sobre datos crudos | ADR-002 | `src/config/config-validation.ts` | Migrado |
| Implementación de la lectura de configuración | `config` es declarativo (cero runtime) | `src/config/readable-config.ts` | Migrado |
| Escritura de logs en consola | `IMPLEMENTATION_OBSERVABILITY_V1.md`; IMPORT_RULES R-5 | `src/observability/console-adapters.ts` | Migrado |
| Destino de consola del `ConsoleExporter` | `IMPLEMENTATION_METRICS_V1.md` D-M9 | `src/metrics/console-metrics.ts` | Migrado |
| Publicación HTTP del scrape de Prometheus | `IMPLEMENTATION_METRICS_V1.md` §3 | `src/metrics/prometheus-http.ts` | Migrado |
| Telemetría del bus de eventos | `IMPLEMENTATION_EVENT_BUS_V1.md` | `src/event-bus/instrumentation.ts` | Migrado |
| Implementación de `CoreStoragePort` | `IMPLEMENTATION_SPRINT_S1_V1.md` | `src/storage/client-storage-adapter.ts` | Migrado |
| Implementación de `CoreRealtimePort` | `IMPLEMENTATION_SPRINT_S1_V1.md` | `src/realtime/client-realtime-adapter.ts` | Migrado |
| Implementación de `CoreVisionPort` e inyección del detector | `IMPLEMENTATION_SPRINT_S1_V1.md` D-V6 | `src/vision/detector-vision-adapter.ts` | Migrado |
| Transporte de notificaciones y registro de entregas | `IMPLEMENTATION_NOTIFICATIONS_V1.md` I-41 | `src/notifications/delivery-adapters.ts` | Migrado |
| Cliente OpenTelemetry concreto | ADR-002 | — | Excluido (I-47) |
| Cliente Supabase concreto | IMPORT_RULES R-5 | — | Excluido (I-46) |
| Servidor HTTP, sockets, SMTP, FCM/APNs/WebPush/Twilio | ADR-002 | — | Excluido (I-48) |

**16 ficheros** en `src/` (13 módulos de adaptador, `result.ts`, `errors.ts` e
`index.ts`).

## 2. Principio de inyección estructural

`IMPORT_RULES.md` R-5 prohíbe a **todo** fichero de `packages/**` importar
`react`, `@supabase/*`, `@tanstack/*` y usar `window`/`document`/`process`. La
regla es vigente y el Architecture Freeze v1 impide relajarla sin una ADR nueva,
que este sprint no crea. En consecuencia, cada proveedor externo entra como
**forma estructural inyectada** (`StorageClient`, `RealtimeClient`,
`PoseDetectorClient`, `NotificationTransport`, `ConsoleLike`): el adaptador
traduce contratos y aísla excepciones, y el anfitrión pasa el cliente real.
Ninguna dependencia npm entra en `core/`.

## 3. Divergencias

| Id | Elemento | Decisión | Motivo | ADR | Impacto |
|---|---|---|---|---|---|
| D-A1 | Clientes de proveedor (Supabase, OTel, detector de pose) | Inyección estructural, sin importar la librería | IMPORT_RULES R-5 vigente bajo el Freeze | ADR-002 | El anfitrión aporta el cliente; el Core no fija proveedor |
| D-A2 | Librería de validación | No se adopta ninguna; validadores propios sin dependencias | La elección quedó diferida | ADR-002 | Superficie mínima, sustituible sin tocar el dominio |
| D-A3 | Fuentes de configuración del origen | Reimplementadas como funciones puras | El origen congelaba objetos y lanzaba | ADR-004 | Sin `throw` ni congelado defensivo |
| D-A4 | Lectura de entorno | Recibe el registro ya leído | Prohibido `process` en `packages/**` | ADR-002, R-5 | El anfitrión lee el entorno |
| D-A5 | Publicación de Prometheus | Devuelve una respuesta estructural | No se abren sockets en el Core | ADR-002 | El anfitrión enruta la respuesta |
| D-A6 | Fallos de proveedor | Excepción capturada y traducida a `Result` con el código del dominio | Cero `throw` | ADR-004 | Errores serializables y homogéneos |
| D-A7 | Salida del detector de pose | Normalizada y descartada si no encaja | Validación de frontera | ADR-002 | Datos malformados no entran al dominio |
| D-A8 | Registro singleton del puerto de visión | No se reintroduce; el puerto se construye e inyecta | Sin estado global mutable | ADR-004 | El anfitrión posee la instancia |

## 4. Incidencias no bloqueantes

| Id | Descripción | Motivo | Se resuelve en | Impacto |
|---|---|---|---|---|
| I-46 | Sin integración directa con Supabase (storage/realtime) | R-5 prohíbe `@supabase/*` en `packages/**` y el Freeze impide relajarlo sin ADR | ADR nueva o app anfitriona | El anfitrión pasa el cliente; acoplamiento nulo |
| I-47 | Sin `Meter` de OpenTelemetry ni cliente Prometheus reales | Misma restricción; el exportador ya recibe el `meter` inyectado | Igual que I-46 | Ninguno funcional |
| I-48 | Sin transporte HTTP/SMTP/push propio | ADR-002: el Core no abre I/O | App anfitriona | El anfitrión aporta el transporte |
| I-49 | Sin tests automatizados en el paquete | El monorepo aún no fija política de pruebas por paquete | Sprint de calidad posterior | Verificación por `tsc` y `eslint` |
| I-50 | Helpers `Result` duplicados (`src/result.ts`) | `@pelayo2010/types` no emite runtime (ADR-005) | Pendiente de gobernanza (I-30, I-40) | Duplicación controlada, no exportada |

## 5. Verificaciones

| Comprobación | Resultado |
|---|---|
| `tsc -b --force` (monorepo) | Exit 0 |
| `eslint packages` | Exit 0, sin advertencias |
| Emisión JS/`.d.ts` de los 18 paquetes | Generada en `packages/*/dist` |
| Grafo acíclico | Verificado: `adapters` es sumidero, nadie lo importa (R-2) |
| Imports permitidos | Sólo `@pelayo2010/*` del baseline y relativos internos |
| Dependencias externas | Ninguna: `package.json` sin `dependencies` |
| `throw` en `packages/**` | 0 ocurrencias |
| `console`/`process`/`window`/`document` | 0 ocurrencias (la consola es un parámetro `ConsoleLike`) |
| Estado mutable | Encapsulado en clausuras; sin estado de módulo ni singletons |
| API pública | `src/index.ts` como único punto de entrada |

## 6. Conformidad con los ADR

| ADR | Conformidad |
|---|---|
| ADR-001 | No se crea ni se usa `@pelayo2010/contracts` |
| ADR-002 | Toda la validación runtime del Core vive aquí; ninguna dependencia externa entra |
| ADR-003 | Los adaptadores no declaran modelos: reutilizan los del paquete dueño |
| ADR-004 | Cero `throw`; todo fallo es `Result` con `CoreError` del dominio afectado |
| ADR-005 | `@pelayo2010/types` se usa sólo como vocabulario estructural |
| ADR-006 | Origen canónico leído en modo lectura; no se ha modificado |
| ADR-007 | Nombre `@pelayo2010/adapters`, versionado por paquete; sin prefijos heredados |