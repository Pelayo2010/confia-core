// @pelayo2010/session — superficie pública del paquete (Nivel 7).
//
// Propietario semántico del dominio Session (ADR-003): el agregado raíz
// `UniversalSession` y sus value objects. NO contiene `CoreSession`, que es la
// sesión de autenticación y pertenece a `@pelayo2010/authentication`.
// Cero validación runtime (ADR-002), cero excepciones (ADR-004), cero externos.

export type {
  SessionId,
  SessionRef,
  SessionDisciplineId,
} from "./session-id.js";
export type {
  UniversalMetric,
  MetricName,
  MetricUnit,
  UniversalSessionEvent,
  SessionEventType,
  UniversalSessionInsight,
  InsightSeverity,
} from "./value-objects.js";
export type {
  UniversalSession,
  UniversalSessionInput,
  UniversalSessionSummary,
  SessionEngineId,
  SessionModelId,
  SessionStatus,
} from "./universal-session.js";
export type { SessionError, SessionErrorCode } from "./errors.js";
export type {
  CoreSessionRepositoryPort,
  SessionSummaryPort,
} from "./session-port.js";
