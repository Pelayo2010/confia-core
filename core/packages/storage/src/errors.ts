// Códigos de error del dominio Storage (ADR-004). Sólo tipos: el origen
// devolvía `Error | null` incrustado en el resultado; aquí se normaliza a
// `Result<T, CoreError>`.
// Clasificación: tipo.

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios del dominio Storage. */
export type StorageErrorCode =
  | "storage/object-not-found"
  | "storage/bucket-not-found"
  | "storage/already-exists"
  | "storage/access-denied"
  | "storage/payload-too-large"
  | "storage/provider-unavailable";

/** `CoreError` restringido a los códigos de este dominio. */
export type StorageError = CoreErrorOf<StorageErrorCode>;
