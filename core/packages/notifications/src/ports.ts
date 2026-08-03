// Origen: Nokai Project — `src/core/notifications/types.ts` L37-66.
// Clasificación: contrato / interfaz (puertos del dominio Notifications).
//
// Estos puertos son propiedad semántica de `notifications` (ADR-003) y viven
// aquí, no en `@pelayo2010/ports`: el nivel 3 está cerrado y sólo aloja puertos
// estructurales transversales. Ver IMPLEMENTATION_NOTIFICATIONS_V1.md §3.
//
// Divergencia D-N6: `deliver` y `record` devuelven `AsyncResult` en lugar de
// `Promise<boolean>` / `Promise<void>` con excepciones o `console.warn`
// (ADR-004). `NotificationDeliveryOutcome` conserva la semántica del `boolean`
// del origen: `emitted: false` es un no-op legítimo, no un fallo.

import type { AsyncResult } from "@pelayo2010/types";
import type { NotificationError } from "./errors.js";
import type {
  NotificationChannel,
  NotificationPayload,
  NotificationTier,
} from "./types.js";

/** Resultado de un intento de entrega por un canal. */
export interface NotificationDeliveryOutcome {
  readonly channel: NotificationChannel;
  /** `true` si el canal emitió o programó la alerta; `false` si fue no-op. */
  readonly emitted: boolean;
}

/**
 * Puerto de entrega de un canal (en el origen, `NotificationAdapter`). La
 * implementación concreta vive en `@pelayo2010/adapters` o en la vertical.
 */
export interface NotificationDeliveryPort {
  readonly channel: NotificationChannel;
  readonly enabled: boolean;
  readonly deliver: (
    payload: NotificationPayload,
  ) => AsyncResult<NotificationDeliveryOutcome, NotificationError>;
  /** Cancelación opcional, usada por canales con retardo. */
  readonly cancel?: (
    payload: NotificationPayload,
  ) => AsyncResult<void, NotificationError>;
}

/** Puerto de persistencia del registro de entregas. */
export interface NotificationLogPort {
  readonly record: (
    payload: NotificationPayload,
    channels: readonly NotificationChannel[],
  ) => AsyncResult<void, NotificationError>;
}

/** Puerto de diagnóstico opcional. El Core nunca escribe en consola. */
export type NotificationDebugPort = (event: NotificationDebugEvent) => void;

/** Evento de diagnóstico estructurado (el origen usaba `...args: unknown[]`). */
export interface NotificationDebugEvent {
  readonly decision: "pass" | "drop";
  readonly reason: string;
  readonly key: string;
  readonly tier: NotificationTier;
  readonly mergedCount?: number;
  readonly pending?: number;
}
