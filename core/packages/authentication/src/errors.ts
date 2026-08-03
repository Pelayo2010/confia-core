// Códigos de error del dominio Authentication (ADR-004).
// Sólo tipos: no hay clases ni excepciones; la traducción a excepciones o a
// errores de proveedor ocurre exclusivamente en `adapters`.
//
// El origen (`identityPort.ts` L43-44) devuelve `{ error: Error | null }`,
// forma incompatible con ADR-004; se normaliza a `Result<T, CoreError>`.

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios del dominio Authentication. */
export type AuthenticationErrorCode =
  | "authentication/invalid-credentials"
  | "authentication/session-expired"
  | "authentication/not-authenticated"
  | "authentication/sign-up-rejected"
  | "authentication/provider-unavailable";

/** `CoreError` restringido a los códigos de este dominio. */
export type AuthenticationError = CoreErrorOf<AuthenticationErrorCode>;