// Instrumentación de frontera del bus. `@pelayo2010/event-bus` no conoce
// telemetría (divergencia D-EB2 de `IMPLEMENTATION_EVENT_BUS_V1.md`): el
// cableado con logger y métricas es de esta capa.

import type { EventEnvelope, EventHandler } from "@pelayo2010/event-bus";
import type { KernelLogger, MetricsSink } from "@pelayo2010/observability";
import { messageOf } from "../result.js";

/** Opciones de instrumentación de un manejador. */
export interface InstrumentedHandlerOptions {
  readonly logger?: KernelLogger;
  readonly metrics?: MetricsSink;
  /** Reloj de latencia; por defecto `Date.now`. */
  readonly clock?: () => number;
  /** Nombre lógico del manejador, usado como etiqueta. */
  readonly name?: string;
}

/**
 * Envuelve un manejador para medir su latencia y registrar sus fallos. El
 * fallo se absorbe: el bus ya lo aísla y el Core no propaga excepciones.
 */
export function instrumentEventHandler<T>(
  handler: EventHandler<T>,
  options: InstrumentedHandlerOptions = {},
): EventHandler<T> {
  const clock = options.clock ?? ((): number => Date.now());
  const name = options.name ?? "handler";

  const finish = (event: EventEnvelope<T>, start: number): void => {
    options.metrics?.histogram("event_handler_latency_ms", clock() - start, {
      handler: name,
      topic: event.topic,
    });
  };

  const fail = (event: EventEnvelope<T>, cause: unknown): void => {
    options.metrics?.counter("event_handler_errors_total", 1, {
      handler: name,
      topic: event.topic,
    });
    options.logger?.error("event handler failed", {
      handler: name,
      topic: event.topic,
      eventId: event.id,
      reason: messageOf(cause),
    });
  };

  return (event) => {
    const start = clock();
    try {
      const outcome = handler(event);
      if (outcome instanceof Promise) {
        return outcome.then(
          () => {
            finish(event, start);
          },
          (cause: unknown) => {
            fail(event, cause);
            finish(event, start);
          },
        );
      }
      finish(event, start);
      return undefined;
    } catch (cause) {
      fail(event, cause);
      finish(event, start);
      return undefined;
    }
  };
}