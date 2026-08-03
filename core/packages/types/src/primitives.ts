// Vocabulario estructural primitivo del Core.
// Sin semántica de negocio, sin runtime, sin dependencias (ADR-005 §1.1).

import type { Branded } from "./branded.js";

/** Identificador universal en formato UUID, representado como cadena. */
export type UUID = Branded<string, "UUID">;

/** Instante en milisegundos desde la época Unix (UTC). */
export type Timestamp = Branded<number, "Timestamp">;

/** Fecha/hora en formato ISO-8601 (`2026-07-27T10:15:00.000Z`). */
export type ISODateString = Branded<string, "ISODateString">;
