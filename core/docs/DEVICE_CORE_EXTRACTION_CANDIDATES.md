# DEVICE_CORE_EXTRACTION_CANDIDATES

Analisis de la integracion CoolPet (proyecto **PetMindAI**, acceso cross-project de solo lectura)
para identificar que es extraible a ConfIA Core como base agnostica valida para **cualquier
fabricante de dispositivos inteligentes**.

- Estado: **analisis - sin implementacion**
- Fecha: 2026-07-29
- Origen analizado: `src/lib/devices/**`, `src/lib/tracking/**`, `src/lib/device-intelligence/**` (PetMindAI)
- Restriccion vigente: Architecture Freeze v1. Nada de lo aqui propuesto se implementa sin ADR de nueva version del Core.

## 1. Mapa de la integracion analizada

| Capa | Ubicacion en PetMindAI | Naturaleza |
|---|---|---|
| Modelo comun de telemetria | `devices/platform/telemetry.ts` | agnostica por diseno |
| Contratos de plataforma (Provider/Adapter/Normalizer/Router) | `devices/platform/contracts.ts` | agnostica por diseno |
| Capacidades y resolucion | `devices/platform/capabilities.ts`, `capability-resolver.ts` | agnostica |
| Normalizador de telemetria | `devices/platform/normalizer.ts` | agnostica, con heuristicas de confianza |
| Registry / Router / Health monitor | `devices/platform/registry.ts`, `router.ts`, `health-monitor.ts` | agnostica |
| Gestion de dispositivos (ciclo de vida, inventario, propiedad, firmware, metricas) | `devices/management/**` | agnostica con acoplamiento `petId` |
| Command Center (cola, idempotencia, reintentos, TTL, auditoria, transiciones) | `devices/command-center/**` | agnostica con vocabulario de collar |
| Integracion/transporte (link, correlacion, bootstrap, simulador) | `devices/integration/**` | agnostica, con `terminalId` de JT808 |
| CoolPet Cloud (HTTP, auth, API, sync incremental, mapping) | `devices/providers/coolpet/cloud/**` | patron reutilizable, implementacion especifica |
| CoolPet protocolo binario JT/T 808 | `devices/providers/coolpet/{protocol,reader,mapper,commands}.ts` | especifico de fabricante |
| Device Intelligence | `device-intelligence/**` | agnostico de fabricante, especifico de mascotas |
| Persistencia y server functions | `tracking/sync.server.ts`, `*.functions.ts` | especifico de producto e infraestructura |

## 2. Clasificacion

### A. Reutilizable inmediatamente

Codigo ya agnostico: migrable casi tal cual, cambiando rutas de import y respetando las reglas del
Core (ESM puro, cero dependencias de terceros).

| # | Candidato | Origen | Destino propuesto | Prioridad | Impacto |
|---|---|---|---|---|---|
| A-1 | Modelo comun de telemetria (`TelemetryKind`, `TelemetryOrigin`, `TelemetryMeta`, payloads Location/Battery/Motion/Activity, `ISO8601`, `FixSource`) | `platform/telemetry.ts` | `@pelayo2010/device-telemetry` (nuevo) | Alta | Alto - es el vocabulario que hace intercambiables a los fabricantes |
| A-2 | Contratos `DeviceProvider`, `DeviceAdapter`, `DeviceDescriptor`, `DeviceModelDescriptor`, `Clock` | `platform/contracts.ts` | `@pelayo2010/ports` | Alta | Alto - define el punto de extension por fabricante |
| A-3 | Sistema de capacidades (`DeviceCapability`, `CapabilitySet`, resolutor modelo-capacidad) | `platform/capabilities.ts`, `capability-resolver.ts` | `@pelayo2010/device-platform` | Alta | Alto - elimina los `if (provider === ...)` |
| A-4 | Normalizador de telemetria (validacion, clamps, dedupe, `confidence`) | `platform/normalizer.ts` | `@pelayo2010/device-platform` | Alta | Alto - un unico saneado para N fabricantes |
| A-5 | Registry de providers, Router de eventos y Health monitor | `platform/registry.ts`, `router.ts`, `health-monitor.ts` | `@pelayo2010/device-platform` | Media | Alto |
| A-6 | `ByteReader` con control de limites y errores tipados | `providers/coolpet/reader.ts` | `@pelayo2010/binary-codec` (nuevo) | Media | Medio - solo hay que quitar el literal "CoolPet" de los mensajes |
| A-7 | Logger inyectable con `safeFields` (redaccion de token/secret/password/authorization) | `providers/coolpet/logging.ts` | `@pelayo2010/observability` o `guardrails` | Alta | Medio - regla de seguridad transversal, coste casi nulo |
| A-8 | Cursor store / watermark por clave (puerto + implementacion en memoria) | `providers/coolpet/cloud/types.ts`, `sync.ts` | `@pelayo2010/ports` + kernel de sync | Media | Alto |
| A-9 | Reloj inyectable y `fixedClock` para tests deterministas | `platform/*` | `@pelayo2010/types` | Alta | Medio - condicion previa para que lo demas sea testeable |
| A-10 | Simulador de dispositivo y transporte programable de pruebas | `integration/simulator.ts` | `@pelayo2010/device-testing` | Baja | Medio |

### B. Requiere generalizacion

Logica valiosa, hoy atada a nombres, DTOs o supuestos de CoolPet, JT808 o el dominio mascota.

| # | Candidato | Que generalizar | Prioridad | Impacto |
|---|---|---|---|---|
| B-1 | Cliente HTTP con reintentos, backoff exponencial, timeout, `sleeper` inyectable y clasificacion de errores | Extraer cliente resiliente generico; 401/403/429/5xx es universal, el envelope `{code,msg,data}` y los codigos 1002/1029 pasan a `ResponseClassifier` inyectable | Alta | Alto - todo fabricante cloud lo necesita |
| B-2 | Sesion de autenticacion: single-flight, renovacion proactiva con `tokenSkewMs`, `invalidate()` reactivo, token nunca logueado | `TokenSession` generica con `login`/`refresh` inyectables; hoy conoce `account/password/appSecret` y DTOs del partner | Alta | Alto - patron repetido en cada integracion cloud |
| B-3 | Sincronizacion incremental por watermark: ventana maxima, idempotencia estricta, aislamiento de fallo por dispositivo, incidencias acumuladas | Solo es especifico por `cursorKey("coolpet:...")` y por los flujos fijos location/status/alarm: parametrizar los streams | Alta | Alto - es el corazon operativo |
| B-4 | Errores tipados (`ApiError`, `TokenExpired`, `RateLimit`, `Network`, `Mapping`, `InvalidPacket`, `isRetryable`) | Quitar prefijo de fabricante y alinear con `CoreError`/`Result` (ADR-004) | Alta | Alto - condicion para reintentos y observabilidad uniformes |
| B-5 | Normalizacion temporal (epoch s/ms, `YYYY-MM-DD HH:mm:ss` sin zona) | Problema universal en fabricantes legacy: `parseVendorTimestamp` con reglas configurables | Media | Alto - fuente tipica de bugs silenciosos |
| B-6 | Mapa de `FixSource` (g/gps/w/wifi/lbs/cell/ble/manual) | El destino ya es agnostico; el diccionario de alias debe ser tabla inyectable | Media | Medio |
| B-7 | Command Center completo (cola, idempotencia, TTL, reintentos, transiciones, auditoria, scheduler) | Motor agnostico; `DeviceCommandName` (find, led_on, buzzer, firmware_update) pasa a catalogo declarado por el provider | Media | Alto, con volumen de extraccion grande |
| B-8 | Gestion de dispositivos: ciclo de vida, inventario, propiedad, provisioning, firmware, metricas | Sustituir `petId` por un `subjectId` opaco propiedad del consumidor | Media | Alto |
| B-9 | Registro de vinculacion `providerDeviceId <-> deviceId <-> subjectId`, estados de enlace y correlacion | Quitar `terminalId` (JT808) y `petId` | Media | Alto |
| B-10 | Observabilidad de integracion (transport -> adapter -> sink por `correlationId`, health por componente) | Casi agnostico; alinear nomenclatura y tipos | Baja | Medio |
| B-11 | Heuristica de `confidence` por fuente y precision del fix | Valida como politica por defecto, pero las constantes (0.95/0.7/0.5, 5 m a 500 m) deben ser sustituibles | Baja | Medio |
| B-12 | Config resoluble con endpoints inyectables y valores por defecto | Patron `resolveConfig` generico con mapa de endpoints tipado por fabricante | Media | Medio |

### C. Especifico de CoolPet - no extraer

Permanece en el paquete del fabricante. Sirve como primera implementacion de referencia para
validar los puertos del Core.

| # | Elemento | Motivo |
|---|---|---|
| C-1 | `protocol.ts`: bits de estado y alarma, TLV extra 0xE1-0xE6, palabras de control 0x8105, parametros 0x8103, modos de trabajo | Semantica propietaria sobre JT/T 808 |
| C-2 | `mapper.ts` y `cloud/mapping.ts`: nombres de campo del partner, `imei ?? deviceId`, DTOs CoolPet | Unico lugar autorizado a conocer el vocabulario del fabricante |
| C-3 | `models.ts` y `capabilities.ts` de CoolPet | Catalogo de hardware concreto |
| C-4 | `cloud/api.ts` (rutas `/api/device/list`, `/api/auth/login`) y codigos 1002/1029 | Contrato HTTP del partner |
| C-5 | `commands.ts` (codificacion binaria de comandos) | Depende del firmware |
| C-6 | `provider.ts`, `factory.ts`, `bootstrap.ts` de CoolPet | Ensamblaje concreto; util como plantilla, no como codigo compartido |

### D. No recomendable extraer

| # | Elemento | Motivo |
|---|---|---|
| D-1 | `tracking/sync.server.ts`, `*.functions.ts`, Supabase, tabla `device_state`, RLS | Infraestructura y persistencia del producto; el Core es agnostico de backend |
| D-2 | `device-intelligence/**`, Smart Timeline, agentes de comportamiento y salud | Especifico del dominio mascota; su parte generica ya vive en `@pelayo2010/recommendation-engine` |
| D-3 | Umbrales por especie, edad y tamano; patrones de comportamiento | Semantica de producto |
| D-4 | Componentes React, rutas y hooks de UI de dispositivos | El Core no publica UI |
| D-5 | Alertas y notificaciones ligadas a mascota o usuario | Reglas de negocio del consumidor |
| D-6 | Credenciales, endpoints y secretos del partner | Configuracion operativa |

## 3. Priorizacion agregada

| Orden | Bloque | Contenido | Justificacion |
|---|---|---|---|
| 1 | Vocabulario | A-1, A-2, A-3, A-9, B-4 | Sin modelo comun ni puertos, nada mas es extraible de forma coherente |
| 2 | Higiene de integracion | A-7, B-1, B-2, B-12 | Alto valor, bajo volumen, riesgo bajo |
| 3 | Nucleo operativo | A-4, A-5, A-8, B-3, B-5, B-6 | Normalizacion y sync idempotente: el mayor ahorro real por fabricante |
| 4 | Gestion y enlace | B-8, B-9, B-10 | Requiere decidir el reemplazo agnostico de `petId` |
| 5 | Comandos | B-7 | Abordar cuando existan al menos dos fabricantes con comandos |
| 6 | Soporte | A-6, A-10, B-11 | Utiles, no bloqueantes |

## 4. Riesgos y decisiones previas

1. Nuevos paquetes frente al Freeze v1: `device-telemetry`, `device-platform`, `sync-kernel`, `binary-codec` o ampliacion de `types`/`ports` exigen ADR de nueva version (ADR-005 prohibe modelos de dominio en `types`).
2. Fuga de dominio: `petId`, `terminalId` y `DeviceCommandName` son los tres puntos donde el dominio se filtra. Sin resolverlos, el resultado seria un Core de mascotas disfrazado.
3. Validacion con un solo fabricante: CoolPet es hoy la unica integracion completa (Tractive es parcial). El criterio del Core exige verificar con dos fabricantes reales antes de congelar APIs.
4. Cero dependencias: el codigo analizado no arrastra dependencias npm de terceros, compatible con la regla del Core y con Cloudflare Workers.
5. Lockstep (ADR-007): cualquier paquete nuevo entra en la misma version y release que los existentes.

## 5. Recomendacion

Extraer en dos oleadas: oleada 1 con los bloques 1-2 (contrato base y utilidades de integracion) y
oleada 2 con los bloques 3-4, solo tras validar la oleada 1 con un segundo fabricante. Bloques 5-6
diferidos. Nada se implementa hasta abrir la ADR correspondiente.