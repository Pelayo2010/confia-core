// Códigos de error del dominio Session (ADR-004).
// Sólo tipos: no hay clases ni excepciones. El origen no modela errores en
// `sessionModel.ts`; los fallos se normalizan a `Result<T, CoreError>`.

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios del dominio Session. */
export type SessionErrorCode =
  | "session/not-found"
  | "session/already-completed"
  | "session/invalid-transition"
  | "session/owner-mismatch"
  | "session/provider-unavailable";

/** `CoreError` restringido a los códigos de este dominio. */
export type SessionError = CoreErrorOf<SessionErrorCode>;