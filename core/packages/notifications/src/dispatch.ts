// Origen: Nokai Project — `src/core/notifications/dispatcher.ts` L45-186.
// Clasificación: servicio de dominio (fan-out) + helper de deduplicación.
//
// Divergencias:
//  - D-N4: el registro de adaptadores (`registerAdapter`/`getAdapter`), el
//    `logPort` module-scoped y el `Set` de deduplicación eran singletons de
//    módulo; aquí los puertos se pasan por parámetro y el estado de dedup es
//    un valor explícito.
//  - D-N7: la cola de retardo del tier `medium` (`setTimeout`, `clearTimeout`,
//    `pendingByUser`) NO se migra. Es planificación temporal, es decir
//    ejecución, y B-04 la asigna a `runtime`, no a un paquete de dominio.
//    El Core expone la decisión (`shouldDeferMedium`) y el llamante decide
//    cuándo entregar.
//  - D-N6: `console.warn` sustituido por ramas `Err` de `Result` (ADR-004).

import type { Result } from "@pelayo2010/types";
import type { NotificationError } from "./errors.js";
import type {
  NotificationDeliveryPort,
  NotificationLogPort,
} from "./ports.js";
import type {
  NotificationChannel,
  NotificationPayload,
  NotificationTier,
} from "./types.js";
import { coreError, err, ok } from "./result.js";

// ---------- Deduplicación por mensaje ------------------------------------

/** Ventana de deduplicación por identificador de mensaje (LRU acotada). */
export interface SeenMessages {
  readonly ids: Set<string>;
  readonly cap: number;
}

/** Capacidad por defecto de la ventana; valor del origen (`DEDUP_CAP = 200`). */
export const SEEN_MESSAGES_CAP = 200;

export function createSeenMessages(cap: number = SEEN_MESSAGES_CAP): SeenMessages {
  return { ids: new Set<string>(), cap };
}

/**
 * Registra un identificador. Devuelve `true` la primera vez y `false` si ya
 * había sido visto dentro de la ventana.
 */
export function rememberMessage(seen: SeenMessages, id: string): boolean {
  if (seen.ids.has(id)) return false;
  seen.ids.add(id);
  if (seen.ids.size > seen.cap) {
    const oldest = seen.ids.values().next().value;
    if (oldest !== undefined) seen.ids.delete(oldest);
  }
  return true;
}

// ---------- Política de retardo del tier medio ---------------------------

/** Retardo por defecto del tier `medium` (valor del origen). */
export const MEDIUM_DELAY_MS = 8_000;

/**
 * `true` si la entrega debe posponerse para que un `high` posterior pueda
 * suprimirla. El Core no programa el temporizador (D-N7).
 */
export function shouldDeferMedium(tier: NotificationTier): boolean {
  return tier === "medium";
}

/**
 * `true` si un mensaje de este tier debe cancelar una entrega `medium`
 * pendiente del mismo usuario.
 */
export function preemptsPendingMedium(tier: NotificationTier): boolean {
  return tier === "high";
}

// ---------- Fan-out ------------------------------------------------------

/** Resultado agregado de un fan-out. */
export interface DispatchReport {
  /** Canales que confirmaron emisión. */
  readonly delivered: readonly NotificationChannel[];
  /** Canales que respondieron no-op (deshabilitados, cooldown, sin permiso). */
  readonly skipped: readonly NotificationChannel[];
  /** Fallos por canal; el fan-out nunca se interrumpe por uno de ellos. */
  readonly failures: readonly { readonly channel: NotificationChannel; readonly error: NotificationError }[];
  /** `true` si la persistencia del registro se ejecutó con éxito. */
  readonly logged: boolean;
}

/**
 * Entrega el payload por los canales indicados y persiste el registro si hubo
 * al menos una emisión. Devuelve `Err` sólo si ningún canal estaba disponible.
 */
export async function dispatchNotification(
  payload: NotificationPayload,
  channels: readonly NotificationChannel[],
  ports: readonly NotificationDeliveryPort[],
  logPort: NotificationLogPort | null = null,
): Promise<Result<DispatchReport, NotificationError>> {
  const byChannel = new Map<NotificationChannel, NotificationDeliveryPort>();
  for (const port of ports) byChannel.set(port.channel, port);

  const delivered: NotificationChannel[] = [];
  const skipped: NotificationChannel[] = [];
  const failures: { channel: NotificationChannel; error: NotificationError }[] = [];
  let attempted = 0;

  for (const channel of channels) {
    const port = byChannel.get(channel);
    if (!port || !port.enabled) {
      skipped.push(channel);
      continue;
    }
    attempted += 1;
    const outcome = await port.deliver(payload);
    if (!outcome.ok) {
      failures.push({ channel, error: outcome.error });
      continue;
    }
    if (outcome.value.emitted) delivered.push(channel);
    else skipped.push(channel);
  }

  if (attempted === 0) {
    return err(
      coreError(
        "notifications/channel-unavailable",
        "Ningún canal habilitado para los canales solicitados.",
        { channels: [...channels] },
      ),
    );
  }

  let logged = false;
  if (delivered.length > 0 && logPort) {
    const recorded = await logPort.record(payload, delivered);
    if (recorded.ok) logged = true;
    else failures.push({ channel: delivered[0] as NotificationChannel, error: recorded.error });
  }

  return ok({ delivered, skipped, failures, logged });
}

/** Cancela una entrega pendiente en los canales que soporten cancelación. */
export async function cancelNotification(
  payload: NotificationPayload,
  ports: readonly NotificationDeliveryPort[],
): Promise<Result<readonly NotificationChannel[], NotificationError>> {
  const cancelled: NotificationChannel[] = [];
  for (const port of ports) {
    if (!port.cancel) continue;
    const outcome = await port.cancel(payload);
    if (outcome.ok) cancelled.push(port.channel);
  }
  return ok(cancelled);
}
