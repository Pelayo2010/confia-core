// Núcleo de error serializable del Core (ADR-004, alternativa E).
//
// Restricciones vinculantes:
// - Sin runtime: prohibido `class ... extends Error` en este paquete.
// - Serializable: todo `CoreError` debe poder atravesar una frontera como JSON.
// - La lista literal de variantes/códigos queda EXPRESAMENTE FUERA de alcance
//   por el recorte de ADR-004 §"Alcance de la decisión" (punto 3) y por ADR-001
//   (catálogo de códigos de frontera). Por eso `code` es una cadena abierta y
//   este paquete no enumera dominios de error.

import type { ISODateString, UUID } from "./primitives.js";
import type { JsonValue } from "./utility.js";

/** Código de error del Core. El catálogo concreto no pertenece a este paquete. */
export type CoreErrorCode = string;

/** Detalle adicional del error; obligatoriamente serializable. */
export type CoreErrorDetails = Readonly<Record<string, JsonValue>>;

/**
 * Error del Core: estructura serializable y discriminable por `code`.
 * Es un tipo, no un valor: no hereda de `Error` ni transporta stack trace.
 * La traducción a excepciones ocurre sólo en `adapters` y `observability`.
 */
export interface CoreError {
  /** Discriminante del error. */
  readonly code: CoreErrorCode;
  /** Mensaje técnico, no destinado al usuario final. */
  readonly message: string;
  /** Datos adicionales serializables. */
  readonly details?: CoreErrorDetails;
  /** Error subyacente, ya normalizado a `CoreError`. */
  readonly cause?: CoreError;
  /** Momento de creación, en ISO-8601. */
  readonly occurredAt?: ISODateString;
  /** Correlación para trazas distribuidas. */
  readonly correlationId?: UUID;
}

/** `CoreError` restringido a un código concreto, para uniones discriminadas. */
export type CoreErrorOf<C extends CoreErrorCode> = CoreError & { readonly code: C };
