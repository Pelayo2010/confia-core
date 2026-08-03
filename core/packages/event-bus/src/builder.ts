// Origen: Nokai Project — `src/core/framework/events/EventBusBuilder.ts` L15-43.
// Clasificación: builder con estado (composición del propio bus).
//
// Divergencia D-EB2: `withLogger` no se migra (telemetría, B04 §3.4).

import type { EventBus, EventBusOptions } from "./event-bus.js";
import { createEventBus } from "./in-memory-event-bus.js";

/** API fluida para construir un `EventBus`. */
export class EventBusBuilder {
  private idFactory?: () => string;
  private nowFn?: () => number;

  withIdFactory(factory: () => string): this {
    this.idFactory = factory;
    return this;
  }

  withNow(now: () => number): this {
    this.nowFn = now;
    return this;
  }

  build(): EventBus {
    const options: EventBusOptions = {
      idFactory: this.idFactory,
      now: this.nowFn,
    };
    return createEventBus(options);
  }
}
