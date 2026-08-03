// Origen: Nokai Project — `src/core/framework/events/EventBusError.ts` L14-53
// (`EventBusError`, `EventBusValidationError`, `EventBusStateError`,
// `EventBusHandlerError`).
// Clasificación: contrato (tipo estructural).
//
// ADR-004: el Core no define clases de error ni lanza excepciones; la jerarquía
// del origen se normaliza a códigos serializables sobre `CoreError`. El prefijo
// heredado `NOKAI_CORE_*` se descarta (ADR-007).

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error del dominio Event Bus. */
export type EventBusErrorCode =
  | "EVENT_BUS_VALIDATION"
  | "EVENT_BUS_INVALID_TOPIC"
  | "EVENT_BUS_DISPOSED"
  | "EVENT_BUS_HANDLER";

/** Error del dominio Event Bus, normalizado a `CoreError` (ADR-004). */
export type EventBusError = CoreErrorOf<EventBusErrorCode>;
