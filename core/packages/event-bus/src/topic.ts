// Origen: Nokai Project — `src/core/framework/events/EventTopic.ts` L14-32
// (`isValidEventTopic`, `asEventTopic`) y `events/types.ts` L17-18
// (`EventTopic`, `EventId`).
// Clasificación: contrato + helper puro.
//
// Divergencia: `asEventTopic` lanzaba `InvalidArgumentError` (origen L27);
// aquí devuelve `Result` (ADR-004). El brand se apoya en `Branded` de
// `@pelayo2010/types` en lugar del `Brand` local del origen (ADR-005).

import type { Branded, Result } from "@pelayo2010/types";
import type { EventBusError } from "./errors.js";
import { coreError, err, ok } from "./result.js";

/** Identificador estable de un topic: `domain.action[.qualifier]`. */
export type EventTopic = Branded<string, "EventTopic">;

/** Identificador único de un evento publicado. */
export type EventId = Branded<string, "EventId">;

const SEGMENT_RE = /^[a-z0-9_]+$/;

/** Número mínimo de segmentos de un topic canónico. */
export const MIN_TOPIC_SEGMENTS = 2;

/** Número máximo de segmentos de un topic canónico. */
export const MAX_TOPIC_SEGMENTS = 6;

/** `true` si el valor respeta el formato canónico de topic. */
export function isValidEventTopic(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) return false;
  const parts = value.split(".");
  if (parts.length < MIN_TOPIC_SEGMENTS || parts.length > MAX_TOPIC_SEGMENTS) {
    return false;
  }
  return parts.every((part) => SEGMENT_RE.test(part));
}

/** Normaliza un valor a `EventTopic` o devuelve el error correspondiente. */
export function parseEventTopic(value: string): Result<EventTopic, EventBusError> {
  if (!isValidEventTopic(value)) {
    return err(
      coreError(
        "EVENT_BUS_INVALID_TOPIC",
        `Invalid event topic "${value}". Expected "domain.action" (${MIN_TOPIC_SEGMENTS}-${MAX_TOPIC_SEGMENTS} lowercase alnum/underscore segments).`,
        { topic: value },
      ),
    );
  }
  return ok(value as EventTopic);
}
