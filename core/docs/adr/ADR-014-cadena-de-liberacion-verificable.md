# ADR-014 — Cadena de liberación verificable (publicación sólo por CI con provenance)

- **Identificador:** ADR-014
- **Estado:** **Aceptado** (alternativa C: publicación exclusiva por tag con provenance obligatoria)
- **Fecha de aceptación:** 2026-07-28
- **Responsable:** Propietario de la arquitectura de ConfÍA Platform
- **Origen:** `1.0.0_FINAL_RELEASE_AUDIT.md`, hallazgos **A-1** (quality gates nunca ejecutados) y **A-2** (publicación sin provenance ni trazabilidad)
- **Informe asociado:** [`1.0.0_RELEASE_GOVERNANCE_REPORT.md`](../1.0.0_RELEASE_GOVERNANCE_REPORT.md)

## Contexto

ADR-007 fijó *qué* se versiona (lockstep de los 21 paquetes) pero no *cómo* se
libera. Las versiones `0.1.0`, `0.2.0` y `0.2.1` se publicaron desde una sesión
del agente con `NPM_TOKEN`: correctas en contenido, pero sin provenance, sin tag,
sin commit asociado y sin ninguna ejecución de los quality gates definidos. La
auditoría independiente calificó los workflows de "código inerte" y emitió
**NO GO** para 1.0.0.

## Problema

Un consumidor no puede responder a la pregunta "¿de qué código sale este
tarball?" y la organización no puede demostrar que una versión publicada pasó
los gates. Cualquier persona con el token podía publicar cualquier contenido.

## Alternativas posibles

### A. Mantener la publicación manual y documentar el riesgo
- **Ventajas:** coste cero.
- **Desventajas:** no cierra A-1 ni A-2; incompatible con "Certified Release".

### B. Publicación manual + firma añadida a posteriori
- **Ventajas:** aporta algo de integridad.
- **Desventajas:** la firma no acredita origen ni gates; sigue habiendo ruta humana.

### C. Publicación exclusiva por CI a partir de un tag, con provenance OIDC
- **Ventajas:** cada versión queda atada a commit + tag + ejecución de workflow;
  provenance verificable por terceros (`npm audit signatures`); los gates son
  condición previa y no un adorno; elimina la ruta manual.
- **Desventajas:** exige repositorio remoto operativo y protección de ramas y tags.

## Decisión

Se adopta **C**. Normativo:

1. **Única vía de publicación:** empujar un tag `core-v<semver>`. `core-release.yml`
   es el único publicador. No hay `workflow_dispatch` con versión.
2. **Único generador de tags:** `core-version.yml`, tras integrar en `main` el PR
   de release de Changesets. Ningún humano crea tags de release.
3. **Provenance obligatoria:** `publish-lockstep.mjs` aborta si falta
   `NPM_CONFIG_PROVENANCE=true`, el OIDC de Actions o el token. La publicación
   local es imposible por diseño, y CI verifica esa imposibilidad en cada PR.
4. **Gates previos y bloqueantes:** manifiestos, paridad de serialización, lint,
   typecheck, tests con umbrales de cobertura, API congelada, cobertura de API y
   tarballs, en Node 20 y 22, sobre el commit exacto del tag.
5. **Verificación posterior:** tras publicar, CI comprueba contra el registro
   público que los 21 paquetes tienen provenance ligada a este repositorio y al
   commit del tag, e instala desde npm para validar ESM y tipos.
6. **Vigilancia continua:** `core-provenance-audit.yml` reverifica a diario la
   provenance de lo publicado.
7. **Protección de rama y tags:** `main` exige PR con revisión de CODEOWNERS,
   historial lineal y los checks de CI en verde; los tags `core-v*` son
   inmutables (sin update ni delete). Reglas versionadas en `.github/rulesets/`.

## Consecuencias

- Las versiones `0.1.0`–`0.2.1` quedan clasificadas como **publicaciones no
  certificadas**: válidas para consumo, no aptas como evidencia de gobernanza.
  No se reescriben (los tarballs de npm son inmutables); se supersedean.
- La primera versión que puede aspirar a "Certified Release" es la primera
  publicada por esta cadena. `1.0.0` sólo se libera por tag `core-v1.0.0`.
- Si el repositorio remoto no está operativo, no se puede liberar: es un
  requisito, no un detalle de infraestructura.

## Relación con otras ADR

- **Complementa ADR-007:** ADR-007 define la cadencia; ADR-014, la cadena.
- **No altera** ADR-001 a ADR-006 ni el Freeze v1: no cambia paquetes ni API.
- **Reserva de numeración:** ADR-008 a ADR-013 siguen asignadas al roadmap de
  extracción de dispositivo (`DEVICE_CORE_EXTRACTION_ROADMAP.md`).
