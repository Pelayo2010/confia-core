// Origen: Nokai Project — `src/core/framework/errors.ts` (`InvalidArgumentError`,
// `InvalidStateError`) usadas por `guards.ts`, `RuntimeLifecycle.ts` L30-36,
// `RuntimeMode.ts` L44, L50, L73 y `RuntimeCoordinator.ts` L73-78, L307.
// Clasificación: otro (vocabulario de error del paquete).
//
// ADR-004: el Core no lanza. Las excepciones del origen se convierten en
// códigos serializables sobre `CoreError`. El prefijo `NOKAI_CORE` se descarta
// (ADR-007).

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error del dominio Runtime. */
export type RuntimeErrorCode =
  | "RUNTIME_INVALID_ARGUMENT"
  | "RUNTIME_INVALID_STATE"
  | "RUNTIME_INVALID_TRANSITION"
  | "RUNTIME_DISPOSED"
  | "RUNTIME_PROVIDER_START_FAILED"
  | "RUNTIME_PROVIDER_STOP_FAILED"
  | "RUNTIME_ALREADY_BUILT";

/** Error del dominio Runtime, normalizado a `CoreError` (ADR-004). */
export type RuntimeError = CoreErrorOf<RuntimeErrorCode>;