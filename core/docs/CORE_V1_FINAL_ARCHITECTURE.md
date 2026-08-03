# CORE_V1_FINAL_ARCHITECTURE — Arquitectura definitiva de ConfÍA Core v1

> **Rango:** Normativo · **Estado:** v1 congelado, Maintenance Mode
> **Audiencia:** desarrolladores que se incorporan al Core y equipos de aplicaciones consumidoras
> **Referencias:** `CORE_V1_CLOSURE_REPORT.md`, `CORE_V1_SIGNOFF.md`, ADR-001…ADR-007, `consumer-docs/00…24`

---

## 1. Visión

### 1.1 Propósito

ConfÍA Core es el **vocabulario compartido y el conjunto de contratos** sobre el
que se construyen varias aplicaciones independientes. No es un framework, no es
una librería de utilidades y no es una plataforma: es la parte del sistema que
**no debe reinventarse** en cada producto — tipos estructurales, errores,
puertos, y unos pocos motores puros y reutilizables.

Regla mental para decidir si algo pertenece aquí: *si cambiara por una decisión
de negocio de un producto concreto, no es Core.*

### 1.2 Principios arquitectónicos

| # | Principio | Consecuencia práctica |
|---|---|---|
| P-1 | **Cero dependencias externas** | Ningún paquete del Core declara dependencias npm de terceros ni `peerDependencies` |
| P-2 | **Clean Architecture** | La dependencia apunta siempre hacia dentro: infraestructura → dominio → contratos → vocabulario |
| P-3 | **Pureza y determinismo** | Sin singletons, sin estado de módulo mutable, sin caches globales |
| P-4 | **Reloj y E/S inyectados** | Nada de `Date.now()` implícito ni acceso a red dentro del dominio |
| P-5 | **Errores como valores** | `Result<T, CoreError>`; cero `throw` en el dominio (ADR-004) |
| P-6 | **Validación sólo en la frontera** | Los esquemas viven en `adapters`; `types` y `ports` son cero-runtime (ADR-002) |
| P-7 | **Propiedad semántica única** | Cada modelo tiene un único paquete dueño (ADR-003) |
| P-8 | **Independencia de frameworks** | ESM puro, Node >= 20, compatible con entornos edge/Workers |
| P-9 | **La raíz es el único contrato** | Prohibidos los *deep imports* (`@pelayo2010/x/dist/...`) |

### 1.3 Objetivos

1. Que dos aplicaciones distintas compartan el mismo lenguaje sin acoplarse.
2. Que la tecnología concreta (base de datos, mensajería, visión, notificación)
   sea sustituible sin tocar el dominio.
3. Que el Core sea **auditable**: superficie pequeña, estable y explicable.
4. Que evolucione **por demanda real**, no por anticipación.

### 1.4 Mapa por niveles

```text
N8  adapters                      (única capa con tecnología concreta)
N7  session · storage · realtime · vision · notifications
N6  relationship-authorization
N5  authorization · event-bus · metrics · observability
N4  authentication · config · kernel · runtime
N3  identity
N2  ports
N1  types                         (hoja: no depende de nada)

Satélites (sólo dependen de types o de nada):
    hub-trust · recommendation-engine · guardrails
```

Verificado: **49 aristas internas, 0 ciclos**, ninguna arista hacia arriba ni
lateral.

---

## 2. Capacidades disponibles

### 2.1 Paquetes publicados en npmjs (Apache-2.0, versión 0.1.0)

#### `@pelayo2010/types`

| Campo | Contenido |
|---|---|
| **Responsabilidad** | Vocabulario estructural sin semántica de negocio y núcleo de error/resultado |
| **Contratos públicos** | `Branded`, `Unbrand`; `UUID`, `Timestamp`, `ISODateString`; `DeepReadonly`, `DeepPartial`, `Json*`, `Prettify`, `RequireKeys`, `OptionalKeys`, `NonEmptyArray`, `Maybe`; `CoreError`, `CoreErrorCode`, `CoreErrorDetails`, `CoreErrorOf`; `Ok`, `Err`, `Result`, `AsyncResult`, `ResultValue`, `ResultError` |
| **Consumidores actuales** | Todos los paquetes del Core salvo `guardrails`; aplicaciones verticales |
| **Dependencias** | Ninguna. Cero runtime: sólo `export type` |

#### `@pelayo2010/recommendation-engine`

| Campo | Contenido |
|---|---|
| **Responsabilidad** | Pipeline de recomendación agnóstico: catálogo, señales, matching, ranking, políticas, explicación, auditoría y serialización determinista |
| **Contratos públicos** | `Entity`, `EntityKind`, `Provider`, `Catalog`, `AttributeBag`, `buildCatalog`, `readAttribute`; `RecommendationContext`; `computeSignals`, `SignalDefinition`; `RecommendationPolicy`, `ALLOW`, `deny`; `matchEntity`, `createMatchingEngine`; `rankEntity`, `createRankingEngine`; `createTrustProvider`; `validateConfiguration`; `runPipeline`, `PIPELINE_STAGES`; `createRecommendationEngine`; auditores (`createNoopAuditor`, `createCollectingAuditor`); serialización (`serializePlan`, `planFingerprint`, `parsePlan`); adaptadores de entidad (`defineEntityAdapter`, `composeCatalog`) |
| **Consumidores actuales** | PetMindAI (recomendación de proveedores); validado además en tres dominios de prueba distintos |
| **Dependencias** | `@pelayo2010/types` (versión exacta 0.1.0) |

#### `@pelayo2010/hub-trust`

| Campo | Contenido |
|---|---|
| **Responsabilidad** | Modelo de confianza y perfil de proveedor agnóstico: score puro, explicabilidad y auditoría de neutralidad |
| **Contratos públicos** | `HubTrustProfile` y sus tipos (`VerificationStatus`, `TrustLevel`, `Certification`, `License`, `Availability`, `ServiceScope`, `ContactChannels`, `DataQuality`…), `emptyTrustProfile`; `buildTrustScore`, `DEFAULT_TRUST_WEIGHTS`, `TrustScoreConfig`, `TrustScoreResult`; explicación (`TrustExplanation`, `explanationItem`); saneado (`sanitizeTrustExtensions`, `FORBIDDEN_TRUST_INPUT_KEYS`); metadatos (`toTrustMetadata`, `withTrustMetadata`); neutralidad (`auditTrustNeutrality`); serialización determinista |
| **Consumidores actuales** | PetMindAI a través del motor de recomendación |
| **Dependencias** | `@pelayo2010/types` (versión exacta 0.1.0) |

#### `@pelayo2010/guardrails`

| Campo | Contenido |
|---|---|
| **Responsabilidad** | Higiene de contenido no confiable: normalización previa a la detección, conjuntos de patrones aportados por el consumidor, motor síncrono con políticas `allow`/`flag`/`block` y encapsulado de texto de usuario |
| **Contratos públicos** | `normalizeForDetection`, `stripInvisible`; `GuardrailPolicy`, `resolvePolicy`, `escalatePolicy`, `comparePolicy`, `isAtLeast`; `definePattern`, `literalPattern`, `keywordPattern`, `createPatternSet`, `mergePatternSets`, `filterPatternSet`; `detect`, `detectAll`, `DetectionResult`; `wrapUserContent`, `wrapFields` |
| **Consumidores actuales** | Bipolar Tracking |
| **Dependencias** | **Ninguna**. Verificado en aislamiento tipo Cloudflare Workers |

### 2.2 Paquetes del Core no publicados (privados, `0.0.0`)

Su superficie ya está congelada; se publicarán cuando exista un segundo
consumidor real, en lockstep. Todos son cero-runtime salvo donde se indica.

| Paquete | Responsabilidad | Contratos principales | Dependencias |
|---|---|---|---|
| `ports` | Contratos genéricos de infraestructura | Puertos base; todo método devuelve `Result`/`AsyncResult` | `types` |
| `identity` | Identidad del Core | `IdentityId`, `CoreIdentity`, `IdentityProfile`, `CoreRole`, `CoreIdentityPort`, `IdentityError` | `types`, `ports` |
| `authentication` | Autenticación y sesión de credencial | `CoreSession`, `AccessToken`, `EmailPasswordCredentials`, `SignUpRequest`, `CoreAuthenticationPort`, `SignUpPort`, `SessionObserverPort` | `types`, `ports`, `identity` |
| `authorization` | Autorización v1 **por roles** | `RoleScope`, `ScopedRole`, `RoleSet`, `RoleQuery`, `AuthorizationDecision`, `CoreAuthorizationPort`, `RoleCheckPort` | `types`, `ports`, `identity`, `authentication` |
| `relationship-authorization` | Autorización v2 **relacional** (permisos entre entidades) | `PermissionGrant`, `EntityRef` y su puerto | + `authorization` |
| `session` | Sesión universal de aplicación (distinta de `CoreSession`) | `UniversalSession`, `SessionId`, puerto de sesión | niveles inferiores |
| `config` | Configuración tipada e inmutable | claves, esquema, snapshot, fuentes | `types` |
| `kernel` | Ciclo de vida y capacidades de módulos | `lifecycle`, `module`, `capability`, `version` | `types` |
| `runtime` | Composición del kernel con configuración | arranque y wiring | `types`, `kernel`, `config` |
| `event-bus` | Eventos con sobre tipado (incluye bus en memoria) | `envelope`, `topic`, `EventBus`, `createInMemoryEventBus` | `types` |
| `metrics` | Backend de métricas | contadores, histogramas | `types` |
| `observability` | Contrato de observabilidad y trazas | logger/tracer como contrato | `types`, `runtime` (**sólo `import type`**) |
| `storage` | Contrato de almacenamiento de objetos | `ObjectRef`, `Upload`, `CoreStoragePort` | `types`, `ports` |
| `realtime` | Contrato de cambios en tiempo real | `ChangeEvent`, `CoreRealtimePort` | `types`, `ports` |
| `vision` | Matemática de visión (comparación de pose) | funciones puras + puerto de detector | `types`, `ports` |
| `notifications` | Clasificación y enrutado de notificaciones | prioridad, destino, puerto de transporte | `types` |
| `adapters` | **Única** capa con tecnología concreta y validación runtime | factorías `create*PortAdapter` | todos los anteriores |

---

## 3. Límites

### 3.1 Qué pertenece al Core

Una capacidad entra sólo si cumple **los cinco** criterios:

| # | Criterio |
|---|---|
| C-1 | Es transversal a **más de un** producto o vertical |
| C-2 | Es estable: cambia por decisión arquitectónica, no por campaña de negocio |
| C-3 | Es expresable sin tecnología concreta |
| C-4 | Es determinista y pura, o un contrato sin implementación |
| C-5 | Tiene un único paquete dueño identificable |

**Ejemplos que sí pertenecen:** `UUID` y `Timestamp`; `CoreError` y `Result`;
`CoreIdentity`; el contrato `CoreStoragePort`; la matemática de comparación de
pose; la clasificación de prioridad de una notificación; la máquina de estados
del ciclo de vida del kernel; la normalización de homoglifos de `guardrails`.

### 3.2 Qué permanece siempre en la vertical

| # | Fuera del Core | Ejemplo real |
|---|---|---|
| F-1 | UI, componentes, hooks, estilos | La pantalla de ficha de mascota de PetMindAI |
| F-2 | Clientes de proveedor | El cliente de Supabase, FCM, MediaPipe o S3 |
| F-3 | Esquemas de base de datos, SQL, migraciones | Las tablas `device_state` y sus políticas RLS |
| F-4 | Reglas comerciales | Precios, planes, cupones, límites por plan |
| F-5 | Copys, i18n, contenido | Los textos de las alertas de un producto |
| F-6 | DTOs de una API concreta | El payload de la nube de CoolPet |
| F-7 | Singletons, caches globales, `Date.now()` implícito | Un cliente HTTP global compartido |
| F-8 | Validación dentro del dominio | Un esquema Zod dentro de `identity` |
| F-9 | Excepciones y clases `Error` | `throw new NotFoundError()` |
| F-10 | Lógica específica de una vertical | Protocolo JT/T 808, mapeo de `terminalId`, catálogo de hardware, semántica de especies/razas |

**Ejemplo de frontera bien trazada:** el Core define
`Entity`/`Provider`/`Signal`; PetMindAI mapea *sus* mascotas y clínicas a ese
vocabulario en su propio adaptador. El Core nunca sabe qué es una mascota.

**Ejemplo de frontera mal trazada (rechazado):** añadir un campo `species` a
`HubTrustProfile`. Incumple C-1 y F-10; el consumidor lo expresa como atributo
en su `AttributeBag`.

---

## 4. Principios de extracción

Una capacidad de una vertical puede migrar al Core cuando cumple **todos** estos
criterios mínimos:

| # | Criterio mínimo |
|---|---|
| E-1 | **Dos o más** consumidores reales la necesitan hoy, con el código a la vista (no hipótesis) |
| E-2 | Cumple C-1…C-5 de §3.1 |
| E-3 | Es expresable sin ningún identificador ni vocabulario de producto |
| E-4 | No duplica una capacidad ya existente en otro paquete |
| E-5 | Trae su suite de tests, portada y en verde |
| E-6 | No introduce dependencias npm de terceros |
| E-7 | Encaja en un nivel existente sin crear aristas laterales ni ciclos |
| E-8 | Si crea paquete, cambia una API pública o introduce E/S de red: **ADR nueva aceptada antes de escribir código** |

**Método de extracción seguro:** copiar al Core → redirigir los imports de la
vertical → verificar en verde → borrar el original de forma diferida. Cada paso
es reversible por sí mismo.

**Antipatrones que se rechazan de oficio:** abstracciones preventivas, lógica
específica de producto, código experimental y duplicación de capacidades.

---

## 5. Evolución futura (resumen del roadmap de dispositivos)

Resumen — el detalle vive en `DEVICE_CORE_EXTRACTION_ROADMAP.md`.

| Oleada | Contenido | Versión prevista | Estado |
|---|---|---|---|
| 0 | Gobernanza: ADR-008…ADR-013 | — | No iniciada |
| 1 | Vocabulario y puertos de dispositivo (`device-telemetry`, `device-platform`) | 0.2.0 | Planificada |
| 2 | Higiene de red (`http-resilience`) | 0.3.0 | Planificada |
| 3 | Núcleo de sincronización incremental por watermark | 0.4.0 | Planificada |
| 4 | Gestión y enlace de dispositivos | 0.5.0 | Planificada |
| 5 | Comandos de dispositivo | 0.6.0 | Planificada |
| 6 | Soporte (`binary-codec`, `device-testing`) | 0.7.0 | Planificada |

Tres fugas de dominio tienen resolución ya diseñada, y **ninguna reside hoy en el
Core**: `petId` → `SubjectId` (identidad opaca del sujeto), `terminalId` →
`ProviderDeviceRef` (`{ providerId, externalId, scheme }`) y `DeviceCommandName`
→ `CommandCatalog` declarado por el proveedor.

Condiciones de ejecución: cada oleada es **independiente y reversible**, ninguna
es necesaria para que v1 sea estable, y sólo se abre cuando **dos o más
consumidores** demuestren la necesidad y su ADR esté aceptada. Materializarlas
implica abrir v2: el Freeze v1 no se levanta desde dentro.

---

## 6. Versionado

| Regla | Enunciado |
|---|---|
| V-1 | **Lockstep** (ADR-007): todos los paquetes que se publican comparten versión y release |
| V-2 | Scope oficial **`@pelayo2010/*`**; `@confia/*` y `@pelayo20210/*` están retirados |
| V-3 | Las aristas internas entre paquetes publicados se declaran con **versión exacta**, nunca con rango |
| V-4 | Los paquetes privados quedan en `0.0.0` con `"*"` interno; se alinean a la versión común en su primera publicación |
| V-5 | SemVer sobre la superficie exportada por `index.ts`: `patch` = corrección; `minor` = adición retrocompatible; `major` = cualquier ruptura, y exige ADR |
| V-6 | Publicación en npmjs bajo Apache-2.0, ESM puro, `engines: node >= 20` |
| V-7 | Estado actual: `types`, `hub-trust`, `recommendation-engine` y `guardrails` en **0.1.0**; los 17 restantes privados |

---

## 7. ADR vigentes

Los siete están **aceptados** y son de cumplimiento obligatorio.

| ADR | Título | Decisión | Impacto operativo |
|---|---|---|---|
| ADR-001 | Paquete `contracts` | **No se crea**; el nombre queda reservado | Los DTOs de API viven en la vertical |
| ADR-002 | Validación runtime | Sólo en `adapters` | `types` y `ports` son cero-runtime |
| ADR-003 | Modelos de dominio compartidos | Propiedad semántica jerárquica: un único dueño por modelo | Prohibida la duplicación entre paquetes |
| ADR-004 | Errores del Core | `CoreError` plano + `Result<T, CoreError>` | Cero `throw` en el dominio |
| ADR-005 | Alcance de `types` | Hoja estructural estricta | Nada de modelos de dominio en `types` |
| ADR-006 | Acceso al origen Nokai | Acceso de sólo lectura | Trazas `// Origen:` en las cabeceras |
| ADR-007 | Versionado y scope | Lockstep bajo `@pelayo2010/*` | Una versión, una release |

ADR-008…ADR-013 están **previstos y sin abrir**: son requisito de la extracción
de dispositivos y pertenecen a v2.

---

## 8. Cómo empezar como consumidor

1. Instala sólo lo que necesites: `types` para el vocabulario, y el motor o los
   guardrails que uses. Nunca importes rutas internas.
2. Traduce tu dominio al vocabulario del Core en **tu** capa de adaptación, no
   dentro del Core.
3. Trata cada llamada como `Result`: comprueba `ok` antes de usar el valor.
4. Inyecta reloj, red y persistencia desde tu composition root; sólo él conoce
   `runtime` y `adapters`.
5. Si te falta una capacidad, no la añadas al Core: impleméntala en tu vertical y
   propón la extracción cuando exista un segundo consumidor (§4).

> ConfÍA Core v1 está congelado para desarrollo funcional y en Maintenance Mode.
> Este documento describe su estado definitivo.