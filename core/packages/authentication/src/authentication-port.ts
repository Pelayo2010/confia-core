// Enlace del dominio Authentication con su contrato de comportamiento.
// No define puertos nuevos en `ports`: fija el genérico de `AuthenticationPort`
// con la entidad cuyo propietario semántico es este paquete (ADR-003).
//
// Origen: `identityPort.ts` L42-46 (`AuthenticationPort`) y L31-34
// (`getSession`, `onIdentityChange`, ubicados en `IdentityPort` en el origen
// pero pertenecientes semánticamente a la sesión de autenticación).

import type {
  AuthenticationPort,
  PortResult,
  Subscription,
} from "@pelayo2010/ports";
import type { CoreSession } from "./session.js";
import type { SignUpRequest } from "./credentials.js";

/** `AuthenticationPort` resuelto sobre la sesión de autenticación del Core. */
export type CoreAuthenticationPort = AuthenticationPort<CoreSession>;

/** Alta de identidades. Extensión del puerto observada en el origen. */
export interface SignUpPort {
  readonly signUp: (request: SignUpRequest) => PortResult<CoreSession | null>;
}

/** Observación de cambios de sesión (`onIdentityChange` en el origen). */
export interface SessionObserverPort {
  readonly onSessionChange: (
    listener: (session: CoreSession | null) => void,
  ) => Subscription;
}