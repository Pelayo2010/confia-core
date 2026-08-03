# Cómo se libera ConfÍA Platform (ADR-014)

Publicar a mano está **prohibido y bloqueado por código**. `npm publish` directo
o `node scripts/publish-lockstep.mjs` en local abortan: sin el OIDC de GitHub
Actions no puede generarse provenance.

## Procedimiento completo

1. **Describir el cambio.** En una rama: `npx changeset` (los 21 paquetes suben
   juntos, ADR-007). Abrir PR contra `main`.
2. **Pasar los gates.** `Core CI` debe estar verde en Node 20 y 22 y el PR
   necesita aprobación de CODEOWNERS (regla `.github/rulesets/main-branch.json`).
3. **Integrar.** Al mezclar, `core-version.yml` abre o actualiza el PR
   *Release: ConfÍA Platform …* con el bump lockstep y los CHANGELOG.
4. **Integrar el PR de release.** Al mezclarlo ya no quedan changesets, así que
   `core-version.yml` verifica la trazabilidad y crea y empuja el tag
   `core-v<versión>`. Nadie crea tags a mano; los tags son inmutables.
5. **Publicación automática.** El tag dispara `core-release.yml`:
   - `gates`: trazabilidad + `npm run ci` completo en Node 20 y 22 sobre el
     commit del tag; sube las evidencias como artefactos.
   - `publish`: build, tarballs verificados, attestation SLSA de cada `.tgz`,
     publicación lockstep con `--provenance` y Release de GitHub con notas
     derivadas del CHANGELOG.
   - `verify`: contra el registro público, provenance de los 21 paquetes ligada a
     este repositorio y a este commit, instalación real desde npm (ESM, rechazo
     de CJS, TypeScript strict) y `npm audit signatures`.
6. **Vigilancia.** `core-provenance-audit.yml` reverifica a diario la provenance
   de lo publicado.

## Requisitos de configuración del repositorio

| Elemento | Valor |
| --- | --- |
| Secreto `NPM_TOKEN` | Automation token de npm con permiso de publicación, en el *environment* `npm-publish` |
| Environment `npm-publish` | Con revisor requerido si se quiere aprobación humana antes de publicar |
| Rulesets | Importar `.github/rulesets/main-branch.json` y `.github/rulesets/release-tags.json` |
| Permisos de Actions | Lectura/escritura y creación de PR (para `core-version.yml`) |

## Comprobaciones locales disponibles

```sh
npm run ci                  # todos los gates que exige la release
npm run verify:traceability # versión lockstep, CHANGELOG, tag esperado
npm run verify:npm          # instala la versión publicada desde npm y la tipa
npm run verify:provenance   # provenance real de lo publicado
npm run publish:lockstep -- --dry-run
```
