// Enlace del dominio con su contrato de comportamiento.
// Fija el genérico de `SessionRepositoryPort` (`@pelayo2010/ports`, Nivel 2) con el
// agregado cuyo propietario es este paquete. No se definen puertos nuevos en
// `ports` (ese paquete no puede modificarse en este nivel).
//
// Origen: `src/core/session/sessionRepositoryPort.ts`.

import type { Page, PortResult, SessionQuery, SessionRepositoryPort } from "@pelayo2010/ports";
import type {
  UniversalSession,
  UniversalSessionSummary,
} from "./universal-session.js";

/** `SessionRepositoryPort` resuelto sobre el agregado del Core. */
export type CoreSessionRepositoryPort = SessionRepositoryPort<UniversalSession>;

/**
 * Lectura resumida de sesiones. Enlace complementario: `@pelayo2010/ports` sólo
 * pagina el agregado completo y no puede modificarse en este nivel (I-14).
 */
export interface SessionSummaryPort {
  readonly listSummaries: (
    query: SessionQuery,
  ) => PortResult<Page<UniversalSessionSummary>>;
}