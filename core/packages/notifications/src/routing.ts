// Origen: Nokai Project — `src/core/notifications/dispatcher.ts` L26-43 y
// L129-141 (construcción del payload).
// Clasificación: helper puro / servicio de dominio.
//
// Divergencia D-N3: el origen usa `new Date().toISOString()` como respaldo del
// timestamp. Aquí el instante es un parámetro obligatorio: el Core no lee el
// reloj del sistema (mismo criterio que D-V3 en `vision`).

import type { ISODateString, JsonObject } from "@pelayo2010/types";
import type {
  NotificationChannel,
  NotificationPayload,
  NotificationSourceMessage,
  NotificationTier,
} from "./types.js";

/**
 * Clasifica la prioridad del motor de origen (1 = máxima … 5 = mínima) en un
 * `NotificationTier`.
 *  - 1–2 → `high`
 *  - 3   → `medium`
 *  - 4–5 → `low`
 * Un valor no numérico se trata como 5 (comportamiento del origen).
 */
export function classifyPriority(
  priority: number | null | undefined,
): NotificationTier {
  const p = typeof priority === "number" && Number.isFinite(priority) ? priority : 5;
  if (p <= 2) return "high";
  if (p === 3) return "medium";
  return "low";
}

/** Canales que debe intentar cada tier. `in_app` siempre está activo. */
export function decideChannels(
  tier: NotificationTier,
): readonly NotificationChannel[] {
  switch (tier) {
    case "high":
      return ["in_app", "push", "vibration"];
    case "medium":
      return ["in_app", "push", "vibration"];
    case "low":
      return ["in_app"];
  }
}

/** Opciones de construcción del payload. */
export interface BuildPayloadOptions {
  /** Sufijo añadido al mensaje (p. ej. `" (+3)"` procedente del optimizador). */
  readonly mergedSuffix?: string;
  /** Tier ya calculado por el llamante; evita reclasificar. */
  readonly forceTier?: NotificationTier;
}

/**
 * Construye el payload a partir del mensaje de origen. Función pura:
 * `fallbackTimestamp` se usa cuando el mensaje no trae `createdAt`.
 */
export function buildNotificationPayload(
  source: NotificationSourceMessage,
  fallbackTimestamp: ISODateString,
  options: BuildPayloadOptions = {},
): NotificationPayload {
  const tier = options.forceTier ?? classifyPriority(source.priority);
  const suffix = options.mergedSuffix ?? "";
  const metadata: JsonObject = {
    ...(source.metadata ?? {}),
    sourceEvent: source.sourceEvent ?? null,
    sourcePriority: source.priority,
  };

  return {
    sourceMessageId: source.id,
    userId: source.userId,
    tier,
    kind: source.kind,
    message: suffix ? `${source.message}${suffix}` : source.message,
    timestamp: source.createdAt ?? fallbackTimestamp,
    metadata,
  };
}

/**
 * Comprueba que el mensaje de origen tiene los campos mínimos exigidos por el
 * dispatcher del origen (`id`, `userId`, `message` no vacíos). Es una guarda
 * estructural sobre datos ya tipados, no validación runtime de entrada
 * externa: no contradice ADR-002.
 */
export function isDispatchable(source: NotificationSourceMessage): boolean {
  return (
    source.id.length > 0 && source.userId.length > 0 && source.message.length > 0
  );
}
