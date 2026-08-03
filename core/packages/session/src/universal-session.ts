// Origen: Nokai Project — `src/core/session/sessionModel.ts` L55-70+, bloque
// rotulado literalmente «── Aggregate root ──»: `UniversalSession`, con los
// campos `engine`, `model`, `sport_id`, `user_id`
// (`SOURCE_READ_N1_NOKAI_PROJECT.md` §2, fila «Agregados»).
//
// Clasificación: AGREGADO RAÍZ del dominio Session. Propietario semántico:
// `session` (ADR-003).
//
// Separación explícita frente a `CoreSession` (`@pelayo2010/authentication`):
// `CoreSession` es una credencial de acceso temporal (token + caducidad);
// `UniversalSession` es una sesión de actividad con métricas, eventos e
// insights. No comparten campos, ciclo de vida ni propietario. Este módulo NO
// importa `CoreSession`.
//
// Sólo tipos: sin runtime, sin validación (ADR-002).

import type { Timestamp } from "@pelayo2010/types";
import type { ActorId } from "@pelayo2010/ports";
import type { SessionDisciplineId, SessionId } from "./session-id.js";
import type {
  UniversalMetric,
  UniversalSessionEvent,
  UniversalSessionInsight,
} from "./value-objects.js";

/**
 * Motor de procesamiento que produjo la sesión (`engine` en el origen).
 * Identificador opaco: el Core no conoce los motores concretos.
 */
export type SessionEngineId = string;

/** Modelo empleado por el motor (`model` en el origen). Opaco. */
export type SessionModelId = string;

/** Estado del ciclo de vida del agregado. */
export type SessionStatus = "draft" | "active" | "completed" | "discarded";

/**
 * Sesión universal: raíz de agregado del dominio Session.
 * Inmutable desde el Core; toda transición la aplica el anfitrión mediante el
 * repositorio (`SessionRepositoryPort`).
 */
export interface UniversalSession {
  readonly id: SessionId;
  /** Propietario de la sesión (`user_id` en el origen). */
  readonly ownerId: ActorId;
  /** Disciplina (`sport_id` en el origen), opaca para el Core. */
  readonly disciplineId?: SessionDisciplineId | null;
  readonly engine: SessionEngineId;
  readonly model?: SessionModelId | null;
  readonly status: SessionStatus;
  readonly startedAt: Timestamp;
  readonly endedAt?: Timestamp | null;
  readonly metrics: readonly UniversalMetric[];
  readonly events: readonly UniversalSessionEvent[];
  readonly insights: readonly UniversalSessionInsight[];
}

/** Datos de creación del agregado: sin identidad ni derivados. */
export type UniversalSessionInput = Omit<
  UniversalSession,
  "id" | "metrics" | "events" | "insights" | "endedAt"
>;

/** Vista resumida del agregado para listados, sin colecciones. */
export type UniversalSessionSummary = Omit<
  UniversalSession,
  "metrics" | "events" | "insights"
>;