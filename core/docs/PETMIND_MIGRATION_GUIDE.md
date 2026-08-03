# PETMIND_MIGRATION_GUIDE.md

> **Estado:** Guía preparada · **No ejecutada** · **Fecha:** 2026-07-28
> Sustituir el motor de recomendaciones actual de PetMind por
> `@pelayo2010/recommendation-engine` **sin cambiar el comportamiento observable**.

El repositorio de PetMind **no se modifica en esta fase**. Este documento es el
plan que ejecutará quien tenga acceso de escritura allí.

## 0. Principio rector

La migración es **sustitución de implementación, no rediseño**. Si el nuevo plan
difiere del actual en orden, número de resultados o puntuaciones, se corrige la
**configuración**, nunca el motor compartido.

## 1. Correspondencia de conceptos

| Motor actual (PetMind) | Equivalente en el Core |
|---|---|
| Elemento recomendable del catálogo | `Entity` |
| Categoría del elemento | `EntityKind` (cadena declarada en `entityKinds`) |
| Origen de datos | `Provider` + `defineEntityAdapter` |
| Contexto de la petición | `RecommendationContext` |
| Atributos del sujeto | `context.subjectAttributes` (bolsa opaca) |
| Etapa `signals` | `SignalDefinition[]` |
| Etapa `triggers` | `entityKinds` + `requiredCapabilities` |
| Etapa `eligibility` | `RecommendationPolicy` con `stage: "eligibility"` |
| Etapa `guardrails` | `RecommendationPolicy` con `stage: "guardrail"` |
| Matching y pesos | `MatchingConfig.rules` |
| Ranking y pesos | `RankingConfig.factors` |
| Etapa `selection` | Orden canónico + `limit` / `defaultLimit` |
| Etapa `audit` | `RecommendationAuditor` |
| Explicaciones con texto | `ExplanationCode` + diccionario de copys en la UI |

**Todo término de dominio (especie, raza, edad del sujeto, tipo de servicio)
deja de ser un tipo y pasa a ser un dato**: entra como atributo de entidad o de
sujeto y se compara con reglas genéricas.

## 2. Pasos

### Paso 1 — Adaptadores (sin tocar el motor actual)

```ts
const serviceAdapter = defineEntityAdapter<CatalogRow>({
  kind: "service",
  providerId: "catalog",
  idOf: (row) => row.id,
  attributesOf: (row) => toAttributeBag({ ...row.attributes, rating: row.rating }),
  capabilitiesOf: (row) => row.capabilities,
});
const catalog = composeCatalog([serviceAdapter.toEntities(rows)], providers);
```

### Paso 2 — Configuración equivalente

Trasladar uno a uno los pesos, umbrales y filtros actuales a
`matching.rules`, `ranking.factors`, `signals` y `policies`. Mantener los mismos
valores numéricos: la equivalencia se demuestra, no se asume.

### Paso 3 — Contexto y reloj

El motor no lee el reloj. Donde antes hubiese `Date.now()`, pasar el instante en
`context.requestedAt`. Este es el único cambio de firma inevitable.

### Paso 4 — Ejecución en sombra (obligatoria)

Durante al menos un ciclo de release, ejecutar **ambos** motores y comparar:

```ts
const legacy = legacyEngine.recommend(input);
const next = engine.recommend({ catalog, context });
if (next.ok) {
  compare(
    legacy.map((r) => r.id),
    next.value.results.map((r) => r.entityId),
  ); // orden, longitud y puntuaciones redondeadas a 6 decimales
}
```

Criterio de aceptación: **0 divergencias** en el corpus de peticiones reales.

### Paso 5 — Confianza

Si PetMind ya usa `@pelayo2010/hub-trust`, registrar el adaptador
`createTrustProvider(...)`. Si no, omitir `trust` por completo: el plan es
idéntico al de una configuración sin factores de confianza.

### Paso 6 — Auditoría

Conectar el `RecommendationAuditor` existente al puerto del motor. Los eventos
llegan por etapa con `inputCount`/`outputCount`; el plan final llega en
`complete(plan)`. No se pierde ninguna traza actual.

### Paso 7 — Explicaciones en UI

Crear un diccionario `ExplanationCode → copy` en la capa de presentación. El
texto sale del motor y pasa a i18n, donde corresponde.

### Paso 8 — Conmutación y retirada

Conmutar tras 0 divergencias, mantener el motor antiguo un release como
reversión, y eliminarlo después.

## 3. Qué NO cambia

Orden de resultados, número de resultados, puntuaciones, motivos de descarte y
eventos de auditoría. La API pública de PetMind puede conservarse envolviendo el
motor del Core en una función con la firma actual.

## 4. Riesgos de la migración

| # | Riesgo | Mitigación |
|---|---|---|
| M-1 | Redondeo distinto al del motor actual | El Core redondea a 6 decimales; comparar con la misma precisión |
| M-2 | Desempates diferentes | El Core desempata por `entityId` asc; alinear ids o aceptar el nuevo orden documentándolo |
| M-3 | Reglas implícitas no documentadas en el motor actual | La ejecución en sombra las revela como divergencias |
| M-4 | Tentación de parchear el motor compartido | Prohibido: cualquier diferencia se resuelve en configuración o política |

## 5. Estado

Guía preparada. **La migración no se ejecuta en esta fase.**