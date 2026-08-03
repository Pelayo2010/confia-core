// @pelayo2010/authorization — superficie pública del paquete (Nivel 5).
//
// Propietario semántico del dominio Authorization v1 (roles), ADR-003.
// La autorización relacional v2 (`PermissionGrant`, `EntityRef`, …) pertenece a
// `@pelayo2010/relationship-authorization` y NO se migra aquí.
// Dependencias permitidas: `@pelayo2010/types`, `@pelayo2010/ports`, `@pelayo2010/identity`,
// `@pelayo2010/authentication`. Cero runtime, cero validación (ADR-002).

export type {
  RoleScope,
  ScopedRole,
  RoleSet,
  RoleName,
} from "./role-scope.js";
export type { RoleQuery, AuthorizationDecision } from "./role-query.js";
export type {
  AuthorizationError,
  AuthorizationErrorCode,
} from "./errors.js";
export type {
  CoreAuthorizationPort,
  RoleCheckPort,
} from "./authorization-port.js";
