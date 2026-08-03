// Origen: Nokai Project — `src/core/session/sessionRepositoryPort.ts`.
// Propietario semántico: `session`. El agregado `UniversalSession` NO se
// define aquí (ADR-003): entra como parámetro genérico `TSession`.

import type { UUID } from "@pelayo2010/types";
import type { ActorId, Page, PageRequest, PortResult } from "./common.js";

/** Criterio de consulta de sesiones, estrictamente estructural. */
export interface SessionQuery extends PageRequest {
  readonly ownerId?: ActorId;
  readonly from?: string;
  readonly to?: string;
}

/** Persistencia de sesiones. Firma de repositorio, sin implementación. */
export interface SessionRepositoryPort<TSession> {
  readonly findById: (id: UUID) => PortResult<TSession | null>;
  readonly list: (query: SessionQuery) => PortResult<Page<TSession>>;
  readonly save: (session: TSession) => PortResult<TSession>;
  readonly delete: (id: UUID) => PortResult<void>;
}