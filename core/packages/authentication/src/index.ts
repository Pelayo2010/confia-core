// @pelayo2010/authentication — superficie pública del paquete (Nivel 4).
//
// Propietario semántico del dominio Authentication (ADR-003).
// Dependencias permitidas: `@pelayo2010/types`, `@pelayo2010/ports`, `@pelayo2010/identity`.
// Cero runtime, cero dependencias externas, cero validación (ADR-002).

export type {
  CoreSession,
  AccessToken,
  SessionExpiry,
  AuthenticationStatus,
} from "./session.js";
export type {
  AuthIdentifier,
  AuthSecret,
  EmailPasswordCredentials,
  SignUpMetadata,
  SignUpRequest,
} from "./credentials.js";
export type {
  AuthenticationError,
  AuthenticationErrorCode,
} from "./errors.js";
export type {
  CoreAuthenticationPort,
  SignUpPort,
  SessionObserverPort,
} from "./authentication-port.js";
