// @pelayo2010/realtime — superficie pública del paquete (Nivel 7).
//
// Propietario semántico del dominio Realtime (ADR-003): la declaración de
// suscripciones a cambios remotos y su contrato. No conoce WebSockets, ni
// proveedor alguno: eso vive en `@pelayo2010/adapters`.
// Cero validación runtime (ADR-002), cero excepciones (ADR-004), cero externos.

export type {
  RealtimeChannelName,
  RealtimeChangeEvent,
  RealtimeSubscriptionSpec,
  RealtimeChangePayload,
  RealtimeChangeListener,
} from "./change-event.js";
export type { RealtimeError, RealtimeErrorCode } from "./errors.js";
export type {
  CoreRealtimePort,
  RealtimeChannelHandle,
} from "./realtime-port.js";
