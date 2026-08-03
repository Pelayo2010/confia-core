// Códigos de error del dominio Realtime (ADR-004). Sólo tipos: el origen no
// modelaba fallo alguno en `subscribe` (devolvía el handle directamente).
// Clasificación: tipo.

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios del dominio Realtime. */
export type RealtimeErrorCode =
  | "realtime/channel-unavailable"
  | "realtime/subscription-rejected"
  | "realtime/access-denied"
  | "realtime/transport-closed"
  | "realtime/provider-unavailable";

/** `CoreError` restringido a los códigos de este dominio. */
export type RealtimeError = CoreErrorOf<RealtimeErrorCode>;
