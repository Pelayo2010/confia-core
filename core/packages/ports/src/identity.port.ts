// Origen: Nokai Project — `src/core/identity/identityPort.ts` (L1-60).
// Propietarios semánticos: `identity`, `authentication`, `authorization`.
// Aquí sólo viven las FIRMAS; los modelos (`CoreIdentity`, `CoreSession`,
// `CoreRole`) pertenecen a sus paquetes dueños por ADR-003 y entran como
// parámetros genéricos para no duplicarlos ni elevarlos a `types` (ADR-005).

import type { ActorId, PortResult } from "./common.js";

/** Lectura de la identidad actual y de identidades por referencia. */
export interface IdentityPort<TIdentity> {
  readonly getCurrentIdentity: () => PortResult<TIdentity | null>;
  readonly getIdentityById: (id: ActorId) => PortResult<TIdentity | null>;
}

/** Credenciales de acceso; forma estructural mínima para la firma. */
export interface AuthenticationCredentials {
  readonly identifier: string;
  readonly secret: string;
}

/** Autenticación: inicio y fin de sesión, y observación del estado. */
export interface AuthenticationPort<TSession> {
  readonly signIn: (credentials: AuthenticationCredentials) => PortResult<TSession>;
  readonly signOut: () => PortResult<void>;
  readonly getSession: () => PortResult<TSession | null>;
  readonly refresh: () => PortResult<TSession>;
}

/** Petición de comprobación de permiso sobre un recurso. */
export interface AuthorizationQuery {
  readonly actorId: ActorId;
  readonly action: string;
  readonly resource: string;
  readonly resourceId?: string;
}

/** Autorización basada en roles y permisos. */
export interface AuthorizationPort<TRole> {
  readonly can: (query: AuthorizationQuery) => PortResult<boolean>;
  readonly getRoles: (actorId: ActorId) => PortResult<readonly TRole[]>;
}