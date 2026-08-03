# IMPLEMENTATION_HUB_TRUST_V1 — Fase M5.X · Hub Trust Layer

> **Rango:** Informe de implementación · **Estado:** Completado · **Fecha:** 2026-07-28

## 0. Alcance y limitación de ejecución

El motor del Hub (`RecommendationEngine`, matching, ranking,
`RecommendationAuditor`) reside en el proyecto **PetMindAI**
(`src/lib/marketplace/recommend/**`), accesible desde ConfÍA Core **sólo en
lectura**. Por tanto esta fase:

- **implementa** la Trust Layer como paquete agnóstico del Core
  (`@pelayo2010/hub-trust`), compilado y con tests ejecutados aquí;
- **no modifica** ni una línea del motor de PetMind (condición de la fase);
- deja el cableado en PetMind como paso de integración posterior, que consiste
  exclusivamente en llamar a `withTrustMetadataList` **después** del selector y
  a `auditTrustNeutrality` dentro del auditor existente.

## 1. Diseño

```text
           ┌───────────────────────────────────────────┐
           │  Hub Engine (PetMind, NO modificado)      │
           │  signals → triggers → eligibility →       │
           │  guardrails → selection → audit           │
           └───────────────┬───────────────────────────┘
                           │ RecommendedItem[] (orden y scores finales)
                           ▼
           ┌───────────────────────────────────────────┐
           │  @pelayo2010/hub-trust  (Core, agnóstico)     │
           │  profile → score → explanation →          │
           │  metadata (sólo añade `trust`)            │
           └───────────────┬───────────────────────────┘
                           │ report
                           ▼
           ┌───────────────────────────────────────────┐
           │  auditTrustNeutrality (extensión del      │
           │  RecommendationAuditor, no lo sustituye)  │
           └───────────────────────────────────────────┘
```

Dependencias: `hub-trust → @pelayo2010/types`. Nada más. No importa el motor, ni el
catálogo, ni ningún módulo de PetMind; la dirección es **unidireccional**.

## 2. Componentes

| Fichero | Responsabilidad |
|---|---|
| `profile.ts` | `HubTrustProfile` canónico + `emptyTrustProfile` |
| `explanation.ts` | Códigos cerrados de explicación, sin texto libre |
| `score.ts` | `buildTrustScore` puro y determinista + pesos configurables |
| `sanitize.ts` | Lista de claves comerciales prohibidas y saneado recursivo |
| `serialization.ts` | Canonicalización, `stableStringify`, FNV-1a, `parseTrustProfile` |
| `metadata.ts` | `withTrustMetadata(List)` — sólo añade `trust` |
| `neutrality.ts` | `auditTrustNeutrality` — invariantes de neutralidad |

## 3. Modelo canónico

Un solo modelo para veterinarios, cuidadores, peluquerías, productos, marcas y
partners. `entityKind` es una cadena opaca. Los conceptos de dominio
(especies, restricciones de raza) entran por `serviceScope.acceptedSubjectKinds`
y `serviceScope.subjectRestrictions`, vocabulario abierto que el Core transporta
pero nunca interpreta. `extensions: JsonObject` da extensibilidad ilimitada.

`trustLevel` **no se almacena**: se calcula siempre en `buildTrustScore`.

## 4. Invariantes garantizadas

| # | Invariante | Verificación |
|---|---|---|
| I-1 | El TrustScore nunca modifica el ranking | `auditTrustNeutrality` compara `before`/`after`: orden, longitud y todos los campos |
| I-2 | `overallScore`, `rankingScore`, `matchingScore` intactos | `PROTECTED_SCORE_KEYS` + test dedicado |
| I-3 | `providerId` no influye en el TrustScore | Imposible por tipo; además saneado en `extensions` y test de huella |
| I-4 | `MonetizationModel` no influye | Ídem I-3 |
| I-5 | Dos entidades idénticas con distinto modelo comercial son indistinguibles | Igualdad de `serializeTrustProfile`, huella y score |
| I-6 | Determinismo | Misma entrada ⇒ misma huella (`trust.nondeterministic`) |
| I-7 | Sin `throw` | `parseTrustProfile` devuelve `Result` (ADR-004) |
| I-8 | Sin dependencia de dominio | Test que escanea el código fuente buscando `species|breed|pet|walk|vet|dog|cat|owner` |
| I-9 | Sin estado global ni reloj implícito | Todas las funciones son puras; la frescura llega como dato |

## 5. Resultado de tests

```text
 ✓ packages/types/tests/types.test.ts      (4 tests)
 ✓ packages/hub-trust/tests/trust.test.ts (15 tests)
 Test Files  2 passed (2)
      Tests  19 passed (19)
```

`tsc -b packages/hub-trust` → exit 0.

Cobertura funcional de los tests: modelo canónico para 6 `entityKind`
(profesional, servicio, producto, marca, partner, fabricante), entidades
incompletas, entidades verificadas, `officialPartner`, neutralidad comercial,
saneado recursivo, invariancia del ranking, **prueba que falla si el TrustScore
altera el ranking**, explicabilidad serializable, serialización estable,
`parseTrustProfile` defensivo e independencia de dominio.

## 6. Riesgos detectados

| # | Riesgo | Mitigación |
|---|---|---|
| R-1 | La integración en PetMind podría inyectar `trustScore` en el ranking | El auditor de neutralidad debe ejecutarse en el pipeline real, no sólo en tests |
| R-2 | `extensions` puede transportar datos comerciales por descuido | `sanitizeTrustExtensions` los elimina antes de serializar y puntuar |
| R-3 | Interpretar `acceptedSubjectKinds` en el Core reintroduciría acoplamiento | Test I-8 bloquea cualquier término de dominio en el código |
| R-4 | Pesos ajustados por producto podrían usarse para favorecer partners | Los pesos sólo admiten ejes de confianza; no existe eje comercial |
| R-5 | Futuras reseñas/reputación dinámica romperían la pureza | Fuera de alcance de esta fase por decisión explícita |

## 7. Fuera de alcance (no implementado, por diseño)

Reseñas, valoraciones de usuarios, IA, reputación dinámica, señales sociales,
aprendizaje y feedback. Sólo arquitectura.

## 8. Integración pendiente en PetMind

1. Adaptador `PetTrustProfileAdapter`: mapea especie/raza a
   `acceptedSubjectKinds` / `subjectRestrictions`.
2. Tras `RecommendationSelector`, envolver el resultado con
   `withTrustMetadataList`.
3. En `RecommendationAuditor.record`, añadir el `TrustNeutralityReport`
   como campo adicional de la traza (nunca alterando la decisión).