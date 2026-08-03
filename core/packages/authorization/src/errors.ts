// Códigos de error del dominio Authorization (ADR-004).
// Sólo tipos: no hay clases ni excepciones. El origen no define errores para
// este dominio (los métodos devuelven `Promise<boolean>` / `Promise<CoreRole[]>`);
// se normaliza la semántica a `Result<T, CoreError>`.

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios del dominio Authorization. */
export type AuthorizationErrorCode =
  | "authorization/forbidden"
  | "authorization/unknown-role"
  | "authorization/actor-unknown"
  | "authorization/provider-unavailable";

/** `CoreError` restringido a los códigos de este dominio. */
export type AuthorizationError = CoreErrorOf<AuthorizationErrorCode>;