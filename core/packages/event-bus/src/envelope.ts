// Origen: Nokai Project — `src/core/framework/events/types.ts` L20-36
// (`EventEnvelope`, `EventHandler`, `Subscription`).
// Clasificación: contrato.

import type { EventId, EventTopic } from "./topic.js";

/** Sobre inmutable que transporta un evento publicado. */
export interface EventEnvelope<T = unknown> {
  readonly id: EventId;
  readonly topic: EventTopic;
  readonly timestamp: number;
  readonly source?: string;
  readonly payload: T;
}

/** Manejador de eventos: síncrono o asíncrono. */
export type EventHandler<T = unknown> = (
  event: EventEnvelope<T>,
) => void | Promise<void>;

/** Handle idempotente de una suscripción. */
export interface Subscription {
  readonly topic: EventTopic;
  readonly active: boolean;
  unsubscribe(): void;
}

/** Metadatos opcionales de publicación. */
export interface PublishMeta {
  readonly source?: string;
}
