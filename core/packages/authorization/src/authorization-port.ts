// Enlace del dominio Authorization con su contrato de comportamiento.
// No define puertos nuevos en `@pelayo2010/ports`: fija el genérico de
// `AuthorizationPort` con el value object cuyo propietario es este paquete.
//
// Origen: `identityPort.ts` L54-60.

import type { AuthorizationPort, PortResult } from "@pelayo2010/ports";
import type { ScopedRole } from "./role-scope.js";
import type { AuthorizationDecision, RoleQuery } from "./role-query.js";

/** `AuthorizationPort` resuelto sobre el rol con ámbito del Core. */
export type CoreAuthorizationPort = AuthorizationPort<ScopedRole>;

/**
 * Comprobación de tenencia de rol (`hasRole` del origen). Se declara aquí como
 * enlace complementario porque `@pelayo2010/ports` (Nivel 2) no la expone y ese
 * paquete no puede modificarse en este nivel.
 */
export interface RoleCheckPort {
  readonly hasRole: (query: RoleQuery) => PortResult<boolean>;
  readonly decide: (query: RoleQuery) => PortResult<AuthorizationDecision>;
}