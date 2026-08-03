# RECOMMENDATION_ENGINE_ARCHITECTURE.md — `@pelayo2010/recommendation-engine`

> **Rango:** Normativo para el paquete · **Estado:** Vigente · **Fecha:** 2026-07-28
> **Base:** ADR-002 (validación en frontera), ADR-004 (`Result`), ADR-005 (alcance de `types`)

## 1. Propósito

Motor de recomendaciones **compartido** del ecosistema ConfÍA. Una única
implementación sirve a PetMind, NutorAI, Mental Wellness, Bipolar y a cualquier
producto futuro. Añadir un dominio **no modifica el motor**: se escribe una
`RecommendationConfiguration`.

## 2. Dependencias

| Hacia | Tipo | Motivo |
|---|---|---|
| `@pelayo2010/types` | sólo tipos | `Result`, `CoreError`, `Timestamp`, `JsonObject` |

No depende de `@pelayo2010/hub-trust` (integración estructural, §7), ni de ningún
producto, ni de librerías externas. Nivel 7 del bootstrap (capacidades).

## 3. Módulos

| Módulo | Fichero | Responsabilidad |
|---|---|---|
| RecommendationTypes | `types.ts` | `Entity`, `EntityKind`, `Provider`, `Catalog`, atributos |
| RecommendationContext | `context.ts` | Petición: sujeto opaco, clases, capacidades, límite, reloj inyectado |
| RecommendationSignals | `signals.ts` | Señales [0,1] derivadas del contexto por configuración |
| RecommendationCapability | `capability.ts` | Capacidades declaradas/exigidas |
| RecommendationPolicy | `policy.ts` | Elegibilidad y guardarraíles como funciones puras |
| MatchingEngine | `matching.ts` | Compatibilidad entidad/contexto por reglas ponderadas |
| RankingEngine | `ranking.ts` | Combinación ponderada de factores y orden canónico |
| RecommendationExplanation | `explanation.ts` | Códigos cerrados de matching, ranking y políticas |
| RecommendationResult / Plan | `result.ts` | Resultado individual y plan completo |
| RecommendationConfiguration | `configuration.ts` | Registro de un dominio + validación `Result` |
| RecommendationPipeline | `pipeline.ts` | Orquestación por etapas |
| RecommendationEngine | `engine.ts` | Fachada configurable |
| RecommendationSerializer | `serializer.ts` | Forma canónica, huella FNV-1a, parseo defensivo |
| RecommendationAdaptersBase | `adapters-base.ts` | Adaptadores genéricos dominio → `Entity` |
| Trust (opcional) | `trust.ts` | Puerto estructural de confianza |
| Auditoría | `audit.ts` | Puerto `RecommendationAuditor` + auditores noop/colector |

## 4. Flujo del motor

```text
 catálogo + contexto
        │
        ▼
 [1] signals      · derivación determinista desde el contexto
 [2] triggers     · clase solicitada + capacidades exigidas
 [3] eligibility  · políticas de elegibilidad del consumidor
 [4] guardrails   · políticas de bloqueo del consumidor
 [5] matching     · reglas ponderadas → score [0,1] (+ reglas obligatorias)
 [6] trust        · OPCIONAL: assess() por entidad; sin proveedor no hace nada
 [7] ranking      · factores ponderados → score [0,1]
 [8] selection    · orden canónico (score desc, entityId asc) + límite
        │
        ▼
 RecommendationPlan (planId = huella, results, discarded, trace, diagnostics)
```

Cada etapa emite un `StageTrace` y, si hay auditor, un `RecommendationAuditEvent`.

## 5. Configuración

Un dominio registra exclusivamente:

```ts
interface RecommendationConfiguration {
  id; version;
  entityKinds;        // clases de entidad admitidas
  capabilities?;      // capacidades declarables
  signals?;           // derivación de señales
  policies?;          // elegibilidad y guardarraíles
  matching;           // MatchingConfig
  ranking;            // RankingConfig
  trust?;             // TrustConfig (opcional)
  defaultLimit?;
}
```

`validateConfiguration` detecta ids duplicados, señales inexistentes, pesos no
finitos y ranking vacío, y devuelve `Result` (nunca lanza).

### Operadores de matching

`equals`, `notEquals`, `exists`, `includesAny`, `includesAll`, `gte`, `lte`,
`between`. El valor de referencia puede ser literal (`value`) o venir del
contexto (`contextAttribute`).

### Fuentes de factor de ranking

`matching`, `signal`, `attribute` (con normalización), `trust`, `constant`.

## 6. Puntos de extensión

| Punto | Cómo |
|---|---|
| Nuevo dominio | Nueva `RecommendationConfiguration` |
| Nuevas reglas de negocio | `RecommendationPolicy` (función pura del consumidor) |
| Nuevas señales | `SignalDefinition` declarativa |
| Nuevos orígenes de datos | `defineEntityAdapter` + `composeCatalog` |
| Confianza | `TrustProvider` estructural |
| Auditoría | `RecommendationAuditor` |

Ninguno exige tocar el motor.

## 7. Integración opcional con `@pelayo2010/hub-trust`

El motor define un **puerto estructural**:

```ts
interface TrustProvider { id: string; assess(entity: Entity): TrustAssessment | undefined }
```

El adaptador vive en el consumidor (o en `adapters`), nunca aquí:

```ts
import { buildTrustScore } from "@pelayo2010/hub-trust";
import { createTrustProvider, fromPercentScore } from "@pelayo2010/recommendation-engine";

const trust = createTrustProvider("hub-trust", (entity) => {
  const profile = profiles.get(entity.id);
  if (profile === undefined) return undefined;
  const score = buildTrustScore(profile);
  return { score: fromPercentScore(score.value), level: score.level };
});
```

**Sin proveedor**, los factores `trust` se omiten y su peso no entra en el
denominador: el resultado es idéntico al de una configuración que nunca los
declaró. Verificado por test.

## 8. Ejemplo de integración

```ts
const engine = createRecommendationEngine(configuration);
if (!engine.ok) return engine;               // configuración inválida → Result
const plan = engine.value.recommend({ catalog, context, auditor });
if (!plan.ok) return plan;
render(plan.value.results);
```

## 9. Invariantes

| # | Invariante | Verificación |
|---|---|---|
| I-1 | Cero vocabulario de dominio en el código | Test que escanea `src/` con regex de términos prohibidos |
| I-2 | Cero dependencias fuera del Core | Test sobre `package.json` (`@pelayo2010/types` únicamente) |
| I-3 | Determinismo total | Mismo `planId` y misma serialización entre ejecuciones |
| I-4 | Independencia del orden del catálogo | Catálogo invertido ⇒ mismo `planId` |
| I-5 | Orden canónico y desempate estable | score desc, `entityId` asc |
| I-6 | Sin reloj implícito | `generatedAt` procede de `context.requestedAt` |
| I-7 | Sin `throw` | `Result` en creación, validación y parseo |
| I-8 | Trust es opcional y neutro cuando falta | Comparación plan-con-factor-trust-sin-proveedor vs plan-sin-factor |
| I-9 | Auditoría no altera el resultado | Serialización idéntica con y sin auditor |
| I-10 | Explicabilidad sin texto libre | Códigos cerrados y serializables |
| I-11 | Sin estado entre peticiones | Motor reutilizable; todas las funciones puras |

## 10. Resultado de verificación

```text
tsc -b packages/recommendation-engine  → exit 0
vitest: 41 tests pasando (22 de este paquete)
```