// Origen: Nokai Project — `src/core/framework/events/EventBus.ts` L36-54
// (interfaz `EventBus`) y `events/types.ts` L38-46 (`EventBusOptions`).
// Clasificación: contrato.
//
// Divergencias (ver `IMPLEMENTATION_EVENT_BUS_V1.md`):
// - D-EB2: `logger` y `metrics` no se migran (telemetría; propiedad de
//   `@pelayo2010/observability`, B04 §3.4).
// - D-EB3: las operaciones que podían lanzar devuelven `Result` (ADR-004).
// - D-EB4: `publishStrict` desaparece; `publish` informa de los fallos de
//   handler en `PublishReport`.

import type { Result } from "@pelayo2010/types";
import type { EventHandler, PublishMeta, Subscription } from "./envelope.js";
import type { EventBusError } from "./errors.js";
import type { EventTopic } from "./topic.js";

/** Opciones estructurales de construcción del bus. */
export interface EventBusOptions {
  /** Genera identificadores de evento. Por defecto `evt_<counter>_<rand>`. */
  readonly idFactory?: () => string;
  /** Reloj en milisegundos. Por defecto `Date.now()`. */
  readonly now?: () => number;
}

/** Resultado de una publicación: entrega efectiva y fallos aislados. */
export interface PublishReport {
  readonly topic: EventTopic;
  readonly delivered: number;
  readonly failures: readonly EventBusError[];
}

/** Contrato del bus de eventos del Core. */
export interface EventBus {
  readonly isDisposed: boolean;
  subscribe<T = unknown>(
    topic: EventTopic | string,
    handler: EventHandler<T>,
  ): Result<Subscription, EventBusError>;
  publish<T = unknown>(
    topic: EventTopic | string,
    payload: T,
    meta?: PublishMeta,
  ): Promise<Result<PublishReport, EventBusError>>;
  topics(): readonly EventTopic[];
  handlerCount(topic: EventTopic | string): Result<number, EventBusError>;
  clear(topic?: EventTopic | string): Result<void, EventBusError>;
  dispose(): void;
}
