// Origen: Nokai Project — `src/core/framework/events/EventBus.ts` L56-261
// (`InMemoryEventBus`, `createEventBus`, `defaultIdFactory`).
// Clasificación: implementación con estado (permitida en este paquete: es la
// unidad de composición propia del Event Bus, B04 §3.5).
//
// Divergencias: cero `throw` (ADR-004), cero telemetría (B04 §3.4), cero
// validación externa (ADR-002: la validación de topic es interna al dominio).
// El estado mutable queda encapsulado en campos privados de instancia.

import type { Result } from "@pelayo2010/types";
import type {
  EventEnvelope,
  EventHandler,
  PublishMeta,
  Subscription,
} from "./envelope.js";
import type { EventBus, EventBusOptions, PublishReport } from "./event-bus.js";
import type { EventBusError } from "./errors.js";
import { coreError, err, isOk, messageOf, ok } from "./result.js";
import { parseEventTopic, type EventId, type EventTopic } from "./topic.js";

interface HandlerEntry {
  readonly handler: EventHandler<unknown>;
  active: boolean;
}

function createDefaultIdFactory(): () => string {
  let counter = 0;
  return () => {
    counter = (counter + 1) | 0;
    const rand = Math.random().toString(36).slice(2, 8);
    return `evt_${counter.toString(36)}_${rand}`;
  };
}

/** Bus in-memory: entrega ordenada por suscripción y fallos aislados. */
export class InMemoryEventBus implements EventBus {
  private readonly idFactory: () => string;
  private readonly now: () => number;
  private readonly handlers = new Map<EventTopic, HandlerEntry[]>();
  private disposed = false;

  constructor(options?: EventBusOptions) {
    this.idFactory = options?.idFactory ?? createDefaultIdFactory();
    this.now = options?.now ?? (() => Date.now());
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  subscribe<T = unknown>(
    topic: EventTopic | string,
    handler: EventHandler<T>,
  ): Result<Subscription, EventBusError> {
    if (this.disposed) return err(disposedError());
    const parsed = parseEventTopic(String(topic));
    if (!isOk(parsed)) return parsed;
    const normalized = parsed.value;

    if (typeof handler !== "function") {
      return err(
        coreError("EVENT_BUS_VALIDATION", "handler must be a function", {
          topic: normalized,
        }),
      );
    }

    const entry: HandlerEntry = {
      handler: handler as EventHandler<unknown>,
      active: true,
    };
    const list = this.handlers.get(normalized) ?? [];
    list.push(entry);
    this.handlers.set(normalized, list);

    const compact = (): void => {
      this.compact(normalized);
    };
    return ok({
      topic: normalized,
      get active(): boolean {
        return entry.active;
      },
      unsubscribe(): void {
        if (!entry.active) return;
        entry.active = false;
        compact();
      },
    });
  }

  async publish<T = unknown>(
    topic: EventTopic | string,
    payload: T,
    meta?: PublishMeta,
  ): Promise<Result<PublishReport, EventBusError>> {
    if (this.disposed) return err(disposedError());
    const parsed = parseEventTopic(String(topic));
    if (!isOk(parsed)) return parsed;
    const normalized = parsed.value;

    if (meta?.source !== undefined && meta.source.trim().length === 0) {
      return err(
        coreError("EVENT_BUS_VALIDATION", "source must be a non-empty string", {
          topic: normalized,
        }),
      );
    }

    const envelope: EventEnvelope<T> = Object.freeze({
      id: this.idFactory() as EventId,
      topic: normalized,
      timestamp: this.now(),
      source: meta?.source,
      payload,
    });

    // Instantánea: tolera subscribe/unsubscribe durante el despacho.
    const snapshot = (this.handlers.get(normalized) ?? []).filter((e) => e.active);
    const failures: EventBusError[] = [];
    let delivered = 0;

    for (const entry of snapshot) {
      const outcome = await runHandler(entry, envelope as EventEnvelope<unknown>);
      if (outcome === undefined) delivered += 1;
      else failures.push(handlerError(normalized, envelope.id, outcome));
    }

    return ok({ topic: normalized, delivered, failures });
  }

  topics(): readonly EventTopic[] {
    const out: EventTopic[] = [];
    for (const [topic, list] of this.handlers) {
      if (list.some((entry) => entry.active)) out.push(topic);
    }
    return out;
  }

  handlerCount(topic: EventTopic | string): Result<number, EventBusError> {
    const parsed = parseEventTopic(String(topic));
    if (!isOk(parsed)) return parsed;
    const list = this.handlers.get(parsed.value);
    if (list === undefined) return ok(0);
    return ok(list.filter((entry) => entry.active).length);
  }

  clear(topic?: EventTopic | string): Result<void, EventBusError> {
    if (this.disposed) return err(disposedError());
    if (topic === undefined) {
      this.deactivateAll();
      this.handlers.clear();
      return ok(undefined);
    }
    const parsed = parseEventTopic(String(topic));
    if (!isOk(parsed)) return parsed;
    const list = this.handlers.get(parsed.value);
    if (list === undefined) return ok(undefined);
    for (const entry of list) entry.active = false;
    this.handlers.delete(parsed.value);
    return ok(undefined);
  }

  dispose(): void {
    if (this.disposed) return;
    this.deactivateAll();
    this.handlers.clear();
    this.disposed = true;
  }

  private deactivateAll(): void {
    for (const list of this.handlers.values()) {
      for (const entry of list) entry.active = false;
    }
  }

  private compact(topic: EventTopic): void {
    const list = this.handlers.get(topic);
    if (list === undefined) return;
    const filtered = list.filter((entry) => entry.active);
    if (filtered.length === 0) this.handlers.delete(topic);
    else this.handlers.set(topic, filtered);
  }
}

/** Ejecuta un handler y devuelve el fallo capturado, o `undefined` si fue bien. */
async function runHandler(
  entry: HandlerEntry,
  envelope: EventEnvelope<unknown>,
): Promise<unknown> {
  try {
    await entry.handler(envelope);
    return undefined;
  } catch (cause) {
    return cause ?? new Error("unknown handler failure");
  }
}

function disposedError(): EventBusError {
  return coreError("EVENT_BUS_DISPOSED", "EventBus is disposed");
}

function handlerError(
  topic: EventTopic,
  eventId: EventId,
  cause: unknown,
): EventBusError {
  return coreError(
    "EVENT_BUS_HANDLER",
    `handler failed for topic "${topic}": ${messageOf(cause)}`,
    { topic, eventId },
  );
}

/** Factoría del bus in-memory. */
export function createEventBus(options?: EventBusOptions): EventBus {
  return new InMemoryEventBus(options);
}
