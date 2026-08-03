// Origen: Nokai Project — `src/core/identity/relationshipAuthorizationPort.ts`
// (`PermissionName`, `PermissionScope`, `PermissionGrant`,
// `PermissionGrantInput`, `RevocationResult`).
//
// Clasificación: `PermissionGrant` = entidad (tiene identidad propia `id` y
// ciclo de vida: concesión → expiración → revocación). El resto son value
// objects y tipos estructurales.
//
// Sólo tipos: sin runtime, sin validación (ADR-002).

import type { Timestamp, UUID } from "@pelayo2010/types";
import type { ActorId } from "@pelayo2010/ports";
import type { EntityRef } from "./entity-ref.js";

/** Nombre de permiso, vocabulario abierto (`view`, `edit`, `coach`…). */
export type PermissionName = string;

/** Ámbito opaco de aplicación del permiso. El Core nunca lo interpreta. */
export type PermissionScope = string;

/** Identidad propia de la concesión. */
export type PermissionGrantId = UUID;

/**
 * Concesión de permiso derivada de una relación entre un actor y una entidad.
 * Entidad del dominio: identificada por `id` e inmutable desde el Core.
 */
export interface PermissionGrant {
  readonly id: PermissionGrantId;
  /** Actor que recibe el permiso. */
  readonly actorId: ActorId;
  /** Entidad sobre la que se concede. */
  readonly subject: EntityRef;
  readonly permission: PermissionName;
  readonly scope?: PermissionScope | null;
  /** Actor que otorgó la concesión, si el anfitrión lo registra. */
  readonly grantedBy?: ActorId;
  readonly grantedAt: Timestamp;
  /** Ausente o `null` = concesión sin caducidad. */
  readonly expiresAt?: Timestamp | null;
  /** Marca de revocación explícita; prevalece sobre `expiresAt`. */
  readonly revokedAt?: Timestamp | null;
}

/** Datos necesarios para crear una concesión: la entidad sin su identidad. */
export type PermissionGrantInput = Omit<
  PermissionGrant,
  "id" | "grantedAt" | "revokedAt"
>;

/** Resultado de una revocación. */
export interface RevocationResult {
  readonly revoked: boolean;
  readonly revokedCount: number;
}