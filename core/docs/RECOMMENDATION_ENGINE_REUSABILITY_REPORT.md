# RECOMMENDATION_ENGINE_REUSABILITY_REPORT.md

> **Fecha:** 2026-07-28 · **Paquete:** `@pelayo2010/recommendation-engine` v0.0.0

## 1. Porcentaje reutilizable

| Bloque | Ficheros | Reutilizable | Comentario |
|---|---|---|---|
| Vocabulario (`types`, `context`, `capability`) | 3 | 100 % | Abstracciones puras |
| Motores (`matching`, `ranking`, `signals`) | 3 | 100 % | Configurables por datos |
| Orquestación (`pipeline`, `engine`, `result`) | 3 | 100 % | Sin ramas por dominio |
| Explicabilidad y serialización | 2 | 100 % | Códigos cerrados |
| Configuración, trust, auditoría, adaptadores | 4 | 100 % | Puertos y utilidades |
| **Total del paquete** | **15 + helpers** | **100 %** | Ninguna línea condicionada a un producto |

La parte **no** reutilizable de cualquier Hub concreto (mapeo de datos propios,
copys, reglas comerciales) queda fuera por diseño: vive en el adaptador y en las
políticas del consumidor.

Reparto estimado para un consumidor típico: **~85 % motor compartido / ~15 %
configuración y adaptadores propios**.

## 2. Dependencias eliminadas

Respecto a un motor acoplado a un producto (referencia funcional PetMind):

| Eliminada | Sustituida por |
|---|---|
| Tipos de dominio (sujeto, categorías, atributos fijos) | `Entity` + `AttributeBag` opacos |
| Enumeraciones cerradas de categorías | `EntityKind: string` declarado en configuración |
| Reglas de negocio incrustadas en el motor | `RecommendationPolicy` inyectadas |
| Pesos y umbrales fijos en código | `MatchingConfig` / `RankingConfig` |
| Copys y textos de explicación | `ExplanationCode` cerrados, traducidos en la UI |
| `Date.now()` y aleatoriedad | `context.requestedAt` y orden canónico |
| Singletons y caches globales | Motor sin estado creado por configuración |
| Excepciones | `Result<T, CoreError>` (ADR-004) |
| Acoplamiento directo a la capa de confianza | `TrustProvider` estructural opcional |
| Auditor concreto | Puerto `RecommendationAuditor` |

## 3. Dependencias restantes

| Dependencia | Naturaleza | Riesgo |
|---|---|---|
| `@pelayo2010/types` | Sólo tipos, hoja del grafo | Nulo |
| Ninguna externa | — | — |

No hay dependencia hacia PetMind, NutorAI, Mental Wellness ni Bipolar. No hay
dependencia hacia `@pelayo2010/hub-trust`: la integración es estructural.

## 4. Riesgos

| # | Riesgo | Mitigación |
|---|---|---|
| R-1 | Un consumidor filtra vocabulario de dominio en ids de reglas/señales | Los ids son opacos; el test de independencia protege el motor, no la configuración |
| R-2 | Reglas de negocio implementadas como parche en el motor | Toda regla debe entrar como `RecommendationPolicy`; revisión en PR |
| R-3 | Divergencia numérica con el motor original al migrar | La guía de migración exige comparación plan a plan antes de conmutar |
| R-4 | Factores de ranking usados para favorecer intereses comerciales | El motor no lo impide; la neutralidad la audita `hub-trust` |
| R-5 | Explosión de configuraciones por producto | Versionar la configuración (`id` + `version`) y auditar su huella |
| R-6 | Operadores de matching insuficientes para un dominio nuevo | Ampliar el conjunto cerrado es un cambio menor y compartido |

## 5. Siguientes pasos

1. Publicar el adaptador `hub-trust → TrustProvider` en `@pelayo2010/adapters`.
2. Ejecutar la comparación en sombra descrita en `PETMIND_MIGRATION_GUIDE.md`.
3. Registrar el paquete en `DOCUMENT_REGISTRY.md` y en el catálogo de
   `consumer-docs/03-Package-Catalog.md`.
4. Prototipar una segunda configuración real (NutorAI) para validar el diseño
   con dos consumidores productivos.
5. Evaluar si el motor debe exponer paginación y cursores estables.