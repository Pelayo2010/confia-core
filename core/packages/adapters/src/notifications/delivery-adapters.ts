// Adaptadores de entrega de Notifications. El dominio conoce canales lógicos
// (`in_app`, `push`, `vibration`) y nunca el transporte: SMTP, email, FCM,
// APNs, WebPush, Twilio o SMS quedan fuera del Core (ADR-002) y se inyectan
// aquí como transporte estructural.

import type { AsyncResult } from "@pelayo2010/types";
import type {
  NotificationChannel,
  NotificationDeliveryOutcome,
  NotificationDeliveryPort,
  NotificationError,
  NotificationLogPort,
  NotificationPayload,
} from "@pelayo2010/notifications";
import { coreError, err, messageOf, ok } from "../result.js";

/** Transporte concreto de un canal. Lo aporta el anfitrión. */
export interface NotificationTransport {
  /** `false` indica no-op legítimo (canal silenciado), no fallo. */
  send(payload: NotificationPayload): boolean | void | Promise<boolean | void>;
  cancel?(payload: NotificationPayload): void | Promise<void>;
}

/** Opciones del puerto de entrega. */
export interface TransportDeliveryPortOptions {
  readonly channel: NotificationChannel;
  readonly transport: NotificationTransport;
  readonly enabled?: boolean;
}

function deliveryFailure(
  channel: NotificationChannel,
  stage: string,
  cause: unknown,
): NotificationError {
  return coreError<NotificationError["code"]>(
    "notifications/delivery-failed",
    `channel "${channel}" failed on ${stage}: ${messageOf(cause)}`,
    { channel, stage },
  );
}

/** Construye un `NotificationDeliveryPort` sobre el transporte inyectado. */
export function createTransportDeliveryPort(
  options: TransportDeliveryPortOptions,
): NotificationDeliveryPort {
  const channel = options.channel;
  const enabled = options.enabled ?? true;

  const deliver = async (
    payload: NotificationPayload,
  ): AsyncResult<NotificationDeliveryOutcome, NotificationError> => {
    if (!enabled) return ok({ channel, emitted: false });
    try {
      const outcome = await Promise.resolve(options.transport.send(payload));
      return ok({ channel, emitted: outcome !== false });
    } catch (cause) {
      return err(deliveryFailure(channel, "deliver", cause));
    }
  };

  const cancel =
    options.transport.cancel === undefined
      ? undefined
      : async (payload: NotificationPayload): AsyncResult<void, NotificationError> => {
          try {
            await Promise.resolve(options.transport.cancel?.(payload));
            return ok(undefined);
          } catch (cause) {
            return err(deliveryFailure(channel, "cancel", cause));
          }
        };

  return cancel === undefined
    ? { channel, enabled, deliver }
    : { channel, enabled, deliver, cancel };
}

/** Destino de persistencia del registro de entregas. */
export type NotificationRecorder = (
  payload: NotificationPayload,
  channels: readonly NotificationChannel[],
) => void | Promise<void>;

/** Construye un `NotificationLogPort` sobre el registrador inyectado. */
export function createRecordingLogPort(recorder: NotificationRecorder): NotificationLogPort {
  return {
    record: async (payload, channels): AsyncResult<void, NotificationError> => {
      try {
        await Promise.resolve(recorder(payload, channels));
        return ok(undefined);
      } catch (cause) {
        return err(
          coreError<NotificationError["code"]>(
            "notifications/log-failed",
            `notification log failed: ${messageOf(cause)}`,
          ),
        );
      }
    },
  };
}