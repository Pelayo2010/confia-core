// Enlace del dominio con su contrato de comportamiento.
// Fija el genérico de `RelationshipAuthorizationPort` de `@pelayo2010/ports`
// (Nivel 2) con la entidad cuyo propietario es este paquete, y declara los
// enlaces complementarios que `ports` no expone (ver I-09).
//
// Origen: `relationshipAuthorizationPort.ts` (`RelationshipAuthorizationPort`:
// `can`, `listGrants`, `grant`, `revoke`).

import type { PortResult, RelationshipAuthorizationPort } from "@pelayo2010/ports";
import type { PermissionGrant, PermissionGrantInput, RevocationResult } from "./grant.js";
import type {
  PermissionGrantFilter,
  PermissionQuery,
  RelationshipDecision,
} from "./query.js";

/** `RelationshipAuthorizationPort` resuelto sobre la concesión del Core. */
export type CoreRelationshipAuthorizationPort =
  RelationshipAuthorizationPort<PermissionGrant>;

/**
 * Operaciones de concesión del origen que `@pelayo2010/ports` (Nivel 2) no declara.
 * Se definen aquí porque ese paquete no puede modificarse en este nivel.
 */
export interface PermissionGrantPort {
  readonly can: (query: PermissionQuery) => PortResult<RelationshipDecision>;
  readonly listGrants: (
    filter: PermissionGrantFilter,
  ) => PortResult<readonly PermissionGrant[]>;
  readonly grant: (input: PermissionGrantInput) => PortResult<PermissionGrant>;
  readonly revoke: (
    filter: PermissionGrantFilter,
  ) => PortResult<RevocationResult>;
}