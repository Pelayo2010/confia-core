// Origen: Nokai Project — `src/core/notifications/types.ts` L8-35.
// Clasificación: modelo (vocabulario del dominio Notifications).
// Propietario semántico: `notifications` (ADR-003).
//
// Divergencia D-N1: los campos pasan de `snake_case` a `camelCase`, por
// coherencia con el resto del Core ya migrado.

import type { ISODateString, JsonObject } from "@pelayo2010/types";

/** Severidad efectiva de una notificación. */
export type NotificationTier = "high" | "medium" | "low";

/** Canal lógico de entrega. El Core no conoce el transporte concreto. */
export type NotificationChannel = "in_app" | "push" | "vibration";

/** Naturaleza del mensaje de origen (migrado literal del origen). */
export type NotificationKind = "coaching" | "warning" | "positive";

/**
 * Mensaje de origen que dispara una notificación. En el origen es
 * `CoachMessageRow`, un subconjunto de fila de base de datos; aquí es un
 * modelo de dominio sin vínculo con ninguna tabla (D-N2).
 */
export interface NotificationSourceMessage {
  readonly id: string;
  /** Destinatario. Identificador opaco para el Core. */
  readonly userId: string;
  readonly kind: NotificationKind;
  /** 1 (máxima) … 5 (mínima). */
  readonly priority: number;
  readonly message: string;
  /** Evento originador, si lo hay. */
  readonly sourceEvent?: string | null;
  readonly metadata?: JsonObject | null;
  readonly createdAt?: ISODateString;
}

/** Notificación ya clasificada y lista para el fan-out a canales. */
export interface NotificationPayload {
  readonly sourceMessageId: string;
  readonly userId: string;
  readonly tier: NotificationTier;
  readonly kind: NotificationKind;
  readonly message: string;
  /** Instante al que se ancla la alerta. */
  readonly timestamp: ISODateString;
  readonly metadata: JsonObject;
}
