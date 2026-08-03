// Vocabulario de identificación del dominio Session.
// Origen: Nokai Project — `src/core/session/sessionModel.ts` (bloque
// «Aggregate root», campos `id`, `user_id`, `sport_id`).
//
// Clasificación: tipos estructurales.
// Sólo tipos: sin runtime, sin validación (ADR-002).

import type { UUID } from "@pelayo2010/types";

/** Identidad propia del agregado `UniversalSession`. */
export type SessionId = UUID;

/**
 * Identificador de la disciplina de la sesión (`sport_id` en el origen).
 * Vocabulario abierto y opaco: el Core nunca lo interpreta. La semántica
 * deportiva pertenece al vertical, no al Core (`SOURCE_READ_N1` §1.2).
 */
export type SessionDisciplineId = string;

/** Referencia mínima a una sesión, sin arrastrar el agregado completo. */
export interface SessionRef {
  readonly id: SessionId;
}