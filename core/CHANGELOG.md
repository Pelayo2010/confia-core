# Changelog — ConfÍA Core

## 1.0.0 — Primera Release oficial (2026-08-03)

- Promoción del estado validado en 0.2.1 a la primera Release oficial 1.0.0.
- Sin cambios de API pública, sin nuevas funcionalidades y sin breaking changes.
- Publicación en lockstep de los 21 paquetes `@pelayo2010/*` (ADR-007).
- Cadena de liberación verificable (ADR-014): commit → tag `core-v1.0.0` → workflow `core-release.yml` → Release de GitHub → npm con provenance y attestations.

## 0.2.1 — Release Readiness (2026-08-03)

- Gate de cobertura operativo: `@vitest/coverage-v8` con umbrales 85/85/90/85.
- Cobertura runtime de la API pública al 100 % (226/226 símbolos) e inventario verificable (`api:coverage:check`).
- 580 tests en verde; cobertura global 95,52 % de líneas.
- CI amplía gates y publica artefactos de cobertura obligatorios.
- Publicación en lockstep de los 21 paquetes en npmjs. Sin cambios de API ni de comportamiento.

## 0.1.0

- Primera publicación pública del ecosistema `@pelayo2010/*` (Apache-2.0).
