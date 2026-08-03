# DOCUMENT_REGISTRY.md — Registro documental y rangos normativos de ConfÍA Core

> **Rango normativo:** Normativo de gobernanza documental · **Estado:** Vigente · **Registro:** este documento

- **Fecha:** 2026-07-27
- **Criterio Freeze cubierto:** F-03
- **Alcance:** declarar el rango normativo y el estado de cada documento del corpus.
  No modifica el contenido sustantivo de ningún documento ni cambia ninguna decisión.

---

## 1. Escala de rangos

Coincide con la jerarquía de `ARCHITECTURE_BASELINE_V1.md` §3:

| Rango | Nombre | Efecto |
| --- | --- | --- |
| 1 | ADR `Aceptado` | Norma máxima |
| 2 | Consolidación vigente (baseline) | Norma, cede ante rango 1 |
| 3 | Normativo de grafo/vocabulario/proceso | Norma, cede ante rangos 1-2 |
| 4 | ADR `Propuesto` | Informativo; congela su área |
| 5 | Diagnóstico / verificación | No normativo |
| 6 | Evidencia (migración, origen, decisión) | No normativo; prueba de hechos |
| 7 | Histórico | No aplicable como norma |

## 2. Registro

| Documento | Rango | Estado |
| --- | --- | --- |
| `docs/adr/ADR-001…ADR-007` | 1 | Aceptados (2026-07-27) |
| `docs/ARCHITECTURE_BASELINE_V1.md` | 2 | Vigente |
| `docs/ADR_INDEX.md` | 3 | Vigente |
| `docs/CORE_PACKAGE_ARCHITECTURE.md` | 3 | Vigente |
| `docs/ADR_RESOLUTION_PLAN.md` | 3 | Vigente (proceso) |
| `docs/IMPORT_RULES.md` | 3 | Vigente |
| `docs/DOCUMENT_REGISTRY.md` | 3 | Vigente |
| `docs/DECISION_TRACEABILITY.md` | 3 | Vigente |
| `docs/CORE_ARCHITECTURE_AUDIT.md` | 5 | Vigente como diagnóstico; hallazgos parcialmente cerrados |
| `docs/ADR_006_POST_ACCEPTANCE_AUDIT.md` | 5 | Vigente |
| `docs/ADR_003_SOURCE_INVENTORY_CHECK.md` | 5 | Vigente |
| `docs/DEPENDENCY_GRAPH_VERIFICATION.md` | 5 | Vigente |
| `docs/FREEZE_V1_PHASE_AUDIT.md` | 5 | Vigente |
| `docs/MIGRATION_CHECKPOINT_V1.md` | 5 | Vigente (checkpoint tras niveles 1-7) |
| `docs/MIGRATION_CHECKPOINT_V2.md` | 6 | Vigente (segundo checkpoint global: 13/18 paquetes, cierre del nivel 5) |
| `docs/IMPLEMENTATION_SPRINT_S1_V1.md` | 6 | Vigente (sprint S-1: storage, realtime, vision — nivel 7) |
| `docs/ADR_DECISION_REPORT_ADR-001…007` | 6 | Vigentes |
| `docs/MIGRATION_TYPES_REPORT.md` | 6 | Vigente (resultado «sin migración») |
| `docs/IMPLEMENTATION_TYPES_V1.md` | 6 | Vigente (implementación del nivel 1) |
| `docs/IMPLEMENTATION_PORTS_V1.md` | 6 | Vigente (implementación del nivel 2) |
| `docs/IMPLEMENTATION_IDENTITY_V1.md` | 6 | Vigente (implementación del nivel 3) |
| `docs/IMPLEMENTATION_AUTHENTICATION_V1.md` | 6 | Vigente (implementación del nivel 4) |
| `docs/IMPLEMENTATION_AUTHORIZATION_V1.md` | 6 | Vigente (implementación del nivel 5) |
| `docs/IMPLEMENTATION_RELATIONSHIP_AUTHORIZATION_V1.md` | 6 | Vigente (implementación del nivel 6) |
| `docs/IMPLEMENTATION_SESSION_V1.md` | 6 | Vigente (implementación del nivel 7) |
| `docs/IMPLEMENTATION_CONFIG_V1.md` | 6 | Vigente (implementación de `config`, nivel 4) |
| `docs/IMPLEMENTATION_KERNEL_V1.md` | 6 | Vigente (implementación de `kernel`, nivel 4) |
| `docs/IMPLEMENTATION_RUNTIME_V1.md` | 6 | Vigente (implementación de `runtime`, nivel 4) |
| `docs/IMPLEMENTATION_EVENT_BUS_V1.md` | 6 | Vigente (implementación de `event-bus`, nivel 5) |
| `docs/IMPLEMENTATION_OBSERVABILITY_V1.md` | 6 | Vigente (implementación de `observability`, nivel 5) |
| `docs/IMPLEMENTATION_METRICS_V1.md` | 6 | Vigente (implementación de `metrics`, nivel 5) |
| `docs/IMPLEMENTATION_SPRINT_S1_V1.md` | 6 | Vigente (sprint S-1: `storage`, `realtime`, `vision`) |
| `docs/IMPLEMENTATION_NOTIFICATIONS_V1.md` | 6 | Vigente (implementación de `notifications`, nivel 7) |
| `docs/IMPLEMENTATION_ADAPTERS_V1.md` | 6 | Vigente (implementación de `adapters`, nivel 8) |
| `docs/CORE_MIGRATION_COMPLETE.md` | 4 | Vigente (acta de cierre: 18/18 paquetes) |
| `docs/FIRST_REAL_INTEGRATION_AUDIT.md` | 4 | Vigente (auditoría de primera integración real: Nokai Project) |
| `docs/CONFIA_CORE_V1_CERTIFICATION_REPORT.md` | 4 | Vigente (certificación oficial: cierre de la fase de construcción de Core v1) |
| `docs/B04_BOUNDARY_RESOLUTION.md` | 5 | Vigente (cierre de B-04: frontera `config`/`kernel`/`runtime`/`observability`) |
| `docs/PACKAGING_RELEASE_READINESS_V1.md` | 5 | Vigente (certificación de empaquetado; addendum §15: patch aplicado) |
| `docs/ADR_007_PHASE_0_CLOSURE.md` | 3 | Vigente (addendum de proceso: cierre de la Fase 0 de ADR-007, B-3 y B-4) |
| `docs/EXTERNAL_CONSUMER_REFERENCE.md` | 3 | Vigente (consumidor externo de referencia; cierre de B-3) |
| `docs/PRIVATE_REGISTRY_STRATEGY.md` | 3 | Vigente (estrategia de registro privado; cierre de B-4) |
| `docs/PACKAGING_APPLY_REPORT.md` | 6 | Vigente (evidencia de aplicación del patch de empaquetado: 18/18 tarballs, 0 TS2307) |
| `docs/PACKAGE_PUBLISHING_GUIDE.md` | 3 | Vigente (guía de publicación de los paquetes reutilizables: GitHub Packages, npm privado, Verdaccio) |
| `docs/PETMIND_SETUP.md` | 6 | Vigente (receta de consumo desde PetMind: `.npmrc`, comandos, CI y build secrets) |
| `docs/SOURCE_INVENTORY_IDENTITY.md` | 6 | Vigente |
| `docs/SOURCE_READ_N1_NOKAI_PROJECT.md` | 6 | Vigente (origen canónico) |
| `docs/SOURCE_READ_N2_NOKAI_AI_ENGINE.md` | 6 | Vigente (candidato descartado) |
| `docs/CORE_CLOSURE.md` | 5 | Vigente |
| `docs/GUARDRAILS_PUBLICATION_REPORT.md` | 6 | Vigente (distribución) |
| `docs/README.md` | 5 | Índice |
| `CORE_BOOTSTRAP_PLAN.md` | 7 | Congelado |

## 3. Regla de cabecera

Todo documento del corpus lleva, inmediatamente bajo su título, una línea:

```text
> **Rango normativo:** … · **Estado:** … · **Registro:** DOCUMENT_REGISTRY.md
```

**Excepción justificada:** los ficheros `docs/adr/ADR-XXX-*.md` no llevan esa línea
porque ya declaran `Identificador` y `Estado` en su cabecera propia, y la regla de
gobernanza 3 de `ADR_INDEX.md` prohíbe editar una ADR aceptada. Su rango es 1 por
definición. `adr/TEMPLATE.md` es plantilla, no documento del corpus.

## 4. Verificación

F-03 se verifica comprobando que cada documento listado en §2 (salvo la excepción
de §3) contiene la línea de cabecera. Comprobado el 2026-07-27 sobre los 21
documentos del corpus.

## 5. Incorporaciones posteriores al Freeze v1 (gobernanza de liberación)

| Documento | Rango | Estado | Nota |
| --- | --- | --- | --- |
| `adr/ADR-014-cadena-de-liberacion-verificable.md` | 1 | Aceptado | Publicación sólo por CI con provenance; cierra A-1/A-2 |
| `1.0.0_RELEASE_GOVERNANCE_REPORT.md` | 2 | Vigente | Evidencia de la industrialización de la cadena de liberación |
| `../RELEASE.md` | 2 | Vigente | Runbook único de liberación (fuera de `docs/` por ser operativo) |

Estos documentos no alteran la arquitectura congelada: no cambian paquetes, API
ni dependencias. Sólo norman cómo se publica.
