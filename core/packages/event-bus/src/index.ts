// @pelayo2010/event-bus — superficie pública del paquete (Nivel 5 del bootstrap).
//
// Publicación/suscripción interna del Core (B04 §3.5).
// Dependencia permitida y única: `@pelayo2010/types`.
// Cero telemetría, cero validación de frontera, cero `throw`, cero singletons.

export type { EventBusErrorCode, EventBusError } from "./errors.js";

export type { EventTopic, EventId } from "./topic.js";
export {
  MIN_TOPIC_SEGMENTS,
  MAX_TOPIC_SEGMENTS,
  isValidEventTopic,
  parseEventTopic,
} from "./topic.js";

export type {
  EventEnvelope,
  EventHandler,
  Subscription,
  PublishMeta,
} from "./envelope.js";

export type { EventBus, EventBusOptions, PublishReport } from "./event-bus.js";
export { InMemoryEventBus, createEventBus } from "./in-memory-event-bus.js";
export { EventBusBuilder } from "./builder.js";
