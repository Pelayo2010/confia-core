# Implementación — Nivel 6 · `@pelayo2010/relationship-authorization`

> **Rango normativo:** Informe de implementación (no normativo) · **Estado:** Vigente · **Fecha:** 2026-07-27 · **Registro:** `DOCUMENT_REGISTRY.md`

Alcance: exclusivamente `core/packages/relationship-authorization`. No se ha
modificado ningún otro paquete, ADR, índice ni baseline, ni el origen Nokai.

## 1. Origen y trazabilidad

Origen canónico: **Nokai Project**, lectura de solo lectura autorizada por
ADR-006 (`SOURCE_READ_N1_NOKAI_PROJECT.md`, §2 fila «Puertos» y §3 filas
`relationship-authorization`). Fichero de origen:
`src/core/identity/relationshipAuthorizationPort.ts` (207 líneas), ya
clasificado en el Nivel 5 (`IMPLEMENTATION_AUTHORIZATION_V1.md` §1.2) como
**Authorization v2**, propiedad de este paquete.

### 1.1 Elementos migrados

| Elemento | Origen | Clasificación | Evidencia de pertenencia | Destino |
|---|---|---|---|---|
| `EntityRef`, `EntityType`, `EntityId` | `relationshipAuthorizationPort.ts` (`EntityRef`) | Value object | Sólo aparece en el fichero v2; ningún otro módulo del Core lo referencia | `src/entity-ref.ts` |
| `PermissionGrant` | ídem (`PermissionGrant`) | **Entidad** (identidad `id` + ciclo de vida) | Es el agregado que da nombre al dominio; el origen lo declara en v2 | `src/grant.ts` |
| `PermissionGrantId` | derivado de `PermissionGrant.id` | Tipo estructural | Identidad de la entidad propia | `src/grant.ts` |
| `PermissionName`, `PermissionScope` | ídem | Value object | Vocabulario de permiso, exclusivo de v2 (v1 usa roles) | `src/grant.ts` |
| `PermissionGrantInput` | ídem (`PermissionGrantInput`) | Tipo estructural | Entrada de `grant()` del puerto v2 | `src/grant.ts` |
| `RevocationResult` | ídem (`RevocationResult`) | Tipo estructural | Salida de `revoke()` del puerto v2 | `src/grant.ts` |
| `PermissionQuery`, `PermissionGrantFilter` | ídem | Tipo estructural de consulta | Argumentos de `can()` / `listGrants()` | `src/query.ts` |
| `RelationshipDecision`, `PermissionGrantRef` | derivados de `evaluatePermission` | Tipo estructural de decisión | Normalización del retorno booleano del origen | `src/query.ts` |
| `RelationshipAuthorizationError(Code)` | sin equivalente (el origen usa `false`/`throw`) | Tipo estructural de error | Exigido por ADR-004 | `src/errors.ts` |
| `sameEntity`, `normalizeScope`, `scopeMatches`, `isGrantActive`, `grantMatchesQuery`, `evaluatePermission` | ídem (helpers puros) | **Política de dominio / helpers puros** | Lógica pura de decisión, sin infraestructura; el origen la sitúa dentro del Core | `src/policy.ts` |
| `CoreRelationshipAuthorizationPort`, `PermissionGrantPort` | ídem (`RelationshipAuthorizationPort`) | Enlace de puerto | Fija el genérico de `@pelayo2010/ports` con la entidad de este paquete | `src/relationship-authorization-port.ts` |

`scopeMatches` es la única función sin nombre homónimo en el origen: extrae la
comparación de ámbito que allí estaba embebida en `grantMatchesQuery`; misma
semántica, cero lógica nueva.

### 1.2 Elementos NO migrados (propiedad ajena o incompatibilidad)

| Elemento del origen | Propietario real / motivo | Decisión |
|---|---|---|
| `setRelationshipAuthorization`, `getRelationshipAuthorization`, `hasRelationshipAuthorization` (registro singleton) | Estado global mutable + `throw` → `runtime`/`adapters` | **No migrado** (I-09) |
| `isPermissionGrant` (type guard) | Validación runtime → `adapters` (ADR-002) | **No migrado** (I-10) |
| `RELATIONSHIP_AUTHORIZATION_VERSION` | Versionado del paquete → ADR-007 (lockstep) | **No migrado** (I-11) |
| `CoreRole`, `AuthorizationPort`, `hasRole` | `authorization` (v1) | No migrado (Nivel 5) |
| `CoreIdentity`, `IdentityPort` | `identity` | No migrado (Nivel 3) |
| `CoreSession`, `AuthenticationPort` | `authentication` | No migrado (Nivel 4) |
| `AthleteTwinV1`, `SportRegistryV1` | `contracts` (nombre reservado, ADR-001) | No migrado |
| Adapters Supabase (`verticals/nokai/**`) | `adapters` | No migrado |
| `framework/errors.ts` (excepciones) | Incompatible con ADR-004 | No migrado |

## 2. Divergencias respecto al origen

| # | Origen | Aquí | Justificación |
|---|---|---|---|
| D-1 | `can(...): Promise<boolean>` | `can(query): PortResult<RelationshipDecision>` | ADR-004: canal de error explícito y decisión enriquecida con la concesión que la sustenta. |
| D-2 | Helpers leen el reloj (`Date.now()`) internamente | `at: Timestamp` es parámetro obligatorio | Pureza determinista; el Core no accede al entorno. Ver ADR-002. |
| D-3 | `throw` en el registro singleton | Sin excepciones; el fallo viaja como `CoreError` | ADR-004 (alternativa E). |
| D-4 | Estado global en módulo | Sin estado; la resolución del puerto es del anfitrión | ADR-003 + prohibición de infraestructura en el Core. |
| D-5 | `isPermissionGrant` valida en frontera | Ausente | ADR-002: la validación runtime pertenece a `adapters`. |
| D-6 | `permission`/`scope`/`type` como strings opacos | Idéntico | Se conserva el catálogo abierto del origen. |

Ninguna divergencia altera la semántica del origen: sólo su representación.

## 3. Símbolos exportados (23)

**Tipos (17):** `EntityRef`, `EntityType`, `EntityId`, `PermissionName`,
`PermissionScope`, `PermissionGrantId`, `PermissionGrant`,
`PermissionGrantInput`, `RevocationResult`, `PermissionQuery`,
`PermissionGrantFilter`, `RelationshipDecision`, `PermissionGrantRef`,
`RelationshipAuthorizationError`, `RelationshipAuthorizationErrorCode`,
`CoreRelationshipAuthorizationPort`, `PermissionGrantPort`.

**Valores (6, funciones puras):** `sameEntity`, `normalizeScope`,
`scopeMatches`, `isGrantActive`, `grantMatchesQuery`, `evaluatePermission`.

Repartidos en 5 módulos internos: `entity-ref.ts`, `grant.ts`, `query.ts`,
`errors.ts`, `policy.ts`, `relationship-authorization-port.ts`.

## 4. Incidencias

- **I-09 — Registro singleton no migrable.** `setRelationshipAuthorization` /
  `getRelationshipAuthorization` / `hasRelationshipAuthorization` combinan
  estado global mutable y excepciones. No pueden representarse sin runtime ni
  sin violar ADR-004. Se documenta y **no se migra**; la resolución del puerto
  corresponde al anfitrión (o a un futuro `@pelayo2010/runtime`).
- **I-10 — Type guard `isPermissionGrant`.** Es validación en frontera:
  pertenece a `adapters` por ADR-002. No migrado.
- **I-11 — `RELATIONSHIP_AUTHORIZATION_VERSION`.** El versionado del Core lo
  gobierna ADR-007 (lockstep por paquete); una constante de versión in-tree
  duplicaría la fuente de verdad. No migrado.
- **I-12 — `@pelayo2010/ports` no cubre `grant`/`revoke`/`listGrants`.** El Nivel 2
  modeló `RelationshipAuthorizationPort` con `canActOnBehalfOf` y
  `listRelationships`. Como `ports` no puede modificarse en este nivel, se
  declara `PermissionGrantPort` aquí. Mismo criterio que I-05 (Nivel 4) e I-07
  (Nivel 5); pendiente de consolidación en una revisión autorizada de `ports`.
- **I-13 — `@pelayo2010/authentication` y `@pelayo2010/authorization` permitidos pero
  no usados.** El dominio v2 identifica al actor por `ActorId` y decide por
  concesión, no por rol ni por sesión. No se han creado aristas sin uso real
  (las referencias de compilación sí se declaran, por orden de nivel).
- **I-01/I-02 heredadas** (resolución por *project references*, ausencia de
  `vitest`): sin cambios.

## 5. Verificaciones

| Verificación | Comando | Resultado |
|---|---|---|
| Typecheck / build | `npx tsc -b --force` | **exit 0**, sin diagnósticos (monorepo completo) |
| Lint | `npx eslint packages/relationship-authorization` | **exit 0**, sin avisos |
| Emisión JS | inspección de `dist/*.js` | **6/7** módulos emiten sólo `export {};`. `policy.js` e `index.js` emiten las 6 funciones puras — **justificado** en §1.1/§6. |
| Imports | inspección de `src/**` | 12 imports: 8 relativos internos, 4 externos (`@pelayo2010/types` ×3, `@pelayo2010/ports` ×3). **100 % `import type`.** Cero imports externos a npm. |
| Dependencias | `package.json` + `tsconfig.json` | Referencias sólo a `types`, `ports`, `identity`, `authentication`, `authorization`. Cero dependencias npm. |
| Ciclos | `tsc -b` con project references | Sin ciclos; sólo aristas descendentes |

Confirmaciones expresas: cero React, cero Supabase, cero DOM, cero validación
runtime, cero DTOs, cero contratos compartidos, cero adapters, cero singletons,
cero estado mutable, cero excepciones.

## 6. Conformidad con ADR-001 … ADR-007

- **ADR-001:** no se crea ni se adelanta `@pelayo2010/contracts`; no hay DTOs.
- **ADR-002:** cero validación runtime; `isPermissionGrant` queda para
  `adapters`. Las funciones de `policy.ts` son política de dominio pura, no
  validación de entrada.
- **ADR-003:** `relationship-authorization` es propietario único de `EntityRef`,
  `PermissionGrant` y su política; no invade `authorization` (roles) ni
  `identity`. Sólo aristas descendentes.
- **ADR-004:** `Result<T, CoreError>` en todas las firmas; ninguna excepción,
  ninguna clase de error. Divergencias D-1, D-3, D-5 documentadas.
- **ADR-005:** `@pelayo2010/types` no se ha tocado ni ampliado.
- **ADR-006:** trazabilidad exclusiva a la lectura autorizada de Nokai Project;
  el origen no se ha modificado.
- **ADR-007:** versión `0.0.0`, sin publicación; Fase 0 intacta. No se
  introduce constante de versión propia (I-11).

No se introduce ninguna decisión arquitectónica nueva.