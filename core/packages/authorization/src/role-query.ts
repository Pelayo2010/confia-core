// Origen: Nokai Project — `identityPort.ts` L55-59 (`AuthorizationPort`:
// `getRoles(userId?)`, `hasRole(role, scope?)`).
//
// Clasificación: tipos estructurales de consulta y decisión.
// Sólo tipos: sin runtime, sin validación (ADR-002).

import type { ActorId } from "@pelayo2010/ports";
import type { RoleName, RoleScope } from "./role-scope.js";

/** Consulta de tenencia de rol: «¿el actor ES `role` en `scope`?». */
export interface RoleQuery {
  /** Actor evaluado. Si se omite, el actor autenticado actual. */
  readonly actorId?: ActorId;
  readonly role: RoleName;
  /** Si se indica, el rol debe coincidir también en ámbito. */
  readonly scope?: RoleScope | null;
}

/** Resultado de una decisión de autorización basada en roles. */
export interface AuthorizationDecision {
  readonly allowed: boolean;
  /** Roles que sustentan la decisión, si el adaptador puede aportarlos. */
  readonly matchedRoles?: readonly RoleName[];
}