// Origen: Nokai Project — `src/core/identity/relationshipAuthorizationPort.ts`
// (`PermissionQuery`, `PermissionGrantFilter`).
//
// Clasificación: tipos estructurales de consulta.
// Sólo tipos: sin runtime, sin validación (ADR-002).

import type { Timestamp } from "@pelayo2010/types";
import type { ActorId } from "@pelayo2010/ports";
import type { EntityRef } from "./entity-ref.js";
import type { PermissionName, PermissionScope } from "./grant.js";

/** Consulta «¿puede este actor ejercer `permission` sobre `subject`?». */
export interface PermissionQuery {
  readonly actorId: ActorId;
  readonly subject: EntityRef;
  readonly permission: PermissionName;
  readonly scope?: PermissionScope | null;
  /**
   * Instante de evaluación. Explícito para que la política sea pura: el Core
   * no lee el reloj del sistema.
   */
  readonly at?: Timestamp;
}

/** Filtro de listado de concesiones. Todos los campos son opcionales. */
export interface PermissionGrantFilter {
  readonly actorId?: ActorId;
  readonly subject?: EntityRef;
  readonly permission?: PermissionName;
  readonly scope?: PermissionScope | null;
  /** `true` = sólo concesiones vigentes en `at`. */
  readonly activeOnly?: boolean;
  readonly at?: Timestamp;
}

/** Decisión de autorización relacional. */
export interface RelationshipDecision {
  readonly allowed: boolean;
  /** Concesión que sustenta la decisión, si la hubo. */
  readonly matchedGrant?: PermissionGrantRef;
}

/** Referencia mínima a la concesión que motivó la decisión. */
export interface PermissionGrantRef {
  readonly id: string;
  readonly permission: PermissionName;
}