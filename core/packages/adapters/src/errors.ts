// Códigos de error de la frontera tecnológica (ADR-004). Sólo tipos: los
// adaptadores traducen la excepción del proveedor a `Result<T, AdapterError>`.
// El prefijo heredado `NOKAI_*` no se usa (ADR-007).

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios de la capa de adaptadores. */
export type AdapterErrorCode =
  | "ADAPTER_VALIDATION"
  | "ADAPTER_UNAVAILABLE"
  | "ADAPTER_FAILED"
  | "ADAPTER_UNSUPPORTED";

/** Error de la capa de adaptadores, normalizado a `CoreError` (ADR-004). */
export type AdapterError = CoreErrorOf<AdapterErrorCode>;