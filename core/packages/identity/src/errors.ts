// Códigos de error del dominio Identity (ADR-004).
// Sólo tipos: no hay clases, no se lanzan excepciones. La traducción a
// excepciones ocurre exclusivamente en `adapters`/`observability`.

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios del dominio Identity. */
export type IdentityErrorCode =
  | "identity/not-found"
  | "identity/suspended"
  | "identity/deleted";

/** `CoreError` restringido a los códigos de este dominio. */
export type IdentityError = CoreErrorOf<IdentityErrorCode>;