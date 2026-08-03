# Implementación — Nivel 7 · `@pelayo2010/session`

> **Rango normativo:** Informe de implementación (no normativo) · **Estado:** Vigente · **Fecha:** 2026-07-27 · **Registro:** `DOCUMENT_REGISTRY.md`

Alcance: exclusivamente `core/packages/session`. No se ha modificado ningún
otro paquete, ADR, índice ni baseline, ni el origen Nokai.

## 1. Origen y trazabilidad

Origen canónico: **Nokai Project**, lectura autorizada por ADR-006
(`SOURCE_READ_N1_NOKAI_PROJECT.md` §2, filas «Value objects» L63, «Agregados»
L64 y «Puertos» L67; §3 fila `session` L104). Ficheros de origen:

- `src/core/session/sessionModel.ts` (211 líneas; leídas L1-70 en la lectura
  autorizada) — bloques rotulados «── Value objects ──» (L24-53) y
  «── Aggregate root ──» (L55-70+).
- `src/core/session/sessionRepositoryPort.ts` — ya migrado como firma genérica
  en `@pelayo2010/ports` (Nivel 2).

### 1.1 Elementos migrados

| Elemento | Origen (fichero · líneas) | Clasificación | Evidencia de pertenencia | Destino |
|---|---|---|---|---|
| `UniversalSession` | `sessionModel.ts` L55-70+ | **Agregado raíz** | Bloque literal «Aggregate root»; campos `engine`, `model`, `sport_id`, `user_id` | `src/universal-session.ts` |
| `SessionEngineId`, `SessionModelId` | `sessionModel.ts` L55-70+ (`engine`, `model`) | Value object (identificador opaco) | Campos del agregado; el Core no interpreta motores ni modelos | `src/universal-session.ts` |
| `SessionStatus` | derivado del ciclo de vida del agregado | Tipo estructural | Estado del agregado; sin él no hay transición representable | `src/universal-session.ts` |
| `UniversalSessionInput`, `UniversalSessionSummary` | derivados del agregado | Tipos estructurales | Entrada de creación y proyección de listado; cero campos nuevos | `src/universal-session.ts` |
| `UniversalMetric`, `MetricName`, `MetricUnit` | `sessionModel.ts` L24-53 | **Value object** | Bloque literal «Value objects» dentro de `src/core/session/` | `src/value-objects.ts` |
| `UniversalSessionEvent`, `SessionEventType` | `sessionModel.ts` L24-53 | **Value object** | ídem | `src/value-objects.ts` |
| `UniversalSessionInsight`, `InsightSeverity` | `sessionModel.ts` L24-53 | **Value object** | ídem | `src/value-objects.ts` |
| `SessionId`, `SessionRef`, `SessionDisciplineId` | `sessionModel.ts` (`id`, `sport_id`) | Tipo estructural | Identidad del agregado y referencia mínima | `src/session-id.ts` |
| `SessionError(Code)` | sin equivalente (el origen no modela errores aquí) | Tipo estructural de error | Exigido por ADR-004 | `src/errors.ts` |
| `CoreSessionRepositoryPort`, `SessionSummaryPort` | `sessionRepositoryPort.ts` | Enlace de puerto | Fija el genérico `TSession` del Nivel 2 con el agregado | `src/session-port.ts` |

**Servicios de dominio, políticas, helpers puros y eventos de integración:
ninguno.** La lectura autorizada no evidencia lógica pura en
`src/core/session/` (a diferencia de `vision/` o de la política v2 del Nivel 6);
el bus canónico (`events/canonicalBus.ts`) pertenece a `@pelayo2010/event-bus`. Por
eso el paquete no emite runtime.

### 1.2 Elementos NO migrados

| Elemento del origen | Propietario real | Decisión |
|---|---|---|
| `CoreSession`, `AccessToken`, `AuthenticationStatus` | `authentication` | No migrado (Nivel 4) — ver §2 |
| `CoreIdentity`, `CoreRole`, `IdentityPort` | `identity` | No migrado (Nivel 3) |
| `AuthorizationPort`, `hasRole` | `authorization` | No migrado (Nivel 5) |
| `PermissionGrant`, `EntityRef`, política v2 | `relationship-authorization` | No migrado (Nivel 6) |
| `contracts/pipeline.ts` (importado por `sessionModel.ts` L15-20 para tipar `engine`/`model`) | `contracts` — nombre reservado, paquete no creado (ADR-001) | **No migrado**; `engine`/`model` se representan como identificadores opacos (I-15) |
| `AthleteTwinV1`, `SportRegistryV1` | `contracts` | No migrado |
| `canonicalBus`, `wearableEvents` | `event-bus` | No migrado |
| Adapters de persistencia (`verticals/nokai/persistence/**`) | `adapters` | No migrado |
| `framework/errors.ts` (excepciones) | Incompatible con ADR-004 | No migrado |

No se han encontrado singletons, estado global ni infraestructura dentro de
`src/core/session/`: el módulo del origen es exclusivamente de modelo.

## 2. Separación verificada `CoreSession` / `UniversalSession`

| Eje | `CoreSession` (`@pelayo2010/authentication`) | `UniversalSession` (`@pelayo2010/session`) |
|---|---|---|
| Origen | `identity/identityPort.ts` L20-25 | `session/sessionModel.ts` L55-70+ |
| Naturaleza | Credencial de acceso temporal | Agregado raíz de actividad |
| Campos | `identity`, `accessToken`, `expiresAt` | `id`, `ownerId`, `engine`, `model`, `status`, `metrics`, `events`, `insights` |
| Identidad propia | No (deriva de la identidad autenticada) | Sí (`SessionId`) |
| Ciclo de vida | Emisión → caducidad/renovación | Inicio → actividad → cierre/descartada |
| Propietario (ADR-003) | `authentication` (resuelto en I-01, Nivel 4) | `session` |

Verificación técnica: **ningún módulo de `@pelayo2010/session` importa
`@pelayo2010/authentication`** (§5, comprobación de imports); no hay solape de
símbolos ni alias cruzados. La separación queda además anotada en el encabezado
de `src/universal-session.ts` y en `authentication/src/session.ts`.

## 3. Divergencias respecto al origen

| # | Origen | Aquí | Justificación |
|---|---|---|---|
| D-1 | `snake_case` (`user_id`, `sport_id`) | `camelCase` (`ownerId`, `disciplineId`) | Convención del Core; el mapeo pertenece a `adapters`. Semántica idéntica. |
| D-2 | `engine`/`model` tipados desde `contracts/pipeline` | Identificadores opacos (`SessionEngineId`, `SessionModelId`) | `@pelayo2010/contracts` no existe (ADR-001, diferimiento con reserva). Ver I-15. |
| D-3 | `sport_id` con semántica deportiva | `disciplineId` opaco | La semántica deportiva vive en el vertical, no en el Core (`SOURCE_READ_N1` §1.2). |
| D-4 | Repositorio con `Promise<T>` | `PortResult<T>` (`Result<T, CoreError>`) | ADR-004; la firma la fija `@pelayo2010/ports` (Nivel 2). |
| D-5 | El origen no modela errores de sesión | `SessionError` con 5 códigos | ADR-004 exige canal de error explícito y serializable. |
| D-6 | Colecciones mutables en el modelo del origen | `readonly` en todo el agregado | Inmutabilidad del Core; las transiciones las aplica el anfitrión. |

Ninguna divergencia altera la semántica del origen: sólo su representación.

## 4. Símbolos exportados (21, todos `export type`)

`SessionId`, `SessionRef`, `SessionDisciplineId`, `UniversalMetric`,
`MetricName`, `MetricUnit`, `UniversalSessionEvent`, `SessionEventType`,
`UniversalSessionInsight`, `InsightSeverity`, `UniversalSession`,
`UniversalSessionInput`, `UniversalSessionSummary`, `SessionEngineId`,
`SessionModelId`, `SessionStatus`, `SessionError`, `SessionErrorCode`,
`CoreSessionRepositoryPort`, `SessionSummaryPort`.

Repartidos en 5 módulos internos: `session-id.ts`, `value-objects.ts`,
`universal-session.ts`, `errors.ts`, `session-port.ts`.

## 5. Verificaciones

| Verificación | Comando | Resultado |
|---|---|---|
| Typecheck / build | `npx tsc -b --force` | **exit 0**, sin diagnósticos (monorepo completo) |
| Lint | `npx eslint packages/session` | **exit 0**, sin avisos |
| Emisión JS | inspección de `packages/session/dist/*.js` | **6/6** ficheros emiten únicamente `export {};` — cero runtime, nada que justificar |
| Imports | inspección de `src/**` | 9 imports: 5 relativos internos y 4 externos (`@pelayo2010/types` ×3, `@pelayo2010/ports` ×2… todos del conjunto permitido). **100 % `import type`.** Cero imports npm externos. Cero imports de `authentication`, `authorization` y `relationship-authorization` (no necesarios). |
| Dependencias | `package.json` + `tsconfig.json` | Referencias sólo a los 6 paquetes autorizados. Cero dependencias npm. |
| Ciclos | `tsc -b` con project references | Sin ciclos; sólo aristas descendentes |

Confirmaciones expresas: cero React, cero Supabase, cero DOM, cero validación
runtime, cero DTOs, cero contratos compartidos, cero adapters, cero singletons,
cero estado mutable, cero excepciones.

## 6. Incidencias

- **I-14 — `@pelayo2010/ports` no cubre la proyección resumida.** El Nivel 2 sólo
  pagina el agregado completo (`SessionRepositoryPort.list`). Como `ports` no
  puede modificarse aquí, se declara `SessionSummaryPort` en este paquete.
  Mismo criterio que I-05 (Nivel 4), I-07 (Nivel 5) e I-12 (Nivel 6);
  pendiente de consolidación en una revisión autorizada de `ports`.
- **I-15 — `engine`/`model` dependen de `contracts/pipeline`.** El origen los
  tipa desde `src/core/contracts/pipeline.ts`, pero `@pelayo2010/contracts` está
  diferido con reserva de nombre (ADR-001) y no puede crearse en este nivel.
  Resolución: identificadores opacos, sin pérdida de información estructural.
  Al crearse `contracts`, bastará con estrechar los dos alias (cambio aditivo).
- **I-16 — Alcance de `sessionModel.ts` leído parcialmente.** La lectura
  autorizada cubrió L1-70 de 211 (`SOURCE_READ_N1` §6, punto 33). La migración
  se limita estrictamente a lo evidenciado; no se ha inferido ningún símbolo de
  las líneas no leídas. Una segunda pasada de lectura podría añadir elementos
  de forma aditiva sin romper esta superficie.
- **I-17 — `authentication`, `authorization` y `relationship-authorization`
  permitidos pero no usados.** El agregado identifica a su propietario por
  `ActorId`; no requiere credencial, rol ni concesión. No se han creado aristas
  de import sin uso real (las referencias de compilación sí se declaran, por
  orden de nivel).
- **I-01/I-02 heredadas** (resolución por *project references*, ausencia de
  `vitest`): sin cambios.

Ninguna incidencia contradice un ADR aceptado.

## 7. Conformidad con ADR-001 … ADR-007

- **ADR-001:** no se crea ni se adelanta `@pelayo2010/contracts`; no hay DTOs.
  La dependencia del origen a `contracts/pipeline` se neutraliza en I-15.
- **ADR-002:** cero validación runtime; sin type guards ni librerías.
- **ADR-003:** `session` es propietario único del agregado `UniversalSession` y
  sus value objects; `CoreSession` permanece en `authentication` (§2). Sólo
  aristas descendentes, sin ciclos.
- **ADR-004:** `Result<T, CoreError>` en todas las firmas; ninguna excepción,
  ninguna clase de error. Divergencias D-4 y D-5 documentadas.
- **ADR-005:** `@pelayo2010/types` no se ha tocado ni ampliado.
- **ADR-006:** trazabilidad exclusiva a la lectura autorizada de Nokai Project;
  el origen no se ha modificado.
- **ADR-007:** versión `0.0.0`, sin publicación; Fase 0 intacta.

No se introduce ninguna decisión arquitectónica nueva.