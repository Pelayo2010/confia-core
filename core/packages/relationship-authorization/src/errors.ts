// Códigos de error del dominio Relationship Authorization (ADR-004).
// Sólo tipos: no hay clases ni excepciones. El origen señaliza el fallo con
// `false`, `null` o excepciones del registro singleton; aquí se normaliza a
// `Result<T, CoreError>`.

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios del dominio Relationship Authorization. */
export type RelationshipAuthorizationErrorCode =
  | "relationship-authorization/forbidden"
  | "relationship-authorization/grant-not-found"
  | "relationship-authorization/grant-expired"
  | "relationship-authorization/grant-revoked"
  | "relationship-authorization/duplicate-grant"
  | "relationship-authorization/subject-unknown"
  | "relationship-authorization/provider-unavailable";

/** `CoreError` restringido a los códigos de este dominio. */
export type RelationshipAuthorizationError =
  CoreErrorOf<RelationshipAuthorizationErrorCode>;