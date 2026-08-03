# Implementación — Nivel 5 · `@pelayo2010/authorization`

> **Rango normativo:** Informe de implementación (no normativo) · **Estado:** Vigente · **Fecha:** 2026-07-27 · **Registro:** `DOCUMENT_REGISTRY.md`

Alcance: exclusivamente `core/packages/authorization`. No se ha modificado
ningún otro paquete, ADR, índice ni baseline, ni el origen Nokai.

## 1. Origen y trazabilidad

Origen canónico: **Nokai Project** (`104f5401-…`), lectura de solo lectura
autorizada por ADR-006 y registrada en `SOURCE_READ_N1_NOKAI_PROJECT.md`
(§2, filas «Puertos» L67 y L102-103).

Ficheros de origen inspeccionados:

- `src/core/identity/identityPort.ts` (60 líneas) — **Authorization v1 (roles)**.
- `src/core/identity/relationshipAuthorizationPort.ts` (207 líneas) —
  **Authorization v2 (relaciones)**, propiedad de `relationship-authorization`.
- `docs/architecture/authorization-v2-examples.md` — confirma la separación
  explícita entre v1 (roles) y v2 (relaciones): *«rol para capacidades
  transversales, relación para acceso a una entidad concreta. Ninguno sustituye
  al otro»* (L83-98).

### 1.1 Elementos migrados

| Elemento | Origen (fichero · líneas) | Clasificación | Destino |
|---|---|---|---|
| `RoleScope` | `identityPort.ts` L51 (`scope?: string \| null`) | Value object | `src/role-scope.ts` |
| `ScopedRole` | `identityPort.ts` L48-52 (`CoreRole`) | Value object | `src/role-scope.ts` |
| `RoleSet` | `identityPort.ts` L57 (`Promise<CoreRole[]>`) | Tipo estructural | `src/role-scope.ts` |
| `RoleName` | `identityPort.ts` L50 (`role: string`) | Tipo estructural (alias de `CoreRoleName`) | `src/role-scope.ts` |
| `RoleQuery` | `identityPort.ts` L58-59 (`hasRole(role, scope?)`) | Tipo estructural de consulta | `src/role-query.ts` |
| `AuthorizationDecision` | derivado de `hasRole → Promise<boolean>` | Tipo estructural de decisión | `src/role-query.ts` |
| `AuthorizationErrorCode` / `AuthorizationError` | sin equivalente explícito (el origen no modela errores aquí) | Tipo estructural de error (ADR-004) | `src/errors.ts` |
| `CoreAuthorizationPort` | `identityPort.ts` L55-60 | Enlace de puerto (fija genérico) | `src/authorization-port.ts` |
| `RoleCheckPort` | `identityPort.ts` L59 (`hasRole`) | Enlace de puerto complementario | `src/authorization-port.ts` |

**Entidades:** ninguna. Authorization v1 no tiene identidad propia en el origen.
**Políticas y servicios de dominio:** **ninguno**. `identityPort.ts` es un
fichero exclusivamente de contratos; la única lógica pura de autorización del
origen (`isGrantActive`, `grantMatchesQuery`, `evaluatePermission`,
`normalizeScope`, `sameEntity`) vive en `relationshipAuthorizationPort.ts` y
pertenece a **v2**, no a este paquete. Por eso el paquete no emite runtime.

### 1.2 Verificación de no pertenencia a otros dominios (paso 4 de la metodología)

| Elemento del origen | Propietario real | Decisión |
|---|---|---|
| `CoreIdentity`, `IdentityPort` | `identity` | No migrado (ya en Nivel 3) |
| `CoreRole` (nombre del rol) | `identity` | No migrado; aquí sólo se **refina** con ámbito |
| `CoreSession`, `AuthenticationPort`, `SignUpMetadata` | `authentication` | No migrado (ya en Nivel 4) |
| `EntityRef`, `PermissionName`, `PermissionScope`, `PermissionGrant`, `PermissionGrantInput`, `PermissionQuery`, `PermissionGrantFilter`, `RevocationResult`, `RelationshipAuthorizationPort`, `RELATIONSHIP_AUTHORIZATION_VERSION` | `relationship-authorization` | **No migrado** — el origen los declara como «ampliación aditiva» que *no sustituye* a `AuthorizationPort` (L2-9) |
| Helpers puros v2 (`sameEntity`, `normalizeScope`, `isGrantActive`, `grantMatchesQuery`, `evaluatePermission`, `isPermissionGrant`) | `relationship-authorization` | No migrado |
| Registro singleton (`setRelationshipAuthorization`, `getRelationshipAuthorization`, `hasRelationshipAuthorization`) | `runtime`/`adapters` (estado mutable + `throw`) | No migrado |
| `UniversalSession` y sus VOs | `session` | No migrado |
| Adapters Supabase (`verticals/nokai/identity/**`) | `adapters` | No migrado |
| `framework/errors.ts` (jerarquía de excepciones) | — | No migrado (incompatible con ADR-004) |

No ha quedado ningún elemento con propiedad dudosa **salvo** el ámbito del rol,
documentado como incidencia I-06 (§4), resuelto con evidencia y sin improvisar.

## 2. Divergencias respecto al origen (ADR-004 y ADR-002)

| # | Origen | Aquí | Justificación |
|---|---|---|---|
| D-1 | `getRoles(userId?): Promise<CoreRole[]>` | `getRoles(actorId): PortResult<readonly ScopedRole[]>` | ADR-004: toda operación devuelve `Result<T, CoreError>`. La firma la fija `@pelayo2010/ports` (Nivel 2), no este paquete. |
| D-2 | `hasRole(role, scope?): Promise<boolean>` | `hasRole(query: RoleQuery): PortResult<boolean>` | ADR-004 + agrupación de parámetros en un value object; se conserva íntegra la semántica «¿tiene el rol, con coincidencia de ámbito si se indica?». |
| D-3 | El origen no modela error alguno (rechazo = `false` o excepción del proveedor) | `AuthorizationError` con 4 códigos | ADR-004 exige canal de error explícito y serializable; no se lanzan excepciones. |
| D-4 | `CoreRole = { role: string; scope?: string \| null }` | `CoreRole = { name }` (en `identity`) + `ScopedRole extends CoreRole { scope? }` (aquí) | El Nivel 3 ya fijó `CoreRole` sin ámbito y es inmodificable en este nivel. Ver I-06. |
| D-5 | `type`/`permission`/`scope` como strings opacos | Idéntico (`RoleScope = string`, catálogo abierto) | Se conserva la regla del origen: el Core nunca interpreta el vocabulario. |

Ninguna divergencia altera la semántica del origen: sólo su representación.

## 3. Símbolos exportados (10, todos `export type`)

`RoleScope`, `ScopedRole`, `RoleSet`, `RoleName`, `RoleQuery`,
`AuthorizationDecision`, `AuthorizationError`, `AuthorizationErrorCode`,
`CoreAuthorizationPort`, `RoleCheckPort`.

Repartidos en 4 módulos internos: `role-scope.ts`, `role-query.ts`,
`errors.ts`, `authorization-port.ts`.

## 4. Incidencias

- **I-06 — Ámbito del rol (`scope`).** El origen declara `scope` dentro de
  `CoreRole` (`identityPort.ts` L51), pero el Nivel 3 migró `CoreRole` sólo con
  `name` y **no puede modificarse** en este nivel. Resolución: se define
  `ScopedRole extends CoreRole` aquí. Evidencia de propiedad: el `scope` sólo
  aparece en el origen como argumento de decisión (`hasRole(role, scope?)`,
  L59) y en el vocabulario de autorización de
  `authorization-v2-examples.md` §1; nunca se usa para describir la identidad.
  La arista resultante es descendente (`authorization → identity`), permitida
  por ADR-003. **No requiere ADR nuevo ni modificar el Nivel 3.**
- **I-07 — `hasRole` no existe en `@pelayo2010/ports`.** El Nivel 2 modeló
  `AuthorizationPort` con `can(query)` + `getRoles(actorId)`, sin `hasRole`.
  Como no se puede modificar `ports`, se declara `RoleCheckPort` en este
  paquete como enlace complementario. Es el mismo criterio ya aplicado en el
  Nivel 4 (I-05, `signUp`/`onIdentityChange`). Pendiente de consolidación
  cuando `ports` se revise en un cambio de nivel autorizado.
- **I-08 — `@pelayo2010/authentication` permitido pero no necesario.** El dominio
  Authorization v1 del origen no referencia `CoreSession` ni ninguna credencial:
  el actor entra siempre por `ActorId`. No se ha introducido la dependencia
  para no crear una arista sin uso real.
- **I-01/I-02 heredadas** (resolución de especificadores por *project
  references* y ausencia de `vitest`): sin cambios, sin efecto aquí.

Ninguna incidencia contradice un ADR aceptado.

## 5. Verificaciones

| Verificación | Comando | Resultado |
|---|---|---|
| Typecheck / build | `npx tsc -b --force` | **exit 0**, sin diagnósticos |
| Lint | `npx eslint packages/authorization` | **exit 0**, sin avisos |
| Emisión JS | inspección de `packages/authorization/dist/*.js` | **5/5** ficheros emiten únicamente `export {};` — cero runtime, nada que justificar |
| Imports | inspección de `src/**` | **8** imports: 4 relativos internos y 4 externos (`@pelayo2010/identity` ×1, `@pelayo2010/ports` ×2, `@pelayo2010/types` ×1). **100 % `import type`.** |
| Dependencias | `package.json` + `tsconfig.json` | Sólo referencias a `types`, `ports`, `identity`, `authentication`. Cero dependencias npm. |
| Ciclos | `tsc -b` con project references | Sin ciclos; sólo aristas descendentes |

Confirmaciones expresas: cero React, cero Supabase, cero DOM, cero validación
runtime, cero DTOs, cero contratos compartidos, cero adapters.

## 6. Conformidad con ADR-001 … ADR-007

- **ADR-001:** no se crea ni se adelanta `@pelayo2010/contracts`; no hay DTOs.
- **ADR-002:** cero validación runtime; la validación sigue siendo exclusiva de
  `adapters`.
- **ADR-003:** `authorization` es propietario de los roles con ámbito y de las
  decisiones basadas en roles; la autorización relacional v2 se deja íntegra a
  `relationship-authorization`; sólo aristas descendentes.
- **ADR-004:** todo se expresa como `Result<T, CoreError>`; no hay clases de
  error, no se lanza nada. Divergencias D-1…D-3 documentadas.
- **ADR-005:** `@pelayo2010/types` no se ha tocado ni ampliado.
- **ADR-006:** trazabilidad exclusiva a la lectura autorizada de Nokai Project;
  el origen no se ha modificado.
- **ADR-007:** versión `0.0.0`, sin publicación; Fase 0 intacta.

No se introduce ninguna decisión arquitectónica nueva.