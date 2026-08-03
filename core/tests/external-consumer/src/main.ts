// Consumidor externo simulado. No importa nada por ruta relativa al monorepo:
// sólo resuelve `@pelayo2010/*` desde node_modules, instalado desde un registro real.
import {
  auditTrustNeutrality,
  buildTrustScore,
  withTrustMetadataList,
} from "@pelayo2010/hub-trust";
import {
  createRecommendationEngine,
  type RecommendationContext,
} from "@pelayo2010/recommendation-engine";

const checks: Array<[string, unknown]> = [
  ["buildTrustScore", buildTrustScore],
  ["withTrustMetadataList", withTrustMetadataList],
  ["auditTrustNeutrality", auditTrustNeutrality],
  ["createRecommendationEngine", createRecommendationEngine],
];

for (const [name, value] of checks) {
  if (typeof value !== "function") {
    throw new Error(`EXT_FAIL: ${name} no es una función en runtime`);
  }
}

// Uso de un tipo exportado (comprobación de resolución de tipos, no de runtime).
type _Ctx = RecommendationContext;

console.log(`EXT_OK ${checks.length} símbolos resueltos desde el registro`);