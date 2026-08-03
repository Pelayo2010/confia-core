// Códigos de error del dominio Notifications (ADR-004). Sólo tipos.
//
// El origen no devolvía errores: los adaptadores «MUST never throw» y el
// dispatcher capturaba con `console.warn`. Aquí el fallo es explícito y
// serializable (D-N6).
// Clasificación: tipo.

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error propios del dominio Notifications. */
export type NotificationErrorCode =
  | "notifications/channel-unavailable"
  | "notifications/delivery-failed"
  | "notifications/delivery-suppressed"
  | "notifications/log-failed"
  | "notifications/provider-unavailable";

/** `CoreError` restringido a los códigos de este dominio. */
export type NotificationError = CoreErrorOf<NotificationErrorCode>;
