// Origen: Nokai Project — `src/core/realtime/realtimePort.ts`.
// Propietario semántico: `realtime`.

import type { JsonValue } from "@pelayo2010/types";
import type { PortResult, Subscription } from "./common.js";

/** Mensaje de canal en tiempo real; obligatoriamente serializable. */
export interface RealtimeMessage<TPayload extends JsonValue = JsonValue> {
  readonly channel: string;
  readonly event: string;
  readonly payload: TPayload;
}

/** Receptor de mensajes de un canal. */
export type RealtimeListener<TPayload extends JsonValue = JsonValue> = (
  message: RealtimeMessage<TPayload>,
) => void;

/** Transporte de mensajería en tiempo real. */
export interface RealtimePort {
  readonly subscribe: (
    channel: string,
    listener: RealtimeListener,
  ) => PortResult<Subscription>;
  readonly publish: (message: RealtimeMessage) => PortResult<void>;
}