# DEVICE_CORE_EXTRACTION_ROADMAP

Roadmap definitivo de extraccion a ConfIA Core derivado de `DEVICE_CORE_EXTRACTION_CANDIDATES.md`.

- Estado: **planificacion - sin implementacion**
- Fecha: 2026-07-29
- Base: Architecture Freeze v1, ADR-001..ADR-007 aceptadas, lockstep (ADR-007)
- Alcance: ningun archivo se mueve, ningun paquete se crea, ningun contrato se modifica en este documento

## 0. Convenciones

- **Riesgo de migracion**: Bajo / Medio / Alto (probabilidad de romper comportamiento en PetMindAI).
- **Compat. atras**: `Total` (re-export desde la vertical sin cambio de firma), `Adaptable` (shim/alias necesario), `Ruptura` (requiere cambio de llamada en el consumidor).
- **Impacto PetMindAI**: trabajo requerido en la vertical.
- **Impacto otros consumidores**: efecto sobre Bipolar Tracking y futuros consumidores del Core.
- Regla transversal: toda extraccion es **copia + redireccion de imports + borrado diferido** (CORE_PACKAGE_ARCHITECTURE §6.5). Nunca corte directo.

---

## 1. Ficha por candidato

### 1.1 Bloque A — reutilizable inmediatamente

| # | Nombre | Responsabilidad | Dependencia actual | Dependencias a eliminar | Riesgo | Compat. atras | Impacto PetMindAI | Impacto otros consumidores | Prioridad |
|---|---|---|---|---|---|---|---|---|---|
| A-1 | Modelo comun de telemetria | Vocabulario de medidas de dispositivo (kind, origin, meta, payloads location/battery/motion/activity) | `platform/telemetry.ts` interno; tipos locales `ISO8601`, `FixSource` | Ninguna real; solo rutas de import locales | Bajo | Total (re-export) | 1 cambio de import por modulo consumidor | Alto positivo: habilita cualquier integracion de dispositivo | Alta |
| A-2 | Contratos de proveedor/adaptador | Punto de extension por fabricante (`DeviceProvider`, `DeviceAdapter`, `DeviceDescriptor`, `DeviceModelDescriptor`, `Clock`) | `platform/contracts.ts`; acopla `Clock` local | `Clock` duplicado (pasa a `types`); tipos de telemetria pasan a A-1 | Bajo | Total | Reimplementar imports en provider CoolPet y Tractive | Alto: define la frontera de todos los fabricantes | Alta |
| A-3 | Sistema de capacidades | Declarar y resolver capacidades por modelo, eliminar ramas `if (provider === ...)` | `platform/capabilities.ts`, `capability-resolver.ts` | Catalogo concreto de modelos CoolPet (queda en la vertical) | Bajo | Total | Mover catalogo CoolPet a su provider | Alto | Alta |
| A-4 | Normalizador de telemetria | Validar, clampear, deduplicar y puntuar confianza de eventos | `platform/normalizer.ts` | Constantes de confianza fijas (ver B-11) | Medio | Adaptable (constantes pasan a opciones con defaults actuales) | Verificar golden tests de normalizacion | Alto: un saneado unico para N fabricantes | Alta |
| A-5 | Registry / Router / Health monitor | Registro de providers, enrutado de eventos y salud por componente | `platform/registry.ts`, `router.ts`, `health-monitor.ts` | Estado de modulo global si existe (prohibido por P-3) | Medio | Adaptable | Instanciar explicitamente en bootstrap | Medio | Media |
| A-6 | `ByteReader` | Lectura binaria con control de limites y errores tipados | `providers/coolpet/reader.ts` | Literal "CoolPet" en mensajes de error | Bajo | Total | Nulo | Medio: util para cualquier protocolo binario | Media |
| A-7 | Logger inyectable con `safeFields` | Redaccion de token/secret/password/authorization en logs | `providers/coolpet/logging.ts` | Ninguna | Bajo | Total | Nulo | Alto: regla de seguridad transversal | Alta |
| A-8 | Cursor store / watermark | Persistir y leer marcas de sincronizacion por clave | `cloud/types.ts`, `cloud/sync.ts` | `cursorKey("coolpet:...")` con prefijo de fabricante | Medio | Adaptable (prefijo pasa a parametro) | Migracion de claves existentes o prefijo compatible | Alto | Media |
| A-9 | Reloj inyectable + `fixedClock` | Determinismo temporal en dominio y tests | disperso en `platform/*` | `Date.now()` implicito (R-4) | Bajo | Total | Nulo | Alto: precondicion de testeabilidad | Alta |
| A-10 | Simulador y transporte programable | Banco de pruebas de dispositivo sin hardware | `integration/simulator.ts` | Trazas concretas de CoolPet (quedan como fixtures de la vertical) | Bajo | Total | Nulo | Medio | Baja |

### 1.2 Bloque B — requiere generalizacion

| # | Nombre | Responsabilidad | Dependencia actual | Dependencias a eliminar | Riesgo | Compat. atras | Impacto PetMindAI | Impacto otros consumidores | Prioridad |
|---|---|---|---|---|---|---|---|---|---|
| B-1 | Cliente HTTP resiliente | Reintentos, backoff exponencial, timeout, `sleeper` inyectable, clasificacion de errores | `cloud/http.ts` | Envelope `{code,msg,data}` y codigos 1002/1029 -> `ResponseClassifier` inyectable | Medio | Adaptable | Inyectar clasificador CoolPet en el provider | Alto: toda integracion cloud lo reutiliza | Alta |
| B-2 | `TokenSession` generica | Single-flight, renovacion proactiva con `tokenSkewMs`, `invalidate()`, token nunca logueado | `cloud/auth.ts` | DTOs `account/password/appSecret` -> callbacks `login`/`refresh` | Medio | Adaptable | Envolver login CoolPet en callback | Alto | Alta |
| B-3 | Sync incremental por watermark | Ventana maxima, idempotencia estricta, aislamiento de fallo por dispositivo, incidencias acumuladas | `cloud/sync.ts` | Flujos fijos location/status/alarm y `cursorKey` de fabricante -> streams parametrizados | Alto | Adaptable | Declarar los tres streams como configuracion | Alto: nucleo operativo | Alta |
| B-4 | Errores tipados unificados | `ApiError`, `TokenExpired`, `RateLimit`, `Network`, `Mapping`, `InvalidPacket`, `isRetryable` | `errors.ts` del provider | Prefijo de fabricante; excepciones lanzadas -> `Result<T, CoreError>` (ADR-004) | Alto | Ruptura controlada (adaptador `throw`↔`Result` temporal) | Reescribir `try/catch` en los puntos de llamada | Alto | Alta |
| B-5 | `parseVendorTimestamp` | Epoch s/ms y `YYYY-MM-DD HH:mm:ss` sin zona, con reglas configurables | `mapper.ts`, `cloud/mapping.ts` | Suposicion de zona horaria implicita del partner | Medio | Adaptable | Declarar zona por proveedor | Alto: fuente tipica de bugs silenciosos | Media |
| B-6 | Tabla de alias `FixSource` | Traducir alias de fuente de posicion (g/gps/w/wifi/lbs/cell/ble/manual) | `mapper.ts` | Diccionario hardcodeado -> tabla inyectable | Bajo | Total | Declarar tabla CoolPet | Medio | Media |
| B-7 | Command Center | Cola, idempotencia, TTL, reintentos, transiciones, auditoria, scheduler | `command-center/**` | `DeviceCommandName` cerrado (ver §4.3); codificacion binaria queda en la vertical | Alto | Adaptable | Declarar catalogo de comandos en el provider | Alto, volumen grande | Media |
| B-8 | Gestion de dispositivos | Ciclo de vida, inventario, propiedad, provisioning, firmware, metricas | `management/**` | `petId` -> `subjectId` opaco (ver §4.1) | Alto | Adaptable (alias de tipo en la vertical) | Renombrado amplio pero mecanico | Alto | Media |
| B-9 | Registro de vinculacion | `providerDeviceId <-> deviceId <-> subjectId`, estados de enlace y correlacion | `integration/link.ts` | `terminalId` (JT808) y `petId` (ver §4.1 y §4.2) | Alto | Adaptable | Mapear `terminalId` como identificador de proveedor | Alto | Media |
| B-10 | Observabilidad de integracion | Trazado transport -> adapter -> sink por `correlationId`, health por componente | `integration/**` | Nomenclatura ad hoc; alinear con `@pelayo2010/observability` | Bajo | Adaptable | Ajuste de nombres | Medio | Baja |
| B-11 | Politica de `confidence` | Puntuar fiabilidad por fuente y precision del fix | `normalizer.ts` | Constantes 0.95/0.7/0.5 y 5 m–500 m -> politica sustituible con defaults actuales | Bajo | Total | Nulo si se conservan defaults | Medio | Baja |
| B-12 | `resolveConfig` generico | Config resoluble con endpoints inyectables y defaults | `cloud/config.ts` | Mapa de endpoints CoolPet | Bajo | Total | Declarar mapa en el provider | Medio | Media |

### 1.3 Bloques C y D

C-1..C-6 y D-1..D-6 **no entran en el roadmap**: permanecen en PetMindAI. Sirven como primera
implementacion de referencia para validar los puertos extraidos. Ningun ADR nuevo los cubre.

---

## 2. Oleadas de migracion

Cada oleada es autocontenida: se publica en una release lockstep propia, no depende de oleadas
posteriores y puede revertirse eliminando su propio release sin tocar los anteriores.

**Mecanismo de reversion comun (aplicable a cualquier oleada):**
1. La vertical mantiene sus modulos originales durante toda la oleada; solo cambian los imports.
2. Revertir = restaurar el commit de redireccion de imports y fijar el Core en la version anterior.
3. Nada se borra en PetMindAI hasta la fase de cierre de la oleada siguiente (borrado diferido).
4. Ninguna oleada elimina exports publicos del Core: solo anade (cambio compatible, §21.5 consumer-docs).

### Oleada 0 — Gobernanza (sin codigo)

| Item | Detalle |
|---|---|
| Objetivo | Abrir y aceptar los ADR que levantan el Freeze v1 para dispositivos |
| Paquetes npm | Ninguno |
| Version | Ninguna |
| ADR nuevos | ADR-008, ADR-009, ADR-010, ADR-011 (§3) |
| Tests | Ninguno |
| Contratos publicos | Ninguno |
| Reversion | Rechazar los ADR; el Core queda como esta |

### Oleada 1 — Vocabulario y puertos

| Item | Detalle |
|---|---|
| Candidatos | A-1, A-2, A-3, A-9, B-4, B-6, B-11 |
| Paquetes que cambian | **nuevo** `@pelayo2010/device-telemetry`; **modifica** `@pelayo2010/ports` (contratos de dispositivo), `@pelayo2010/types` (`Clock`, `ISO8601`), **nuevo** `@pelayo2010/device-platform` (capacidades, politica de confianza) |
| Version semantica | `0.2.0` en lockstep para los 18 + 2 nuevos (minor: solo se anade superficie) |
| ADR nuevos | ADR-008 (paquetes de dispositivo en el Core), ADR-009 (`Clock` en `types`) |
| Tests a migrar | Suite de `telemetry.ts`, `capability-resolver`, tabla `FixSource`, golden de errores tipados; ejecutar tambien contra un segundo fabricante (Tractive) |
| Contratos publicos que cambian | Solo altas: tipos de telemetria, `DeviceProvider`/`DeviceAdapter`/`DeviceDescriptor`, `DeviceCapability`, `Clock`, `DeviceErrorCode` sobre `CoreError` |
| Adaptadores que permanecen en la vertical | C-1, C-2, C-3 (protocolo, mapper, catalogo de modelos CoolPet) |
| Reversion | Volver imports a `src/lib/devices/platform/*`; los nuevos paquetes quedan huerfanos sin efecto |

### Oleada 2 — Higiene de integracion cloud

| Item | Detalle |
|---|---|
| Candidatos | A-7, B-1, B-2, B-12 |
| Paquetes que cambian | **nuevo** `@pelayo2010/http-resilience`; **modifica** `@pelayo2010/observability` (logger `safeFields`), `@pelayo2010/config` (`resolveConfig` con endpoints) |
| Version semantica | `0.3.0` lockstep (minor) |
| ADR nuevos | ADR-010 (cliente HTTP resiliente en el Core sin dependencias) |
| Tests a migrar | Backoff con `sleeper` falso, single-flight de sesion, no-logueo de token, clasificacion 401/403/429/5xx |
| Contratos publicos que cambian | Altas: `ResilientHttpClient`, `ResponseClassifier`, `TokenSession`, `SafeLogger` |
| Adaptadores que permanecen en la vertical | C-4 (rutas y codigos 1002/1029), credenciales (D-6) |
| Reversion | Restaurar `cloud/http.ts` y `cloud/auth.ts` originales; no depende de Oleada 1 salvo por `CoreError`, que ya estara publicado |

### Oleada 3 — Nucleo operativo (normalizacion y sync)

| Item | Detalle |
|---|---|
| Candidatos | A-4, A-5, A-8, B-3, B-5 |
| Paquetes que cambian | **modifica** `@pelayo2010/device-platform` (normalizer, registry, router, health); **nuevo** `@pelayo2010/sync-kernel`; **modifica** `@pelayo2010/ports` (`CursorStorePort`) |
| Version semantica | `0.4.0` lockstep (minor) |
| ADR nuevos | ADR-011 (kernel de sincronizacion incremental y contrato de idempotencia) |
| Tests a migrar | Golden de normalizacion, dedupe, idempotencia estricta, ventana maxima, aislamiento de fallo por dispositivo, parsers de timestamp legacy |
| Contratos publicos que cambian | Altas: `TelemetryNormalizer`, `ProviderRegistry`, `EventRouter`, `HealthMonitor`, `CursorStorePort`, `SyncStreamDescriptor` |
| Adaptadores que permanecen en la vertical | Persistencia del cursor (Supabase), `sync.server.ts` (D-1) |
| Condicion de entrada | Oleada 1 validada con dos fabricantes reales |
| Reversion | Devolver `sync.ts` local; los cursores mantienen prefijo compatible, sin migracion de datos |

### Oleada 4 — Gestion, enlace y observabilidad

| Item | Detalle |
|---|---|
| Candidatos | B-8, B-9, B-10 |
| Paquetes que cambian | **nuevo** `@pelayo2010/device-management`; **modifica** `@pelayo2010/observability` |
| Version semantica | `0.5.0` lockstep (minor en el Core; en la vertical implica renombrados internos) |
| ADR nuevos | ADR-012 (`SubjectId` opaco como sustituto de `petId`) |
| Tests a migrar | Ciclo de vida, propiedad, provisioning, firmware, estados de enlace y correlacion |
| Contratos publicos que cambian | Altas: `SubjectId`, `DeviceLinkRegistry`, `DeviceLifecycleState`, `ProviderDeviceRef` |
| Adaptadores que permanecen en la vertical | Resolucion `SubjectId -> petId`, RLS y tablas (D-1), alertas (D-5) |
| Reversion | `type SubjectId = PetId` en la vertical permite volver sin tocar datos |

### Oleada 5 — Comandos

| Item | Detalle |
|---|---|
| Candidatos | B-7 |
| Paquetes que cambian | **nuevo** `@pelayo2010/device-commands` |
| Version semantica | `0.6.0` lockstep (minor) |
| ADR nuevos | ADR-013 (catalogo de comandos declarado por el provider) |
| Tests a migrar | Cola, TTL, reintentos, idempotencia, transiciones de estado, auditoria |
| Contratos publicos que cambian | Altas: `CommandCatalog`, `CommandDescriptor`, `CommandQueue`, `CommandOutcome` |
| Adaptadores que permanecen en la vertical | C-5 (codificacion binaria), palabras de control 0x8105 |
| Condicion de entrada | Al menos dos fabricantes con comandos reales |
| Reversion | El Command Center original permanece intacto hasta cierre de oleada |

### Oleada 6 — Soporte y utilidades

| Item | Detalle |
|---|---|
| Candidatos | A-6, A-10 |
| Paquetes que cambian | **nuevo** `@pelayo2010/binary-codec`, **nuevo** `@pelayo2010/device-testing` |
| Version semantica | `0.7.0` lockstep (minor) |
| ADR nuevos | Ninguno si ADR-008 ya cubre la familia `device-*` |
| Tests a migrar | Limites de `ByteReader`, escenarios del simulador |
| Contratos publicos que cambian | Altas: `ByteReader`, `DeviceSimulator`, `ProgrammableTransport` |
| Adaptadores que permanecen en la vertical | Fixtures de trazas CoolPet |
| Reversion | Trivial: utilidades sin estado ni datos |

---

## 3. ADR nuevos requeridos

| ADR | Titulo | Bloquea | Motivo |
|---|---|---|---|
| ADR-008 | Familia de paquetes `device-*` en el Core | Oleada 1 | El Freeze v1 fija 18 paquetes; anadir familia nueva es disparador T-1 |
| ADR-009 | `Clock` y tiempo inyectable en `@pelayo2010/types` | Oleada 1 | ADR-005 restringe `types`; `Clock` es una interfaz con metodo |
| ADR-010 | Cliente HTTP resiliente sin dependencias en el Core | Oleada 2 | Introduce E/S de red en la superficie del Core |
| ADR-011 | Kernel de sincronizacion incremental e idempotencia | Oleada 3 | Define semantica operativa transversal |
| ADR-012 | `SubjectId` opaco como identidad de sujeto vinculado | Oleada 4 | Resuelve la fuga `petId` (ADR-003, propiedad semantica) |
| ADR-013 | Catalogo de comandos declarado por el provider | Oleada 5 | Sustituye una union cerrada por un contrato abierto |

Ninguna oleada comienza sin su ADR en estado **Aceptada**.

---

## 4. Las tres fugas de dominio

### 4.1 `petId`

- **Que es hoy**: identificador de mascota usado como clave de propiedad de dispositivo, de agrupacion de telemetria y de alertas.
- **Por que es fuga**: incumple C-1 (transversal) y F-10; convierte el Core en un Core de mascotas.
- **Propuesta agnostica**: `SubjectId = Branded<string, "SubjectId">` — identidad opaca del sujeto al que se vincula un dispositivo (mascota, persona, vehiculo, activo). El Core **nunca** la interpreta, no la valida contra ningun catalogo y no asume formato mas alla de cadena no vacia.
- **Compatibilidad sin ruptura**:
  1. El Core publica `SubjectId` y las APIs nuevas lo aceptan.
  2. PetMindAI declara `type PetId = SubjectId` y `const asSubject = (id: PetId): SubjectId => id` — conversion nula en runtime.
  3. Las firmas antiguas de la vertical se mantienen como wrappers finos durante toda la oleada.
  4. Ningun dato persistido cambia: mismo valor, distinto nombre de tipo.
- **Riesgo residual**: consultas que asumen semantica de mascota (especie, edad) deben quedarse en la vertical; el Core solo transporta el identificador.

### 4.2 `terminalId`

- **Que es hoy**: identificador de terminal del protocolo JT/T 808 (BCD de 12 digitos), usado como clave de correlacion transporte↔dispositivo.
- **Por que es fuga**: es un concepto de un protocolo concreto elevado a clave universal.
- **Propuesta agnostica**: `ProviderDeviceRef = { providerId: ProviderId; externalId: string; scheme?: string }`. `terminalId` pasa a ser un `externalId` con `scheme: "jt808-terminal"`. El registro de enlace mapea `ProviderDeviceRef -> DeviceId -> SubjectId`.
- **Compatibilidad sin ruptura**:
  1. El adaptador CoolPet construye la ref: `{ providerId: "coolpet", externalId: terminalId, scheme: "jt808-terminal" }`.
  2. La clave de indice puede serializarse como `coolpet:jt808-terminal:<terminalId>`, superconjunto de la clave actual; se conserva una funcion de clave legada para lecturas antiguas.
  3. El Core no valida el formato BCD: eso permanece en `protocol.ts` (C-1).
- **Riesgo residual**: dispositivos con `imei ?? deviceId` (C-2) deben resolver su `externalId` de forma estable **antes** de la extraccion, o la clave cambiara silenciosamente.

### 4.3 `DeviceCommandName`

- **Que es hoy**: union cerrada (`find`, `led_on`, `buzzer`, `firmware_update`) con vocabulario de collar.
- **Por que es fuga**: fija el catalogo de capacidades de un producto dentro del motor.
- **Propuesta agnostica**: el motor pasa a operar sobre `CommandDescriptor { name: string; capability: DeviceCapability; payloadShape: JsonValue; idempotent: boolean; ttlMs: number }`, agrupados en un `CommandCatalog` que **declara el provider**. El motor valida contra el catalogo inyectado, no contra una union.
- **Compatibilidad sin ruptura**:
  1. La vertical declara su catalogo con exactamente los cuatro comandos actuales.
  2. Se conserva `type DeviceCommandName = "find" | "led_on" | "buzzer" | "firmware_update"` **en la vertical** como alias de `string` restringido; las llamadas existentes compilan sin cambios.
  3. El tipado fuerte se recupera con genericos: `CommandQueue<Catalog>` infiere los nombres validos del catalogo declarado.
  4. La persistencia de comandos en cola guarda el nombre como cadena: sin migracion de datos.
- **Riesgo residual**: comandos con semantica de firmware requieren orden y exclusion mutua; esa politica debe declararse en el descriptor, no asumirse por nombre.

---

## 5. Criterios de salida por oleada

1. Cero dependencias npm de terceros anadidas al Core.
2. Compatible con Cloudflare Workers (sin globals de Node).
3. Suite dorada de la oleada verde en el Core y en PetMindAI.
4. Validacion con **dos** fabricantes reales antes de congelar la API de las oleadas 1, 3 y 5.
5. Publicacion lockstep de los 18 + N paquetes en la misma version y release (ADR-007).
6. Informe `core/docs/MIGRATION_DEVICE_OLEADA_<n>_REPORT.md` con migrado, descartado, incidencias y plan de reversion ejecutado o descartado.

## 6. Resumen ejecutivo

| Oleada | Version | Paquetes nuevos | ADR | Riesgo | Bloqueante |
|---|---|---|---|---|---|
| 0 | — | — | 008-011 | Bajo | — |
| 1 | 0.2.0 | device-telemetry, device-platform | 008, 009 | Bajo | ADR aceptadas |
| 2 | 0.3.0 | http-resilience | 010 | Medio | — |
| 3 | 0.4.0 | sync-kernel | 011 | Alto | 2 fabricantes |
| 4 | 0.5.0 | device-management | 012 | Alto | `SubjectId` |
| 5 | 0.6.0 | device-commands | 013 | Alto | 2 fabricantes con comandos |
| 6 | 0.7.0 | binary-codec, device-testing | — | Bajo | — |

Nada de lo aqui descrito se implementa hasta que su ADR este aceptada.
