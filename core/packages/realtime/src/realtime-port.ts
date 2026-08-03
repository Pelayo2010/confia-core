// Origen: Nokai Project — `src/core/realtime/realtimePort.ts` L26-41
// (`RealtimeChannelHandle`, `RealtimePort.subscribe`).
// Clasificación: contrato / interfaz (puerto de dominio).
//
// `@pelayo2010/ports` declara un `RealtimePort` de mensajería canal/evento con
// payload `JsonValue`. Este puerto modela el caso distinto del origen:
// suscripción a cambios de tablas lógicas con payload opaco del proveedor.
// Mismo criterio de complemento que I-07, I-12 e I-14.

import type { PortResult, Subscription } from "@pelayo2010/ports";
import type {
  RealtimeChangeListener,
  RealtimeChannelName,
  RealtimeSubscriptionSpec,
} from "./change-event.js";

/**
 * Handle de baja de un canal. Alias estructural de `Subscription` de
 * `@pelayo2010/ports`: el origen declaraba `unsubscribe(): void` con la misma forma.
 */
export type RealtimeChannelHandle = Subscription;

/**
 * Transporte de cambios remotos. NO sustituye a `@pelayo2010/event-bus`, que sigue
 * siendo in-process: aquí se modela transporte remoto (origen L8-9).
 */
export interface CoreRealtimePort {
  /**
   * Abre un canal con N suscripciones y notifica cada cambio. Devuelve el
   * handle para cerrarlo.
   */
  readonly subscribeChannel: (
    channel: RealtimeChannelName,
    subscriptions: readonly RealtimeSubscriptionSpec[],
    onChange: RealtimeChangeListener,
  ) => PortResult<RealtimeChannelHandle>;
}
