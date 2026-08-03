// Origen: Nokai Project — `src/core/identity/relationshipAuthorizationPort.ts`.
// Propietario semántico: `relationship-authorization`.

import type { ActorId, PortResult } from "./common.js";

/** Consulta de autorización derivada de una relación entre dos actores. */
export interface RelationshipAuthorizationQuery {
  readonly actorId: ActorId;
  readonly subjectId: ActorId;
  readonly capability: string;
}

/** Autorización por relación (tutor, entrenador, delegado, …). */
export interface RelationshipAuthorizationPort<TRelationship> {
  readonly canActOnBehalfOf: (
    query: RelationshipAuthorizationQuery,
  ) => PortResult<boolean>;
  readonly listRelationships: (
    actorId: ActorId,
  ) => PortResult<readonly TRelationship[]>;
}