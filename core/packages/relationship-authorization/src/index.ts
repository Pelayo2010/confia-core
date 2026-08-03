// @pelayo2010/relationship-authorization — superficie pública del paquete (Nivel 6).
//
// Propietario semántico del dominio Relationship Authorization (Authorization
// v2: concesiones derivadas de una relación actor ↔ entidad), ADR-003.
// Los roles transversales (v1) pertenecen a `@pelayo2010/authorization`.
// Dependencias permitidas: `@pelayo2010/types`, `@pelayo2010/ports`, `@pelayo2010/identity`,
// `@pelayo2010/authentication`, `@pelayo2010/authorization`.
// Cero validación runtime (ADR-002), cero excepciones (ADR-004), cero externos.

export type { EntityRef, EntityType, EntityId } from "./entity-ref.js";
export type {
  PermissionName,
  PermissionScope,
  PermissionGrantId,
  PermissionGrant,
  PermissionGrantInput,
  RevocationResult,
} from "./grant.js";
export type {
  PermissionQuery,
  PermissionGrantFilter,
  RelationshipDecision,
  PermissionGrantRef,
} from "./query.js";
export type {
  RelationshipAuthorizationError,
  RelationshipAuthorizationErrorCode,
} from "./errors.js";
export type {
  CoreRelationshipAuthorizationPort,
  PermissionGrantPort,
} from "./relationship-authorization-port.js";

// Política de dominio (helpers puros). Único origen de emisión JS del paquete.
export {
  sameEntity,
  normalizeScope,
  scopeMatches,
  isGrantActive,
  grantMatchesQuery,
  evaluatePermission,
} from "./policy.js";
