// Puntos de integración con un RecommendationAuditor externo.
//
// El motor no decide qué se audita ni dónde se persiste: emite eventos
// inmutables. Sin auditor registrado, el comportamiento es idéntico.

import type { Timestamp } from "@pelayo2010/types";
import type { RecommendationPlan } from "./result.js";

/** Etapas auditables del pipeline. */
export type AuditStage =
  | "signals"
  | "triggers"
  | "eligibility"
  | "guardrails"
  | "matching"
  | "ranking"
  | "trust"
  | "selection"
  | "plan";

/** Evento de auditoría emitido por el motor. Serializable. */
export interface RecommendationAuditEvent {
  readonly requestId: string;
  readonly configurationId: string;
  readonly stage: AuditStage;
  readonly at: Timestamp;
  readonly inputCount: number;
  readonly outputCount: number;
  readonly detail?: Readonly<Record<string, string | number | boolean>>;
}

/** Puerto de auditoría. Implementado por el consumidor; nunca lanza. */
export interface RecommendationAuditor {
  record(event: RecommendationAuditEvent): void;
  /** Invocado una vez con el plan final. */
  complete?(plan: RecommendationPlan): void;
}

/** Auditor inerte: permite ejecutar sin auditoría sin ramificar el motor. */
export function createNoopAuditor(): RecommendationAuditor {
  return {
    record: () => undefined,
    complete: () => undefined,
  };
}

/** Auditor en memoria, útil en tests y en verificaciones de compatibilidad. */
export interface CollectingAuditor extends RecommendationAuditor {
  readonly events: readonly RecommendationAuditEvent[];
  readonly plans: readonly RecommendationPlan[];
}

/** Crea un auditor que acumula los eventos recibidos. */
export function createCollectingAuditor(): CollectingAuditor {
  const events: RecommendationAuditEvent[] = [];
  const plans: RecommendationPlan[] = [];
  return {
    events,
    plans,
    record: (event) => {
      events.push(event);
    },
    complete: (plan) => {
      plans.push(plan);
    },
  };
}