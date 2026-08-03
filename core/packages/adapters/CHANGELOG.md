# @pelayo2010/adapters

## 1.0.0

### Major Changes

- Primera Release oficial 1.0.0 de ConfÍA Platform. Promoción del estado validado en 0.2.1 sin cambios de API, sin nuevas funcionalidades y sin breaking changes. Publicación trazable de extremo a extremo (commit → tag core-v1.0.0 → workflow → Release → npm con provenance y attestations).

## 0.2.1

### Patch Changes

- ea12fbf: Release Readiness 0.2.1: gate de cobertura operativo (@vitest/coverage-v8 con umbrales), inventario verificable de cobertura de la API pública y cadena de publicación validada de extremo a extremo. Sin cambios de API ni de comportamiento.
- Updated dependencies [ea12fbf]
  - @pelayo2010/types@0.2.1
  - @pelayo2010/ports@0.2.1
  - @pelayo2010/config@0.2.1
  - @pelayo2010/event-bus@0.2.1
  - @pelayo2010/metrics@0.2.1
  - @pelayo2010/notifications@0.2.1
  - @pelayo2010/storage@0.2.1
  - @pelayo2010/realtime@0.2.1
  - @pelayo2010/vision@0.2.1
  - @pelayo2010/observability@0.2.1

## 0.2.0

### Minor Changes

- c3602d9: Release de endurecimiento (hardening) 0.2.0, sin nuevas funcionalidades ni ampliación de la API pública:

  - Tests reales en los 21 paquetes; eliminados los scripts de test con `echo` (falsos positivos).
  - CI con gates de calidad: instalación limpia, lint, typecheck, build, tests, empaquetado, instalación desde tarballs, smoke ESM, dry-run de publicación y provenance en release.
  - API pública congelada mediante snapshot verificable (`core/api/public-api.json`) y `npm run api:check`.
  - Manifiestos homogéneos y validados: `repository`, `bugs`, `homepage`, `keywords`, `engines.node >= 20`, `license`, `files`.
  - Tarballs sin sourcemaps ni artefactos de compilación; READMEs ampliados; CHANGELOG generado con Changesets.

### Patch Changes

- Updated dependencies [c3602d9]
  - @pelayo2010/types@0.2.0
  - @pelayo2010/ports@0.2.0
  - @pelayo2010/config@0.2.0
  - @pelayo2010/event-bus@0.2.0
  - @pelayo2010/metrics@0.2.0
  - @pelayo2010/notifications@0.2.0
  - @pelayo2010/storage@0.2.0
  - @pelayo2010/realtime@0.2.0
  - @pelayo2010/vision@0.2.0
  - @pelayo2010/observability@0.2.0
