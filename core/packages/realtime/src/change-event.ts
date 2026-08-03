// Origen: Nokai Project — `src/core/realtime/realtimePort.ts` L12-24
// (`RealtimeChangeEvent`, `RealtimeSubscription`, `RealtimePayload`).
// Clasificación: tipo (value objects del dominio Realtime).
// Propietario semántico: `realtime` (ADR-003).

import type { Branded } from "@pelayo2010/types";

/** Nombre lógico del canal. El adaptador lo traduce a su proveedor. */
export type RealtimeChannelName = Branded<string, "RealtimeChannelName">;

/** Clase de cambio remoto observable. */
export type RealtimeChangeEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

/** Declaración de una suscripción dentro de un canal. */
export interface RealtimeSubscriptionSpec {
  /** Filtro de tabla lógica. El adaptador lo traduce a su proveedor. */
  readonly table: string;
  readonly schema?: string;
  readonly event?: RealtimeChangeEvent;
  /** Filtro declarativo opcional, p. ej. `id=eq.<uuid>`. */
  readonly filter?: string;
}

/** Payload opaco del proveedor. El Core no lo interpreta. */
export type RealtimeChangePayload = unknown;

/** Receptor de cambios de un canal. */
export type RealtimeChangeListener = (
  payload: RealtimeChangePayload,
) => void;
