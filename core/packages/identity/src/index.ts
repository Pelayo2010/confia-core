// @pelayo2010/identity — superficie pública del paquete (Nivel 3).
//
// Propietario semántico del dominio Identity (ADR-003, raíz de la jerarquía).
// Dependencias permitidas: `@pelayo2010/types` y `@pelayo2010/ports` (sólo tipos).
// Cero runtime, cero dependencias externas, cero validación.

export type { IdentityId, IdentityRef } from "./identity-id.js";
export type { CoreRole, CoreRoleName } from "./role.js";
export type {
  CoreIdentity,
  IdentityStatus,
  IdentityProfile,
} from "./identity.js";
export type { CoreIdentityPort } from "./identity-port.js";
export type { IdentityError, IdentityErrorCode } from "./errors.js";
