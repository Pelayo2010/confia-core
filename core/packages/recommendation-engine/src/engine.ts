// RecommendationEngine — fachada configurable del motor.
//
// Se construye una vez por configuración de dominio y es reutilizable: no
// guarda estado entre peticiones.

import type { CoreError, Result } from "@pelayo2010/types";
import type { RecommendationAuditor } from "./audit.js";
import type { RecommendationConfiguration } from "./configuration.js";
import { validateConfiguration } from "./configuration.js";
import type { RecommendationContext } from "./context.js";
import { ok } from "./core-result.js";
import type { MatchingEngine } from "./matching.js";
import { createMatchingEngine } from "./matching.js";
import { runPipeline } from "./pipeline.js";
import type { RankingEngine } from "./ranking.js";
import { createRankingEngine } from "./ranking.js";
import type { RecommendationPlan } from "./result.js";
import type { Catalog } from "./types.js";

/** Petición al motor. */
export interface RecommendationRequest {
  readonly catalog: Catalog;
  readonly context: RecommendationContext;
  /** Auditor opcional; su ausencia no cambia el resultado. */
  readonly auditor?: RecommendationAuditor;
}

/** Motor de recomendaciones ya configurado. */
export interface RecommendationEngine {
  readonly configuration: RecommendationConfiguration;
  readonly matching: MatchingEngine;
  readonly ranking: RankingEngine;
  recommend(request: RecommendationRequest): Result<RecommendationPlan, CoreError>;
}

/**
 * Crea un motor a partir de una configuración de dominio.
 * Devuelve `Result`: una configuración inválida no lanza (ADR-004).
 */
export function createRecommendationEngine(
  configuration: RecommendationConfiguration,
): Result<RecommendationEngine, CoreError> {
  const validated = validateConfiguration(configuration);
  if (!validated.ok) return validated;

  const matching = createMatchingEngine(configuration.matching);
  const ranking = createRankingEngine(configuration.ranking);

  const engine: RecommendationEngine = {
    configuration,
    matching,
    ranking,
    recommend: (request) =>
      ok(
        runPipeline({
          configuration,
          matching,
          ranking,
          catalog: request.catalog,
          context: request.context,
          ...(request.auditor === undefined ? {} : { auditor: request.auditor }),
        }),
      ),
  };
  return ok(engine);
}